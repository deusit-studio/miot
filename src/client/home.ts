
/**
 * 设备列表
 *
 * 端点
 *   /v2/home/device_list_page             → 设备列表（含分页游标）
 *   /homeroom/gethome                     → 家庭列表（老接口降级，无分页）
 *   /v2/homeroom/get_dev_room_page        → 家庭列表翻页
 *   /homeroom/addhome / ctrhome           → 家庭增改
 *   /homeroom/addroom / ctrroom           → 房间增改
 *   /homeroom/batchdelroom / getroom      → 房间批量删除 / 房间查询
 *   /homeroom/bind_device_to_room         → 设备绑定到房间 / 家庭
 *   /homeroom/batch_device_to_room        → 设备批量移动
 *   /homeroom/transfer_devices_to_others  → 设备转移给他人
 *   /v2/homeroom/member_*                 → 成员管理（含 qr / wechat 子路径）
 *   /family/quit                          → 退出 / 解散家庭
 */

import type { MiotResult, DeviceList, HomeDeviceList, UnionOrder } from '../types';
import { miotPost, miotPostPage } from '../request';

// ---------------------------------------------------------------------------
// 设备列表
// ---------------------------------------------------------------------------
/**
 * 设备列表，新版优先，失败回退老版
 *
 * 端点：`/v2/home/device_list_page
 * 异常捕获时自动降级到老接口 `/home/device_list`（老接口无分页，一次性返回全部）`
 *
 * @param {object} [params] - 业务参数
 * - {boolean} [params.getHuamiDevices=true] - 是否拉取华米设备（默认 true）
 * - {boolean} [params.getVirtualModel=true] - 是否拉取虚拟设备（默认 true）
 * - {boolean} [params.get_cariot_device=true] - 是否拉取车机设备（默认 true）
 * - {boolean} [params.get_miwear_device=true] - 是否拉取穿戴设备（默认 true）
 * - {boolean} [params.get_phone_device=true] - 是否拉取车机设备（默认 true）
 * - {boolean} [params.get_split_device=true] - 是否拆分子设备（默认 true）
 * - {boolean} [params.get_third_device=true] - 是否拉取第三方云设备（默认 true）
 * - {boolean} [params.support_smart_home=true] - 是否拉智能家庭设备（默认 true）
 * @param {object} [options] - 控制选项
 * - {boolean} [options.all=true] - 是否返回所有设备（默认 true）
 * - {boolean} [options.cache=true] - 是否启用缓存（默认 true）
 * @returns `Promise<MiotResult<DeviceList>>`
 */
export async function deviceList(params: Record<string, unknown> = {}, options: { all?: boolean, cache?: boolean } & Record<string, unknown> = {}): Promise<MiotResult<DeviceList>> {
    try {
        return await miotPostPage<DeviceList>('/v2/home/device_list_page', {
            getHuamiDevices: true,
            getVirtualModel: true,
            get_cariot_device: true,
            get_miwear_device: true,
            get_phone_device: true,
            get_split_device: true,
            get_third_device: true,
            support_smart_home: true,
            ...params,
        }, { all:true, cache: true, startKey: 'start_did', itemsKey: 'list', cursorKey: 'next_start_did', ...options });
    } catch (e) {
        // 回退老接口（无分页，一次返回全部）
        return await miotPost<DeviceList>('/home/device_list', {
            getHuamiDevices: true,
            getVirtualModel: true,
            get_cariot_device: true,
            get_miwear_device: true,
            get_phone_device: true,
            get_split_device: true,
            get_third_device: true,
            support_smart_home: true,
            ...params
        }, options);
    }
}

/**
 * 家庭设备列表
 *
 * @returns MiotResult<HomeDeviceList>
 */
export async function homeDeviceList(params: { home_id?: number|string, home_owner?: number|string, limit?: number|string } & Record<string, unknown> = {}, options: { all?: boolean, cache?: boolean } & Record<string, unknown> = {}): Promise<MiotResult<HomeDeviceList>> {
    return await miotPostPage<HomeDeviceList>('/v2/home/home_device_list', {
        limit: 200,
        get_cariot_device: true,
        get_split_device: true,
        get_third_device: true,
        support_smart_home: true,
        ...params,
    }, { all: true, cache: true, startKey: 'start_did', itemsKey: 'device_info', cursorKey: 'max_did', ...options });
}

/**
 * 网关子设备列表
 *
 * @param params - 请求参数
 * @returns MiotResult<DeviceList>
 */
export async function subDeviceList(params: { dids:(number|string)[], uid?: number|string } & Record<string, unknown> = { dids: [] }, options: { cache?: boolean } & Record<string, unknown> = {}): Promise<MiotResult<DeviceList>> {
    return await miotPost<DeviceList>('/v2/home/sub_device_list', params, { cache: true, ...options });
}

/**
 * 本地局域网设备列表
 *
 * @param params = {}, options - 请求参数
 * @returns MiotResult<DeviceList>
 */
export async function localDeviceList(params = {}, options: { cache?: boolean } & Record<string, unknown> = {}): Promise<MiotResult<DeviceList>> {
    return await miotPost<DeviceList>('/v2/home/local_device_list', params, { cache: true, ...options });
}

export async function getUnionOrder(params: { home_id: (number|string)[], owner_uid: number|string } = { home_id: [], owner_uid: '' }, options: { cache?: boolean } & Record<string, unknown> = {}): Promise<MiotResult<UnionOrder>> {
    return await miotPost<UnionOrder>('/v2/home/get_union_order', {
        platform: "android",
        source: "",
        get_cate_order: true,
        get_default_camera_switch: true,
        get_freq_camera_order: true,
        get_freq_camera_order_v2: true,
        get_front_order: true,
        get_front_order_v2: true,
        get_large_card_order: true,
        get_module_order: true,
        get_room_order: true,
        get_room_order_v2: true,
        security_camera_order: true,
        ...params,
    }, { cache: true, ...options });
}

