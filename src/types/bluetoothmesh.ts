/** 蓝牙 mesh 请求参数（API.md 9.1 /v2/blemesh/*） */

/** 认证请求 */
export interface BleMeshAuthParams {
  pdid: string;
  dev_mesh_pub: string;
  manu_cert_id: string;
  dev_cert: string;
  dev_info: string;
  code: string;
}

/** 绑定请求 */
export interface BleMeshBindParams {
  pdid: string;
  mac: string;
  sign: string;
  did: string;
  token: string;
}

/** did + token 通用请求 */
export interface BleMeshDevParams {
  did: string;
  token: string;
}

/** dids 数组通用请求 */
export interface BleMeshDidsParams {
  dids: string[];
}
