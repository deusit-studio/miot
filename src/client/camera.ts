/**
 * 摄像头（API.md 六：
 *   6.1 拉流/密钥（客户端核心）：
 *     /v2/device/miss_get_vendor  → vendor/密钥（p2p_id/license/crc_key/init_string/public_key）
 *     /device/devicepass         → 设备密钥
 *     /v2/home/get_union_order  → 云存储购买
 *     /v2/camera/share/share_response → 分享响应
 *   6.2 AI/人脸/相册（/miot/camera/*）：人脸、人形、相册接口，统一带 did + 资源 id（faceId/figureId/fileId）+ 图片字节。
 */

import { miotPost } from '../request';
import type { MissGetVendorParams, CameraShareResponseParams, CameraFaceParams, CameraFeedbackParams, CameraVipStatusParams } from '../types';

async function postCam<T = unknown>(path: string, data: unknown): Promise<T> {
    const json = await miotPost<T>(path, data);
    return json.result as T;
}

/**
 * vendor/密钥 POST
 * 返回 p2p_id
 *
 * 端点：/v2/device/miss_get_vendor
 * data：did=摄像头 did
 *
 * @param params - 请求参数
 * @returns unknown
 */
export async function missGetVendor(params: MissGetVendorParams = {}): Promise<unknown> {
    return postCam('/v2/device/miss_get_vendor', params);
}

/**
 * 设备密钥 POST
 *
 * 端点：/device/devicepass
 * data：did
 *
 * @param did - 见端点说明
 * @returns unknown
 */
export async function devicePass(did: string): Promise<unknown> {
    return postCam('/device/devicepass', { did });
}

