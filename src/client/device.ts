/**
 * 设备
 *
 * 端点列表
 *   /home/device_list                      → 设备列表（应用层封装：pullDeviceList）
 *   /miotspec/prop/get                     → 读取设备当前属性值（fillDeviceStates 内部使用）
 *   /miotspec/prop/set                     → 设置设备属性（setDeviceState 内部使用）
 *   /v2/device/deviceinfo                  → 设备信息
 *   /v2/device/latest_ver                  → 最新固件版本
 *   /v2/device/set_timezone                → 设设备时区
 *   /v2/device/bledevice_info              → BLE/mesh 设备信息
 *   /app/v2/device/get_extra_data          → 设备附加数据
 *   /v2/device/batchgetdatas               → 批量设备数据
 *   /v2/device/get_homeroom_device_info    → 家庭房间设备补充信息
 *   /device/setsetting                     → 保存设备设置
 *   /v2/device/getsettingv2                → 读取设备设置
 *   /v2/device/set_props                   → 写属性（MIoT 控制）
 *   /v2/device/batch_set_props             → 批量写属性
 *   /v2/miotspec/action                    → 设备动作
 *   /v2/room/excute_option                 → 房间选项执行
 * 设备规格（services/properties）从 miot-spec.org 动态拉取，见 miot-spec.ts
 */

import type { MiotResult, Device, HomeInfo, DeviceInfoParams, LatestVerParams, SetTimezoneParams, BleDeviceInfoParams, ExtraDataParams, BatchGetDatasParams, HomeRoomDeviceInfoParams, SetSettingParams, GetSettingV2Params, SetPropsParams, BatchSetPropsParams } from '../types';
import { miotPost } from '../request';
import { getHome } from './homeroom';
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
} from './miotspec';

// ---------------------------------------------------------------------------
// 设备列表（/home/device_list）+ 状态回填（/miotspec/prop/get）
// ---------------------------------------------------------------------------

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

// ---------------------------------------------------------------------------
// 设备信息 / 绑定（API.md 二.2.2）
// ---------------------------------------------------------------------------

/**
 * 设备信息
 *
 * 端点：`/v2/device/deviceinfo`
 * 拉取设备详情（比 device_list 更丰富：extra / 固件 / 在线状态等）
 *
 * @param {object} params - 业务参数
 * - {string[]} params.dids - 设备 DID 数组
 * - {number} [params.value_format] - 值格式
 * - {boolean} [params.get_sub_relation] - 是否拉子设备关系
 * - {number} [params.edit_from] - 编辑来源
 * - {boolean} [params.edit] - 是否编辑态
 * - {boolean} [params.scene_setting] - 场景设置
 * @returns `Promise<MiotResult<unknown>>` - 设备详情数组
 */
export async function getDeviceInfo(params: DeviceInfoParams): Promise<MiotResult<unknown>> {
    return await miotPost<unknown>('/v2/device/deviceinfo', params);
}

/**
 * 最新固件版本
 *
 * 端点：`/v2/device/latest_ver`
 * 查询设备最新固件版本。
 * 注意：账号对该设备无权限时返回 code:-1 + message:"cant check did xxx,permit deny"（权限不足，非设备不存在）
 *
 * @param {object} params - 业务参数
 * - {string} params.did - 设备 DID
 * @returns `Promise<MiotResult<unknown>>` - 最新固件信息
 */
export async function latestVer(params: LatestVerParams): Promise<MiotResult<unknown>> {
    return await miotPost<unknown>('/v2/device/latest_ver', params);
}

/**
 * 设设备时区
 *
 * 端点：`/v2/device/set_timezone`
 * 设置设备时区。注意：非 owner/无权限账号返回 code:-6 + message:"no permit"
 *
 * @param {object} params - 业务参数
 * - {string} params.did - 设备 DID
 * - {string} params.timezone - IANA 时区（如 Asia/Shanghai，JSON 中斜杠转义 \/）
 * - {boolean} [params.sync_device] - 是否同步推送到设备
 * @returns `Promise<MiotResult<unknown>>`
 */
export async function setTimezone(params: SetTimezoneParams): Promise<MiotResult<unknown>> {
    return await miotPost<unknown>('/v2/device/set_timezone', params);
}

/**
 * BLE/mesh 设备信息
 *
 * 端点：`/v2/device/bledevice_info`
 * 查询 BLE/mesh 设备信息。注意：无权限返回 code:-1 + message:"not permit"
 *
 * @param {object} params - 业务参数
 * - {string} params.did - 设备 DID
 * - {string} params.sn - 设备序列号 SN
 * - {string} params.hw_ver - 硬件版本/型号（如 MHCB12G）
 * @returns `Promise<MiotResult<unknown>>` - BLE 设备详情
 */
export async function bleDeviceInfo(params: BleDeviceInfoParams): Promise<MiotResult<unknown>> {
    return await miotPost<unknown>('/v2/device/bledevice_info', params);
}

/**
 * 设备附加数据
 *
 * 端点：`/app/v2/device/get_extra_data`
 * 查询设备附加数据。响应 result 为 `{ data: { ... } }`（各 key 对应的数据对象，
 * 实测 secbind_wo_pincode 存在时返回 {} —— 表示无该数据）
 *
 * @param {object} params - 业务参数
 * - {string} params.did - 设备 DID
 * - {string[]} params.keys - 附加数据 key（如 ["secbind_wo_pincode"]）
 * @returns `Promise<MiotResult<{ data: Record<string, unknown> }>>`
 */
export async function getExtraData(params: ExtraDataParams): Promise<MiotResult<{ data: Record<string, unknown> }>> {
    return await miotPost<{ data: Record<string, unknown> }>('/app/v2/device/get_extra_data', params);
}

