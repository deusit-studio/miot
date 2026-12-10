/** 消息中心请求参数（API.md 五 /v2/message/*） */

/** 消息列表请求 */
export interface GetMessageListParams {
  /** 设备 did（可选） */
  did?: string;
  /** 消息类型（来自 typelist） */
  type?: unknown;
  /** 分页游标 = 上页最后一条时间戳 */
  timestamp?: number | string;
  /** 每页条数 */
  limit?: number;
  /** 强制已读 */
  force_read?: boolean;
}

/** 消息类型列表请求 */
export interface GetMessageTypelistParams {
  timestamp?: number | string;
  limit?: number;
}

/** 删除单条消息请求 */
export interface DeleteMessageParams {
  /** 消息 id */
  id: string | number;
}

/** 批量删除消息请求 */
export interface BatchDeleteMsgParams {
  did: string;
  home_id: number;
  home_owner: number;
}

/** 批量已读请求 */
export interface BatchReadMsgParams {
  homes: Array<{ home_id: number; home_owner: number }>;
}

/** 按 id 查消息请求 */
export interface GetMsgByIdsParams {
  ids: (string | number)[];
}

/** 设备消息开关请求 */
export interface DevMsgSwitchParams {
  /** 0 关 / 1 开 */
  switch: number;
  owner_uid?: number;
  home_id?: number;
  p0_setting?: unknown[];
}
