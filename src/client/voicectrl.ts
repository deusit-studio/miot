/**
 * 语音控制（API.md 9.2 /v2/voicectrl/*）。
 */

import { miotPost } from '../request';
import type {
    AiCateDevlistParams, AiCategoryParams, AiDeviceTipsParams,
    GetAuthSceneDeviceParams, GetRoomMaindevParams, GetVoiceDeviceAuthParams,
    GetVoiceMainDevListParams, SetRoomMaindevParams, UpdateAuthSceneParams,
    UpdateAuthSceneDeviceNewParams, UpdateVoiceDeviceAuthParams,
} from '../types';

async function postVoice<T = unknown>(path: string, data: unknown): Promise<T> {
    const json = await miotPost<T>(path, data);
    return json.result as T;
}

/**
 * AI 分类设备列表 POST
 *
 * 端点：/v2/voicectrl/ai_cate_devlist
 * data：did, room_id
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function aiCateDevlist(data: AiCateDevlistParams): Promise<unknown> {
    return postVoice('/v2/voicectrl/ai_cate_devlist', data);
}

/**
 * AI 分类 POST
 *
 * 端点：/v2/voicectrl/ai_category
 * data：address, allRoomBackground, app_ver, city_id
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function aiCategory(data: AiCategoryParams): Promise<unknown> {
    return postVoice('/v2/voicectrl/ai_category', data);
}

/**
 * AI 设备提示 POST
 *
 * 端点：/v2/voicectrl/ai_device_tips
 * data：ctrl_did, device_id, dids, env, member_uid, permit_level, tip_type, to_home_id, to_owner, to_room_id
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function aiDeviceTips(data: AiDeviceTipsParams): Promise<unknown> {
    return postVoice('/v2/voicectrl/ai_device_tips', data);
}

/**
 * 授权场景设备 POST
 *
 * 端点：/v2/voicectrl/get_auth_scene_device
 * data：scene_ids, uid
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function getAuthSceneDevice(data: GetAuthSceneDeviceParams): Promise<unknown> {
    return postVoice('/v2/voicectrl/get_auth_scene_device', data);
}

/**
 * 房间主设备 POST
 *
 * 端点：/v2/voicectrl/get_room_maindev
 * data：room_id
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function getRoomMaindev(data: GetRoomMaindevParams): Promise<unknown> {
    return postVoice('/v2/voicectrl/get_room_maindev', data);
}

/**
 * 设备授权 POST
 *
 * 端点：/v2/voicectrl/get_voice_device_auth
 * data：ctrl_device_detail, voice_did, voice_model
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function getVoiceDeviceAuth(data: GetVoiceDeviceAuthParams): Promise<unknown> {
    return postVoice('/v2/voicectrl/get_voice_device_auth', data);
}

/**
 * 主设备列表 POST
 *
 * 端点：/v2/voicectrl/get_voice_main_dev_list
 * data：ctrl_device_detail, did, time
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function getVoiceMainDevList(data: GetVoiceMainDevListParams): Promise<unknown> {
    return postVoice('/v2/voicectrl/get_voice_main_dev_list', data);
}

/**
 * 设房间主设备 POST
 *
 * 端点：/v2/voicectrl/set_room_maindev
 * data：ctrl_dids, desc, detail, did, use_default
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function setRoomMaindev(data: SetRoomMaindevParams): Promise<unknown> {
    return postVoice('/v2/voicectrl/set_room_maindev', data);
}

/**
 * 更新授权场景 POST
 *
 * 端点：/v2/voicectrl/update_auth_scene
 * data：authdata, deny_scenes, voice_device_model
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function updateAuthScene(data: UpdateAuthSceneParams): Promise<unknown> {
    return postVoice('/v2/voicectrl/update_auth_scene', data);
}

/**
 * 更新授权设备 POST
 *
 * 端点：/v2/voicectrl/update_auth_scene_device_new
 * data：authdata, is_allow, uid, voice_dev_id
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function updateAuthSceneDeviceNew(data: UpdateAuthSceneDeviceNewParams): Promise<unknown> {
    return postVoice('/v2/voicectrl/update_auth_scene_device_new', data);
}

/**
 * 更新设备授权 POST
 *
 * 端点：/v2/voicectrl/update_voice_device_auth
 * data：见 API.md 9.2
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function updateVoiceDeviceAuth(data: UpdateVoiceDeviceAuthParams): Promise<unknown> {
    return postVoice('/v2/voicectrl/update_voice_device_auth', data);
}
