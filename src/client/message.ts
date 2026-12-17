/**
 * 米家消息中心（API.md 五 /v2/message/* + mipush）。
 *
 * 端点（POST path 模式，经 request.ts 的 RC4 加密协议）：
 *   /v2/message/v2/list     → 消息列表（分页：timestamp = 上页最后一条时间戳游标）
 *   /v2/message/v2/typelist → 消息类型列表
 *   /v2/message/v2/delete   → 删除单条
 *   /v2/message/v2/batch_del_msg / batch_read_msg → 批量删除 / 批量已读
 *   /v2/message/v2/check_new_msg → 检查新消息
 *   /v2/message/get_msg_by_ids → 按 id 查
 *   /v2/message/clear → 清空
 *   /v2/message/mijia_notice → 米家通知
 *   /v2/mipush/* → 设备消息开关
 */

import { miotPost } from '../request';
import type { GetMessageListParams, GetMessageTypelistParams, DeleteMessageParams, BatchDeleteMsgParams, BatchReadMsgParams, GetMsgByIdsParams, DevMsgSwitchParams } from '../types';

// 统一 POST，解包 result 并检查业务码
async function postMsg<T = unknown>(path: string, data: unknown): Promise<T> {
    const json = await miotPost<T>(path, data);
    return json.result as T;
}

/**
 * 消息列表 POST
 *
 * 端点：/v2/message/v2/list
 * data：did?=设备, type?=类型, timestamp?=游标, limit?=条数, force_read=true
 *
 * @returns unknown
 */
export async function getMessageList(params: GetMessageListParams = {}): Promise<unknown> {
    return postMsg('/v2/message/v2/list', { force_read: true, ...params });
}

/**
 * 消息类型列表 POST
 *
 * 端点：/v2/message/v2/typelist
 * data：timestamp?, limit?
 *
 * @param params - 请求参数
 * @returns unknown
 */
export async function getMessageTypelist(params: GetMessageTypelistParams = {}): Promise<unknown> {
    return postMsg('/v2/message/v2/typelist', params);
}

/**
 * 删除单条消息 POST
 *
 * 端点：/v2/message/v2/delete
 * data：消息 id
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function deleteMessage(data: DeleteMessageParams): Promise<unknown> {
    return postMsg('/v2/message/v2/delete', data);
}

/**
 * 批量删除消息 POST
 *
 * 端点：/v2/message/v2/batch_del_msg
 * data：did, home_id, home_owner
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function batchDeleteMsg(data: BatchDeleteMsgParams): Promise<unknown> {
    return postMsg('/v2/message/v2/batch_del_msg', data);
}

/**
 * 批量已读 POST
 *
 * 端点：/v2/message/v2/batch_read_msg
 * data：homes=家庭数组
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function batchReadMsg(data: BatchReadMsgParams): Promise<unknown> {
    return postMsg('/v2/message/v2/batch_read_msg', data);
}

/**
 * 检查新消息 POST
 * data={}
 *
 * 端点：/v2/message/v2/check_new_msg
 *
 * @returns unknown
 */
export async function checkNewMsg(): Promise<unknown> {
    return postMsg('/v2/message/v2/check_new_msg', {});
}

/**
 * 按 id 查消息 POST
 *
 * 端点：/v2/message/get_msg_by_ids
 * data：id 数组
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function getMsgByIds(data: GetMsgByIdsParams): Promise<unknown> {
    return postMsg('/v2/message/get_msg_by_ids', data);
}

/**
 * 清空消息 POST
 *
 * 端点：/v2/message/clear
 *
 * @param params - 请求参数
 * @returns unknown
 */
export async function clearMessage(params: Record<string, unknown> = {}): Promise<unknown> {
    return postMsg('/v2/message/clear', params);
}

/**
 * 米家通知 POST
 *
 * 端点：/v2/message/mijia_notice
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function mijiaNotice(data: unknown): Promise<unknown> {
    return postMsg('/v2/message/mijia_notice', data);
}

/**
 * 设备消息开关 POST
 *
 * 端点：/v2/mipush/set_dev_msg_switch
 * data：switch=0/1, owner_uid?, home_id?, p0_setting?=数组
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function setDevMsgSwitch(data: DevMsgSwitchParams): Promise<unknown> {
    return postMsg('/v2/mipush/set_dev_msg_switch', data);
}

/**
 * 查消息开关 POST
 *
 * 端点：/v2/mipush/get_dev_msg_switch
 * data：设备/家庭
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function getDevMsgSwitch(data: unknown): Promise<unknown> {
    return postMsg('/v2/mipush/get_dev_msg_switch', data);
}
