/**
 * 设备分组（API.md 9.3 /v2/group/* + /v2/groupv2/*）。
 */

import { miotPost } from '../request';
import type { GroupCreateParams, GroupModMemberParams, GroupModMemberV2Params, GroupQueryModelFuncParams, GroupQueryStatusParams, GroupDisplayMemberSwitchParams } from '../types';

async function postGroup<T = unknown>(path: string, data: unknown): Promise<T> {
    const json = await miotPost<T>(path, data);
    return json.result as T;
}

/** 创建组（POST /v2/group/create 或 /v2/groupv2/create；data: home_id, member_dids, name, owner_uid） */
export async function groupCreate(data: GroupCreateParams, v2 = false): Promise<unknown> {
    return postGroup(v2 ? '/v2/groupv2/create' : '/v2/group/create', data);
}

/** 改成员（POST /v2/group/mod_member；data: add_dids, group_did, home_id, owner_uid, remove_dids） */
export async function groupModMember(data: GroupModMemberParams): Promise<unknown> {
    return postGroup('/v2/group/mod_member', data);
}

/** 改成员 v2（POST /v2/groupv2/mod_member；data: 同上 + keep_model） */
export async function groupModMemberV2(data: GroupModMemberV2Params): Promise<unknown> {
    return postGroup('/v2/groupv2/mod_member', data);
}

/** 查询模型（POST /v2/group/query_model_func；data: models, tags） */
export async function groupQueryModelFunc(data: GroupQueryModelFuncParams): Promise<unknown> {
    return postGroup('/v2/group/query_model_func', data);
}

/** 查询状态（POST /v2/groupv2/query_status；data: group_did, home_id, owner_uid, ssid_before, ssid_current） */
export async function groupQueryStatus(data: GroupQueryStatusParams): Promise<unknown> {
    return postGroup('/v2/groupv2/query_status', data);
}

/** 显示成员开关（POST /v2/groupv2/display_member_switch；data: group_did, home_id, switch_status） */
export async function groupDisplayMemberSwitch(data: GroupDisplayMemberSwitchParams): Promise<unknown> {
    return postGroup('/v2/groupv2/display_member_switch', data);
}
