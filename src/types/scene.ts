/** 场景列表项（GetManualSceneList / scene/list 原始返回） */
export interface SceneItemRaw {
  scene_id: string;
  scene_name: string;
  scene_type?: number;
  icon?: string;
  update_time?: string;
  template_id?: string;
  room_id?: string;
  r_type?: number;
  home_id?: string;
  enable?: boolean;
  dids?: string[];
  pd_ids?: string[];
}

/** 场景列表请求 */
export interface GetScenesParams {
  home_id?: number | string;
  owner_uid?: number | string;
  source?: string;
  get_type?: number;
  /** /scene/list 专用：st_id=场景类型, did?, name?, identify? */
  st_id?: number;
}

/** 场景执行请求 */
export interface RunSceneParams {
  scene_id: string;
  owner_uid?: number | string;
  scene_type?: number;
  home_id?: number | string;
}

/** 场景写入请求体（NewCreateScene / NewUpdateScene 公共字段） */
export interface SceneWritePayload {
  scene_name: string;
  scene_type: number;
  enable: boolean;
  icon: string;
  owner_uid?: number | string;
  home_id?: number | string;
  action_list: Record<string, unknown>[];
}

/** 场景删除请求 */
export interface DeleteSceneParams {
  scene_id: string;
  owner_uid?: number | string;
  scene_type?: number;
  home_id?: number | string;
}

/** 场景（应用层） */
export interface Scene {
  id: string;
  name: string;
  icon: string;
  enabled: boolean;
  deviceIds: string[];
}
