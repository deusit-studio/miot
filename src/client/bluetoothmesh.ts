/**
 * 蓝牙 mesh（API.md 9.1 /v2/blemesh/*）。
 * 全部走 miotPost，data 见各函数注释。
 */

import { miotPost } from '../request';
import type { BleMeshAuthParams, BleMeshBindParams, BleMeshDevParams, BleMeshDidsParams } from '../types';

async function postBle<T = unknown>(path: string, data: unknown): Promise<T> {
    const json = await miotPost<T>(path, data);
    return json.result as T;
}

/**
 * 认证 POST
 *
 * 端点：/v2/blemesh/auth
 * data：pdid, dev_mesh_pub, manu_cert_id, dev_cert, dev_info, code
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function blemeshAuth(data: BleMeshAuthParams): Promise<unknown> {
    return postBle('/v2/blemesh/auth', data);
}

/**
 * 绑定 POST
 *
 * 端点：/v2/blemesh/bind
 * data：pdid, mac, sign, did, token
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function blemeshBind(data: BleMeshBindParams): Promise<unknown> {
    return postBle('/v2/blemesh/bind', data);
}

/**
 * 查询设备 POST
 *
 * 端点：/v2/blemesh/query_dev
 * data：did, token
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function blemeshQueryDev(data: BleMeshDevParams): Promise<unknown> {
    return postBle('/v2/blemesh/query_dev', data);
}

/**
 * 查询模型 POST
 *
 * 端点：/v2/blemesh/query_model
 * data：did, token
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function blemeshQueryModel(data: BleMeshDevParams): Promise<unknown> {
    return postBle('/v2/blemesh/query_model', data);
}

/**
 * 控制信息 POST
 *
 * 端点：/v2/blemesh/ctl_info
 * data：did, token
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function blemeshCtlInfo(data: BleMeshDevParams): Promise<unknown> {
    return postBle('/v2/blemesh/ctl_info', data);
}

/**
 * 设备信息 POST
 *
 * 端点：/v2/blemesh/dev_info
 * data：did, token
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function blemeshDevInfo(data: BleMeshDevParams): Promise<unknown> {
    return postBle('/v2/blemesh/dev_info', data);
}

/**
 * 配网完成 POST
 *
 * 端点：/v2/blemesh/provision_done
 * data：did, token
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function blemeshProvisionDone(data: BleMeshDevParams): Promise<unknown> {
    return postBle('/v2/blemesh/provision_done', data);
}

/**
 * 检查开关 POST
 *
 * 端点：/v2/blemesh/check_enable_switch
 * data：dids
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function blemeshCheckEnableSwitch(data: BleMeshDidsParams): Promise<unknown> {
    return postBle('/v2/blemesh/check_enable_switch', data);
}

/**
 * 设备归属 POST
 *
 * 端点：/v2/blemesh/dev_belong
 * data：dids
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function blemeshDevBelong(data: BleMeshDidsParams): Promise<unknown> {
    return postBle('/v2/blemesh/dev_belong', data);
}
