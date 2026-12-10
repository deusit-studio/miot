/**
 * 产品 / 插件 / 房间选项 / 路由 / NFC / 华米 / 开发者 / oauth / 车机 / 红外 / 版本（API.md 9.5–9.10）。
 */

import { miotPost } from '../request';
import type { FetchPluginParams, RoomAvaiableOptionsParams, RoomDeviceDescriptionParams, RoomDeviceDescriptionsByHomeParams, RouterApplyLocalPwdParams, RouterCancelConfigParams, NfcGetDeviceConnectInfoParams, NfcRunSceneParams, HuamiGetBrandSignParams, OAuthGetStatesParams, UserEventSubParams, UserEventUnsubParams, CheckUpgradeExperienceParams, ReportVersionParams } from '../types';

async function postExt<T = unknown>(path: string, data: unknown): Promise<T> {
    const json = await miotPost<T>(path, data);
    return json.result as T;
}

// ---------------------------------------------------------------------------
// 产品 / 插件（9.5）
// ---------------------------------------------------------------------------

/** 分类 v3（POST /v2/product/category_v3；data: did） */
export async function productCategoryV3(did: string): Promise<unknown> {
    return postExt('/v2/product/category_v3', { did });
}

/** 品牌（POST /v2/product/get_product_brands；data: latitude, longitude） */
export async function getProductBrands(data: unknown): Promise<unknown> {
    return postExt('/v2/product/get_product_brands', data);
}

/** 拉插件（POST /v2/plugin/fetch_plugin；data: 见 FetchPluginParams） */
export async function fetchPlugin(data: FetchPluginParams): Promise<unknown> {
    return postExt('/v2/plugin/fetch_plugin', data);
}

/** 插件状态上报（POST /v2/plugin/flag_upload_status） */
export async function pluginFlagUploadStatus(data: unknown): Promise<unknown> {
    return postExt('/v2/plugin/flag_upload_status', data);
}

/** 预签名 URL（POST /v2/plugin/gen_presigned_url） */
export async function pluginGenPresignedUrl(data: unknown): Promise<unknown> {
    return postExt('/v2/plugin/gen_presigned_url', data);
}

// ---------------------------------------------------------------------------
// 房间选项 / 路由 / NFC（9.6）
// ---------------------------------------------------------------------------

/** 可用选项（POST /v2/room/avaiable_options；data: msgIds） */
export async function roomAvaiableOptions(data: RoomAvaiableOptionsParams): Promise<unknown> {
    return postExt('/v2/room/avaiable_options', data);
}

/** 设备描述（POST /v2/room/device_description；data: ownerId） */
export async function roomDeviceDescription(data: RoomDeviceDescriptionParams): Promise<unknown> {
    return postExt('/v2/room/device_description', data);
}

/** 按家庭设备描述（POST /v2/room/device_descriptions_by_home；data: fetch_home, home_id, ownerId） */
export async function roomDeviceDescriptionsByHome(data: RoomDeviceDescriptionsByHomeParams): Promise<unknown> {
    return postExt('/v2/room/device_descriptions_by_home', data);
}

/** 路由本地密码（POST /v2/router/apply_local_pwd；data: app_pub, router_id） */
export async function routerApplyLocalPwd(data: RouterApplyLocalPwdParams): Promise<unknown> {
    return postExt('/v2/router/apply_local_pwd', data);
}

/** 取消配置（POST /v2/router/cancel_config；data: dev_offline_push_switch, dev_un_read_tip, device_setting, did, router_did） */
export async function routerCancelConfig(data: RouterCancelConfigParams): Promise<unknown> {
    return postExt('/v2/router/cancel_config', data);
}

/** NFC 连接信息（POST /v2/nfctag/get_device_connect_info；data: dids） */
export async function nfcGetDeviceConnectInfo(data: NfcGetDeviceConnectInfoParams): Promise<unknown> {
    return postExt('/v2/nfctag/get_device_connect_info', data);
}

