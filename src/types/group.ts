/** 设备分组请求参数（API.md 9.3 /v2/group/* + /v2/groupv2/*） */

/** 创建组请求 */
export interface GroupCreateParams {
  home_id: number;
  member_dids: string[];
  name: string;
  owner_uid: number;
}

/** 改成员请求 */
export interface GroupModMemberParams {
  add_dids: string[];
  group_did: string;
  home_id: number;
  owner_uid: number;
  remove_dids: string[];
}

/** 改成员 v2 请求（同 mod_member + keep_model） */
export interface GroupModMemberV2Params extends GroupModMemberParams {
  keep_model: boolean;
}

/** 查询模型请求 */
export interface GroupQueryModelFuncParams {
  models: string[];
  tags: string[];
}

/** 查询状态请求 */
export interface GroupQueryStatusParams {
  group_did: string;
  home_id: number;
  owner_uid: number;
  ssid_before: string;
  ssid_current: string;
}

/** 显示成员开关请求 */
export interface GroupDisplayMemberSwitchParams {
  group_did: string;
  home_id: number;
  switch_status: boolean;
}
