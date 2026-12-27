/**
 * 家庭 / 房间 / 成员
 *
 * 端点列表
 *   /v2/homeroom/gethome_merged           → 家庭列表（含分页游标）
 *   /homeroom/gethome                     → 家庭列表（老接口降级，无分页）
 *   /v2/homeroom/get_dev_room_page        → 家庭列表翻页
 *   /homeroom/addhome / ctrhome           → 家庭增改
 *   /homeroom/addroom / ctrroom           → 房间增改
 *   /homeroom/batchdelroom / getroom      → 房间批量删除 / 房间查询
 *   /homeroom/bind_device_to_room         → 设备绑定到家庭 / 房间
 *   /homeroom/batch_device_to_room        → 设备批量移动
 *   /homeroom/transfer_devices_to_others  → 设备转移给他人
 *   /v2/homeroom/member_*                 → 成员管理（含 qr / wechat 子路径）
 */

import type { MiotResult, HomeList, DevRoomPage, RoomInfo, AddHomeParams, CtrHomeParams, CtrResult, AddRoomParams, CtrRoomParams, TransferDevicesParams, TransferResult, MemberListResult, InviteHistoryResult, QrStateResult, InviteResult } from '../types';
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
 * @param {object} [params] - 业务参数
 * - {boolean} [params.fetch_cariot=true] - 是否拉取车机数据（默认 true）
 * - {boolean} [params.fetch_share=true] - 是否拉取共享家庭（默认 true）
 * - {boolean} [params.fetch_share_dev=true] - 是否拉取共享家庭设备（默认 true）
 * - {boolean} [params.fg=false] - foreground 前台标记（默认 false）
 * - {number} [params.limit=300] - 单次返回设备总数上限（默认 300）
 * - {number} [params.plat_form=0] - 平台标识，0=手机/Android（默认 0）
 * - {number} [params.app_ver=12] - 协议版本（默认 12）
 * @param {object} [options] - 控制选项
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
 * 可配合【家庭列表】接口返回的 max_id 获取
 *
 * @param {object} [params] - 业务参数
 * - {string} [params.start_id] - 开始设备列表 ID（空从零开始）
 * - {number} [params.limit=300] - 单次返回设备总数上限（默认 300）
 * @param {object} [options] - 控制选项
 * - {boolean} [options.all=true] - 是否返回所有设备（默认 true）
 * - {boolean} [options.cache=true] - 是否启用缓存（默认 true）
 * @returns `Promise<MiotResult<DevRoomPage>>`
 */
