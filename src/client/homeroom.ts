/**
 * Mi Home 家庭 / 房间 / 成员（homeroom）。
 *
 * 端点（POST path 模式，经 request.ts 的 RC4 加密协议）：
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

// ---------------------------------------------------------------------------
// 辅助
// ---------------------------------------------------------------------------

// 当前登录账号的 userId（米家 owner_uid / home_owner）
function ownerUid(): string {
    const uid = getMiotClient().credential.userId;
    if (!uid) throw new Error('Not logged in');
    return uid;
}

// 统一 POST，解包 result 并检查业务码
async function postHome<T = unknown>(path: string, data: unknown): Promise<T> {
    const json = await miotPost<T>(path, data);
    return json.result as T;
}

// ---------------------------------------------------------------------------
// 家庭列表
// ---------------------------------------------------------------------------

// 家庭列表（新版 /v2/homeroom/gethome_merged 优先，失败回退老版 /homeroom/gethome）
export async function getHome(params: { limit?: number } & Record<string, unknown> = { limit: 300 }, options: { cache?: boolean } & Record<string, unknown> = { cache: true}): Promise<MiotResult<HomeList>> {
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
        // 回退老接口（无分页，一次返回全部）
        return await miotPost('/homeroom/gethome', {}, { cache: true, ...options });
    }
}

// 家庭列表翻页（has_more=true 时用上页 max_id 作 start_id）
export async function getHomePage(params: { start_id?: number, limit?: number } & Record<string, unknown> = { limit: 300 }, options: { cache?: boolean } & Record<string, unknown> = { cache: true }): Promise<MiotResult<HomeList>> {
    return miotPost('/v2/homeroom/get_dev_room_page', { limit: 300, ...params }, { cache: true, ...options });
}

// ---------------------------------------------------------------------------
// 家庭 CRUD
// ---------------------------------------------------------------------------

// 创建家庭
export async function addHome(params: AddHomeParams): Promise<unknown> {
    return postHome('/homeroom/addhome', { ...params });
}

// 编辑家庭（改名 / 背景 / 坐标等）
export async function updateHome(params: UpdateHomeParams): Promise<unknown> {
    return postHome('/homeroom/ctrhome', {
        ...params,
        type: 'set',
        home_owner: ownerUid(),
        app_ver: 11,
    });
}

// ---------------------------------------------------------------------------
// 房间 CRUD
// ---------------------------------------------------------------------------

// 新增房间
export async function addRoom(params: AddRoomParams): Promise<unknown> {
    return postHome('/homeroom/addroom', {
        type: 'addroom',
        name: params.name,
        home_owner: ownerUid(),
        parent_id: params.homeId,
        background: params.background,
        did: params.dids,
    });
}

// 编辑房间（改名 / 图标 / 背景 / 移入移出设备）
export async function updateRoom(params: UpdateRoomParams): Promise<unknown> {
    return postHome('/homeroom/ctrroom', {
        ...params,
        type: 'set',
        home_owner: ownerUid(),
        app_ver: 11,
    });
}

/** 删除单个房间（data: type="delete", id=房间 id, app_ver=11, home_owner=家庭 owner uid） */
export async function deleteRoom(roomId: number): Promise<unknown> {
    return postHome('/homeroom/ctrroom', {
        type: 'delete',
        id: roomId,
        app_ver: 11,
        home_owner: ownerUid(),
    });
}

/** 批量删除房间（data: ids=房间 id 数组, home_owner=家庭 owner uid） */
export async function batchDeleteRooms(ids: number[]): Promise<unknown> {
    return postHome('/homeroom/batchdelroom', { ids, home_owner: ownerUid() });
}

/** 查询家庭下的房间（data: id=家庭 id；返回该家庭所有房间 + 每房间 dids） */
export async function getRooms(homeId: number): Promise<RoomInfo[]> {
    return postHome<RoomInfo[]>('/homeroom/getroom', { id: homeId });
}

