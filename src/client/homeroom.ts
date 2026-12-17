/**
 * 米家 家庭 / 房间 / 成员
 *
 * 端点
 *   /v2/homeroom/gethome_merged          → 家庭列表（含分页游标）
 *   /v2/homeroom/get_dev_room_page       → 家庭列表翻页
 *   /homeroom/addhome / ctrhome          → 家庭增改
 *   /homeroom/addroom / ctrroom / batchdelroom / getroom → 房间增删改查
 *   /homeroom/bind_device_to_room / batch_device_to_room / transfer_devices_to_others → 设备 ↔ 房间
 *   /v2/homeroom/member_*                → 成员管理
 *   /family/quit                         → 退出 / 解散家庭
 */

import type { MiotResult, HomeList, RoomInfo, AddHomeParams, UpdateHomeParams, AddRoomParams, UpdateRoomParams, InviteMemberParams, RemoveMemberParams, TransferDevicesParams } from '../types';
import { miotPost } from '../request';
import { getMiotClient } from '../core';

/**
 * 家庭列表，新版优先，失败回退老版
 *
 * 端点：`/v2/homeroom/gethome_merged`
 * 异常捕获时自动降级到老接口 `/homeroom/gethome`（老接口无分页，一次性返回全部）
 *
 * @param {Object} [params] - 业务参数
 * - {boolean} [params.fg=false] - 是否返回精简数据（默认 false）
 * - {boolean} [params.fetch_share=true] - 是否拉取共享家庭（默认 true）
 * - {boolean} [params.fetch_share_dev=true] - 是否拉取共享家庭设备（默认 true）
 * - {number} [params.limit=300] - 单次返回上限（默认 300）
 * - {number} [params.app_ver=12] - 协议版本（默认 12）
 * - {boolean} [params.fetch_cariot=true] - 是否拉取车机数据（默认 true）
 * - {number} [params.plat_form=0] - 平台标识，0=MI（默认 0）
 * @param {Object} [options] - 控制选项
 * - {boolean} [options.cache=true] - 是否启用缓存（默认 true）
 *
 * @returns `Promise<MiotResult<HomeList>>`
 */
export async function getHome(params: { limit?: number } & Record<string, unknown> = {}, options: { cache?: boolean } & Record<string, unknown> = {}): Promise<MiotResult<HomeList>> {
    try {
        return await miotPost('/v2/homeroom/gethome_merged', {
            fg: false,
            fetch_share: true,
            fetch_share_dev: true,
            limit: 300,
            app_ver: 12,
            fetch_cariot: true,
            plat_form: 0,
            ...params,
        }, { cache: true, ...options });
    } catch (e) {
        return await miotPost('/homeroom/gethome', {}, { cache: true, ...options });
    }
}


/**
 * 家庭设备房间翻页 has_more=true 时用上页 max_id 作 start_id
 *
 * @param params - 请求参数
 * @returns MiotResult<HomeList>
 */
export async function getHomePage(params: { start_id?: number, limit?: number } & Record<string, unknown> = { limit: 300 }, options: { cache?: boolean } & Record<string, unknown> = { cache: true }): Promise<MiotResult<HomeList>> {
    return miotPost('/v2/homeroom/get_dev_room_page', { limit: 300, ...params }, { cache: true, ...options });
}

// ---------------------------------------------------------------------------
// 家庭 CRUD
// ---------------------------------------------------------------------------

/**
 * 创建家庭
 *
 * @param params - 请求参数
 * @returns unknown
 */
export async function addHome(params: AddHomeParams): Promise<unknown> {
    return miotPost('/homeroom/addhome', { ...params });
}

/**
 * 编辑家庭 改名 / 背景 / 坐标等
 *
 * @param params - 请求参数
 * @returns unknown
 */
export async function updateHome(params: UpdateHomeParams): Promise<unknown> {
    return miotPost('/homeroom/ctrhome', {
        ...params,
        type: 'set',
        home_owner: getMiotClient().userId,
        app_ver: 11,
    });
}

// ---------------------------------------------------------------------------
// 房间 CRUD
// ---------------------------------------------------------------------------

/**
 * 新增房间
 *
 * @param params - 请求参数
 * @returns unknown
 */
export async function addRoom(params: AddRoomParams): Promise<unknown> {
    return miotPost('/homeroom/addroom', {
        type: 'addroom',
        name: params.name,
        home_owner: getMiotClient().userId,
        parent_id: params.homeId,
        background: params.background,
        did: params.dids,
    });
}

/**
 * 编辑房间 改名 / 图标 / 背景 / 移入移出设备
 *
 * @param params - 请求参数
 * @returns unknown
 */
export async function updateRoom(params: UpdateRoomParams): Promise<unknown> {
    return miotPost('/homeroom/ctrroom', {
        ...params,
        type: 'set',
        home_owner: getMiotClient().userId,
        app_ver: 11,
    });
}

/**
 * 删除单个房间
 *
 * data：type="delete", id=房间 id, app_ver=11, home_owner=家庭 owner uid
 *
 * @param roomId - 请求参数
 * @returns unknown
 */
export async function deleteRoom(roomId: number): Promise<unknown> {
    return miotPost('/homeroom/ctrroom', {
        type: 'delete',
        id: roomId,
        app_ver: 11,
        home_owner: getMiotClient().userId,
    });
}

