/**
 * 设备类型
 * - light: 灯具（带亮度/色温等可调参数）
 * - switch: 开关（无调节能力的通断设备）
 * - plug: 插座（通断 + 计量）
 * - sensor: 传感器（温湿度、PM2.5 等只读设备）
 * - climate: 空调/温控（含制冷/制热/风量调节）
 * - curtain: 窗帘（开合程度 0–100%）
 * - vacuum: 扫地机器人
 * - camera: 摄像头（视频流，支持直接拉电）
 * - other: 无法归类的设备
 */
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
    /** 设备列表 */
    list: DeviceInfo[];
    /** 是否有更多数据 */
    has_more?: boolean;
    /** 下一页开始设备 DID */
    next_start_did?: string;
}

export interface HomeDeviceList {
    /** 设备列表 */
    device_info: DeviceInfo[];
    /** 家庭列表 */
    home_info: {
        /** 家庭 ID */
        id: number,
        /** 家庭下设备 DID 数组 */
        dids: string[],
        /** 房间列表 */
        roomlist: {
            /** 房间 ID */
            id: number,
            /** 房间下设备 DID 数组 */
            dids: string[],
        }[]
    };
    /** 是否有更多数据 */
    has_more: boolean;
    /** 页面结束设备 DID */
    max_did: string;
}

/** 设备列表项（原始字段 + 应用层派生字段，properties/state 由 spec 映射层填充） */
export interface DeviceInfo {
  /** 设备 DID（设备唯一标识） */
  did: string;
  /** 用户 ID */
  uid: number;
  /** 设备访问 token */
  token: string;
  /** 设备名称 */
  name: string;
  /** 产品 ID */
  pid: number;
  /** 局域网 IP 地址 */
  localip: string;
  /** 互联网 IP 地址 */
  internet_ip: string;
  /** MAC 地址 */
  mac: string;
  /** WiFi SSID */
  ssid: string;
  /** WiFi MAC 地址 */
  bssid: string;
  /** 信号强度 */
  rssi: number;
  /** 经度 */
  longitude: string;
  /** 纬度 */
  latitude: string;
  /** 城市 ID */
  city_id: number;
  /** 父设备 ID */
  parent_id?: string;
  /** 父设备模式 */
  parent_model?: string;
  /** 显示模式 */
  show_mode: number | string;
  /** 设备型号（如 zhimi.light.fan1） */
  model: string;
  /** 权限级别 */
  permitLevel: number;
  /** 是否在线 */
  isOnline: boolean;
  /** spec 类型 URN（camelCase 变体） */
  spec_type: string;
  /** 额外信息 */
  extra: null & Record<string, unknown>;
  /** 排序时间 */
  orderTime?: number;
  /** 隐藏模式 */
  hide_mode?: number;
  /** 设备计数 */
  cnt?: number;
  /** 频段标记 */
  freqFlag?: boolean;
  /** 通信标记 */
  comFlag?: number;
  /** 分享标记 */
  shareFlag?: number;
  /** 管理员标记 */
  adminFlag?: number;
  /** 是否可远程控制 */
  remote_controllable?: boolean;
  /** 设备图标信息 */
  carPicInfo?: string;
}

/** 本地局域网设备列表返回（本地 + 第三方设备） */
export interface LocalDeviceListResult {
    /** 本地设备列表 */
    local_list: DeviceInfo[];
    /** 第三方设备列表 */
    third_list: DeviceInfo[];
}

/** 批量用户信息 */
export interface UserProfilesResult {
    /** 用户信息列表 */
    list: UserProfileInfo[];
}

/** 单个用户信息（/home/profiles 返回） */
export interface UserProfileInfo {
    /** 用户 ID */
    userId: number;
    /** 用户名 */
    userName: string;
    /** 头像原图 URL */
    icon: string;
    /** 昵称 */
    nickname: string;
    /** 注册时间（ms） */
    create_time: number;
    /** 资料更新时间（ms） */
    infoupdate_time: number;
    /** 各尺寸头像 URL */
    avatarUrl: {
        size_75: string;
        size_90: string;
        size_120: string;
        size_320: string;
        size_orig: string;
    };
    /** 标记 */
    flag: number;
}

/** 房间排序 */
export interface UnionOrderResult {
    /** 详细排序列表 */
    info: UnionOrder[];
}

