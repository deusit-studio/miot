/**
 * 第三方云（API.md 9.4 /v2/thirdcloud2cloud/*）。
 */

import { miotPost } from '../request';
import type { TcDeviceListParams, TcQueryDeviceSwitchParams, TcSwitchDeviceParams, TcSyncParams, TcUnbindParams } from '../types';

async function postTc<T = unknown>(path: string, data: unknown): Promise<T> {
    const json = await miotPost<T>(path, data);
    return json.result as T;
}

/**
 * 设备列表 POST
 *
 * 端点：/v2/thirdcloud2cloud/device_list
 * data：command, group_ids, start_did
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function tcDeviceList(data: TcDeviceListParams): Promise<unknown> {
    return postTc('/v2/thirdcloud2cloud/device_list', data);
}

/**
 * 查开关 POST
 *
 * 端点：/v2/thirdcloud2cloud/query_device_switch
 * data：did
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function tcQueryDeviceSwitch(data: TcQueryDeviceSwitchParams): Promise<unknown> {
    return postTc('/v2/thirdcloud2cloud/query_device_switch', data);
}

/**
 * 切换 POST
 *
 * 端点：/v2/thirdcloud2cloud/switch_device
 * data：action, did, room_id
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function tcSwitchDevice(data: TcSwitchDeviceParams): Promise<unknown> {
    return postTc('/v2/thirdcloud2cloud/switch_device', data);
}

/**
 * 同步 POST
 *
 * 端点：/v2/thirdcloud2cloud/sync
 * data：group_id
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function tcSync(data: TcSyncParams): Promise<unknown> {
    return postTc('/v2/thirdcloud2cloud/sync', data);
}

/**
 * 解绑 POST
 *
 * 端点：/v2/thirdcloud2cloud/unbind
 * data：group_id, type, userid
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function tcUnbind(data: TcUnbindParams): Promise<unknown> {
    return postTc('/v2/thirdcloud2cloud/unbind', data);
}
