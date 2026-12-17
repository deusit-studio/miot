/**
 * 小米账号用户资料 + 高层登录 / 登出。
 * 对 auth.ts 低层登录原语的封装，并自管理凭证（写入 / 清空全局客户端 credential）。
 */
import { URL_ACCOUNT, UA_APP } from '../constant';
import { get, miotPost } from '../request';
import { getMiotClient } from '../core';
import { loginWithQR, loginWithPassword, logout as apiLogout, refreshServiceToken, hasCredential } from './auth';
import type { UserProfile, MiCredential } from '../types';

/**
 * 登录：按模式分派到 auth.ts 低层实现，并把凭证写入全局客户端
 *
 * @param mode - 请求参数
 * @returns MiCredential
 */
export async function login(mode: 'qr' | 'password', payload: Record<string, string | number>, signal?: AbortSignal): Promise<MiCredential> {
    let result: MiCredential;
    if (mode === 'qr') {
        const timeout = payload?.timeout !== undefined ? Number(payload.timeout) : undefined;
        result = await loginWithQR(String(payload?.lp ?? ''), timeout, signal);
    } else {
        const username = String(payload?.username ?? '');
        const password = String(payload?.password ?? '');
        if (!username || !password) throw new Error('Username and password required');
        result = await loginWithPassword(username, password);
    }
    getMiotClient().credential = result;
    return result;
}

/**
 * 登出：调用 auth.ts 低层登出并清空凭证
 *
 * @returns void
 */
export async function logout(): Promise<void> {
    await apiLogout();
    getMiotClient().credential = {};
}

/**
 * 获取用户资料
 *
 * @returns UserProfile
 */
export async function getProfile(): Promise<UserProfile> {
    const cred = getMiotClient().credential;
    if (!cred.ssecurity || !cred.userId || !cred.serviceToken) {
        throw new Error('Not logged in');
    }

    const resp = await get(`${URL_ACCOUNT}/pass2/profile/home`, { userId: cred.userId });
    if (!resp.content || resp.content.code != 0 || !cred.serviceToken) {
        throw new Error(resp.content.description || '登录失败！');
    }
    return resp.content.data
}

/** 认证相关能力（重新导出，与用户 API 保持一致） */
export { refreshServiceToken, hasCredential };

// ---------------------------------------------------------------------------
// 用户接口（API.md 七 /user/* + /v2/user/*）
// ---------------------------------------------------------------------------

/**
 * 用户配置 POST
 *
 * 端点：/user/get_user_config
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function getUserConfig(data: unknown = {}): Promise<unknown> {
    return (await miotPost('/user/get_user_config', data)).result;
}

/**
 * 用户配置 POST
 *
 * 端点：/user/set_user_config
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function setUserConfig(data: unknown): Promise<unknown> {
    return (await miotPost('/user/set_user_config', data)).result;
}

/**
 * 绑定 key 老，POST
 *
 * 端点：/user/get_bindkey
 * data：area_id, cityId, latitude, longitude
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function getBindkey(data: unknown): Promise<unknown> {
    return (await miotPost('/user/get_bindkey', data)).result;
}

/**
 * 绑定 key 新，POST
 *
 * 端点：/v2/user/get_bindkey
 * data：uid
 *
 * @param uid - 见端点说明
 * @returns unknown
 */
export async function getBindkeyV2(uid: number): Promise<unknown> {
    return (await miotPost('/v2/user/get_bindkey', { uid })).result;
}

/**
 * 校验绑定 key POST
 *
 * 端点：/v2/user/check_bindkey
 * data：bindkey, uid, verify_code
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function checkBindkey(data: unknown): Promise<unknown> {
    return (await miotPost('/v2/user/check_bindkey', data)).result;
}

/**
 * 设备数 POST
 *
 * 端点：/v2/user/get_device_cnt
 * data：fetch_home, fetch_own, fetch_share, home_id, home_owner
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function getDeviceCnt(data: unknown): Promise<unknown> {
    return (await miotPost('/v2/user/get_device_cnt', data)).result;
}

/**
 * 灰度检查 POST
 *
 * 端点：/v2/user/check_gray
 * data：grey_key, name, platform, version
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function checkGray(data: unknown): Promise<unknown> {
    return (await miotPost('/v2/user/check_gray', data)).result;
}

/**
 * 校验绑定 POST
 *
 * 端点：/v2/user/check_bind
 * data：bind_list, dids
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function checkBind(data: unknown): Promise<unknown> {
    return (await miotPost('/v2/user/check_bind', data)).result;
}

/**
 * 批量删自有设备 POST
 *
 * 端点：/user/del_owner_device_batch
 * data：devList, ownerUid
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function delOwnerDeviceBatch(data: unknown): Promise<unknown> {
    return (await miotPost('/user/del_owner_device_batch', data)).result;
}

/**
 * 敏感词检查 POST
 *
 * 端点：/v2/user/sensitive_work_check
 * data：begin_at, contents
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function sensitiveWorkCheck(data: unknown): Promise<unknown> {
    return (await miotPost('/v2/user/sensitive_work_check', data)).result;
}

/**
 * 智能索引 POST
 *
 * 端点：/user/smart_index
 * data：command, sender, userid
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function smartIndex(data: unknown): Promise<unknown> {
    return (await miotPost('/user/smart_index', data)).result;
}

/**
 * 位置 POST
 *
 * 端点：/user/location
 * data：command, latitude, longitude, po_id
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function location(data: unknown): Promise<unknown> {
    return (await miotPost('/user/location', data)).result;
}

/**
 * 用户资料 POST
 *
 * 端点：/user/profile
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function userProfile(data: unknown = {}): Promise<unknown> {
    return (await miotPost('/user/profile', data)).result;
}

/**
 * 用户等级 POST
 *
 * 端点：/user/level
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function userLevel(data: unknown = {}): Promise<unknown> {
    return (await miotPost('/user/level', data)).result;
}

/**
 * 用户概览 POST
 *
 * 端点：/user/overview
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function userOverview(data: unknown = {}): Promise<unknown> {
    return (await miotPost('/user/overview', data)).result;
}
