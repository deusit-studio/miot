import type { MiotResult, HomeEnvData, ModuleSwitchData, ModuleDevicesData, HomeDataNew, ActData, HomeDataAggregation, WifiHeatmap, OfflineDeviceList, DashboardStatusData, DashboardWidgets, SceneStatusData, SceneModuleStatusData, EnvDeviceData, StatusData, SecurityDeviceData, ControlEnvDeviceData, IgnoreNetworkDevicesData, ModuleAlterDevicesData, ModuleRemovableDevicesData, EnvCurveAlterRoomsData } from '../types';
import { miotPost } from '../request';

/**
 * 环境数据
 * 返回全屋+各房间温度/湿度 等
 *
 * 端点：/smh/get_home_env_data
 * data：home_id=家庭 id, owner_id=家庭 owner 的 userId
 *
 * @param params - 请求参数
 * @returns MiotResult<HomeEnvData>
 */
export async function getHomeEnvData(params: { home_id: number | string, owner_id?: number | string } & Record<string, unknown>, options: { cache?: boolean } & Record<string, unknown> = {}): Promise<MiotResult<HomeEnvData>> {
    return await miotPost<HomeEnvData>('/smh/get_home_env_data', params, { cache: true, ...options });
}

/**
 * 家庭综合数据 ?
 * 家庭综合数据 各模块（env/light/curtain/camera/energy）全屋 + 房间数据聚合，
 * 同时返回场景（scenes_status）与模块卡片状态（modules_status）
 *
 * 端点：/smh/get_home_data_new
 * data：home_id=家庭 id, owner_id?=家庭 owner, modules?=模块数组（默认 ['env', 'light', 'curtain', 'camera']）,
 *       version?=协议版本（如 "11.9"，决定服务端返回结构）
 *
 * @param params - 请求参数
 * @returns MiotResult<HomeDataNew>
 */
export async function getHomeDataNew(params: { home_id: number | string, owner_id?: number | string, modules?: ('env' | 'light' | 'curtain' | 'camera' | 'energy')[], version?: string } & Record<string, unknown>, options: { cache?: boolean } & Record<string, unknown> = {}): Promise<MiotResult<HomeDataNew>> {
    return await miotPost<HomeDataNew>('/smh/get_home_data_new', { modules: ['env', 'light', 'curtain', 'camera'], version: '11.9', ...params }, { cache: true, ...options });
}

/**
 * 家庭数据聚合 ?
 * 家庭数据聚合 能耗/统计
 *
 * 端点：/smh/get_home_data_aggregation
 * data：home_id=家庭 id
 *
 * @param params - 请求参数
 * @returns MiotResult<HomeDataAggregation>
 */
export async function getHomeDataAggregation(params: { home_id: number | string } & Record<string, unknown>, options: { cache?: boolean } & Record<string, unknown> = {}): Promise<MiotResult<HomeDataAggregation>> {
    return await miotPost<HomeDataAggregation>('/smh/get_home_data_aggregation', params, { cache: true, ...options });
}

/**
 * 模块开关
 *
 * 端点：/smh/get_module_switch
 * data：uid=当前用户 userId, owner_id=家庭 owner, home_id=家庭 id 数组, platform=平台, get_cariot_dev_order=是否拉车机排序, get_iot_module_order=是否拉 IoT 模块排序
 *
 * @returns MiotResult<ModuleSwitchData>
 */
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

/**
 * 模块设备
 *
 * 端点：/smh/get_module_devices
 * data：home_id=家庭 id, owner_id=家庭 owner, module=模块名/key, ignore_status=是否忽略设备状态刷新, version="8.0"=协议版本
 *
 * @returns MiotResult<ModuleDevicesData>
 */
export async function getModuleDevices(params: {
    home_id: number | string;
    owner_id: number | string;
    module: string;
    ignore_status?: boolean;
    version?: string;
} & Record<string, unknown>, options: { cache?: boolean } & Record<string, unknown> = {}): Promise<MiotResult<ModuleDevicesData>> {
    return await miotPost<ModuleDevicesData>('/smh/get_module_devices', params, { cache: true, ...options });
}

/**
 * 模块批量状态
 *
 * 端点：/smh/module_edit_status_batch
 * data：owner_id=家庭 owner, home_id=家庭 id, room_id?=房间 id, query=要编辑的状态查询体, merge_room?=无 room_id 时是否合并房间状态
 *
 * @returns MiotResult<unknown>
 */
