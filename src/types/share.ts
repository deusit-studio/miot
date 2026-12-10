/** 设备分享请求参数（API.md 八 /share/*） */

/** 分享请求（share_request） */
export interface ShareRequestParams {
  command: 'share_request';
  /** 设备 did */
  did: string;
  /** 对方 userId */
  userid: number;
  type?: number;
}

/** 分享响应请求 */
export interface ShareResponseParams {
  /** 消息 id */
  msg_id: string | number;
  /** 邀请 id */
  inv_id: number;
  /** accept / deny */
  status: string;
}

/** 批量分享请求 */
export interface ShareRequestBatchParams extends Omit<ShareRequestParams, 'userid'> {
  userids: number[];
}
