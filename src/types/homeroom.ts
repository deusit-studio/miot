/** 家庭列表（含分页游标） */
export interface HomeList {
    /** 是否还有更多（true 时用 max_id 调 get_dev_room_page 翻页） */
    has_more: boolean;
    /** 家庭列表 */
    homelist: HomeInfo[];
    /** 分页游标（上一页返回的最大 id，翻页时作为 start_id） */
    max_id: string;
}

/** 家庭信息 */
export interface HomeInfo {
    /** 家庭详细地址 */
    address: string;
    /** 列表展示的家庭外观配置（官方未公开结构，暂 unknown） */
    appear_home_list: unknown | null;
    /** 家庭背景图 （sky_daylight=晴空蓝 | sky_sunset=落日金 | plant_green=森野绿 | shadow_yellow=暖影黄 | shadow_coffee=奶咖棕） */
    background: string;
    /** 家庭网络 BSSID（定位来源） */
    bssid: string;
    /** 车机 did（绑定家庭的车机设备 id） */
    car_did: string;
    /** 城市 id */
    city_id: number;
    /** 创建时间戳（秒） */
    create_time: number;
    /** 未归入任何房间的设备 did 数组（归房间设备见 roomlist） */
    dids: string[];
    /** 家庭图标 */
    icon: string;
    /** 家庭 ID */
    id: string;
    /** 纬度 */
    latitude: number;
    /** 经度 */
    longitude: number;
    /** 家庭名 */
    name: string;
    /** 权限等级（16=主成员，其余为受限成员） */
    permit_level: number;
    /** 是否展示家庭详情弹窗标记 */
    popup_flag: number;
    /** 弹窗时间戳 */
    popup_time_stamp: number;
    /** 房间列表 */
    roomlist: RoomInfo[];
    /** 共享家庭标记（1=他人共享给我的家庭） */
    shareflag: number;
    /** 全屋背景图 （同创建家庭） */
    smart_room_background: string;
    /** 场景背景图 （同创建家庭） */
    smart_scene_background: string;
    /** 家庭状态 */
    status: number;
    /** 临时设备 did（官方未公开结构，暂 unknown） */
    temp_dids: unknown | null;
    /** 家庭所属会员（owner）uid */
    uid: number;
}

/** 房间信息 */
export interface RoomInfo {
    /** 房间 ID */
    id: string;
    /** 房间名 */
    name: string;
    /** 房间网络 BSSID */
    bssid: string;
    /** 所属家庭 ID（parentid = home.id） */
    parentid: string;
    /** 房间图标 */
    icon: string;
    /** 房间背景图 （同创建家庭） */
    background: string;
    /** 共享房间标记 */
    shareflag: number;
    /** 创建时间戳（秒） */
    create_time: number;
    /** 房间内的设备 did 数组 */
    dids: string[];
}

/** 家庭设备翻页结果 */
export interface DevRoomPage {
    /** 是否还有更多 */
    has_more: boolean;
    /** 家庭条目数组（同一 home id 可能多条，按 id 聚合） */
    info: Array<{
        /** 家庭 ID */
        id: number;
        /** 该页返回的家庭级 dids */
        dids: string[] | null;
        /** 该页返回的房间列表 */
        roomlist: {id: number, dids: string[]}[]
    }>;
    /** 分页游标（下一页 start_id） */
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
 * 家庭 / 房间背景主题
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
  /** 家庭背景图 （sky_daylight=晴空蓝 | sky_sunset=落日金 | plant_green=森野绿 | shadow_yellow=暖影黄 | shadow_coffee=奶咖棕） */
  background?: RoomBackground;
  /** 家庭背景图 （同上） */
  icon?: RoomBackground;
  /** 城市 id（未定位时传 "0"） @default "0" */
  city_id?: string;
  /** 家庭详细地址 */
  address?: string;
  /** 纬度 */
  latitude?: number;
  /** 经度 */
  longitude?: number;
  /** 初始（预设）房间 ID 数组 */
  roomid?: string[];
  /** 初始（预设）房间名数组，默认 客厅/卧室 */
  room_names?: string[];
}

/** 控制家庭参数 */
export interface CtrHomeParams {
  /** 家庭 ID */
  id: number;
  /** 操作类型：set=编辑家庭 | delete=删除家庭 | generalize=批量设置房间背景 */
  type?: 'set' | 'delete' | 'generalize';
  /** 家庭所属会员 ID */
  home_owner?: number,
  /** 家庭名 */
  name?: string;
  /** 家庭背景图 （同创建家庭） */
  icon?: RoomBackground;
  /** 全屋背景图 （同创建家庭） */
  smart_room_background?: RoomBackground;
  /** 场景背景图 （同创建家庭） */
  smart_scene_background?: RoomBackground;
  /** 城市 id（未定位时传 "0"） @default "0" */
  city_id?: string;
  /** 家庭详细地址 */
  address?: string;
  /** 纬度 */
  latitude?: number;
  /** 经度 */
  longitude?: number;
  /** 协议版本 @default 11 */
  app_ver?: number,
}

