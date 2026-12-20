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

import type { MiotResult, HomeList, DevRoomPage, RoomInfo, AddHomeParams, CtrHomeParams, CtrResult, AddRoomParams, CtrRoomParams, InviteMemberParams, RemoveMemberParams, TransferDevicesParams } from '../types';
import { miotPost, miotPostPage } from '../request';
import { getMiotClient } from '../core';

// ---------------------------------------------------------------------------
// 家庭列表
// ---------------------------------------------------------------------------

/**
 * 家庭列表，新版优先，失败回退老版
 *
 * 端点：`/v2/homeroom/gethome_merged`
 * 异常捕获时自动降级到老接口 `/homeroom/gethome`（老接口无分页，一次性返回全部）
 *
 * @param {Object} [params] - 业务参数
 * - {boolean} [params.fetch_cariot=true] - 是否拉取车机数据（默认 true）
 * - {boolean} [params.fetch_share=true] - 是否拉取共享家庭（默认 true）
 * - {boolean} [params.fetch_share_dev=true] - 是否拉取共享家庭设备（默认 true）
 * - {boolean} [params.fg=false] - foreground 前台标记（默认 false）
 * - {number} [params.limit=300] - 返回设备总数上限（默认 300）
 * - {number} [params.plat_form=0] - 平台标识，0=手机/Android（默认 0）
 * - {number} [params.app_ver=12] - 协议版本（默认 12）
 * @param {Object} [options] - 控制选项
 * - {boolean} [options.all=true] - 是否返回所有设备（默认 true）
 * - {boolean} [options.cache=true] - 是否启用缓存（默认 true）
 * @returns `Promise<MiotResult<HomeList>>`
 */
export async function getHome(params: { limit?: number } & Record<string, unknown> = {}, options: { all?: boolean; cache?: boolean } & Record<string, unknown> = {}): Promise<MiotResult<HomeList>> {
    try {
        const { all = true } = options ?? {};
        const home = await miotPost<HomeList>('/v2/homeroom/gethome_merged', {
            fetch_cariot: true,
            fetch_share: true,
            fetch_share_dev: true,
            fg: false,
            limit: 300,
            plat_form: 0,
            app_ver: 12,
            ...params,
        }, { cache: true, ...options });

        // has_more=true 时通过 get_dev_room_page 翻页拉取剩余房间 / 设备，合并进对应 home
        // （getDevRoomPage 已按 home id 去重，这里直接合并）
        if (home.result?.has_more && all) {
            const page = await getDevRoomPage({ start_id: home.result.max_id });
            console.log(page)
            for (const entry of page.result?.info ?? []) {
                const target = home.result!.homelist.find(h => String(h.id) === String(entry.id));
                if (!target) continue;
                // 合并根级 dids
                if (entry.dids?.length) target.dids = [...new Set([...target.dids, ...entry.dids])];
                // 合并 rooms（按 id 去重，dids 取并集）
                for (const room of entry.roomlist) {
                    const existing = target.roomlist.find(r => String(r.id) === String(room.id));
                    if (existing) {
                        existing.dids = [...new Set([...existing.dids, ...room.dids])];
                    } else {
                        target.roomlist.push({
                            background: '',
                            bssid: '',
                            create_time: 0,
                            dids: room.dids,
                            icon: '',
                            id: String(room.id),
                            name: '',
                            parentid: target.id,
                            shareflag: 0,
                        });
                    }
                }
            }
            home.result.has_more = false;
        }
        return home;
    } catch (e) {
        return await miotPost('/homeroom/gethome', {}, { cache: true, ...options });
    }
}

/**
 * 家庭设备翻页
 *
 * 端点：`/v2/homeroom/get_dev_room_page`
 * 可配合【家庭列表】接口返回的max_id获取
 *
 * @param {Object} [params] - 业务参数
 * - {string} [params.start_id] - 开始设备列表 ID（空从零开始）
 * - {number} [params.limit=300] - 返回设备总数上限（默认 300）
 * @param {Object} [options] - 控制选项
 * - {boolean} [options.all=true] - 是否返回所有设备（默认 true）
 * - {boolean} [options.cache=true] - 是否启用缓存（默认 true）
 * @returns `Promise<MiotResult<DevRoomPage>>`
 */
