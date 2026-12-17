/**
 * 家庭旧接口（POST path 模式，经 request.ts 的 RC4 加密协议）。
 * 这是早期「家庭管理中台」端点（API.md 1.6），与 homeroom 同名 CRUD 并存。
 *
 *   /family/list           → 家庭分组列表
 *   /family/detail         → 家庭详情 + 成员 + 设备
 *   /family/create        → 创建家庭
 *   /family/add_member    → 添加成员
 *   /family/delete_member → 删除成员
 *   /family/device_list   → 该家庭所有设备
 *   /family/add_device     → 添加设备
 *   /family/remove_device → 移除设备
 *   /family/updatenickname → 改名
 *   /family/newrelation   → 发出家庭邀请
 *   /family/acceptrelation → 接受邀请
 *   /family/denyrelation   → 拒绝邀请
 *   /family/revokerelation → 撤销邀请
 *   /family/quit           → 退出 / 解散家庭
 */

import { miotPost } from '../request';
import { getMiotClient } from '../core';

// 统一 POST，解包 result 并检查业务码（写操作，不走缓存）
async function postFamily<T = unknown>(path: string, data: unknown): Promise<T> {
    const json = await miotPost<T>(path, data);
    return json.result as T;
}

// 当前登录账号的 userId（米家 owner_uid）
function ownerUid(): string {
    const uid = getMiotClient().credential.userId;
    if (!uid) throw new Error('Not logged in');
    return uid;
}

/**
 * 家庭列表
 * 返回家庭分组列表 family_id + 成员列表
 *
 * data：{}
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function familyList(data: unknown = {}): Promise<unknown> {
    return postFamily('/family/list', data);
}

/**
 * 家庭详情
 * 返回家庭详情 + 成员 + 设备
 *
 * data：family_id=家庭 id
 *
 * @returns unknown
 */
export async function familyDetail(familyId: number): Promise<unknown> {
    return postFamily('/family/detail', { family_id: familyId });
}

/**
 * 创建家庭
 *
 * data：family_id=家庭 id, name=家庭名, nickname?=昵称
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function familyCreate(data: { family_id: number; name: string; nickname?: string }): Promise<unknown> {
    return postFamily('/family/create', data);
}

/**
 * 添加成员
 *
 * data：family_id=家庭 id, share_target=受邀人 userId
 *
 * @returns unknown
 */
export async function familyAddMember(familyId: number, shareTarget: number): Promise<unknown> {
    return postFamily('/family/add_member', { family_id: familyId, share_target: shareTarget });
}

/**
 * 删除成员
 *
 * data：family_id=家庭 id, share_target=移除成员的 userId 数组
 *
 * @returns unknown
 */
export async function familyDeleteMember(familyId: number, shareTargets: number[]): Promise<unknown> {
    return postFamily('/family/delete_member', { family_id: familyId, share_target: shareTargets });
}

/**
 * 设备列表
 * 返回该家庭所有设备
 *
 * data：family_id=家庭 id
 *
 * @returns unknown
 */
export async function familyDeviceList(familyId: number): Promise<unknown> {
    return postFamily('/family/device_list', { family_id: familyId });
}

/**
 * 添加设备
 *
 * data：family_id=家庭 id, did=设备 did
 *
 * @returns unknown
 */
export async function familyAddDevice(familyId: number, did: string): Promise<unknown> {
    return postFamily('/family/add_device', { family_id: familyId, did });
}

/**
 * 移除设备
 *
 * data：family_id=家庭 id, did=移出的设备 did
 *
 * @returns unknown
 */
export async function familyRemoveDevice(familyId: number, did: string): Promise<unknown> {
    return postFamily('/family/remove_device', { family_id: familyId, did });
}

/**
 * 改名
 *
 * data：family_id=家庭 id, nickname=新家庭昵称
 *
 * @returns unknown
 */
export async function familyUpdateNickname(familyId: number, nickname: string): Promise<unknown> {
    return postFamily('/family/updatenickname', { family_id: familyId, nickname });
}

/**
 * 新关系
 * 发出家庭邀请
 *
 * data：family_id=家庭 id, share_target=受邀人 userId
 *
 * @returns unknown
 */
export async function familyNewRelation(familyId: number, shareTarget: number): Promise<unknown> {
    return postFamily('/family/newrelation', { family_id: familyId, share_target: shareTarget });
}

/**
 * 接受关系
 * 接受家庭邀请
 *
 * data：share_target=受邀人, family_id=家庭 id
 *
 * @returns unknown
 */
export async function familyAcceptRelation(shareTarget: number, familyId: number): Promise<unknown> {
    return postFamily('/family/acceptrelation', { share_target: shareTarget, family_id: familyId });
}

/**
 * 拒绝关系
 * 拒绝家庭邀请
 *
 * data：share_target=受邀人, family_id=家庭 id
 *
 * @returns unknown
 */
export async function familyDenyRelation(shareTarget: number, familyId: number): Promise<unknown> {
    return postFamily('/family/denyrelation', { share_target: shareTarget, family_id: familyId });
}

/**
 * 撤销关系
 * 撤销已发出的家庭邀请
 *
 * data：share_target=撤销的成员 userId 数组
 *
 * @returns unknown
 */
export async function familyRevokeRelation(shareTargets: number[]): Promise<unknown> {
    return postFamily('/family/revokerelation', { share_target: shareTargets });
}

/**
 * 退出 / 解散家庭
 *
 * data：family_id=家庭 id
 *
 * @returns unknown
 */
export async function quitFamily(familyId: number): Promise<unknown> {
    return postFamily('/family/quit', { family_id: familyId });
}