/** Ctr操作返回 */
export interface CtrResult {
  /** 受影响项数 */
  affect: number;
  /** 本次移入的设备 did 数组 */
  add?: string[];
  /** 本次移出的设备 did 数组 */
  delete?: string[];
}

/** 创建房间参数 */
export interface AddRoomParams {
  /** 房间名 */
  name: string;
  /** 所属家庭 ID（顶层 parent_id = homeId） */
  parent_id: number | string;
  /** 操作类型：addroom=创建房间 */
  type?: string;
  /** 房间所属会员 ID */
  home_owner?: number,
  /** 房间背景图 （同创建家庭） */
  background?: RoomBackground;
  /** 初始放入房间的设备 did 数组 */
  did?: string[];
}

/** 编辑房间参数 */
export interface CtrRoomParams {
  /** 房间 ID */
  id: number | string;
  /** 操作类型：set=编辑房间 | delete=删除房间 */
  type?: 'set' | 'delete';
  /** 新房间名 */
  name?: string;
  /** 房间所属会员 ID */
  home_owner?: number,
  /** 房间背景图 （同创建家庭） */
  background?: RoomBackground;
  /** 房间图标 */
  icon?: "";
  /** 协议版本 @default 11 */
  app_ver?: number,
  /** 移入的设备 ID 数组 */
  add?: string[];
  /** 移出的设备 ID 数组 */
  delete?: string[];
}

/** 设备转移给他人参数 */
export interface TransferDevicesParams {
  from_owner: string | number;
  from_home_id: number;
  to_owner: string | number;
  to_home_id: number;
  to_room_id?: number;
  dids: string[];
}

/** 设备转移结果 */
export interface TransferResult {
  /** 设备转移结果数组 */
  bind_detail: {
    /** 转移结果码（0=成功 | 1=未转移） */
    code: number;
    /** 设备 did */
    did: string;
    /** 结果说明（如 not transfer） */
    message: string;
  }[];
}

/** 家庭成员列表 */
export interface MemberListResult {
  /** 家庭成员列表 */
  list: {
    /** 家庭成员 ID */
    uid: number;
    /** 邀请人 ID */
    inviter: number;
    /** 邀请人时间 */
    invite_nick: string;
    /** 邀请时间戳 */
    invite_time: number;
    /** 权限 App 已标记为 @Deprecated （2=成员 | 9=管理员 | 10=家庭创建者/拥有者） */
    permit_level: number;
    /** 权限 （2=成员 | 9=管理员 | 10=家庭创建者/拥有者） */
    permit_new: number;
    /** 状态 （-1=邀请已过期 | 0=待接受 | 1=已接受） */
    status:1
    /** 备注 */
    note: string;
  };
  /** 成员用户详情 */
  userdetail: {
    /** 用户ID */
    uid: number;
    /** 用户昵称 */
    nick_name: string;
    /** 用户头像 */
    icon: string;
  }[];
}

/** 移除成员参数 */
export interface InviteHistoryResult {
  /** 发出的邀请数组 */
  sended: InviteInfo[];
  /** 收到的邀请数组 */
  received: InviteInfo[];
}

/** 邀请详细 */
export interface InviteInfo {
  /** 家庭所有者 ID */
  owner_uid: number;
  /** 受邀人 ID */
  share_to_uid: number;
  /** 家庭 ID */
  home_id: number;
  /** 消息 ID */
  message_id: number;
  /** 状态 （-1=邀请已过期 | 0=待接受 | 1=已接受） */
  status: number;
  /** 更新时间戳 */
  update_time: number;
  /** 过期时间戳 */
  expire_time?: number;
}

/** 邀请二维码状态 */
export interface QrStateResult {
  /** 状态 （-1=邀请已过期 | 0=待接受 | 1=已接受） */
  status: number;
  /** 家庭 ID */
  home_id: number;
  /** 家庭名 */
  home_name: string;
  /** 邀请人 ID */
  sender_id: number;
  /** 邀请人昵称 */
  sender_name: string;
  /** 邀请人头像 */
  sender_icon: string;
  /** 权限 （2=成员 | 9=管理员） */
  permit_level: number;
  /** 创建时间戳 */
  expire_time?: number;
}

/** 邀请结果 */
export interface InviteResult {
  /** 状态 （0=成功） */
  status: number;
  /** 家庭 ID */
  home_id: number;
  /** 家庭名 */
  home_name: string;
  /** 邀请人 ID */
  owner_id: number;
}