/**
 * 批量设备数据
 *
 * 端点：`/v2/device/batchgetdatas`
 * 批量设备当前属性值
 *
 * @param {object} params - 业务参数
 * - {string} params.did - 设备 DID
 * - {array} [params.props] - 属性列表
 * - {object} [params.prop] - 属性 id/型号信息（prop.idminfo）
 * @returns `Promise<MiotResult<unknown>>`
 */
export async function batchGetDeviceDatas(params: BatchGetDatasParams): Promise<MiotResult<unknown>> {
    return await miotPost<unknown>('/v2/device/batchgetdatas', params);
}

/**
 * 家庭房间设备信息
 *
 * 端点：`/v2/device/get_homeroom_device_info`
 * 返回房间内设备的补充信息（extra 字段如 firmware 版本）
 *
 * @param {object} params - 业务参数
 * - {number} params.home_id - 家庭 ID
 * - {number} [params.owner_uid] - 家庭 owner uid
 * @returns `Promise<MiotResult<unknown>>`
 */
export async function getHomeRoomDeviceInfo(params: HomeRoomDeviceInfoParams): Promise<MiotResult<unknown>> {
    return await miotPost<unknown>('/v2/device/get_homeroom_device_info', params);
}

// ---------------------------------------------------------------------------
// 设备设置（API.md 二.2.2）
// ---------------------------------------------------------------------------

/**
 * 保存设备设置
 *
 * 端点：`/device/setsetting`
 * 保存设备设置（如米家 App 设备设置页的 Wi-Fi/名称等）
 *
 * @param {object} params - 业务参数
 * - {string} params.did - 设备 DID
 * - {object} params.setting - 设备设置（JSONObject）
 * @returns `Promise<MiotResult<unknown>>`
 */
export async function setSetting(params: SetSettingParams): Promise<MiotResult<unknown>> {
    return await miotPost<unknown>('/device/setsetting', params);
}

/**
 * 读取设备设置
 *
 * 端点：`/v2/device/getsettingv2`
 * 读取设备设置（Wi-Fi/名称等）
 *
 * @param {object} params - 业务参数
 * - {string} params.did - 设备 DID
 * @returns `Promise<MiotResult<unknown>>`
 */
export async function getSettingV2(params: GetSettingV2Params): Promise<MiotResult<unknown>> {
    return await miotPost<unknown>('/v2/device/getsettingv2', params);
}

// ---------------------------------------------------------------------------
// MIoT 控制（API.md 四.2.2）
// ---------------------------------------------------------------------------

/**
 * 写属性
 *
 * 端点：`/v2/device/set_props`
 * data：did, props={prop.siid.piid: value}（键为 siid.piid 或 prop.xxx，值字符串化）
 *
 * @param {object} params - 业务参数
 * - {string} params.did - 设备 DID
 * - {object} params.props - 属性映射，键为 prop.siid.piid（或 siid.piid），值为字符串化后的值
 * @returns `Promise<MiotResult<unknown>>`
 */
export async function setProps(params: SetPropsParams): Promise<MiotResult<unknown>> {
    return await miotPost<unknown>('/v2/device/set_props', params);
}

/**
 * 批量写属性
 *
 * 端点：`/v2/device/batch_set_props`
 * data：devices=[{did, props}] 批量写多个设备属性
 *
 * @param {object} params - 业务参数
 * - {array} params.devices - 设备列表，每项 { did, props }
 * @returns `Promise<MiotResult<unknown>>`
 */
export async function batchSetProps(params: BatchSetPropsParams): Promise<MiotResult<unknown>> {
    return await miotPost<unknown>('/v2/device/batch_set_props', params);
}

/**
 * 设备动作
 *
 * 端点：`/v2/miotspec/action`
 * data：did, siid, aiid, miid?(string, 动作 miid)，in:[...]（插件/RN 层，动作调用）
 *
 * @param {string} did - 设备 DID
 * @param {number} siid - 服务 ID
 * @param {number} aiid - 动作 ID
 * @param {array} params - 动作入参
 * @returns `Promise<MiotResult<unknown>>`
 */
export async function action(did: string, siid: number, aiid: number, params: unknown[]): Promise<MiotResult<unknown>> {
    return await miotPost<unknown>('/v2/miotspec/action', { did, siid, aiid, params });
}

/**
 * 唤醒摄像头 POST {did}，method=wakeup, params={video:"1"}
 *
 * 端点：`/home/rpc/`
 * （RPC 实现见 home.ts 的 rpc；此处保留语义化封装，一致用 id:1）
 *
 * @param {string} did - 摄像头设备 DID
 * @returns `Promise<MiotResult<unknown>>`
 */
export async function wakeupCamera(did: string): Promise<MiotResult<unknown>> {
    return await miotPost<unknown>(`/home/rpc/${did}`, { id: 1, method: 'wakeup', params: { video: '1' } });
}

/**
 * 房间选项执行
 *
 * 端点：`/v2/room/excute_option`
 * data：id(选项 id，如设备推荐设备卡片), name(选项名), icon(图标 URL), background(背景 URL),
 * app_ver(11), add(附加设备 did 列表)
 *
 * @param {object} params - 业务参数
 * - {string} params.id - 选项 id
 * - {string} params.name - 选项名
 * - {string} [params.icon] - 图标 URL
 * - {string} [params.background] - 背景 URL
 * - {number} [params.app_ver] - 协议版本（默认 11）
 * - {array} [params.add] - 附加设备 did 列表
 * @returns `Promise<MiotResult<unknown>>`
 */
export async function roomExcuteOption(params: Record<string, unknown>): Promise<MiotResult<unknown>> {
    return await miotPost<unknown>('/v2/room/excute_option', params);
}
