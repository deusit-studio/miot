/**
 * Mi Home 场景操作 —— 列表 / 执行 / CRUD。
 *
 * 全部走米家 AppSceneService 网关（RC4 加密协议，经 request.ts 的 miotPost POST 到 api.io.mi.com/app）：
 *   GetManualSceneList → 手动场景列表（对应米家 App「场景」页）
 *   NewRunScene        → 执行手动场景
 *   NewCreateScene     → 创建手动场景
 *   NewUpdateScene     → 更新手动场景
 *   DeleteScene        → 删除手动场景
 *   老接口 /scene/*     → 编辑/执行/删除/推荐等
 *
 * 请求体字段为 snake_case（AppSceneService 网关约定）。
 */

import { miotPost } from '../request';
import { getHome } from './homeroom';
import { getMiotClient } from '../core';
import type { Scene, SceneItemRaw } from '../types';

// ---------------------------------------------------------------------------
// 辅助
// ---------------------------------------------------------------------------

/** 场景网关需要的 owner_uid —— 即登录账号的 userId（米家家庭属主 uid）。 */
function ownerUid(): string {
  const uid = getMiotClient().credential.userId;
  if (!uid) throw new Error('Not logged in');
  return uid;
}

function mapSceneItem(raw: SceneItemRaw): Scene {
  return {
    id: raw.scene_id,
    name: raw.scene_name,
    icon: raw.icon || '🎬', // 米家不提供自定义 icon 时回退默认
    enabled: raw.enable !== false,
    deviceIds: raw.dids ?? [],
  };
}

/**
 * 场景列表
 *
 * @returns Scene[]
 */

export async function getScenes(homeId?: number | string, options?: { cache?: boolean }): Promise<Scene[]> {
  const cache = options?.cache ?? true;
  const uid = ownerUid();

  // 未显式指定家庭时回退到当前（首个）家庭；无家庭则直接返回空列表
  let hid = homeId;
  if (hid == null) {
    const homes = (await getHome({}, { cache })).result?.homelist ?? [];
    hid = homes[0]?.id;
  }
  if (hid == null) return [];

  const json = await miotPost<SceneItemRaw[]>('/appgateway/miot/appsceneservice/AppSceneService/GetManualSceneList', {
    home_id: String(hid),
    owner_uid: uid,
    source: 'zkp',
    get_type: 2,
  }, { cache });

  return (json.result ?? []).map(mapSceneItem);
}

/**
 * 执行场景
 *
 * @returns void
 */
export async function runScene(sceneId: string, homeId?: number | string): Promise<void> {
  await miotPost('/appgateway/miot/appsceneservice/AppSceneService/NewRunScene', {
    scene_id: sceneId,
    owner_uid: ownerUid(),
    scene_type: 2,
    ...(homeId != null ? { home_id: String(homeId) } : {}),
  });
}

// ---------------------------------------------------------------------------
// 创建 / 更新 / 删除
// ---------------------------------------------------------------------------

/**
 * 手动场景动作列表：把每个勾选设备映射为一条「电源开关」动作。
 * siid=2 电源服务、aiid=1 开关动作、in 为空（无条件触发）。这是 App 侧对米家
 * 手动场景动作模型的简化（米家手动场景动作本身可含条件/延时/多服务/多参数）。
 */
function buildActionList(deviceIds: string[]): Record<string, unknown>[] {
  return deviceIds.map((did) => ({ did, siid: 2, aiid: 1, in: [] }));
}

/**
 * NewCreateScene / NewUpdateScene 的公共请求体。
 *
 * ⚠️ NewCreateScene / NewUpdateScene / DeleteScene 在公开仓库（go-mihome、
 * mijia-api、python-miio）均未实现、也无公开文档，字段名按列表/执行接口的
 * snake_case 约定推断。若真机返回 code != 0，依 resp.message 微调字段即可
 * （最可能差异点：action_list 结构、icon 取值是否为 emoji）。
 */
function sceneWritePayload(scene: Scene, homeId?: number | string): Record<string, unknown> {
  return {
    scene_name: scene.name,
    scene_type: 2,
    enable: scene.enabled,
    icon: scene.icon,
    owner_uid: ownerUid(),
    ...(homeId != null ? { home_id: String(homeId) } : {}),
    action_list: buildActionList(scene.deviceIds),
  };
}