export async function moduleEditStatusBatch(params: {
    owner_id: number | string;
    home_id: number | string;
    room_id?: number | string;
    query: Record<string, unknown>;
    merge_room?: boolean;
} & Record<string, unknown>, options: { cache?: boolean } & Record<string, unknown> = {}): Promise<MiotResult<unknown>> {
    return await miotPost<unknown>('/smh/module_edit_status_batch', params, { cache: true, ...options });
}

/**
 * 设模块开关
 *
 * 端点：/smh/set_module_switch
 * data：home_id=家庭 id, owner_id=家庭 owner, status=要设置的模块状态 JSON
 *
 * @returns MiotResult<unknown>
 */
export async function setModuleSwitch(params: {
    home_id: number | string;
    owner_id: number | string;
    status: Record<string, unknown>;
} & Record<string, unknown>, options: { cache?: boolean } & Record<string, unknown> = {}): Promise<MiotResult<unknown>> {
    return await miotPost<unknown>('/smh/set_module_switch', params, { cache: true, ...options });
}

/**
 * 车机选家
 *
 * 端点：/smh/set_module_cariot_select
 * data：home_id=家庭 id, platform=平台, type="cariot"=车机模块, order_data=车机模块排序数据数组
 *
 * @returns MiotResult<unknown>
 */
export async function setModuleCariotSelect(params: {
    home_id: number | string;
    platform: string;
    type?: string;
    order_data: unknown[];
} & Record<string, unknown>, options: { cache?: boolean } & Record<string, unknown> = {}): Promise<MiotResult<unknown>> {
    return await miotPost<unknown>('/smh/set_module_cariot_select', params, { cache: true, ...options });
}

/**
 * 设备活动数据 ？
 * 设备活动数据 开关次数/能耗
 *
 * 端点：/smh/get_act_data
 * data：did=设备 did
 *
 * @param params - 请求参数
 * @returns MiotResult<ActData>
 */
export async function getActData(params: { did: string } & Record<string, unknown>, options: { cache?: boolean } & Record<string, unknown> = {}): Promise<MiotResult<ActData>> {
    return await miotPost<ActData>('/smh/get_act_data', params, { cache: true, ...options });
}

/**
 * Wi-Fi 热力图 ？
 * Wi-Fi 信号热力图
 *
 * 端点：/smh/get_wifi_heatmap
 * data：did=路由器 did
 *
 * @param params - 请求参数
 * @returns MiotResult<WifiHeatmap>
 */
export async function getWifiHeatmap(params: { did: string } & Record<string, unknown>, options: { cache?: boolean } & Record<string, unknown> = {}): Promise<MiotResult<WifiHeatmap>> {
    return await miotPost<WifiHeatmap>('/smh/get_wifi_heatmap', params, { cache: true, ...options });
}

/**
 * 离线设备列表
 * 首页「长期离线设备」卡片的数据源
 *
 * 端点：/smh/get_offline_device_list
 * data：owner_uid(家庭 owner uid = home.uid)、home_id(家庭 id)
 *
 * @param params - 请求参数
 * - {number|string} params.owner_uid - 家庭 owner uid = home.uid
 * - {number|string} params.home_id - 家庭 id = home.id
 * @returns MiotResult<OfflineDeviceList>
 */
export async function getOfflineDeviceList(params: { owner_uid: number | string, home_id: number | string } & Record<string, unknown>, options: { cache?: boolean } & Record<string, unknown> = {}): Promise<MiotResult<OfflineDeviceList>> {
    return await miotPost<OfflineDeviceList>('/smh/get_offline_device_list', params, { cache: true, ...options });
}

// ---------------------------------------------------------------------------
// 仪表盘卡片
// ---------------------------------------------------------------------------

/**
 * 仪表盘状态
 * 首页仪表盘各卡片状态聚合
 *
 * 端点：/smh/get_dashboard_status
 * data：home_id=家庭 id, owner_uid=家庭 owner uid
 *
 * @param params - 请求参数
 * @returns MiotResult<DashboardStatusData>
 */
export async function getDashboardStatus(params: { home_id: number | string, owner_uid?: number | string } & Record<string, unknown>, options: { cache?: boolean } & Record<string, unknown> = {}): Promise<MiotResult<DashboardStatusData>> {
    return await miotPost<DashboardStatusData>('/smh/get_dashboard_status', params, { cache: true, ...options });
}