export async function getDevRoomPage(params: { start_id?: string | number, limit?: number } & Record<string, unknown> = {}, options: { cache?: boolean } & Record<string, unknown> = {}): Promise<MiotResult<DevRoomPage>> {
    const page = await miotPostPage<DevRoomPage>('/v2/homeroom/get_dev_room_page', {
        start_id: '',
        limit: 300,
        ...params,
    }, { all: true, cache: true, itemsKey: 'info', ...options });
    // info 是数组，同一 home id 可能出现多条（分页拆分），按 id 聚合：
    // 根级 dids 并集；roomlist 内同一房间 id 的 dids 也并集去重
    if (page.result?.info) {
        const merged = new Map<number, DevRoomPage['info'][number]>();
        for (const entry of page.result.info) {
            const cur = merged.get(entry.id) ?? { id: entry.id, dids: [], roomlist: [] };
            if (entry.dids) cur.dids = [...(cur.dids ?? []), ...entry.dids];
            for (const room of entry.roomlist) {
                const existing = cur.roomlist.find(r => String(r.id) === String(room.id));
                if (existing) {
                    existing.dids = [...existing.dids, ...room.dids];
                } else {
                    cur.roomlist.push(room);
                }
            }
            merged.set(entry.id, cur);
        }
        page.result.info = [...merged.values()];
    }
    return page;
}

// ---------------------------------------------------------------------------
// 家庭 CRUD
// ---------------------------------------------------------------------------

/**
 * 创建家庭
 *
 * 端点：`/homeroom/addhome`
 *
 * @returns `Promise<MiotResult<number>>` - 家庭 ID
 */
export async function addHome(params: AddHomeParams): Promise<MiotResult<number>> {
    return miotPost('/homeroom/addhome', {
        bssid: "",
        background: "sky_daylight",
        icon: "",
        city_id: "0",
        address: "",
        latitude: 0,
        longitude: 0,
        ...params
    });
}

/**
 * 编辑删除家庭，改名 / 图标 / 智能场景背景 / 坐标等
 *
 * 端点：`/homeroom/ctrhome`
 * 通过type参数区分不同操作类型
 *
 * @returns `Promise<MiotResult<CtrResult>>`
 */
export async function ctrHome(params: CtrHomeParams): Promise<MiotResult<CtrResult>> {
    return miotPost('/homeroom/ctrhome', {
        type: 'set',
        home_owner: getMiotClient().userId,
        city_id: "0",
        address: "",
        latitude: 0,
        longitude: 0,
        app_ver: 11,
        ...params,
    });
}

// ---------------------------------------------------------------------------
// 房间 CRUD
// ---------------------------------------------------------------------------

/**
 * 创建房间
 *
 * 端点：`/homeroom/addroom`
 * data：type("addroom") / name / home_owner / parent_id（顶层房间填 homeId）、
 *   background（房间背景图）、did?（初始放入房间的设备 did 数组）
 *
 * @param {Object} params - 请求参数
 * - {string} params.name - 房间名
 * - {number | string} params.parent_id - 所属家庭 ID
 * - {string} [params.home_owner] - 家庭所有者 ID（默认登录 ID）
 * - {sky_daylight|sky_sunset|plant_green|shadow_yellow|shadow_coffee} [params.background] - 房间背景图
 * - {string[]} [params.did] - 初始放入房间的设备 did
 * @returns `Promise<MiotResult<number>>` - 房间 ID
 */
export async function addRoom(params: AddRoomParams): Promise<unknown> {
    return miotPost('/homeroom/addroom', {
        type: 'addroom',
        home_owner: getMiotClient().userId,
        background: 'sky_daylight',
        ...params,
    });
}


