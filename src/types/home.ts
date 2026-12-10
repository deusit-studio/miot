import type { DeviceProperty } from './device';

/** 设备类型 */
export type DeviceType =
  | 'light'
  | 'switch'
  | 'plug'
  | 'sensor'
  | 'climate'
  | 'curtain'
  | 'vacuum'
  | 'camera'
  | 'other';

export interface DeviceList {
    list: DeviceInfo[];
    has_more?: boolean;
    next_start_did?: string;
}

export interface HomeDeviceList {
    device_info: DeviceInfo[];
    home_info?: {
        id: number,
        dids: string[],
        roomlist: {
            id: number,
            dids: string[],
        }[]
    };
    has_more?: boolean;
    max_did?: string;
}

/** 设备列表项（原始字段 + 应用层派生字段，properties/state 由 spec 映射层填充） */
export interface DeviceInfo {
  /** 应用层设备类型（由 spec/型号推断，缺失时前端按 model 兜底） */
  type?: DeviceType;
  /** MiOT 属性列表（驱动卡片快捷按钮；有 spec 时填充） */
  properties?: DeviceProperty[];
  /** 当前属性值快照，key = `${siid}.${piid}` */
  state?: Record<string, number | boolean | string>;
  /** 所属房间名（映射层填充） */
  room?: string;
  /** 房间 id */
  roomId?: string;
  /** 家庭 id */
  homeId?: string;
  /** 家庭名称 */
  homeName?: string;
  bssid: string;
  carPicInfo: string;
  city_id: number;
  cnt: number;
  comFlag: number;
  did: string;
  extra: Record<string, unknown>;
  freqFlag: boolean;
  hide_mode: number;
  internet_ip: string;
  isOnline: boolean;
  latitude: string;
  localip: string;
  longitude: string;
  mac: string;
  model: string;
  name: string;
  orderTime: number;
  permitLevel: number;
  pid: number;
  remote_controllable: boolean;
  rssi: number;
  show_mode: number;
  spec_type: string;
  /** spec 类型 URN（camelCase 变体） */
  specType?: string;
  ssid: string;
  token: string;
  uid: number;
}

export interface UnionOrder {
    info: OrderInfo[];
}

export interface OrderInfo {
    cate_order?: [];
    choosed: boolean;
    default_camera_switch?: string;
    freq_camera_order?: (number|string)[];
    /** 全屋 tab 顺序（dids 与集合标记交错；标记："env"=环境集合、"light"=灯光集合 等） */
    front_order?: (number|string)[];
    /** 全屋 tab 排序 v2（dids 与集合标记交错，如 ["did", "env", "light", ...]） */
    front_order_v2?: (number|string)[];
    /** 离线设备 did 集合 */
    id_offline_category?: (number|string)[];
    home_id: number|string;
    large_card_order?: (number|string)[];
    module_order?: Record<string, DidOrder[]>;
    other: string;
    room_order?: DidOrder[];
    room_order_v2?: DidOrder[];
    source: string;
}

export interface DidOrder {
    parent_id?: string;
    module?: string;
    room_id?: number|string;
    did_order: (number|string)[]|null;
}