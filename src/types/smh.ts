/** 城市环境信息（home_data.city_env_info；is_daytime/图标 URL 等未列字段由索引签名兜底） */
export interface CityEnvInfo {
  /** 天气描述，如「多云」 */
  weather: string;
  /** 城市名 */
  city_name: string;
  /** 温度（℃） */
  temp: string;
  /** 日出时间戳 */
  sunrise_time: string;
  /** 日落时间戳 */
  sunset_time: string;
  /** 其余字段（is_daytime、front_icon_rise/set、wea_groud_* 等 CDN URL） */
  [key: string]: unknown;
}

/** 环境数据（CO2/HCHO/hum/PM25/temp + 范围） */
export interface EnvInfo {
  /** CO2（ppm，字符串） */
  co2: string;
  /** 甲醛（mg/m³，字符串） */
  hcho: string;
  /** 湿度（%） */
  hum: string;
  /** 湿度范围 [min, max] */
  hum_range: [string, string];
  /** PM2.5（μg/m³） */
  pm25: string;
  /** PM2.5 最差值 */
  pm25_worst: string;
  /** 温度（℃） */
  temp: string;
  /** 温度范围 [min, max] */
  temp_range: [string, string];
}

/** 房屋环境数据（/smh/get_home_env_data 顶层） */
export interface HomeEnvData {
  /** 房屋维度：城市天气 + 全屋环境 */
  home_data: {
    city_env_info: CityEnvInfo;
    env_info: EnvInfo;
  };
  list: unknown[];
  polling_interval: number | string;
  /** 各房间环境数据 */
  room_data: RoomEnvData[];
}

/** 房间环境数据 */
export interface RoomEnvData {
  env_info: EnvInfo;
  room_id: number | string;
  room_name: string;
}

/** 模块开关数据（get_module_switch 返回，格式由服务端约定，按需放宽字段） */
export interface ModuleSwitchData {
  /** 各模块开关状态（module_key → 状态值） */
  [key: string]: unknown;
}

/** 模块设备数据（get_module_devices 返回，格式由服务端约定） */
export interface ModuleDevicesData {
  /** 模块下的设备列表 */
  list?: unknown[];
  /** 模块下设备数量 */
  count?: number;
  [key: string]: unknown;
}

/** 家庭综合数据（get_home_data_new 返回，格式由服务端约定） */
export interface HomeDataNew {
  [key: string]: unknown;
}

/** 设备活动数据（get_act_data 返回：开关次数/能耗等） */
export interface ActData {
  [key: string]: unknown;
}

/** 家庭数据聚合（get_home_data_aggregation 返回：能耗/统计等） */
export interface HomeDataAggregation {
  [key: string]: unknown;
}

/** Wi-Fi 热力图（get_wifi_heatmap 返回：Wi-Fi 信号热力图） */
export interface WifiHeatmap {
  [key: string]: unknown;
}

/** 离线设备列表（get_offline_device_list 返回） */
export interface OfflineDeviceList {
  /** 离线设备列表 */
  list?: unknown[];
  [key: string]: unknown;
}

export type Widget =
  | 'temp'
  | 'pm25'
  | 'light'
  | 'curtain'
  | 'security'
  | 'fault'
  | 'working'
  | 'hum'
  | 'co2'
  | 'hcho'
  | 'consumable';

/** 仪表盘卡片显隐（set_dashboard_status 的 widgets：显示 / 隐藏卡片列表） */
export interface DashboardWidgets {
  /** 显示卡片（如 temp / pm25 / light / curtain / security / fault / working / hum） */
  display_widgets: string[];
  /** 隐藏卡片（如 co2 / hcho / consumable） */
  hidden_widgets: string[];
}

/** 仪表盘状态（get_dashboard_status 返回） */
export interface DashboardStatusData {
  [key: string]: unknown;
}

/** 场景状态（get_scene_status 返回） */
export interface SceneStatusData {
  [key: string]: unknown;
}

/** 场景模块状态（get_scene_module_status 返回） */
export interface SceneModuleStatusData {
  [key: string]: unknown;
}

/** 环境设备（get_env_device 返回） */
export interface EnvDeviceData {
  [key: string]: unknown;
}

/** 通用状态（get_status 返回） */
export interface StatusData {
  [key: string]: unknown;
}

/** 安全设备（get_security_device 返回） */
export interface SecurityDeviceData {
  [key: string]: unknown;
}

/** 控制环境设备（get_control_env_device 返回） */
export interface ControlEnvDeviceData {
  [key: string]: unknown;
}

/** 网络忽略设备（get_ignore_network_devices 返回） */
export interface IgnoreNetworkDevicesData {
  [key: string]: unknown;
}

/** 模块变更设备（get_module_alter_devices 返回） */
export interface ModuleAlterDevicesData {
  [key: string]: unknown;
}

/** 模块可移除设备（get_module_removable_devices 返回） */
export interface ModuleRemovableDevicesData {
  [key: string]: unknown;
}

/** 环境曲线房间（get_env_curve_alter_rooms 返回） */
export interface EnvCurveAlterRoomsData {
  [key: string]: unknown;
}
