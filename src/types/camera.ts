/** 摄像头请求参数（API.md 六） */

/** vendor/密钥请求 */
export interface MissGetVendorParams {
  did?: string;
}

/** 分享响应请求 */
export interface CameraShareResponseParams {
  msg_id?: string | number;
  inv_id?: number;
  /** accept / deny */
  status?: string;
}

/** 人脸/人形/相册通用请求（did + 资源 id + 可选图片字节） */
export interface CameraFaceParams {
  did: string;
  /** 资源 id（faceId / figureId / fileId） */
  resourceId?: string;
  name?: string;
  /** 分页 */
  pageNum?: number;
  pageSize?: number;
  /** 图片字节（上传用 form-data） */
  image?: unknown;
}

/** 反馈请求 */
export interface CameraFeedbackParams {
  did: string;
  content: string;
}

/** VIP 状态请求 */
export interface CameraVipStatusParams {
  did: string;
}
