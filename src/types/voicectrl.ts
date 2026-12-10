/** 语音控制请求参数（API.md 9.2 /v2/voicectrl/*） */

/** AI 分类设备列表请求 */
export interface AiCateDevlistParams {
  did: string;
  room_id: string;
}

/** AI 分类请求 */
export interface AiCategoryParams {
  address: string;
  allRoomBackground: string;
  app_ver: number;
  city_id: string;
}

/** AI 设备提示请求 */
export interface AiDeviceTipsParams {
  ctrl_did: string;
  device_id: string;
  dids: string[];
  env: string;
  member_uid: number;
  permit_level: number;
  tip_type: string;
  to_home_id: number;
  to_owner: number;
  to_room_id: number;
}

/** 授权场景设备请求 */
export interface GetAuthSceneDeviceParams {
  scene_ids: string[];
  uid: number;
}

/** 房间主设备请求 */
export interface GetRoomMaindevParams {
  room_id: string;
}

/** 设备授权请求 */
export interface GetVoiceDeviceAuthParams {
  ctrl_device_detail: string;
  voice_did: string;
  voice_model: string;
}

/** 主设备列表请求 */
export interface GetVoiceMainDevListParams {
  ctrl_device_detail: string;
  did: string;
  time: number;
}

/** 设房间主设备请求 */
export interface SetRoomMaindevParams {
  ctrl_dids: string[];
  desc: string;
  detail: string;
  did: string;
  use_default: boolean;
}

/** 更新授权场景请求 */
export interface UpdateAuthSceneParams {
  authdata: string;
  deny_scenes: string[];
  voice_device_model: string;
}

/** 更新授权设备请求 */
export interface UpdateAuthSceneDeviceNewParams {
  authdata: string;
  is_allow: boolean;
  uid: number;
  voice_dev_id: string;
}

/** 更新设备授权请求 */
export interface UpdateVoiceDeviceAuthParams {
  auth_all_device: boolean;
  auth_all_room: boolean;
  auth_type: number;
  auto_auth_switch: boolean;
  ctrl_devices: string[];
  ctrl_othercloud_device: string[];
  ctrl_share_device: string[];
  ctrlable: boolean;
  did: string;
  rooms: string[];
  voice_did: string;
  voice_model: string;
}
