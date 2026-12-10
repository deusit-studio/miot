/** 产品 / 插件 / 房间选项 / 路由 / NFC / 车机 / 红外 / 推送 / 版本请求参数（API.md 9.5–9.10） */

/** 拉插件请求 */
export interface FetchPluginParams {
  api_level: number;
  api_version: number;
  app_platform: string;
  backup_req: boolean;
  latest_req: boolean;
  model: string;
  package_type: number;
  plugins: string[];
  stand_plugins: string[];
  version: string;
}

/** 可用选项请求 */
export interface RoomAvaiableOptionsParams {
  msgIds: string[];
}

/** 设备描述请求 */
export interface RoomDeviceDescriptionParams {
  ownerId: number;
}

/** 按家庭设备描述请求 */
export interface RoomDeviceDescriptionsByHomeParams {
  fetch_home: boolean;
  home_id: number;
  ownerId: number;
}

/** 路由本地密码请求 */
export interface RouterApplyLocalPwdParams {
  app_pub: string;
  router_id: string;
}

/** 取消配置请求 */
export interface RouterCancelConfigParams {
  dev_offline_push_switch: boolean;
  dev_un_read_tip: boolean;
  device_setting: Record<string, unknown>;
  did: string;
  router_did: string;
}

/** NFC 连接信息请求 */
export interface NfcGetDeviceConnectInfoParams {
  dids: string[];
}

/** NFC 执行场景请求 */
export interface NfcRunSceneParams {
  dids: string[];
}

/** 华米品牌签名请求 */
export interface HuamiGetBrandSignParams {
  appid: string;
  publickeyhash: string;
  random: string;
}

/** OAuth 状态请求 */
export interface OAuthGetStatesParams {
  command: string;
  sender: string;
}

/** 订阅用户事件请求 */
export interface UserEventSubParams {
  client: string;
  events: string[];
  expire: number;
  fcmToken: string;
  pushId: string;
  region: string;
  user_scene_switch_changed: boolean;
}

/** 取消订阅用户事件请求 */
export interface UserEventUnsubParams {
  events: string[];
  pushId: string;
  user_scene_switch_changed: boolean;
}

/** 升级体验检查请求 */
export interface CheckUpgradeExperienceParams {
  models: string[];
  client_name: string;
  version: string;
  did_list: string[];
  app_level: number;
}

/** 版本上报请求 */
export interface ReportVersionParams {
  models: string[];
  client_name: string;
  version: string;
}