/**
 * 云存储购买 POST
 *
 * 端点：/v2/home/get_union_order
 * data：云服务参数
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function getUnionOrder(data: unknown): Promise<unknown> {
    return postCam('/v2/home/get_union_order', data);
}

/**
 * 摄像头分享响应 POST
 *
 * 端点：/v2/camera/share/share_response
 * data：分享响应参数
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function cameraShareResponse(data: CameraShareResponseParams): Promise<unknown> {
    return postCam('/v2/camera/share/share_response', data);
}

// ---------------------------------------------------------------------------
// AI / 人脸 / 相册（/miot/camera/app/v1/*；统一带 did + faceId/figureId/fileId + 图片字节 form-data）
// ---------------------------------------------------------------------------

/**
 * 人脸：添加 POST
 *
 * 端点：/miot/camera/app/v1/add/face
 * data：did, faceId, name, 图片字节
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function cameraAddFace(data: CameraFaceParams): Promise<unknown> {
    return postCam('/miot/camera/app/v1/add/face', data);
}

/**
 * 人脸：删除 POST
 *
 * 端点：/miot/camera/app/v1/delete/face
 * data：did, faceId
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function cameraDeleteFace(data: CameraFaceParams): Promise<unknown> {
    return postCam('/miot/camera/app/v1/delete/face', data);
}

/**
 * 人脸：批量删除 POST
 *
 * 端点：/miot/camera/app/v1/delete/faces
 * data：did, faceIds[]
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function cameraDeleteFaces(data: CameraFaceParams): Promise<unknown> {
    return postCam('/miot/camera/app/v1/delete/faces', data);
}

/**
 * 人脸：查询列表 POST
 *
 * 端点：/miot/camera/app/v1/get/faces
 * data：did, pageNum?, pageSize?
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function cameraGetFaces(data: CameraFaceParams): Promise<unknown> {
    return postCam('/miot/camera/app/v1/get/faces', data);
}

/**
 * 人脸：获取图片 POST
 *
 * 端点：/miot/camera/app/v1/get/face/img
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function cameraGetFaceImg(data: CameraFaceParams): Promise<unknown> {
    return postCam('/miot/camera/app/v1/get/face/img', data);
}

/**
 * 人脸：搜索 POST
 *
 * 端点：/miot/camera/app/v1/faces/search
 * data：did, query, 分页
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function cameraFacesSearch(data: CameraFaceParams): Promise<unknown> {
    return postCam('/miot/camera/app/v1/faces/search', data);
}

/**
 * 人脸：聚类 POST
 *
 * 端点：/miot/camera/app/v1/get/facesCluster
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function cameraGetFacesCluster(data: CameraFaceParams): Promise<unknown> {
    return postCam('/miot/camera/app/v1/get/facesCluster', data);
}

/**
 * 人脸：取消标记 POST
 *
 * 端点：/miot/camera/app/v1/get/unmarkFaces
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function cameraUnmarkFaces(data: CameraFaceParams): Promise<unknown> {
    return postCam('/miot/camera/app/v1/get/unmarkFaces', data);
}

/**
 * 人脸：文件元数据 POST
 *
 * 端点：/miot/camera/app/v1/get/fileIdMetas
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function cameraGetFileIdMetas(data: CameraFaceParams): Promise<unknown> {
    return postCam('/miot/camera/app/v1/get/fileIdMetas', data);
}

/**
 * 人脸：误聚类修正 POST
 *
 * 端点：/miot/camera/app/v1/mark/faceClustering/mistake
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function cameraMarkFaceClusteringMistake(data: CameraFaceParams): Promise<unknown> {
    return postCam('/miot/camera/app/v1/mark/faceClustering/mistake', data);
}

/**
 * 人脸：开关 POST
 *
 * 端点：/miot/camera/app/v1/put/faceSwitch
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function cameraPutFaceSwitch(data: CameraFaceParams): Promise<unknown> {
    return postCam('/miot/camera/app/v1/put/faceSwitch', data);
}

/**
 * 人脸：哭声开关 POST
 *
 * 端点：/miot/camera/app/v1/put/babyCrySwitch
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function cameraPutBabyCrySwitch(data: CameraFaceParams): Promise<unknown> {
    return postCam('/miot/camera/app/v1/put/babyCrySwitch', data);
}

/**
 * 集群人脸添加 POST
 *
 * 端点：/miot/camera/app/v1/add/cluster/face
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function cameraAddClusterFace(data: CameraFaceParams): Promise<unknown> {
    return postCam('/miot/camera/app/v1/add/cluster/face', data);
}

// ---------------------------------------------------------------------------
// 人形（/miot/camera/app/v1/*）
// ---------------------------------------------------------------------------

/**
 * 人形：添加 POST
 *
 * 端点：/miot/camera/app/v1/add/figure
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function cameraAddFigure(data: CameraFaceParams): Promise<unknown> {
    return postCam('/miot/camera/app/v1/add/figure', data);
}

/**
 * 人形：删除 POST
 *
 * 端点：/miot/camera/app/v1/delete/figure
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function cameraDeleteFigure(data: CameraFaceParams): Promise<unknown> {
    return postCam('/miot/camera/app/v1/delete/figure', data);
}

/**
 * 人形：批量删除 POST
 *
 * 端点：/miot/camera/app/v1/delete/figures
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function cameraDeleteFigures(data: CameraFaceParams): Promise<unknown> {
    return postCam('/miot/camera/app/v1/delete/figures', data);
}

/**
 * 人形：查询列表 POST
 *
 * 端点：/miot/camera/app/v1/get/figures
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function cameraGetFigures(data: CameraFaceParams): Promise<unknown> {
    return postCam('/miot/camera/app/v1/get/figures', data);
}

/**
 * 人形：按标记人脸查 POST
 *
 * 端点：/miot/camera/app/v1/get/figureByMarkedFace
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function cameraGetFigureByMarkedFace(data: CameraFaceParams): Promise<unknown> {
    return postCam('/miot/camera/app/v1/get/figureByMarkedFace', data);
}

/**
 * 人形：按名查 POST
 *
 * 端点：/miot/camera/app/v1/get/figureByName
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function cameraGetFigureByName(data: CameraFaceParams): Promise<unknown> {
    return postCam('/miot/camera/app/v1/get/figureByName', data);
}

/**
 * 人形：人脸列表 POST
 *
 * 端点：/miot/camera/app/v1/get/figureFaces
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function cameraGetFigureFaces(data: CameraFaceParams): Promise<unknown> {
    return postCam('/miot/camera/app/v1/get/figureFaces', data);
}

/**
 * 人形：修改 POST
 *
 * 端点：/miot/camera/app/v1/modify/figure
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function cameraModifyFigure(data: CameraFaceParams): Promise<unknown> {
    return postCam('/miot/camera/app/v1/modify/figure', data);
}

// ---------------------------------------------------------------------------
// 相册 / 其它摄像头（/miot/camera/app/v1/*）
// ---------------------------------------------------------------------------

/**
 * 相册：上传 POST
 *
 * 端点：/miot/camera/app/v1/add/photo
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function cameraAddPhoto(data: CameraFaceParams): Promise<unknown> {
    return postCam('/miot/camera/app/v1/add/photo', data);
}

/**
 * 每日故事 m3u8 POST
 *
 * 端点：/miot/camera/app/v1/dailyStory/m3u8
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function cameraDailyStoryM3u8(data: CameraFaceParams): Promise<unknown> {
    return postCam('/miot/camera/app/v1/dailyStory/m3u8', data);
}

/**
 * 九秒视频 m3u8 POST
 *
 * 端点：/miot/camera/app/v1/nineSeconds/m3u8
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function cameraNineSecondsM3u8(data: CameraFaceParams): Promise<unknown> {
    return postCam('/miot/camera/app/v1/nineSeconds/m3u8', data);
}

/**
 * 相册图片 POST
 *
 * 端点：/miot/camera/app/v1/img
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function cameraImg(data: CameraFaceParams): Promise<unknown> {
    return postCam('/miot/camera/app/v1/img', data);
}

/**
 * 反馈 POST
 *
 * 端点：/miot/camera/app/v1/feedback
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function cameraFeedback(data: CameraFeedbackParams): Promise<unknown> {
    return postCam('/miot/camera/app/v1/feedback', data);
}

/**
 * VIP 状态 POST
 *
 * 端点：/miot/camera/app/v1/vip/status
 *
 * @param data - 请求参数
 * @returns unknown
 */
export async function cameraVipStatus(data: CameraVipStatusParams): Promise<unknown> {
    return postCam('/miot/camera/app/v1/vip/status', data);
}