// ---------------------------------------------------------------------------
// 设备 ↔ 房间
// ---------------------------------------------------------------------------

// 单设备绑定到房间 / 家庭（id = roomId 或 homeId）
export async function bindDeviceToRoom(roomOrHomeId: number, did: string): Promise<unknown> {
    return postHome('/homeroom/bind_device_to_room', { id: roomOrHomeId, did, home_owner: ownerUid() });
}

// 批量移动设备到房间 / 家庭
export async function batchMoveDevicesToRoom(roomOrHomeId: number, dids: string[]): Promise<unknown> {
    return postHome('/homeroom/batch_device_to_room', { id: roomOrHomeId, home_owner: ownerUid(), dids });
}

// 设备转移给他人
export async function transferDevicesToOthers(params: TransferDevicesParams): Promise<unknown> {
    return postHome('/homeroom/transfer_devices_to_others', { ...params });
}

// ---------------------------------------------------------------------------
// 成员管理
// ---------------------------------------------------------------------------

// 成员列表
export async function listMembers(homeId?: number): Promise<unknown> {
    return postHome('/v2/homeroom/member_list', homeId != null ? { home_id: homeId } : {});
}

// 邀请成员
export async function inviteMember(params: InviteMemberParams): Promise<unknown> {
    return postHome('/v2/homeroom/member_invite', {
        share_target: params.share_target,
        home_id: params.home_id,
        owner_uid: ownerUid(),
        permit_level: params.permit_level,
        note: params.note,
    });
}

// 批量邀请成员
export async function inviteMembersBatch(data: unknown): Promise<unknown> {
    return postHome('/v2/homeroom/member_invite_batch', data);
}

// 邀请历史（发出 + 收到）
export async function inviteHistory(): Promise<unknown> {
    return postHome('/v2/homeroom/invite_history', { fetch_sended: true, fetch_received: true });
}

// 移除成员
export async function removeMember(params: RemoveMemberParams): Promise<unknown> {
    return postHome('/v2/homeroom/member_remove', {
        home_owner: ownerUid(),
        share_target: params.share_target,
        home_id: params.home_id,
        del_member: params.del_member ?? false,
    });
}

// 响应邀请（data 按接口约定传邀请响应字段）
export async function respondInvite(data: unknown): Promise<unknown> {
    return postHome('/v2/homeroom/member_response', data);
}

// 修改成员权限（data 按接口约定传权限字段）
export async function alterMemberPermit(data: unknown): Promise<unknown> {
    return postHome('/v2/homeroom/alter_member_permit', data);
}

// 二维码邀请（POST /v2/homeroom/qr/member_invite；qr 邀请需带 qr_token/qr_code）
export async function qrMemberInvite(data: unknown): Promise<unknown> {
    return postHome('/v2/homeroom/qr/member_invite', data);
}

// 二维码邀请响应（POST /v2/homeroom/qr/member_response，配 qr/state 查二维码状态）
export async function qrMemberResponse(data: unknown): Promise<unknown> {
    return postHome('/v2/homeroom/qr/member_response', data);
}

// 微信邀请（POST /v2/homeroom/wechat/member_invite）
export async function wechatMemberInvite(data: unknown): Promise<unknown> {
    return postHome('/v2/homeroom/wechat/member_invite', data);
}

// 微信邀请响应（POST /v2/homeroom/wechat/member_response）
export async function wechatMemberResponse(data: unknown): Promise<unknown> {
    return postHome('/v2/homeroom/wechat/member_response', data);
}

/** 全房间背景（POST /homeroom/ctrhome，type="generalize"：data: id=家庭 id, allRoomBackground=全房间背景图 URL, app_ver=11, home_owner=owner uid） */
export async function generalizeRoomBackground(homeId: number, allRoomBackground: string): Promise<unknown> {
    return postHome('/homeroom/ctrhome', {
        id: homeId,
        type: 'generalize',
        allRoomBackground,
        app_ver: 11,
        home_owner: ownerUid(),
    });
}