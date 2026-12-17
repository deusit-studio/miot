/** 第三方云请求参数（API.md 9.4 /v2/thirdcloud2cloud/*） */

/** 设备列表请求 */
export interface TcDeviceListParams {
  command: string;
  group_ids: number[];
  start_did: string;
}

/** 查开关请求 */
export interface TcQueryDeviceSwitchParams {
  did: string;
}

/** 切换请求 */
export interface TcSwitchDeviceParams {
  action: string;
  did: string;
  room_id: number;
}

/** 同步请求 */
export interface TcSyncParams {
  group_id: number;
}

/** 解绑请求 */
export interface TcUnbindParams {
  group_id: number;
  type: number;
  userid: number;
}