export interface UnionOrder {
    /** 家庭 ID */
    home_id: number;
    /** 是否选中 */
    choosed: boolean;
    /** 来源 */
    source: string;
    /** 其他信息 */
    other: unknown;
    /** 默认摄像头开关 */
    default_camera_switch?: 'on' | 'off';
    /** 摄像头排序 */
    freq_camera_order?: string[];
    /** 全屋 TAB 顺序 */
    front_order?: string[];
    /** 全屋 TAB 排序 V2（DIDS 与集合标记交错，如 ["did", "env", "light", ...]） */
    front_order_v2?: string[];
    /** 离线设备 did 集合 */
    id_offline_category?: string[];
    /** 大卡片排序 */
    large_card_order?: string[];
    /** 模块订单（key = 模块名） */
    module_order?: Record<string, DidOrder[]>;
    /** 房间订单 */
    room_order?: DidOrder[];
    /** 房间订单 v2 */
    room_order_v2?: DidOrder[];
    /** 分类排序 */
    cate_order: DidOrder[];
}

export interface DidOrder {
    /** 集合标记名 */
    module?: string;
    /** 房间 ID */
    room_id?: number|string;
    /** 父级 ID */
    parent_id?: string;
    /** 分类ID */
    cate_id?:"-"
    /** 设备 DID 顺序列表 */
    did_order: string[]|null;
}

/** 标准耗材返回 */
export interface StandardConsumableResult {
    /** 耗材项列表 （下标0：耗材不足，下标1：耗材充足）*/
    items: StandardConsumableItem[];
}

/** 标准耗材项（单个设备的耗材汇总） */
export interface StandardConsumableItem {
    /** 耗材状态 */
    state: number;
    /** 耗材总数 */
    count: number;
    /** 忽略数量 */
    ignore_count: number;
    /** 各耗材明细 */
    consumes_data: ConsumableData[];
}

/** 单设备耗材明细 */
export interface ConsumableData {
    /** 耗材明细 */
    details: ConsumableDetail[];
    /** 是否忽略 */
    is_ignore: boolean;
    /** 设备名称 */
    name: string;
    /** 设备 DID */
    did: string;
    /** 设备型号 */
    model: string;
    /** 子分类 */
    sub_class: string;
    /** 是否在线 */
    is_online: boolean;
    /** 时间戳 */
    time_stamp: number;
    /** 房间 ID */
    room_id: string;
    /** 房间创建时间 */
    room_create_time: number;
    /** 跳过 RPC */
    skip_rpc: boolean;
    /** 蓝牙网关 */
    ble_gateway: boolean;
    /** 开始时间 */
    start_time: number;
}

/** 微信路径（小程序跳转信息） */
export interface WechatPath {
    /** 小程序原始 ID */
    appOriginalId: string;
    /** 小程序路径 */
    path: string;
}

/** 耗材明细行 */
export interface ConsumableDetail {
    /** 耗材 ID */
    id: number;
    /** 耗材描述（如 宠物饮水机过滤套装） */
    description: string;
    /** 当前值 */
    value: string;
    /** 更新时间戳 */
    update_time: number;
    /** 耗材状态 */
    state: number;
    /** 不足信息（JSON 字符串） */
    inadeq: string;
    /** 耗尽信息（JSON 字符串） */
    exhaust: string;
    /** 附加链接（购买/详情页） */
    extra_url: string;
    /** 剩余时间 */
    left_time: string;
    /** 总寿命 */
    total_life: string;
    /** 简介 */
    intro: string;
    /** 物模型属性（如 prop.5.1） */
    prop: string;
    /** 耗材类型（如 纽扣电池CR2450） */
    consumable_type: string;
    /** 图片 URL 列表 */
    pic_urls: string[];
    /** 重置方式 */
    reset_method: string;
    /** 更换说明 */
    change_instruction: unknown[];
    /** 重置状态 */
    reset_state: number;
    /** 类型名称（如 battery） */
    type_name: string;
    /** 微信路径（小程序跳转信息） */
    wechat_path: WechatPath | null;
    /** 链接类型 */
    linkType: number;
}

/** 设备卡片缩放返回 */
export interface CardScaleResult {
    /** 设备总数 */
    total_count: number;
    /** 成功数 */
    succ_count: number;
    /** 下发失败设备 DID 数组 */
    fail_list: string[];
}

/** RPC 控制结果项 */
export interface RpcResult {
    /** 结果码（0=成功） */
    code: number;
    /** ID */
    id: number;
    /** 结果说明 */
    message?: string;
    /** 设备 DID */
    did: string;
    /** 服务 ID */
    siid: number;
    /** 属性 ID */
    piid: number;
    /** 属性值（get_properties 才有；action/wakeup 无此字段） */
    value?: unknown;
}