/**
 * 设仪表盘状态
 * 保存仪表盘卡片显隐
 *
 * 端点：/smh/set_dashboard_status
 * data：home_id=家庭 id, owner_uid=家庭 owner uid, switch_status=总开关, widgets=卡片显隐（display/hidden）
 *
 * @returns MiotResult<unknown>
 */
export async function setDashboardStatus(params: { home_id: number | string, owner_uid?: number | string, switch_status?: boolean, widgets: DashboardWidgets } & Record<string, unknown>, options: { cache?: boolean } & Record<string, unknown> = {}): Promise<MiotResult<unknown>> {
    const { widgets, ...rest } = params;
    return await miotPost<unknown>('/smh/set_dashboard_status', { switch_status: true, ...rest, widgets }, { ...options });
}

// ---------------------------------------------------------------------------
// 场景卡片
// ---------------------------------------------------------------------------

/**
 * 场景状态
 * 场景卡片状态 场景数/最近执行
 *
 * 端点：/smh/get_scene_status
 * data：home_id=家庭 id, owner_uid=家庭 owner uid
 *
 * @param params - 请求参数
 * @returns MiotResult<SceneStatusData>
 */
export async function getSceneStatus(params: { home_id: number | string, owner_uid?: number | string } & Record<string, unknown>, options: { cache?: boolean } & Record<string, unknown> = {}): Promise<MiotResult<SceneStatusData>> {
    return await miotPost<SceneStatusData>('/smh/get_scene_status', params, { cache: true, ...options });
}

/**
 * 设场景状态
 * 保存场景卡片配置
 *
 * 端点：/smh/set_scene_status
 * data：home_id=家庭 id, 场景状态 JSON
 *
 * @param params - 请求参数
 * @returns MiotResult<unknown>
 */
export async function setSceneStatus(params: { home_id: number | string, status: Record<string, unknown> } & Record<string, unknown>, options: { cache?: boolean } & Record<string, unknown> = {}): Promise<MiotResult<unknown>> {
    return await miotPost<unknown>('/smh/set_scene_status', params, { ...options });
}

/**
 * 场景模块状态
 * 场景模块 模块场景卡片 状态
 *
 * 端点：/smh/get_scene_module_status
 * data：home_id=家庭 id, owner_uid=家庭 owner uid
 *
 * @param params - 请求参数
 * @returns MiotResult<SceneModuleStatusData>
 */
export async function getSceneModuleStatus(params: { home_id: number | string, owner_uid?: number | string } & Record<string, unknown>, options: { cache?: boolean } & Record<string, unknown> = {}): Promise<MiotResult<SceneModuleStatusData>> {
    return await miotPost<SceneModuleStatusData>('/smh/get_scene_module_status', params, { cache: true, ...options });
}

/**
 * 设场景模块状态
 *
 * 端点：/smh/set_scene_module_status
 * data：home_id=家庭 id, 模块场景状态 JSON
 *
 * @param params - 请求参数
 * @returns MiotResult<unknown>
 */
export async function setSceneModuleStatus(params: { home_id: number | string, status: Record<string, unknown> } & Record<string, unknown>, options: { cache?: boolean } & Record<string, unknown> = {}): Promise<MiotResult<unknown>> {
    return await miotPost<unknown>('/smh/set_scene_module_status', params, { ...options });
}

// ---------------------------------------------------------------------------
// 环境设备
// ---------------------------------------------------------------------------

/**
 * 环境设备
 * 环境传感器设备列表 温湿度
 *
 * 端点：/smh/get_env_device
 * data：home_id=家庭 id, owner_uid=家庭 owner uid
 *
 * @param params - 请求参数
 * @returns MiotResult<EnvDeviceData>
 */
export async function getEnvDevice(params: { home_id: number | string, owner_uid?: number | string } & Record<string, unknown>, options: { cache?: boolean } & Record<string, unknown> = {}): Promise<MiotResult<EnvDeviceData>> {
    return await miotPost<EnvDeviceData>('/smh/get_env_device', params, { cache: true, ...options });
}

/**
 * 设环境设备
 *
 * 端点：/smh/set_env_device
 * data：home_id=家庭 id, 环境设备配置 JSON
 *
 * @param params - 请求参数
 * @returns MiotResult<unknown>
 */
export async function setEnvDevice(params: { home_id: number | string, status: Record<string, unknown> } & Record<string, unknown>, options: { cache?: boolean } & Record<string, unknown> = {}): Promise<MiotResult<unknown>> {
    return await miotPost<unknown>('/smh/set_env_device', params, { ...options });
}

