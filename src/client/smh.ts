import type { MiotResult, HomeEnvData, ModuleSwitchData, ModuleDevicesData, HomeDataNew, ActData, HomeDataAggregation, WifiHeatmap, OfflineDeviceList } from '../types';
import { miotPost } from '../request';

/* 环境数据（POST /smh/get_home_env_data；data: home_id=家庭 id, owner_id=家庭 owner 的 userId；返回全屋+各房间温度/湿度/PM2.5/CO2 等） */
export async function getHomeEnvData(params: { home_id: number | string, owner_id?: number | string } & Record<string, unknown>, options: { cache?: boolean } & Record<string, unknown> = {}): Promise<MiotResult<HomeEnvData>> {
    return await miotPost<HomeEnvData>('/smh/get_home_env_data', params, { cache: true, ...options });
}

/* 模块开关（POST /smh/get_module_switch；data: uid=当前用户 userId, owner_id=家庭 owner, home_id=家庭 id 数组, platform=平台, get_cariot_dev_order=是否拉车机排序, get_iot_module_order=是否拉 IoT 模块排序） */
export async function getModuleSwitch(params: {
    uid: number | string;
    owner_id: number | string;
    home_id: (number | string)[];
    platform?: string;
    get_cariot_dev_order?: boolean;
    get_iot_module_order?: boolean;
} & Record<string, unknown>, options: { cache?: boolean } & Record<string, unknown> = {}): Promise<MiotResult<ModuleSwitchData>> {
    return await miotPost<ModuleSwitchData>('/smh/get_module_switch', params, { cache: true, ...options });
}

/* 模块设备（POST /smh/get_module_devices；data: home_id=家庭 id, owner_id=家庭 owner, module=模块名/key, ignore_status=是否忽略设备状态刷新, version="8.0"=协议版本） */
export async function getModuleDevices(params: {
    home_id: number | string;
    owner_id: number | string;
    module: string;
    ignore_status?: boolean;
    version?: string;
} & Record<string, unknown>, options: { cache?: boolean } & Record<string, unknown> = {}): Promise<MiotResult<ModuleDevicesData>> {
    return await miotPost<ModuleDevicesData>('/smh/get_module_devices', params, { cache: true, ...options });
}

/* 模块批量状态（POST /smh/module_edit_status_batch；data: owner_id=家庭 owner, home_id=家庭 id, room_id?=房间 id, query=要编辑的状态查询体, merge_room?=无 room_id 时是否合并房间状态） */
export async function moduleEditStatusBatch(params: {
    owner_id: number | string;
    home_id: number | string;
    room_id?: number | string;
    query: Record<string, unknown>;
    merge_room?: boolean;
} & Record<string, unknown>, options: { cache?: boolean } & Record<string, unknown> = {}): Promise<MiotResult<unknown>> {
    return await miotPost<unknown>('/smh/module_edit_status_batch', params, { cache: true, ...options });
}

/* 设模块开关（POST /smh/set_module_switch；data: home_id=家庭 id, owner_id=家庭 owner, status=要设置的模块状态 JSON） */
export async function setModuleSwitch(params: {
    home_id: number | string;
    owner_id: number | string;
    status: Record<string, unknown>;
} & Record<string, unknown>, options: { cache?: boolean } & Record<string, unknown> = {}): Promise<MiotResult<unknown>> {
    return await miotPost<unknown>('/smh/set_module_switch', params, { cache: true, ...options });
}

/* 车机选家（POST /smh/set_module_cariot_select；data: home_id=家庭 id, platform=平台, type="cariot"=车机模块, order_data=车机模块排序数据数组） */
export async function setModuleCariotSelect(params: {
    home_id: number | string;
    platform: string;
    type?: string;
    order_data: unknown[];
} & Record<string, unknown>, options: { cache?: boolean } & Record<string, unknown> = {}): Promise<MiotResult<unknown>> {
    return await miotPost<unknown>('/smh/set_module_cariot_select', params, { cache: true, ...options });
}

/* 家庭综合数据（GET /smh/get_home_data_new？data: home_id=家庭 id, owner_id?=家庭 owner, modules?=模块数组（如 light，默认 ['light']）；家庭综合数据（设备数/在线数/环境聚合） */
export async function getHomeDataNew(params: { home_id: number | string, owner_id?: number | string, modules?: string[] } & Record<string, unknown>, options: { cache?: boolean } & Record<string, unknown> = {}): Promise<MiotResult<HomeDataNew>> {
    return await miotPost<HomeDataNew>('/smh/get_home_data_new', { modules: ['env', 'light', 'curtain', 'camera', ], ...params }, { cache: true, ...options });
}

/* 设备活动数据（GET /smh/get_act_data？data: did=设备 did；设备活动数据（开关次数/能耗） */
export async function getActData(params: { did: string } & Record<string, unknown>, options: { cache?: boolean } & Record<string, unknown> = {}): Promise<MiotResult<ActData>> {
    return await miotPost<ActData>('/smh/get_act_data', params, { cache: true, ...options });
}

/* 家庭数据聚合（GET /smh/get_home_data_aggregation？data: home_id=家庭 id；家庭数据聚合（能耗/统计） */
export async function getHomeDataAggregation(params: { home_id: number | string } & Record<string, unknown>, options: { cache?: boolean } & Record<string, unknown> = {}): Promise<MiotResult<HomeDataAggregation>> {
    return await miotPost<HomeDataAggregation>('/smh/get_home_data_aggregation', params, { cache: true, ...options });
}

/* Wi-Fi 热力图（GET /smh/get_wifi_heatmap？data: did=路由器 did；Wi-Fi 信号热力图） */
export async function getWifiHeatmap(params: { did: string } & Record<string, unknown>, options: { cache?: boolean } & Record<string, unknown> = {}): Promise<MiotResult<WifiHeatmap>> {
    return await miotPost<WifiHeatmap>('/smh/get_wifi_heatmap', params, { cache: true, ...options });
}

/* 离线设备列表（GET /smh/get_offline_device_list？data: home_id=家庭 id；家庭离线设备列表） */
export async function getOfflineDeviceList(params: { home_id: number | string } & Record<string, unknown>, options: { cache?: boolean } & Record<string, unknown> = {}): Promise<MiotResult<OfflineDeviceList>> {
    return await miotPost<OfflineDeviceList>('/smh/get_offline_device_list', params, { cache: true, ...options });
}