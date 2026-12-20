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

export interface Home {
  id: number;
  name: string;
  rooms: Room[];
  /** 家庭坐标（/homeroom/gethome 的 latitude/longitude，用于按「离当前设备最近」排序默认家庭） */
  latitude?: number;
  longitude?: number;
}

export interface Room {
  id: number;
  name: string;
  dids: string[];
}

// ---------------------------------------------------------------------------
// homeroom 接口请求参数
// ---------------------------------------------------------------------------

/** 创建家庭参数 */
export interface AddHomeParams {
  name: string;
  bssid?: string;
  background?: string;
  icon?: string;
  city_id?: string;
  address?: string;
  latitude?: number;
  longitude?: number;
  /** 预设房间 id（string 数组） */
  roomid?: string[];
  /** 预设房间名（默认 客厅/卧室…） */
  room_names?: string[];
}

/** 编辑家庭参数（ctrhome type=set） */
export interface UpdateHomeParams {
  id: number;
  name?: string;
  icon?: string;
  smart_room_background?: string;
  smart_scene_background?: string;
  latitude?: number;
  longitude?: number;
  city_id?: string;
  address?: string;
}

/** 编辑家庭返回（cctrhome type=set） */
export interface HomeUpdateResult {
  /** 受影响项数 */
  affect: number;
  /** 本次移入的设备 did */
  add: string[];
  /** 本次移出的设备 did */
  delete: string[];
}

/** 新增房间参数 */
export interface AddRoomParams {
  name: string;
  /** 所属家庭 id（顶层 parent_id = homeId） */
  homeId: number;
  background?: string;
  /** 初始放入房间的设备 did */
  dids?: string[];
}


/** 编辑房间参数（ctrroom type=set） */
export interface UpdateRoomParams {
  id: number;
  name?: string;
  icon?: string;
  background?: string;
  /** 移入设备 did */
  add?: string[];
  /** 移出设备 did */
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