/**
 * 编辑删除房间，改名 / 图标 / 智能场景背景 / 坐标等
 *
 * 端点：`/homeroom/ctrroom`
 * 通过type参数区分不同操作类型
 *
 * @param {Object} params - 请求参数
 * - {number} params.id - 房间 ID = home.id
 * - {set|delete} [params.type=set] - 操作类型（set:编辑房间,delete:删除房间。默认set编辑）
 * - {string} [params.home_owner] - 房间所有者 ID（默认登录 ID）
 * - {string} [params.name] - 新房间名
 * - {sky_daylight|sky_sunset|plant_green|shadow_yellow|shadow_coffee} [params.background=sky_daylight] - 房间背景图（type=generalize时传入）
 * - {number} [params.app_ver=11] - 协议版本（默认 11）
 * @returns `Promise<MiotResult<CtrResult>>`
 */
export async function ctrRoom(params: CtrRoomParams): Promise<MiotResult<CtrResult>> {
    return miotPost('/homeroom/ctrroom', {
        type: 'set',
        id: 'set',
        home_owner: getMiotClient().userId,
        app_ver: 11,
        ...params,
    });
}

/**
 * 解散家庭（退出家庭）
 *
 * 端点：`/family/quit`
 *
 * @param homeId - 家庭 id（home.id）
 * @returns unknown
 */
export async function quitHome(homeId: string | number): Promise<unknown> {
    return miotPost('/family/quit', { family_id: homeId });
}

// ---------------------------------------------------------------------------
// 房间 CRUD
// ---------------------------------------------------------------------------


/**
 * 编辑房间 改名 / 图标 / 背景 / 移入移出设备
 *
 * 端点：`/homeroom/ctrroom`，type="set"
 * data：type("set") / home_owner / app_ver(11) / id（房间 id = room.id）、
 *   name? / icon? / background?、add?（移入的设备 did 数组）、delete?（移出的设备 did 数组）
 *
 * @param params - 请求参数
 * - {number} params.id - 房间 id = room.id
 * - {string} [params.name] - 房间名
 * - {string} [params.icon] - 房间图标
 * - {string} [params.background] - 房间背景
 * - {string[]} [params.add] - 移入的设备 did
 * - {string[]} [params.delete] - 移出的设备 did
 * @returns `Promise<MiotResult<RoomUpdateResult>>`
 */