export async function getDevRoomPage(params: { start_id?: number | string, limit?: number } & Record<string, unknown> = {}, options: { cache?: boolean } & Record<string, unknown> = {}): Promise<MiotResult<DevRoomPage>> {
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
export async function addhome(params: AddHomeParams): Promise<MiotResult<number>> {
    return miotPost('/homeroom/addhome', {
        bssid: "",
        background: "sky_daylight",
        icon: "sky_daylight",
        city_id: "0",
        address: "",
        latitude: 0,
        longitude: 0,
        ...params
    });
}

/**
 * 控制家庭（编辑 / 删除），改名 / 图标 / 智能场景背景 / 坐标等
 *
 * 端点：`/homeroom/ctrhome`
 * 通过type参数区分不同操作类型
 *
 * @returns `Promise<MiotResult<CtrResult>>`
 */
export async function ctrhome(params: CtrHomeParams): Promise<MiotResult<CtrResult>> {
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
 *
 * @returns `Promise<MiotResult<number>>` - 房间 ID
 */
export async function addroom(params: AddRoomParams): Promise<MiotResult<number>> {
    return miotPost('/homeroom/addroom', {
        type: 'addroom',
        home_owner: getMiotClient().userId,
        background: 'sky_daylight',
        ...params,
    });
}

/**
 * 获取房间
 *
 * 端点：`/homeroom/getroom`
 * 返回账号下所有房间 + 每房间设备 DID 数组
 *
 * @param {object} [params] - 业务参数
 * - {boolean} [params.getVirtualModel=true] - 是否返回虚拟设备/场景模型
 * - {boolean} [params.getHuamiDevices=true] - 是否含华米穿戴设备
 * @param {object} [options] - 控制选项
 * - {boolean} [options.cache=true] - 是否启用缓存（默认 true）
 * @returns `Promise<MiotResult<RoomInfo[]>>`
 */
export async function getroom(params: { getVirtualModel?: boolean, getHuamiDevices?: boolean } = {}, options: { cache?: boolean } & Record<string, unknown> = {}): Promise<MiotResult<RoomInfo[]>> {
    return miotPost<RoomInfo[]>('/homeroom/getroom', {
        getVirtualModel: true,
        getHuamiDevices: true,
        ...params
    }, { cache: true, ...options });
}

/**
 * 控制房间（编辑 / 删除）
 *
 * 端点：`/homeroom/ctrroom`
 * 通过 TYPE 参数区分不同操作类型
 * 传入 ADD 可以设置设置所在房间
 *
 * @returns `Promise<MiotResult<CtrResult>>`
 */
export async function ctrroom(params: CtrRoomParams): Promise<MiotResult<CtrResult>> {
    return miotPost('/homeroom/ctrroom', {
        type: 'set',
        home_owner: getMiotClient().userId,
        app_ver: 11,
        ...params,
    });
}

/**
 * 批量删除房间
 *
 * 端点：`/homeroom/batchdelroom`
 *
 * @param {object} params - 业务参数
 * - {number[]} params.ids - 要删除的房间 ID 数组
 * - {number} [params.home_owner] - 家庭所属会员 ID
 * @returns `Promise<MiotResult<CtrResult>>`
 */
export async function batchdelroom(params: { ids: number[], home_owner?: number }): Promise<MiotResult<CtrResult>> {
    return miotPost('/homeroom/batchdelroom', {
        home_owner: getMiotClient().userId,
        ...params
    });
}

// ---------------------------------------------------------------------------
// 设备 ↔ 房间
// ---------------------------------------------------------------------------

/**
 * 单设备绑定到家庭 / 房间
 *
 * 端点：`/homeroom/bind_device_to_room`
 *
 * @param {object} params - 业务参数
 * - {number} params.id - 目标家庭 / 房间 ID
 * - {string} params.did - 设备 DID
 * - {number} [params.home_owner] - 家庭房间所属会员 ID
 * @returns `Promise<MiotResult<string>>`（成功时为 空串）
 */
export async function bindDeviceToRoom(params: { id: number, did: string, home_owner?: number }): Promise<MiotResult<string>> {
    return miotPost('/homeroom/bind_device_to_room', {
        home_owner: getMiotClient().userId,
        ...params
    });
}

/**
 * 批量移动设备到家庭 / 房间
 *
 * 端点：`/homeroom/batch_device_to_room`
 *
 * @param {object} params - 业务参数
 * - {number} params.id - 目标家庭 / 房间 ID
 * - {string[]} params.dids - 设备 DID 数组
 * - {number} [params.home_owner] - 家庭房间所属会员 ID
 * @returns `Promise<MiotResult<string>>`（成功时为 "ok"）
 */

export async function batchDevicesToRoom(params: { id: number, dids: string[], home_owner?: number }): Promise<MiotResult<string>> {
    return miotPost('/homeroom/batch_device_to_room', {
        home_owner: getMiotClient().userId,
        ...params
    });
}

/**
 * 设备转移给他人
 *
 * 端点：`/homeroom/transfer_devices_to_others`
 *
 * @returns `Promise<MiotResult<TransferResult>>`
 */
export async function transferDevicesToOthers(params: TransferDevicesParams): Promise<MiotResult<TransferResult>> {
    return miotPost('/homeroom/transfer_devices_to_others', params);
}

// ---------------------------------------------------------------------------
// 成员管理
// ---------------------------------------------------------------------------

/**
 * 成员列表
 *
 * 端点：`/v2/homeroom/member_list`
 * 返回家庭成员列表（userId / 昵称 / 头像 / 权限）
 *
 * @param {object} params - 业务参数
 * - {number} [params.home_id] - 家庭 ID
 * - {number} [params.home_owner] - 家庭所属会员 ID
 * @returns `Promise<MiotResult<MemberListResult>>`
 */
export async function memberList(params: { home_id?: number, home_owner?: number } = {}, options: { cache?: boolean } & Record<string, unknown> = {}): Promise<MiotResult<MemberListResult>> {
    return miotPost('/v2/homeroom/member_list', {
        home_owner: getMiotClient().userId,
        ...params
    }, { cache: true, ...options });
}

/**
 * 修改成员权限
 *
 * 端点：`/v2/homeroom/alter_member_permit`
 *
 * @param {object} params - 业务参数
 * - {number} params.home_id - 家庭 ID
 * - {number} params.member_uid - 改权限的成员 ID
 * - {number} [params.home_owner] - 家庭拥有者 ID
 * - {number} [params.permit_level=2] - 目标权限 （2=成员 | 9=管理员）
 * @returns `Promise<MiotResult<boolean>>` - （成功时为 true）
 */
export async function alterMemberPermit(params: { home_id: number, member_uid: number, home_owner?: number, permit_level?: number }): Promise<MiotResult<boolean>> {
    return miotPost('/v2/homeroom/alter_member_permit', {
        home_owner: getMiotClient().userId,
        permit_level: 2,
        ...params
    });
}

/**
 * 移除成员
 *
 * 端点：`/v2/homeroom/member_remove`
 *
 * @param {object} params - 业务参数
 * - {number} params.home_id - 家庭 ID
 * - {number[]} params.share_target - 移除成员 ID 数组
 * - {number} [params.home_owner] - 家庭拥有者 ID
 * - {boolean} [params.del_member=true] - 目标权限 （true=移除成员 | false=踢出成员但保留邀请）
 * @returns `Promise<MiotResult<object>>` - （成功时为 {}）
 */
export async function memberRemove(params: { home_id: number, share_target: number[], home_owner?: number, del_member?: boolean }): Promise<MiotResult<object>> {
    return miotPost('/v2/homeroom/member_remove', {
        home_owner: getMiotClient().userId,
        del_member: true,
        ...params
    });
}

/**
 * 邀请成员
 *
 * 端点：`/v2/homeroom/member_invite`
 *
 * @param {object} params - 业务参数
 * - {number} params.share_target - 受邀用户 ID
 * - {number} params.home_id - 家庭 ID
 * - {number} [params.owner_uid] - 家庭拥有者 ID
 * - {number} [params.permit_level=2] - 权限（2=成员 | 9=管理员）
 * - {string} [params.note=""] - 邀请备注
 * @returns `Promise<MiotResult<object>>` - {}
 */
export async function memberInvite(params: { share_target: number, home_id: number, owner_uid?: number, permit_level?: number, note?: string }): Promise<MiotResult<object>> {
    return miotPost('/v2/homeroom/member_invite', {
        owner_uid: getMiotClient().userId,
        permit_level: 2,
        note: "",
        ...params
    });
}

/**
 * 批量邀请成员
 *
 * 端点：`/v2/homeroom/member_invite_batch`
 *
 * @param {object} params - 业务参数
 * - {number[]} params.share_target - 受邀用户 ID 数组
 * - {number} params.home_id - 家庭 ID
 * - {number} [params.owner_uid] - 家庭拥有者 ID
 * - {number} [params.permit_level=2] - 权限（2=成员 | 9=管理员）
 * - {string} [params.note=""] - 邀请备注
 * @returns `Promise<MiotResult<object>>` - {}
 */
export async function MemberInviteBatch(params: { share_target: number[], home_id: number, owner_uid?: number, permit_level?: number, note?: string }): Promise<MiotResult<object>> {
    return miotPost('/v2/homeroom/member_invite_batch', {
        owner_uid: getMiotClient().userId,
        permit_level: 2,
        note: "",
        ...params
    });
}

/**
 * 邀请历史（发出 / 收到）
 *
 * 端点：`/v2/homeroom/invite_history`
 *
 * @param {object} params - 业务参数
 * - {boolean} [params.fetch_sended=true] - 我发出的邀请
 * - {boolean} [params.fetch_received=true] - 我收到的邀请
 * @returns `Promise<MiotResult<InviteHistoryResult>>`
 */
export async function inviteHistory(params: { fetch_sended?: boolean, fetch_received?: boolean }, options: { cache?: boolean } & Record<string, unknown> = {}): Promise<MiotResult<InviteHistoryResult>> {
    return miotPost('/v2/homeroom/invite_history', {
        fetch_sended: true,
        fetch_received: true,
        ...params
    }, { cache: true, ...options });
}

/**
 * 邀请响应（接受 / 拒绝）
 *
 * 端点：`/v2/homeroom/member_response`
 *
 * @param {object} params - 业务参数
 * - {number} params.home_owner - 邀请人 ID
 * - {number} params.home_id - 家庭 ID
 * - {number} [params.status=1] - 状态（1=接受 | 2=拒绝）
 * @returns `Promise<MiotResult<object>>` - {}
 */
export async function memberResponse(params: { home_owner: number, home_id: number, status?:  number }): Promise<MiotResult<object>> {
    return miotPost('/v2/homeroom/member_response', {
        status: 1,
        ...params
    });
}

/**
 * 二维码邀请
 *
 * 端点：`/v2/homeroom/qr/member_invite`
 * 返回的share_key,可拼接二维码地址：https://home.mi.com/views/home_share/index.html?shareKey={shareKey}  米家扫码加入。或使用接口 memberResponse 接口加入
 * 二维码10分钟内有效;分享只能被接受1次;请确保双方"米家-设置-地区"一直（也就是账号区域一直）
 *
 * @param {object} params - 业务参数
 * - {number} params.home_id - 家庭 ID
 * - {number} [params.owner_id] - 邀请人 ID
 * - {number} [params.permit_level=2] - 权限 （2=成员 | 9=管理员）
 * - {string} [params.note] - 备注
 * @returns `Promise<MiotResult<{share_key:string}>>`
 * - {string} share_key - 二维码 KEY（供后续响应使用）
 */
export async function qrMemberInvite(params: { home_id: number, owner_id?: number, permit_level?: number, note?: string }): Promise<MiotResult<{share_key:string}>> {
    return miotPost('/v2/homeroom/qr/member_invite', {
        owner_id: getMiotClient().userId,
        permit_level: 2,
        note: "",
        ...params
    });
}

/**
 * 二维码状态
 *
 * 端点：`/v2/homeroom/qr/state`
 * 二维码10分钟内有效;分享只能被接受1次;请确保双方"米家-设置-地区"一直（也就是账号区域一直）
 *
 * @param {object} params - 业务参数
 * - {number} params.share_key - 二维码 KEY
 * @returns `Promise<MiotResult<QrStateResult>>`
 */
export async function qrState(params: { share_key: string }): Promise<MiotResult<QrStateResult>> {
    return miotPost('/v2/homeroom/qr/state', {
        owner_id: getMiotClient().userId,
        permit_level: 2,
        note: "",
        ...params
    });
}

/**
 * 二维码邀请响应
 *
 * 端点：`/v2/homeroom/qr/member_response`
 *
 * @param {object} params - 业务参数
 * - {number} params.share_key - 二维码 KEY
 * @returns `Promise<MiotResult<InviteResult>>`
 */
export async function qrMemberResponse(params: { share_key: string }): Promise<MiotResult<InviteResult>> {
    return miotPost('/v2/homeroom/qr/member_response', params);
}

/**
 * 微信邀请
 *
 * 端点：`/v2/homeroom/wechat/member_invite`
 * data 同 member_invite
 *
 * @param {object} params - 业务参数
 * - {number} params.home_id - 家庭 ID
 * - {number} [params.owner_uid] - 邀请人 ID
 * - {number} [params.permit_level=2] - 权限 （2=成员 | 9=管理员）
 * - {string} [params.note] - 备注
 * @returns `Promise<MiotResult<{share_key:string}>>`
 * - {string} share_key - 二维码 KEY（供后续响应使用）
 */
export async function wechatMemberInvite(params: { home_id: number, owner_uid?: number, permit_level?: number, note?: string }): Promise<MiotResult<{share_key:string}>> {
    return miotPost('/v2/homeroom/wechat/member_invite', {
        owner_uid: getMiotClient().userId,
        permit_level: 2,
        note: "",
        ...params
    });
}

/**
 * 微信邀请响应
 *
 * @param {object} params - 业务参数
 * - {number} params.share_key - 二维码 KEY
 * @returns `Promise<MiotResult<InviteResult>>`
 */
export async function wechatMemberResponse(params: { share_key: string }): Promise<MiotResult<InviteResult>> {
    return miotPost('/v2/homeroom/wechat/member_response', params);
}