/** NFC 执行场景（POST /v2/nfctag/run_scene；data: dids） */
export async function nfcRunScene(data: NfcRunSceneParams): Promise<unknown> {
    return postExt('/v2/nfctag/run_scene', data);
}

// ---------------------------------------------------------------------------
// 其它（9.6 尾部 + 9.7 车机 + 9.8 红外 + 9.9 推送 + 9.10 版本）
// ---------------------------------------------------------------------------

/** 华米品牌签名（POST /v2/huami/get_brand_sign；data: appid, publickeyhash, random） */
export async function huamiGetBrandSign(data: HuamiGetBrandSignParams): Promise<unknown> {
    return postExt('/v2/huami/get_brand_sign', data);
}

/** 白名单（POST /v2/developer/get_whitelist；data: uid） */
export async function developerGetWhitelist(data: unknown): Promise<unknown> {
    return postExt('/v2/developer/get_whitelist', data);
}

/** miot-spec 语音设备（POST /v2/miotspec/voice_device_list；data: ctrl_did, dids） */
export async function miotspecVoiceDeviceList(data: unknown): Promise<unknown> {
    return postExt('/v2/miotspec/voice_device_list', data);
}

/** OAuth 状态（POST /v2/oauth/getstates；data: command, sender） */
export async function oauthGetStates(data: OAuthGetStatesParams): Promise<unknown> {
    return postExt('/v2/oauth/getstates', data);
}

/** 车机设备列表（POST /v2/cariot/*；data: 见 API.md 9.7 car_id/home_id/owner_id/state/status） */
export async function cariotDeviceList(data: unknown): Promise<unknown> {
    return postExt('/v2/cariot/cariot_device_list', data);
}

/** 车机家庭（POST /v2/cariot/carhome_device_list） */
export async function cariotCarhomeDeviceList(data: unknown): Promise<unknown> {
    return postExt('/v2/cariot/carhome_device_list', data);
}

/** 车机模型列表（POST /v2/cariot/model/cariot_list；data: car_model_infos） */
export async function cariotModelList(data: unknown): Promise<unknown> {
    return postExt('/v2/cariot/model/cariot_list', data);
}

/** 红外控制器列表（POST /v2/irdevice/controllers） */
export async function irControllers(params: Record<string, unknown> = {}): Promise<unknown> {
    return postExt('/v2/irdevice/controllers', params);
}

/** 红外按键（POST /v2/irdevice/controller/keys） */
export async function irControllerKeys(params: Record<string, unknown>): Promise<unknown> {
    return postExt('/v2/irdevice/controller/keys', params);
}

/** 红外点击（POST /v2/irdevice/controller/key/click） */
export async function irKeyClick(params: Record<string, unknown>): Promise<unknown> {
    return postExt('/v2/irdevice/controller/key/click', params);
}

/** 红外发送（POST /v2/irdevice/send_key） */
export async function irSendKey(params: Record<string, unknown>): Promise<unknown> {
    return postExt('/v2/irdevice/send_key', params);
}

/** 订阅用户事件（POST /v2/mipush/user_event_sub；data: 见 UserEventSubParams） */
export async function userEventSub(data: UserEventSubParams): Promise<unknown> {
    return postExt('/v2/mipush/user_event_sub', data);
}

/** 取消订阅用户事件（POST /v2/mipush/user_event_unsub） */
export async function userEventUnsub(data: UserEventUnsubParams): Promise<unknown> {
    return postExt('/v2/mipush/user_event_unsub', data);
}

/** 升级体验检查（POST /v2/version/check_upgrade_experience；data: 见 CheckUpgradeExperienceParams） */
export async function checkUpgradeExperience(data: CheckUpgradeExperienceParams): Promise<unknown> {
    return postExt('/v2/version/check_upgrade_experience', data);
}

/** 版本上报（POST /v2/version/report_version；data: 见 ReportVersionParams） */
export async function reportVersion(data: ReportVersionParams): Promise<unknown> {
    return postExt('/v2/version/report_version', data);
}
