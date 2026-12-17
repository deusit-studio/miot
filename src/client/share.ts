/**
 * 设备分享（API.md 八 /share/* + 最近联系人/拉黑）。
 *
 * 端点（POST path 模式，经 request.ts 的 RC4 加密协议）：
 *   /share/share_request → 分享请求（command="share_request", did, userid）
 *   /share/share_response → 分享响应（msg_id, inv_id, accept/deny）
 *   /share/receive_share_list → 收到的分享
 *   /share/share_history_query → 分享历史
 *   /share/create_share_sns → 创建分享
 *   /share/batch_del_share_list → 批量删除
 *   /share/askbluetoothkey, /share/bluetoothkeyshare → 蓝牙锁
 *   /v2/share/recent_contacts → 最近联系人
 *   /v2/share/sharelist_block_list + add/del_sharelist_block_uid → 拉黑
 */

import { miotPost } from '../request';
import type { ShareRequestParams, ShareResponseParams, ShareRequestBatchParams } from '../types';

async function postShare<T = unknown>(path: string, data: unknown): Promise<T> {
    const json = await miotPost<T>(path, data);
    return json.result as T;
}

/**
 * 分享请求 POST
 *
 * 端点：/share/share_request
 * data：command="share_request", did=设备, userid=对方, type?
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function shareRequest(data: ShareRequestParams): Promise<unknown> {
    return postShare('/share/share_request', data);
}

/**
 * 批量分享请求 POST
 *
 * 端点：/share/share_request_batch
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function shareRequestBatch(data: ShareRequestBatchParams): Promise<unknown> {
    return postShare('/share/share_request_batch', data);
}

/**
 * 分享响应 POST
 *
 * 端点：/share/share_response
 * data：msg_id=消息 id, inv_id(int 邀请 id), 响应状态 accept/deny
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function shareResponse(data: ShareResponseParams): Promise<unknown> {
    return postShare('/share/share_response', data);
}

/**
 * 分享到家庭请求 POST
 *
 * 端点：/share/share_to_family_request
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function shareToFamilyRequest(data: unknown): Promise<unknown> {
    return postShare('/share/share_to_family_request', data);
}

/**
 * 收到的分享列表 POST
 *
 * 端点：/share/receive_share_list
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function receiveShareList(data: unknown = {}): Promise<unknown> {
    return postShare('/share/receive_share_list', data);
}

/**
 * 分享历史 POST
 *
 * 端点：/share/share_history_query
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function shareHistoryQuery(data: unknown = {}): Promise<unknown> {
    return postShare('/share/share_history_query', data);
}

/**
 * 创建分享 POST
 *
 * 端点：/share/create_share_sns
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function createShareSns(data: unknown): Promise<unknown> {
    return postShare('/share/create_share_sns', data);
}

/**
 * 批量删除分享列表 POST
 *
 * 端点：/share/batch_del_share_list
 * data：分享列表 id
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function batchDelShareList(data: unknown): Promise<unknown> {
    return postShare('/share/batch_del_share_list', data);
}

/**
 * 请求蓝牙 key POST
 * 蓝牙锁
 *
 * 端点：/share/askbluetoothkey
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function askBluetoothKey(data: unknown): Promise<unknown> {
    return postShare('/share/askbluetoothkey', data);
}

/**
 * 分享蓝牙 key POST
 * 蓝牙锁
 *
 * 端点：/share/bluetoothkeyshare
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function bluetoothKeyShare(data: unknown): Promise<unknown> {
    return postShare('/share/bluetoothkeyshare', data);
}

/**
 * 最近联系人 POST
 *
 * 端点：/v2/share/recent_contacts
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function recentContacts(data: unknown = {}): Promise<unknown> {
    return postShare('/v2/share/recent_contacts', data);
}

/**
 * 拉黑列表 POST
 *
 * 端点：/v2/share/sharelist_block_list
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function sharelistBlockList(data: unknown = {}): Promise<unknown> {
    return postShare('/v2/share/sharelist_block_list', data);
}

/**
 * 加入拉黑 POST
 *
 * 端点：/v2/share/add_sharelist_block_uid
 *
 * @param uid - 请求参数
 * @returns unknown
 */
export async function addSharelistBlockUid(uid: number): Promise<unknown> {
    return postShare('/v2/share/add_sharelist_block_uid', { uid });
}

/**
 * 移出拉黑 POST
 *
 * 端点：/v2/share/del_sharelist_block_uid
 *
 * @param uid - 请求参数
 * @returns unknown
 */
export async function delSharelistBlockUid(uid: number): Promise<unknown> {
    return postShare('/v2/share/del_sharelist_block_uid', { uid });
}