export async function addScene(scene: Scene, homeId?: number | string): Promise<void> {
  await miotPost('/appgateway/miot/appsceneservice/AppSceneService/NewCreateScene', sceneWritePayload(scene, homeId));
}

export async function updateScene(scene: Scene, homeId?: number | string): Promise<void> {
  await miotPost('/appgateway/miot/appsceneservice/AppSceneService/NewUpdateScene', {
    ...sceneWritePayload(scene, homeId),
    scene_id: scene.id,
  });
}

export async function deleteScene(id: string, homeId?: number | string): Promise<void> {
  await miotPost('/appgateway/miot/appsceneservice/AppSceneService/DeleteScene', {
    scene_id: id,
    owner_uid: ownerUid(),
    scene_type: 2,
    ...(homeId != null ? { home_id: String(homeId) } : {}),
  });
}

// ---------------------------------------------------------------------------
// 老场景接口（API.md 4.1 /scene/*）
// ---------------------------------------------------------------------------

/**
 * 场景列表 POST
 *
 * 端点：/scene/list
 * data：st_id=场景类型, did?, name?, identify?, support_second?
 *
 * @param scene - 请求参数
 * @returns unknown
 */
export async function getSceneListOld(params: Record<string, unknown>): Promise<unknown> {
  return (await miotPost('/scene/list', params)).result;
}

/**
 * 执行场景 POST
 *
 * 端点：/scene/start
 * data：us_id=场景 id, key=""
 *
 * @returns void
 */
export async function runSceneOld(usId: string, key?: string): Promise<void> {
  await miotPost('/scene/start', { us_id: usId, key: key ?? '' });
}

/**
 * 编辑场景 POST
 *
 * 端点：/scene/edit
 * data：us_id, identify, name?, st_id, setting=完整设置 JSON, authed=授权 JSONArray
 *
 * @param params - 请求参数
 * @returns void
 */
export async function editSceneOld(params: Record<string, unknown>): Promise<void> {
  await miotPost('/scene/edit', params);
}

/**
 * 编辑场景 v2 POST
 *
 * 端点：/scene/editv2
 * data：= 整个 scene 对象 JSON
 *
 * @returns void
 */
export async function editSceneV2(scene: Record<string, unknown>): Promise<void> {
  await miotPost('/scene/editv2', scene);
}

/**
 * 删除场景 POST
 *
 * 端点：/scene/delete
 * data：us_id=场景 id
 *
 * @param params - 请求参数
 * @returns void
 */
export async function deleteSceneOld(usId: string): Promise<void> {
  await miotPost('/scene/delete', { us_id: usId });
}

/**
 * 置顶/状态 POST
 *
 * 端点：/scene/setuserscene
 * data：us_id, type=1, status=0, st_id=15
 *
 * @returns void
 */
export async function setUserSceneStatus(usId: string): Promise<void> {
  await miotPost('/scene/setuserscene', { us_id: usId, type: 1, status: 0, st_id: 15 });
}

/**
 * 场景历史 POST
 *
 * 端点：/scene/history
 * data：home_id?, other_home_ids?, owner_uid?, did?, command="cleanHistory"
 *
 * @param params - 请求参数
 * @returns unknown
 */
export async function sceneHistory(params: Record<string, unknown>): Promise<unknown> {
  return (await miotPost('/scene/history', { command: 'cleanHistory', ...params })).result;
}

/**
 * 推荐场景 POST
 * data={}
 *
 * 端点：/scene/userrecomv2
 *
 * @returns unknown
 */
export async function userRecomV2(): Promise<unknown> {
  return (await miotPost('/scene/userrecomv2', {})).result;
}

/**
 * 场景分组 POST
 *
 * 端点：/scene/grouplist
 * data：见 RemoteSpecSceneApi
 *
 * @param params - 请求参数
 * @returns unknown
 */
export async function sceneGroupList(params: Record<string, unknown>): Promise<unknown> {
  return (await miotPost('/scene/grouplist', params)).result;
}