/**
 * 批量删除房间
 *
 * data：ids=房间 id 数组, home_owner=家庭 owner uid
 *
 * @param ids - 房间 id 数组
 * @returns unknown
 */
export async function batchDeleteRooms(ids: number[]): Promise<unknown> {
    return miotPost('/homeroom/batchdelroom', { ids, home_owner: getMiotClient().userId });
}

/**
 * 查询家庭下的房间
 * 返回该家庭所有房间 + 每房间 dids
 *
 * data：id=家庭 id
 *
 * @param homeId - 请求参数
 * @returns RoomInfo[]
 */
export async function getRooms(homeId: number): Promise<MiotResult<RoomInfo[]>> {
    return miotPost('/homeroom/getroom', { id: homeId });
}

// ---------------------------------------------------------------------------
// 设备 ↔ 房间
// ---------------------------------------------------------------------------

/**
 * 单设备绑定到房间 / 家庭 id = roomId 或 homeId
 *
 * @returns unknown
 */
export async function bindDeviceToRoom(roomOrHomeId: number, did: string): Promise<unknown> {
    return miotPost('/homeroom/bind_device_to_room', { id: roomOrHomeId, did, home_owner: getMiotClient().userId });
}

/**
 * 批量移动设备到房间 / 家庭
 *
 * @returns unknown
 */
export async function batchMoveDevicesToRoom(roomOrHomeId: number, dids: string[]): Promise<unknown> {
    return miotPost('/homeroom/batch_device_to_room', { id: roomOrHomeId, home_owner: getMiotClient().userId, dids });
}

/**
 * 设备转移给他人
 *
 * @param params - 请求参数
 * @returns unknown
 */
export async function transferDevicesToOthers(params: TransferDevicesParams): Promise<unknown> {
    return miotPost('/homeroom/transfer_devices_to_others', { ...params });
}

// ---------------------------------------------------------------------------
// 成员管理
// ---------------------------------------------------------------------------

/**
 * 成员列表
 *
 * @returns unknown
 */
export async function listMembers(homeId?: number): Promise<unknown> {
    return miotPost('/v2/homeroom/member_list', homeId != null ? { home_id: homeId } : {});
}

/**
 * 邀请成员
 *
 * @param params - 请求参数
 * @returns unknown
 */
export async function inviteMember(params: InviteMemberParams): Promise<unknown> {
    return miotPost('/v2/homeroom/member_invite', {
        share_target: params.share_target,
        home_id: params.home_id,
        owner_uid: getMiotClient().userId,
        permit_level: params.permit_level,
        note: params.note,
    });
}

/**
 * 批量邀请成员
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function inviteMembersBatch(data: unknown): Promise<unknown> {
    return miotPost('/v2/homeroom/member_invite_batch', data);
}

/**
 * 邀请历史 发出 + 收到
 *
 * @returns unknown
 */
export async function inviteHistory(): Promise<unknown> {
    return miotPost('/v2/homeroom/invite_history', { fetch_sended: true, fetch_received: true });
}

/**
 * 移除成员
 *
 * @param params - 请求参数
 * @returns unknown
 */
export async function removeMember(params: RemoveMemberParams): Promise<unknown> {
    return miotPost('/v2/homeroom/member_remove', {
        home_owner: getMiotClient().userId,
        share_target: params.share_target,
        home_id: params.home_id,
        del_member: params.del_member ?? false,
    });
}

/**
 * 响应邀请
 *
 * data：按接口约定传邀请响应字段
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function respondInvite(data: unknown): Promise<unknown> {
    return miotPost('/v2/homeroom/member_response', data);
}

/**
 * 修改成员权限
 *
 * data：按接口约定传权限字段
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function alterMemberPermit(data: unknown): Promise<unknown> {
    return miotPost('/v2/homeroom/alter_member_permit', data);
}

/**
 * 二维码邀请 POST
 * qr 邀请需带 qr_token
 *
 * 端点：/v2/homeroom/qr/member_invite
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function qrMemberInvite(data: unknown): Promise<unknown> {
    return miotPost('/v2/homeroom/qr/member_invite', data);
}

/**
 * 二维码邀请响应 POST ，配 qr 查二维码状态
 *
 * 端点：/v2/homeroom/qr/member_response
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function qrMemberResponse(data: unknown): Promise<unknown> {
    return miotPost('/v2/homeroom/qr/member_response', data);
}

/**
 * 微信邀请 POST
 *
 * 端点：/v2/homeroom/wechat/member_invite
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function wechatMemberInvite(data: unknown): Promise<unknown> {
    return miotPost('/v2/homeroom/wechat/member_invite', data);
}

/**
 * 微信邀请响应 POST
 *
 * 端点：/v2/homeroom/wechat/member_response
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function wechatMemberResponse(data: unknown): Promise<unknown> {
    return miotPost('/v2/homeroom/wechat/member_response', data);
}

/**
 * 全房间背景 POST ，type="generalize"：
 *
 * 端点：/homeroom/ctrhome
 * data：id=家庭 id, allRoomBackground=全房间背景图 URL, app_ver=11, home_owner=owner uid
 *
 * @param homeId - 请求参数
 * @returns unknown
 */
export async function generalizeRoomBackground(homeId: number, allRoomBackground: string): Promise<unknown> {
    return miotPost('/homeroom/ctrhome', {
        id: homeId,
        type: 'generalize',
        allRoomBackground,
        app_ver: 11,
        home_owner: getMiotClient().userId,
    });
}