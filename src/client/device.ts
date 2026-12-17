/**
 * Mi Home 设备操作 —— 设备列表 + 属性控制。
 *
 * 端点（path 模式，经 RC4 加密协议 POST 到 api.io.mi.com/app）：
 *   /home/device_list   → 获取设备列表（身份/元数据 + spec_type）
 *   /miotspec/prop/set  → 设置设备属性（MiOT-Spec）
 *   /miotspec/prop/get  → 读取设备当前属性值
 * 设备规格（services/properties）从 miot-spec.org 动态拉取，见 miot-spec.ts。
 */


import type { MiotResult, Device, HomeInfo } from '../types';
import { miotPost } from '../request';
import { getHome } from './homeroom';
import { hasCredential } from './auth';
import {
    mapMiotDeviceToDevice,
    statePatchToMiotParams,
    collectPropGetQueries,
    collectDevicePropGetQueries,
    applyPropGetResults,
    loadSpecsFor,
    getSpec,
    type MiotDeviceRaw,
    type PropGetResult,
    type DeviceLocation,
} from './miot-spec';

/** did → 房间/家庭定位信息 */
function buildLocationMap(homes: HomeInfo[]): Map<string, DeviceLocation> {
    const map = new Map<string, DeviceLocation>();
    for (const h of homes) {
        for (const r of h.roomlist) {
            for (const did of r.dids) {
                map.set(did, { roomName: r.name, roomId: r.id, homeId: h.id, homeName: h.name });
            }
        }
    }
    return map;
}



interface DeviceListResult {
    list?: MiotDeviceRaw[];
}

let devicesInflight: Promise<Device[]> | null = null;

// 设备列表（/home/device_list）走 request 的进程内缓存（httpCache，按 URL+params 键控），
// cache=false 时强制重拉。状态（prop/get）每次仍刷新，不受此缓存影响。
async function fetchDeviceList(cache: boolean): Promise<MiotDeviceRaw[]> {
    const json = await miotPost<DeviceListResult>('/home/device_list', { getVirtualModel: true, getHuamiDevices: 0 }, { cache });

    const list = json.result?.list;
    console.log('[deusmi] device_list result:', json.code ?? 0, json.message || '', `(${list?.length ?? 0} devices)`);
    if (list) console.log('[deusmi] models:', list.map((r) => `${r.name}(${r.model})`).join(', '));
    if (!list) {
        console.warn('[deusmi] device_list unexpected shape:', JSON.stringify(json).slice(0, 500));
        throw new Error(json.message || `Failed to fetch device list`);
    }
    return list;
}

/**
 * 获取设备列表 含状态回填
 * cache=false 强制重拉，进程内并发去重
 *
 * @param options - 请求选项（cache=是否缓存）
 * @returns Device[]
 */
export async function getDevices(options?: { cache?: boolean }): Promise<Device[]> {
    if (devicesInflight) return devicesInflight;
    devicesInflight = doFetchDevices(options?.cache ?? true);
    try {
        return await devicesInflight;
    } finally {
        devicesInflight = null;
    }
}

async function doFetchDevices(cache: boolean): Promise<Device[]> {
    const homes = (await getHome({}, { cache })).result?.homelist ?? [];
    const locMap = buildLocationMap(homes);

    // 设备列表走 httpCache；cache=false 时重拉。每次仍刷新状态（prop/get）
    const list = await fetchDeviceList(cache);

    // 动态加载所有型号的 MiOT 规格（并发 + 缓存）
    await loadSpecsFor(list);

    const devices = list.map((raw) => {
        const loc = locMap.get(raw.did) ?? { roomName: 'Unknown' };
        return mapMiotDeviceToDevice(raw, loc);
    });

    // 设备列表只返回身份/元数据，当前属性值需通过 /miotspec/prop/get 单独读取
    await fillDeviceStates(devices, list);

    return devices;
}