/**
 * 通用状态
 * 家庭通用状态 路由表注册，无构造点
 *
 * 端点：/smh/get_status
 * data：home_id=家庭 id
 *
 * @param params - 请求参数
 * @returns MiotResult<StatusData>
 */
export async function getStatus(params: { home_id: number | string } & Record<string, unknown>, options: { cache?: boolean } & Record<string, unknown> = {}): Promise<MiotResult<StatusData>> {
    return await miotPost<StatusData>('/smh/get_status', params, { cache: true, ...options });
}

// ---------------------------------------------------------------------------
// 安防设备
// ---------------------------------------------------------------------------

/**
 * 安全设备
 * 安防设备状态 门窗磁/烟感
 *
 * 端点：/smh/get_security_device
 * data：home_id=家庭 id, owner_uid=家庭 owner uid
 *
 * @param params - 请求参数
 * @returns MiotResult<SecurityDeviceData>
 */
export async function getSecurityDevice(params: { home_id: number | string, owner_uid?: number | string } & Record<string, unknown>, options: { cache?: boolean } & Record<string, unknown> = {}): Promise<MiotResult<SecurityDeviceData>> {
    return await miotPost<SecurityDeviceData>('/smh/get_security_device', params, { cache: true, ...options });
}

/**
 * 控制环境设备
 * 可控环境设备 空调/净化器
 *
 * 端点：/smh/get_control_env_device
 * data：home_id=家庭 id, owner_uid=家庭 owner uid
 *
 * @param params - 请求参数
 * @returns MiotResult<ControlEnvDeviceData>
 */
export async function getControlEnvDevice(params: { home_id: number | string, owner_uid?: number | string } & Record<string, unknown>, options: { cache?: boolean } & Record<string, unknown> = {}): Promise<MiotResult<ControlEnvDeviceData>> {
    return await miotPost<ControlEnvDeviceData>('/smh/get_control_env_device', params, { cache: true, ...options });
}

// ---------------------------------------------------------------------------
// 网络忽略设备
// ---------------------------------------------------------------------------

/**
 * 网络忽略设备
 * 被 App 忽略联网的设备列表
 *
 * 端点：/smh/get_ignore_network_devices
 * data：owner_uid=家庭 owner uid, home_id=家庭 id
 *
 * @param params - 请求参数
 * @returns MiotResult<IgnoreNetworkDevicesData>
 */
export async function getIgnoreNetworkDevices(params: { owner_uid?: number | string, home_id: number | string } & Record<string, unknown>, options: { cache?: boolean } & Record<string, unknown> = {}): Promise<MiotResult<IgnoreNetworkDevicesData>> {
    return await miotPost<IgnoreNetworkDevicesData>('/smh/get_ignore_network_devices', params, { cache: true, ...options });
}

/**
 * 批量设忽略网络设备
 * 批量标记忽略联网的设备
 *
 * 端点：/smh/batch_set_ignore_network_devices
 * data：owner_uid=家庭 owner uid, home_id=家庭 id, dids=did 数组
 *
 * @param params - 请求参数
 * @returns MiotResult<unknown>
 */
export async function batchSetIgnoreNetworkDevices(params: { owner_uid?: number | string, home_id: number | string, dids: string[] } & Record<string, unknown>, options: { cache?: boolean } & Record<string, unknown> = {}): Promise<MiotResult<unknown>> {
    return await miotPost<unknown>('/smh/batch_set_ignore_network_devices', params, { ...options });
}

/**
 * 删除活动数据
 * 批量删除设备活动数据
 *
 * 端点：/smh/batch_del_act_data
 * data：home_id=家庭 id, dids=did 数组, type=数据类型
 *
 * @param params - 请求参数
 * @returns MiotResult<unknown>
 */
export async function batchDelActData(params: { home_id: number | string, dids: string[], type?: string } & Record<string, unknown>, options: { cache?: boolean } & Record<string, unknown> = {}): Promise<MiotResult<unknown>> {
    return await miotPost<unknown>('/smh/batch_del_act_data', params, { ...options });
}

// ---------------------------------------------------------------------------
// 模块变更 / 可移除设备
// ---------------------------------------------------------------------------

/**
 * 模块变更设备
 * 模块内设备排序变更
 *
 * 端点：/smh/get_module_alter_devices
 * data：home_id=家庭 id, owner_uid=家庭 owner uid
 *
 * @param params - 请求参数
 * @returns MiotResult<ModuleAlterDevicesData>
 */