export async function updateRoom(params: UpdateRoomParams): Promise<MiotResult<unknown>> {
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
 * 端点：`/homeroom/ctrroom`，type="delete"
 * data：type("delete") / id（要删的房间 id）、app_ver(11)、home_owner（家庭 owner uid）
 *
 * @param roomId - 房间 id（room.id）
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
 * 端点：`/homeroom/batchdelroom`
 * data：ids（要删的房间 id 列表）、home_owner（家庭 owner uid）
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
 * 端点：`/homeroom/getroom`
 * data：id（家庭 id）
 *
 * @param homeId - 家庭 id（home.id）
 * @returns `Promise<MiotResult<RoomInfo[]>>`
 */
export async function getRooms(homeId: number): Promise<MiotResult<RoomInfo[]>> {
    return miotPost('/homeroom/getroom', { id: homeId });
}

// ---------------------------------------------------------------------------
// 设备 ↔ 房间
// ---------------------------------------------------------------------------

/**
 * 单设备绑定到房间 / 家庭
 *
 * 端点：`/homeroom/bind_device_to_room`
 * data：id（目标房间 id = room.id）、did（设备 did）、home_owner（家庭 owner uid）
 *
 * @param roomOrHomeId - 目标房间 / 家庭 id
 * @param did - 设备 did
 * @returns unknown
 */
export async function bindDeviceToRoom(roomOrHomeId: number, did: string): Promise<unknown> {
    return miotPost('/homeroom/bind_device_to_room', { id: roomOrHomeId, did, home_owner: getMiotClient().userId });
}

/**
 * 批量移动设备到房间 / 家庭
 *
 * 端点：`/homeroom/batch_device_to_room`
 * data：id（目标房间 id）、home_owner（家庭 owner uid）、dids（要移动的设备 did 数组）
 *
 * @param roomOrHomeId - 目标房间 / 家庭 id
 * @param dids - 要移动的设备 did 列表
 * @returns unknown
 */
export async function batchMoveDevicesToRoom(roomOrHomeId: number, dids: string[]): Promise<unknown> {
    return miotPost('/homeroom/batch_device_to_room', { id: roomOrHomeId, home_owner: getMiotClient().userId, dids });
}

/**
 * 设备转移给他人
 *
 * 端点：`/homeroom/transfer_devices_to_others`
 * data：from_owner（你的 userId）、from_home_id（源家庭 id）、
 *   to_owner（接收方 userId）、to_home_id（接收家庭 id）、to_room_id（接收房间 id）、
 *   dids（要转移的设备 did 数组）
 *
 * @param params - 请求参数
 * - {string|number} params.from_owner - 你的 userId
 * - {number} params.from_home_id - 源家庭 id
 * - {string|number} params.to_owner - 接收方 userId
 * - {number} params.to_home_id - 接收家庭 id
 * - {number} params.to_room_id - 接收房间 id
 * - {string[]} params.dids - 要转移的设备 did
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
 * 端点：`/v2/homeroom/member_list`
 * data：home_id（家庭 id）、home_owner（家庭 owner uid）
 * 返回家庭成员列表（userId / 昵称 / 头像 / 权限）
 *
 * @param homeId - 家庭 id（home.id）
 * @returns unknown
 */
export async function listMembers(homeId?: number): Promise<unknown> {
    return miotPost('/v2/homeroom/member_list', homeId != null ? { home_id: homeId, home_owner: getMiotClient().userId } : {});
}

/**
 * 邀请成员
 *
 * 端点：`/v2/homeroom/member_invite`
 * data：share_target（受邀人 userId）、home_id（家庭 id）、
 *   owner_uid（家庭 owner uid）、permit_level（权限：16=主成员/读写，9=受限）、note（邀请备注）
 *
 * @param params - 请求参数
 * - {string|number} params.share_target - 受邀人 userId
 * - {number} params.home_id - 家庭 id
 * - {number} params.permit_level - 权限等级（16=主成员，9=受限）
 * - {string} [params.note] - 邀请备注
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
 * 端点：`/v2/homeroom/member_invite_batch`
 * data：home_id（家庭 id）、owner_uid（家庭 owner uid）、
 *   share_target（受邀人 userId 数组）、permit_level（权限等级）、note
 *
 * @param data - 请求参数（home_id / owner_uid / share_target[] / permit_level / note）
 * @returns unknown
 */
export async function inviteMembersBatch(data: unknown): Promise<unknown> {
    return miotPost('/v2/homeroom/member_invite_batch', data);
}

/**
 * 邀请历史 发出 + 收到
 *
 * 端点：`/v2/homeroom/invite_history`
 * data：fetch_sended(true, 我发出的邀请)、fetch_received(true, 我收到的邀请)
 *
 * @returns unknown
 */
export async function inviteHistory(): Promise<unknown> {
    return miotPost('/v2/homeroom/invite_history', { fetch_sended: true, fetch_received: true });
}

/**
 * 移除成员
 *
 * 端点：`/v2/homeroom/member_remove`
 * data：home_owner（家庭 owner uid）、home_id（家庭 id）、
 *   share_target（移除的成员 userId 数组）、del_member（true=移除成员 / false=踢出成员但保留邀请）
 *
 * @param params - 请求参数
 * - {(string|number)[]} params.share_target - 移除的成员 userId 数组
 * - {number} params.home_id - 家庭 id
 * - {boolean} [params.del_member] - true=移除成员；false=踢出但保留邀请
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
 * 响应邀请（接受 / 拒绝）
 *
 * 端点：`/v2/homeroom/member_response`
 * data：按接口约定传邀请响应字段（share_target / home_id / owner_uid / permit_level / note）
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
 * 端点：`/v2/homeroom/alter_member_permit`
 * data：share_target（改权限的成员 userId）、home_id（家庭 id）、
 *   owner_uid（家庭 owner uid）、permit_level（新权限等级）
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
 * 端点：`/v2/homeroom/qr/member_invite`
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
 * 端点：`/v2/homeroom/qr/member_response`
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
 * 端点：`/v2/homeroom/wechat/member_invite`
 * data 同 member_invite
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
 * 端点：`/v2/homeroom/wechat/member_response`
 * data 同 member_response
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