/** 读取当前属性值（/miotspec/prop/get）并回填到设备状态 */
async function fillDeviceStates(devices: Device[], raws: MiotDeviceRaw[]): Promise<void> {
    const queries = collectPropGetQueries(raws);
    if (queries.length === 0) return;

    // 单次最多 20 个查询（对齐 MiService / MiHome-Windows 的分批策略）
    const BATCH = 20;
    for (let i = 0; i < queries.length; i += BATCH) {
        const batch = queries.slice(i, i + BATCH);
        try {
            const results = (await miotPost<PropGetResult[]>('/miotspec/prop/get', { params: batch })).result ?? [];
            applyPropGetResults(devices, results);
        } catch (e) {
            console.warn('[deusmi] prop/get failed, keep list defaults:', e);
        }
    }
}

/**
 * 设备控制
 *
 * @param did - 请求参数
 * @returns Record<string, number | boolean | string>
 */
export async function setDeviceState(
    did: string,
    patch: Record<string, number | boolean | string>,
    model: string,
): Promise<Record<string, number | boolean | string>> {
    const params = statePatchToMiotParams(did, model, patch);
    if (params.length === 0) {
        console.warn('[deusmi] prop/set: no mappable params:', model, JSON.stringify(patch));
        return patch;
    }

    const results = (await miotPost<Array<{ did: string; siid: number; piid: number; code: number }>>('/miotspec/prop/set', { params })).result ?? [];
    // 顶层 code=0 也可能有个别参数失败 —— 检查每个参数返回码（0/1 视为成功，对齐 MiHome-Windows）
    const failed = results.filter((r) => r.code !== 0 && r.code !== 1);
    if (failed.length > 0) {
        const spec = getSpec(model);
        const details = failed.map((r) => {
            const p = spec?.properties.find((pp) => pp.siid === r.siid && pp.piid === r.piid);
            return `${p?.name ?? `${r.siid}.${r.piid}`}(code ${r.code})`;
        });
        throw new Error(`Device rejected setting: ${details.join(', ')}`);
    }
    return patch;
}

/**
 * 只刷新单台设备的当前状态（/miotspec/prop/get），不重拉设备列表。
 * 用于控制动作后回填真实值；失败时原样返回传入设备，避免覆盖本地状态。
 */
export async function refreshDeviceState(device: Device): Promise<Device> {
    const queries = collectDevicePropGetQueries(device);
    if (queries.length === 0) return device;

    const copy: Device = { ...device, state: { ...device.state } };
    const BATCH = 20;
    for (let i = 0; i < queries.length; i += BATCH) {
        const batch = queries.slice(i, i + BATCH);
        try {
            const results = (await miotPost<PropGetResult[]>('/miotspec/prop/get', { params: batch })).result ?? [];
            applyPropGetResults([copy], results);
        } catch (e) {
            console.warn('[deusmi] single-device prop/get failed:', e);
            return device;
        }
    }
    return copy;
}

/**
 * 重命名设备 云端操作，对应 MiService
 *
 * 端点：/home/rename_device
 *
 * @param did - 请求参数
 * @returns void
 */
export async function renameDevice(did: string, name: string): Promise<void> {
    await miotPost('/home/rename_device', { did, name });
}

// ---------------------------------------------------------------------------
// 设备信息 / 绑定（二.2.2）
// ---------------------------------------------------------------------------

/**
 * 设备信息 POST
 *
 * 端点：/v2/device/deviceinfo
 * data：dids=did 数组, value_format=值格式, get_sub_relation=拉子设备关系, edit_from=编辑来源, edit=编辑态, scene_setting=场景设置
 *
 * @param params - 请求参数
 * @returns unknown
 */
export async function getDeviceInfo(params: {
    dids: string[];
    value_format?: number;
    get_sub_relation?: boolean;
    edit_from?: number;
    edit?: boolean;
    scene_setting?: boolean;
}): Promise<unknown> {
    return (await miotPost('/v2/device/deviceinfo', params)).result;
}

