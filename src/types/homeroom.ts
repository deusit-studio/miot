export interface HomeList {
  has_more: boolean;
  homelist: HomeInfo[];
  max_id: string;
}

export interface HomeInfo {
  address: string;
  appear_home_list: unknown | null;
  background: string;
  bssid: string;
  car_did: string;
  city_id: number;
  create_time: number;
  dids: string[];
  icon: string;
  id: string;
  latitude: number;
  longitude: number;
  name: string;
  permit_level: number;
  popup_flag: number;
  popup_time_stamp: number;
  roomlist: RoomInfo[];
  shareflag: number;
  smart_room_background: string;
  smart_scene_background: string;
  status: number;
  temp_dids: unknown | null;
  uid: number;
}

export interface RoomInfo {
  background: string;
  bssid: string;
  create_time: number;
  dids: string[];
  icon: string;
  id: string;
  name: string;
  parentid: string;
  shareflag: number;
}

export interface DevRoomPage {
  has_more: boolean;
  info: Array<{
    id: number;
    dids: string[] | null;
    roomlist: {id: number, dids: string[]}[]
  }>;
  max_id: string;
}

/** 家庭信息 */
export interface Home {
  /** 家庭 ID */
  id: number;
  /** 家庭名 */
  name: string;
  /** 房间列表 */
  rooms: Room[];
  /** 纬度 */
  latitude?: number;
  /** 经度 */
  longitude?: number;
}

/** 房间信息 */
export interface Room {
  /** 房间 ID */
  id: number;
  /** 房间名 */
  name: string;
  /** 房间设备 */
  dids: string[];
}

// ---------------------------------------------------------------------------
// homeroom 接口请求参数
// ---------------------------------------------------------------------------

/**
 * 家庭 / 房间背景主题（服务端固定枚举，addHome/addRoom/ctrHome/ctrRoom 的 background、icon 等字段共用）
 * - sky_daylight   晴空蓝
 * - sky_sunset     落日金
 * - plant_green    森野绿
 * - shadow_yellow  暖影黄
 * - shadow_coffee  奶咖棕
 */
export type RoomBackground = 'sky_daylight' | 'sky_sunset' | 'plant_green' | 'shadow_yellow' | 'shadow_coffee';

/** 背景主题中文名（UI 展示用） */
export const ROOM_BACKGROUND_LABELS: Record<RoomBackground, string> = {
    sky_daylight: '晴空蓝',
    sky_sunset: '落日金',
    plant_green: '森野绿',
    shadow_yellow: '暖影黄',
    shadow_coffee: '奶咖棕',
};

/** 创建家庭参数 */
export interface AddHomeParams {
  /** 家庭名 */
  name: string;
  /** BSSID（家庭网络定位来源，客户端常传空串） */
  bssid?: string;
  /** 家庭背景图 */
  background?: RoomBackground;
  /** 家庭背景图 */
  icon?: RoomBackground;
  /** 城市 id（未定位时传 "0"） */
  city_id?: string;
  /** 家庭详细地址 */
  address?: string;
  /** 纬度 */
  latitude?: number;
  /** 经度 */
  longitude?: number;
  /** 初始（预设）房间 ID，string 数组 */
  roomid?: string[];
  /** 初始（预设）房间名，默认 客厅/卧室… */
  room_names?: string[];
}

/** 编辑家庭参数 */
export interface CtrHomeParams {
  /** 家庭 ID */
  id: number;
  /** 操作类型：set 编辑家庭 | delete 删除家庭 | generalize 批量设置房间背景 */
  type?: 'set' | 'delete' | 'generalize';
  /** 房间所属会员 ID */
  home_owner?: number,
  /** 家庭名 */
  name?: string;
  /** 家庭背景图 */
  icon?: RoomBackground;
  /** 全屋背景图 */
  smart_room_background?: RoomBackground;
  /** 场景背景图 */
  smart_scene_background?: RoomBackground;
  /** 城市 id（未定位时传 "0"） */
  city_id?: string;
  /** 家庭详细地址 */
  address?: string;
  /** 纬度 */
  latitude?: number;
  /** 经度 */
  longitude?: number;
  /** 协议版本（默认 11） @default 11 */
  app_ver?: number,
}

/** Ctr操作返回 */
export interface CtrResult {
  /** 受影响项数 */
  affect: number;
  /** 本次移入的设备 did */
  add?: string[];
  /** 本次移出的设备 did */
  delete?: string[];
}

/** 添加房间参数 */
export interface AddRoomParams {
  type?: 'addroom';
  /** 房间名 */
  name: string;
  /** 房间所属会员 ID */
  home_owner?: number,
  /** 所属家庭 ID（顶层 parent_id = homeId） */
  parent_id: number | string;
  /** 房间背景图 sky_daylight | sky_sunset | plant_green | shadow_yellow | shadow_coffee */
  background?: RoomBackground;
  /** 初始放入房间的设备 did */
  did?: string[];
}

/** 编辑房间参数 */
export interface CtrRoomParams {
  id: number | string;
  /** 操作类型：set 编辑房间 | delete 删除房间 */
  type?: 'set' | 'delete';
  /** 新房间名 */
  name?: string;
  /** 房间所属会员 ID */
  home_owner?: number,
  /** 房间背景图 sky_daylight | sky_sunset | plant_green | shadow_yellow | shadow_coffee */
  background?: RoomBackground;
  /** 协议版本 @default 11 */
  app_ver?: number,
  /** 移入的设备 ID */
  add?: string[];
  /** 移出的设备 ID */
  delete?: string[];
}

/** 邀请成员参数 */
export interface InviteMemberParams {
  /** 目标用户 id */
  share_target: string | number;
  home_id: number;
  /** 权限等级 */
  permit_level: number;
  note?: string;
}

/** 移除成员参数 */
export interface RemoveMemberParams {
  /** 待移除用户 id 数组 */
  share_target: (string | number)[];
  home_id: number;
  del_member?: boolean;
}

/** 设备转移给他人参数 */
export interface TransferDevicesParams {
  from_owner: string | number;
  from_home_id: number;
  to_owner: string | number;
  to_home_id: number;
  to_room_id: number;
  dids: string[];
}