export async function getModuleAlterDevices(params: { home_id: number | string, owner_uid?: number | string } & Record<string, unknown>, options: { cache?: boolean } & Record<string, unknown> = {}): Promise<MiotResult<ModuleAlterDevicesData>> {
    return await miotPost<ModuleAlterDevicesData>('/smh/get_module_alter_devices', params, { cache: true, ...options });
}

/**
 * 模块可移除设备
 * 可从模块移除的设备
 *
 * 端点：/smh/get_module_removable_devices
 * data：home_id=家庭 id, owner_uid=家庭 owner uid
 *
 * @param params - 请求参数
 * @returns MiotResult<ModuleRemovableDevicesData>
 */
export async function getModuleRemovableDevices(params: { home_id: number | string, owner_uid?: number | string } & Record<string, unknown>, options: { cache?: boolean } & Record<string, unknown> = {}): Promise<MiotResult<ModuleRemovableDevicesData>> {
    return await miotPost<ModuleRemovableDevicesData>('/smh/get_module_removable_devices', params, { cache: true, ...options });
}

/**
 * 设模块设备
 *
 * 端点：/smh/set_module_devices
 * data：home_id=家庭 id, owner_uid=家庭 owner uid, devices=模块设备 JSON（模块→设备映射
 *
 * @param params - 请求参数
 * @returns MiotResult<unknown>
 */
export async function setModuleDevices(params: { home_id: number | string, owner_uid?: number | string, devices: Record<string, unknown> } & Record<string, unknown>, options: { cache?: boolean } & Record<string, unknown> = {}): Promise<MiotResult<unknown>> {
    return await miotPost<unknown>('/smh/set_module_devices', params, { ...options });
}

// ---------------------------------------------------------------------------
// 环境曲线房间
// ---------------------------------------------------------------------------

/**
 * 环境曲线房间
 * 环境曲线按房间聚合
 *
 * 端点：/smh/get_env_curve_alter_rooms
 * data：home_id=家庭 id, owner_uid=家庭 owner uid
 *
 * @param params - 请求参数
 * @returns MiotResult<EnvCurveAlterRoomsData>
 */
export async function getEnvCurveAlterRooms(params: { home_id: number | string, owner_uid?: number | string } & Record<string, unknown>, options: { cache?: boolean } & Record<string, unknown> = {}): Promise<MiotResult<EnvCurveAlterRoomsData>> {
    return await miotPost<EnvCurveAlterRoomsData>('/smh/get_env_curve_alter_rooms', params, { cache: true, ...options });
}

/**
 * 设环境曲线房间
 *
 * 端点：/smh/set_env_curve_room
 * data：home_id=家庭 id, room=环境曲线房间配置 JSON
 *
 * @param params - 请求参数
 * @returns MiotResult<unknown>
 */
export async function setEnvCurveRoom(params: { home_id: number | string, room: Record<string, unknown> } & Record<string, unknown>, options: { cache?: boolean } & Record<string, unknown> = {}): Promise<MiotResult<unknown>> {
    return await miotPost<unknown>('/smh/set_env_curve_room', params, { ...options });
}

// ---------------------------------------------------------------------------
// 模块卡片缩放 / 顺序
// ---------------------------------------------------------------------------

/**
 * 设模块卡片缩放
 *
 * 端点：/smh/set_modules_card_scale
 * data：home_id=家庭 id, scale=各模块卡片缩放比例 JSONObject
 *
 * @param params - 请求参数
 * @returns MiotResult<unknown>
 */
export async function setModulesCardScale(params: { home_id: number | string, scale: Record<string, unknown> } & Record<string, unknown>, options: { cache?: boolean } & Record<string, unknown> = {}): Promise<MiotResult<unknown>> {
    return await miotPost<unknown>('/smh/set_modules_card_scale', params, { ...options });
}

/**
 * 设模块顺序
 * 保存首页模块卡片顺序
 *
 * 端点：/smh/set_modules_order
 * data：home_id=家庭 id, order_data=模块顺序 JSON
 *
 * @param params - 请求参数
 * @returns MiotResult<unknown>
 */
export async function setModulesOrder(params: { home_id: number | string, order_data: unknown } & Record<string, unknown>, options: { cache?: boolean } & Record<string, unknown> = {}): Promise<MiotResult<unknown>> {
    return await miotPost<unknown>('/smh/set_modules_order', params, { ...options });
}