/**
 * 批量设备数据 POST
 * 批量设备当前属性值
 *
 * 端点：/v2/device/batchgetdatas
 *
 * @param params - 请求参数
 * @returns unknown
 */
export async function batchGetDeviceDatas(params: Record<string, unknown>): Promise<unknown> {
    return (await miotPost('/v2/device/batchgetdatas', params)).result;
}

/**
 * 家庭房间设备信息 POST
 *
 * 端点：/v2/device/get_homeroom_device_info
 *
 * @param params - 请求参数
 * @returns unknown
 */
export async function getHomeRoomDeviceInfo(params: Record<string, unknown>): Promise<unknown> {
    return (await miotPost('/v2/device/get_homeroom_device_info', params)).result;
}

/**
 * 新绑定上报 POST
 *
 * 端点：/v2/home/report_new_bind
 *
 * @param params - 请求参数
 * @returns unknown
 */
export async function reportNewBind(params: Record<string, unknown>): Promise<unknown> {
    return (await miotPost('/v2/home/report_new_bind', params)).result;
}

/**
 * 带 key 绑定 POST
 *
 * 端点：/v2/home/bind_with_bindkey
 * data：bindkey 相关
 *
 * @param params - 请求参数
 * @returns unknown
 */
export async function bindWithBindkey(params: Record<string, unknown>): Promise<unknown> {
    return (await miotPost('/v2/home/bind_with_bindkey', params)).result;
}

// ---------------------------------------------------------------------------
// 设备控制（RPC，三）
// ---------------------------------------------------------------------------

/**
 * 单设备 RPC POST {did}
 *
 * 端点：/home/rpc/
 * data：method=set_properties|get_properties|action, params=[{did, siid, piid, value} 或 {did, siid, aiid, in}]
 *
 * @param did - [{did
 * @returns unknown
 */
export async function rpc(did: string, data: unknown): Promise<unknown> {
    return (await miotPost(`/home/rpc/${did}`, data)).result;
}

/**
 * 单设备 RPCv2 POST {did}
 *
 * 端点：/home/rpcv2/
 *
 * @param did - 请求参数
 * @returns unknown
 */
export async function rpcv2(did: string, data: unknown): Promise<unknown> {
    return (await miotPost(`/home/rpcv2/${did}`, data)).result;
}

/**
 * 批量 RPC POST
 * 同 method 结构
 *
 * 端点：/home/batchrpc
 *
 * @param did - 请求参数
 * @returns unknown
 */
export async function batchRpc(data: unknown): Promise<unknown> {
    return (await miotPost('/home/batchrpc', data)).result;
}

/**
 * 设置属性 POST
 *
 * 端点：/v2/device/set_props
 * data：did, props={prop.siid.piid: value}
 *
 * @param did - 见端点说明
 * @returns unknown
 */
export async function setProps(did: string, props: Record<string, number | boolean | string>): Promise<unknown> {
    return (await miotPost('/v2/device/set_props', { did, props })).result;
}

/**
 * 设备动作 POST
 *
 * 端点：/v2/miotspec/action
 * data：did, siid, aiid, params
 *
 * @param did - 见端点说明
 * @returns unknown
 */
export async function action(did: string, siid: number, aiid: number, params: unknown[]): Promise<unknown> {
    return (await miotPost('/v2/miotspec/action', { did, siid, aiid, params })).result;
}

/**
 * 房间选项执行 POST
 *
 * 端点：/v2/room/excute_option
 *
 * @param params - 请求参数
 * @returns unknown
 */
export async function roomExcuteOption(params: Record<string, unknown>): Promise<unknown> {
    return (await miotPost('/v2/room/excute_option', params)).result;
}

/**
 * 唤醒摄像头 POST {did}，method=wakeup, params={video:"1"}
 *
 * 端点：/home/rpc/
 *
 * @param did - 请求参数
 * @returns void
 */
export async function wakeupCamera(did: string): Promise<void> {
    await rpc(did, { id: 1, method: 'wakeup', params: { video: '1' } });
}
