import type { DeviceType } from './home';

// ---------------------------------------------------------------------------
// /v2/device/* + /device/* 请求参数（API.md 二.2.2 / 四.2.2）
// ---------------------------------------------------------------------------

/** 设备信息参数（/v2/device/deviceinfo） */
export interface DeviceInfoParams {
    /** 设备 DID 数组 */
    dids: string[];
    /** 值格式 */
    value_format?: number;
    /** 拉子设备关系 */
    get_sub_relation?: boolean;
    /** 编辑来源 */
    edit_from?: number;
    /** 是否编辑态 */
    edit?: boolean;
    /** 场景设置 */
    scene_setting?: boolean;
}

/** 最新固件版本参数（/v2/device/latest_ver） */
export interface LatestVerParams {
    /** 设备 DID */
    did: string;
}

/** 设设备时区参数（/v2/device/set_timezone） */
export interface SetTimezoneParams {
    /** 设备 DID */
    did: string;
    /** IANA 时区（如 Asia/Shanghai，JSON 中斜杠转义 \/） */
    timezone: string;
    /** 是否同步推送到设备 */
    sync_device?: boolean;
}

/** BLE/mesh 设备信息参数（/v2/device/bledevice_info） */
export interface BleDeviceInfoParams {
    /** 设备 DID */
    did: string;
    /** 设备序列号 SN */
    sn: string;
    /** 硬件版本/型号（如 MHCB12G） */
    hw_ver: string;
}

/** 设备附加数据参数（/app/v2/device/get_extra_data） */
export interface ExtraDataParams {
    /** 设备 DID */
    did: string;
    /** 附加数据 key（如 ["secbind_wo_pincode"]） */
    keys: string[];
}

/** 批量设备数据参数（/v2/device/batchgetdatas） */
export interface BatchGetDatasParams {
    /** 设备 DID */
    did: string;
    /** 属性列表 */
    props?: unknown[];
    /** 属性 id/型号信息 */
    prop?: { idminfo?: string[] };
}

/** 家庭房间设备信息参数（/v2/device/get_homeroom_device_info） */
export interface HomeRoomDeviceInfoParams {
    /** 家庭 ID */
    home_id: number;
    /** 家庭 owner uid */
    owner_uid?: number;
}

/** 保存设备设置参数（/device/setsetting） */
export interface SetSettingParams {
    /** 设备 DID */
    did: string;
    /** 设备设置（JSONObject，如 Wi-Fi/名称等） */
    setting: Record<string, unknown>;
}

/** 读取设备设置参数（/v2/device/getsettingv2） */
export interface GetSettingV2Params {
    /** 设备 DID */
    did: string;
}

/** 写属性参数（/v2/device/set_props） */
export interface SetPropsParams {
    /** 设备 DID */
    did: string;
    /** 属性映射，键为 prop.siid.piid 或 siid.piid，值为字符串化后的值 */
    props: Record<string, number | boolean | string>;
}

/** 批量写属性参数（/v2/device/batch_set_props） */
export interface BatchSetPropsParams {
    /** 设备列表，每项 {did, props} */
    devices: Array<{ did: string, props: Record<string, number | boolean | string> }>;
}

/** 应用层设备（由原始设备 DeviceInfo 映射而来） */
export interface Device {
  /** 设备 DID（设备唯一标识） */
  id: string;
  /** 设备名称 */
  name: string;
  /** 设备型号（如 zhimi.light.fan1） */
  model: string;
  /** 设备类型 */
  type: DeviceType;
  /** 所属房间名 */
  room: string;
  /** 房间 id（来自 /homeroom/gethome，未分配时为空） */
  roomId?: string;
  /** 家庭 id */
  homeId?: string;
  /** 家庭名称 */
  homeName?: string;
  /** 局域网 IP（来自 device_list 的 localip，用于 go2rtc 摄像头拉流） */
  localIp?: string;
  /** 是否在线 */
  online: boolean;
  /** 语义能力快照（power/brightness/… 的派生快照，供旧视图/dashboard 使用） */
  props: DeviceProps;
  /** 完整 MiOT 属性列表，驱动详情弹窗与卡片的动态控件 */
  properties: DeviceProperty[];
  /** 当前值快照，key 为 `${siid}.${piid}` */
  state: Record<string, number | boolean | string>;
}

/** 设备能力描述，驱动详情弹窗的动态表单（由 MiOT spec 动态派生） */
export interface DeviceProps {
  /** 开关 */
  power?: boolean;
  /** 亮度（min–max 范围） */
  brightness?: { min: number; max: number };
  /** 色温（min–max 范围） */
  colorTemp?: { min: number; max: number };
  /** 模式列表 */
  mode?: string[];
  /** 湿度 */
  humidity?: boolean;
  /** 温度 */
  temperature?: boolean;
}

/** MiOT 属性格式 → 应用控件类型 */
export type DevicePropertyType = 'bool' | 'number' | 'string';

/**
 * MiOT 属性归一化语义（驱动 buildDeviceProps 与 UI 渲染；其余属性为 'prop'）
 * - power: 开关（开/关）
 * - brightness: 亮度（0–100%）
 * - colorTemp: 色温（开尔文）
 * - mode: 运行模式（制冷/制热/送风…）
 * - fanLevel: 风速等级
 * - targetTemp: 目标温度（用户设定值）
 * - temperature: 当前温度（只读传感器值）
 * - humidity: 当前湿度（只读传感器值）
 * - swing: 摆风（上下/左右扫风）
 * - position: 开合程度（窗帘 0–100%、扫地机位置等）
 * - prop: 其他未归一化的属性
 */
export type DevicePropertyKind =
  | 'power'
  | 'brightness'
  | 'colorTemp'
  | 'mode'
  | 'fanLevel'
  | 'targetTemp'
  | 'temperature'
  | 'humidity'
  | 'swing'
  | 'position'
  | 'prop';

export interface PropertyEnumValue {
  /** 枚举值 */
  value: number | string;
  /** 英文标签 */
  label: string;
  /** 中文标签（来自 multiLanguage zh_cn，缺失时回退英文 label） */
  zhLabel?: string;
}

/**
 * 单个 MiOT 属性对应的应用控件描述
 * 由 miot-spec.org 的 instance JSON 动态解析生成，覆盖所有小米设备的可读写属性。
 */
export interface DeviceProperty {
  /** 稳定 key：`${siid}.${piid}`，同时是 state 的键 */
  key: string;
  /** 属性所属 service id */
  siid: number;
  /** 属性 id（service 内序号） */
  piid: number;
  /** 归一化语义 */
  kind: DevicePropertyKind;
  /** 名称（spec description，UI 层优先按 kind 走 i18n） */
  name: string;
  /** 中文名称 */
  zhName?: string;
  /** 控件类型（bool / number / string） */
  type: DevicePropertyType;
  /** 是否可写 */
  writable: boolean;
  /** 是否可读 */
  readable: boolean;
  /** 单位（如 '%'、'℃'） */
  unit?: string;
  /** 属性的最小值 */
  min?: number;
  /** 属性的最大值 */
  max?: number;
  /** 属性的步进值 */
  step?: number;
  /** enum 属性可选值（来自 value-list） */
  values?: PropertyEnumValue[];
  /** 应用层最小值（如 1） */
  appMin?: number;
  /** 应用层最大值（如 100） */
  appMax?: number;
  /** 应用层步进值 */
  appStep?: number;
}
