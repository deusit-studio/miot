
/**
 * 设备列表
 *
 * 端点列表
 *   /v2/home/device_list_page            → 设备列表（含分页游标）
 *   /v2/home/home_device_list            → 家庭设备列表
 *   /v2/home/sub_device_list             → 网关子设备列表（失败回退 /home/sub_device_list）
 *   /v2/home/local_device_list           → 本地局域网设备列表
 *   /v2/home/get_union_order             → 全屋排序拉取（导航编辑用）
 *   /v2/home/set_union_order             → 全屋排序保存（导航编辑保存）
 *   /home/getuserglobal                  → 用户全局数据
 *   /v2/home/report_new_bind             → 新绑定上报
 *   /v2/home/bind_with_bindkey           → 绑定（带 key）
 *   /v2/home/rssi_threshold              → RSSI 阈值
 *   /v2/home/get_device_cert             → 设备证书
 *   /v2/home/freq_device_set             → 拆分设备设置
 *   /v2/home/freq_device_del             → 拆分设备删除
 *   /v2/home/standard_consumable_items   → 标准耗材
 *   /v2/home/unbind_huami_devs           → 华米解绑
 *   /v2/home/card_scale_set              → 设设备卡片缩放
 *   /home/profile                        → 用户信息
 *   /home/profiles                       → 批量用户信息
 *   /home/rename_device                  → 重命名设备
 *   /home/reportips                      → IP 探测上报
 *   /home/rpc/{did}                      → RPC 控制（单设备）
 *   /home/rpcv2/{did}                    → RPCv2 控制
 *   /home/batchrpc                       → 批量 RPC 控制
 */

import type { MiotResult, DeviceList, HomeDeviceList, LocalDeviceListResult, UnionOrderResult, UserProfilesResult, StandardConsumableResult, CardScaleResult, RpcResult } from '../types';
import { miotPost, miotPostPage } from '../request';
import { getMiotClient } from '../core';

// ---------------------------------------------------------------------------
// 设备列表
// ---------------------------------------------------------------------------
/**
 * 设备列表，新版优先，失败回退老版
 *
 * 端点：/v2/home/device_list_page
 * 异常捕获时自动降级到老接口 `/home/device_list`（老接口无分页，一次性返回全部）`
 *
 * @param {object} [params] - 业务参数
 * - {boolean} [params.getHuamiDevices=true] - 是否拉取华米设备（默认 true）
 * - {boolean} [params.getVirtualModel=true] - 是否拉取虚拟设备（默认 true）
 * - {boolean} [params.get_cariot_device=true] - 是否拉取车机设备（默认 true）
 * - {boolean} [params.get_miwear_device=true] - 是否拉取穿戴设备（默认 true）
 * - {boolean} [params.get_phone_device=true] - 是否拉取手机设备（默认 true）
 * - {boolean} [params.get_split_device=true] - 是否拆分子设备（默认 true）
 * - {boolean} [params.get_third_device=true] - 是否拉取第三方云设备（默认 true）
 * - {boolean} [params.support_smart_home=true] - 是否拉智能家庭设备（默认 true）
 * @param {object} [options] - 控制选项
 * - {boolean} [options.all=true] - 是否返回所有设备（默认 true）
 * - {boolean} [options.cache=true] - 是否启用缓存（默认 true）
 * @returns `Promise<MiotResult<DeviceList>>`
 */
export async function deviceList(params: Record<string, unknown> = {}, options: { all?: boolean, cache?: boolean } & Record<string, unknown> = {}): Promise<MiotResult<DeviceList>> {
    try {
        return await miotPostPage<DeviceList>('/v2/home/device_list_page', {
            getHuamiDevices: true,
            getVirtualModel: true,
            get_cariot_device: true,
            get_miwear_device: true,
            get_phone_device: true,
            get_split_device: true,
            get_third_device: true,
            support_smart_home: true,
            ...params,
        }, { all: true, cache: true, startKey: 'start_did', itemsKey: 'list', cursorKey: 'next_start_did', ...options });
    } catch (e) {
        // 回退老接口（无分页，一次返回全部）
        return await miotPost<DeviceList>('/home/device_list', {
            getHuamiDevices: true,
            getVirtualModel: true,
            get_cariot_device: true,
            get_miwear_device: true,
            get_phone_device: true,
            get_split_device: true,
            get_third_device: true,
            support_smart_home: true,
            ...params
        }, options);
    }
}

/**
 * 家庭设备列表，获取家庭下的设备
 *
 * 端点：`/v2/home/home_device_list`
 *
 * @param {object} params - 业务参数
 * - {number} params.home_id - 家庭 ID
 * - {number} [params.home_owner] - 家庭所属会员 ID（默认 登录会员 ID）
 * - {number} [params.limit=200] - 单次返回设备总数上限（默认 200）
 * - {boolean} [params.get_cariot_device=true] - 是否拉取车机设备（默认 true）
 * - {boolean} [params.get_split_device=true] - 是否拆分子设备（默认 true）
 * - {boolean} [params.get_third_device=true] - 是否拉取第三方云设备（默认 true）
 * - {boolean} [params.support_smart_home=true] - 是否拉智能家庭设备（默认 true）
 * @param {object} [options] - 控制选项
 * - {boolean} [options.all=true] - 是否返回所有设备（默认 true）
 * - {boolean} [options.cache=true] - 是否启用缓存（默认 true）
 * @returns `Promise<MiotResult<HomeDeviceList>>`
 */
export async function homeDeviceList(params: { home_id: number, home_owner?: number, limit?: number } & Record<string, unknown>, options: { all?: boolean, cache?: boolean } & Record<string, unknown> = {}): Promise<MiotResult<HomeDeviceList>> {
    return await miotPostPage<HomeDeviceList>('/v2/home/home_device_list', {
        home_owner: getMiotClient().userId,
        limit: 200,
        get_cariot_device: true,
        get_split_device: true,
        get_third_device: true,
        support_smart_home: true,
        ...params,
    }, { all: true, cache: true, startKey: 'start_did', itemsKey: 'device_info', cursorKey: 'max_did', ...options });
}

/**
 * 网关子设备列表
 *
 * 端点：`/v2/home/sub_device_list`
 * 异常捕获时自动降级到老接口 `/home/sub_device_list`（老接口无分页，一次性返回全部）
 *
 * @param {object} params - 业务参数
 * - {string[]} params.dids - 网关设备 DID 数组
 * - {number} [params.uid] - 网关所属会员 ID（默认 登录会员 ID）
 * @param {object} [options] - 控制选项
 * - {boolean} [options.all=true] - 是否返回所有设备（默认 true）
 * - {boolean} [options.cache=true] - 是否启用缓存（默认 true）
 * @returns `Promise<MiotResult<DeviceList>>`
 */
export async function subDeviceList(params: { dids: string[], uid?: number } & Record<string, unknown>, options: { cache?: boolean } & Record<string, unknown> = {}): Promise<MiotResult<DeviceList>> {
    try {
        return await miotPostPage<DeviceList>('/v2/home/sub_device_list', {
            uid: getMiotClient().userId,
            ...params,
        }, { all: true, cache: true, startKey: 'start_did', itemsKey: 'list', cursorKey: 'next_start_did', ...options });
    } catch (e) {
        // 回退老接口（无分页，一次返回全部）
        return await miotPost<DeviceList>('/home/sub_device_list', {
            uid: getMiotClient().userId,
            ...params,
        }, options);
    }
}

/**
 * 本地局域网设备列表
 *
 * @param {object} [params] - 业务参数
 * @param {object} [options] - 控制选项
 * - {boolean} [options.cache=true] - 是否启用缓存（默认 true）
 * @returns `Promise<MiotResult<LocalDeviceListResult>>`
 */
export async function localDeviceList(params = {}, options: { cache?: boolean } & Record<string, unknown> = {}): Promise<MiotResult<LocalDeviceListResult>> {
    return await miotPost<LocalDeviceListResult>('/v2/home/local_device_list', params, { cache: true, ...options });
}

/**
 * 重命名设备
 *
 * 端点：`/home/rename_device`
 *
 * @param {object} params - 业务参数
 * - {number} params.did - 设备 DID
 * - {number} params.newName - 新设备名
 * - {number} [params.is_group] - 是否分组
 * - {number} [params.app_version=1] - APP 版本 （默认1）
 * @returns `Promise<MiotResult<boolean>>` - （成功时为 true）
 */
export async function renameDevice(params: { did: string, name: string }): Promise<MiotResult<boolean>> {
    return await miotPost<boolean>('/home/rename_device', params);
}

/**
 * 拉取全屋排序
 *
 * 端点：`/v2/home/get_union_order`
 *
 * @param {object} params - 业务参数
 * - {number[]} params.home_id - 家庭 ID 数组（如 [739001696385]，不是字符串！）
 * - {number} [params.owner_uid] - 家庭所属会员 ID （默认 登录会员 ID）
 * - {boolean} [params.get_room_order=true] - 拉取房间排序
 * - {boolean} [params.get_room_order_v2=true] - 拉取房间排序 V2（当前版本）
 * - {boolean} [params.get_front_order=true] - 拉取首页卡片顶部排序
 * - {boolean} [params.get_front_order_v2=true] - 拉取首页卡片顶部排序 V2
 * - {boolean} [params.get_cate_order=true] - 拉取设备分类排序
 * - {boolean} [params.get_freq_camera_order=true] - 拉取摄像头订单频率
 * - {boolean} [params.get_freq_camera_order_v2=true] - 拉取摄像头订单频率 V2
 * - {boolean} [params.get_default_camera_switch=true] - 拉取默认摄像头开关
 * - {boolean} [params.get_large_card_order=true] - 拉取大卡片排序
 * - {boolean} [params.get_module_order=true] - 拉取模块排序
 * - {boolean} [params.security_camera_order=true] - 拉取安防摄像头订单（注意：无 get_ 前缀）
 * - {boolean} [params.platform="android"] - 客户端平台
 * - {boolean} [params.source=""] - 来源
 * @param {object} [options] - 控制选项
 * - {boolean} [options.cache=true] - 是否启用缓存（默认 true）
 * @returns `Promise<MiotResult<UnionOrderResult>>` 响应 `info` 数组，每项含 home_id + room_order / room_order_v2 / front_order_v2 等排序字段
 */
export async function getUnionOrder(params: { home_id: number[], owner_uid?: number }, options: { cache?: boolean } & Record<string, unknown> = {}): Promise<MiotResult<UnionOrderResult>> {
    return await miotPost<UnionOrderResult>('/v2/home/get_union_order', {
        owner_uid: getMiotClient().userId,
        platform: "android",
        source: "",
        get_cate_order: true,
        get_default_camera_switch: true,
        get_freq_camera_order: true,
        get_freq_camera_order_v2: true,
        get_front_order: true,
        get_front_order_v2: true,
        get_large_card_order: true,
        get_module_order: true,
        get_room_order: true,
        get_room_order_v2: true,
        security_camera_order: true,
        ...params,
    }, { cache: true, ...options });
}

/**
 * 保存全屋排序
 *
 * 端点：`/v2/home/set_union_order`
 *
 * @param {object} params - 业务参数
 * - {number} params.home_id - 家庭 ID
 * - {"room"|"room_v2"|"front"|"cate"|"env"|"curtain"|"light"} params.type - 排序类型（room=房间|room_v2=房间V2|front=首页卡片|cate=分类|env=环境|curtain=窗帘|light=灯光）
 * - {array} params.order_data - 排序项数组，每项 `{ key, value }`（type="room"/"room_v2"：key=房间 ID，value=该房间设备 DID 顺序数组；type="front"：key=设备 DID，value=排序序号；type="cate"：key=设备 DID，value=排序序号）
 * - {number} [params.owner_uid] - 家庭所属会员 ID （默认 登录会员 ID）
 * - {string} [params.platform="android"] - 客户端平台
 * @returns `Promise<MiotResult<null>>`
 */
export async function setUnionOrder(params: { home_id: number, owner_uid?: number, type: string, order_data: Array<{ key: string|number, platform?: string }> }): Promise<MiotResult<null>> {
    return await miotPost<null>('/v2/home/set_union_order', {
        owner_uid: getMiotClient().userId,
        platform: "android",
        ...params,
    });
}

/**
 * 用户全局数据，拉用户全局语言/区域/时区设置（启动时取一次，不随家庭变动）
 *
 * 端点：`/home/getuserglobal`
 *
 * @param {object} [params] - 业务参数
 * @param {object} [options] - 控制选项
 * - {boolean} [options.cache=true] - 是否启用缓存（默认 true）
 * @returns `Promise<MiotResult<{ language: string, locale: string, time_zone: string }>>`
 * - {number} language - 语言
 * - {string} locale - 所在国家
 * - {string} time_zone - 时区
 */
export async function getUserGlobal(params = {},options: { cache?: boolean } & Record<string, unknown> = {}): Promise<MiotResult<{ language: string, locale: string, time_zone: string }>> {
    return await miotPost<{ language: string, locale: string, time_zone: string }>('/home/getuserglobal', params, { cache: true, ...options });
}

/**
 * 家庭个人资料
 *
 * 端点：`/home/profile`
 *
 * @param {object} params - 业务参数
 * - {number|string} params.id - 用户 ID （测试手机号也可以获取）
 * @param {object} [options] - 控制选项
 * - {boolean} [options.cache=true] - 是否启用缓存（默认 true）
 * @returns `Promise<MiotResult<{ userid: number, nickname: string, icon: string }>>`
 */
export async function homeProfile(params: { id?: number } = {}, options: { cache?: boolean } & Record<string, unknown> = {}): Promise<MiotResult<{ userid: number, nickname: string, icon: string }>> {
    return await miotPost<{ userid: number, nickname: string, icon: string }>('/home/profile', params, { cache: true, ...options });
}

/**
 * 家庭批量个人资料
 *
 * 端点：`/home/profiles`
 *
 * @param {object} params - 业务参数
 * - {number[]} params.uids - 用户 ID 列表
 * @param {object} [options] - 控制选项
 * - {boolean} [options.cache=true] - 是否启用缓存（默认 true）
 * @returns `Promise<MiotResult<UserProfilesResult>>`
 */
export async function profiles(params: { uids: number[] }, options: { cache?: boolean } & Record<string, unknown> = {}): Promise<MiotResult<UserProfilesResult>> {
    return await miotPost<UserProfilesResult>('/home/profiles', params, { cache: true, ...options });
}

// ---------------------------------------------------------------------------
// 绑定
// ---------------------------------------------------------------------------

/**
 * 新绑定上报
 *
 * 端点：`/v2/home/report_new_bind`
 * 绑定/添加设备流程的最后一步，设备详情拉取成功后、且已拿到当前 HOME 时调用，是纯云端同步上报，本地入家庭不依赖它的结果
 * ① 设备端(被绑定设备，如摄像头/网关页面)签发:
 *     POST /v2/user/get_bindkey   CameraApi.getBindKey(ctx, cb)
 *     参数: home_id + uid（当前用户 permitLevel>=9 即家庭 owner 才带）
 *     返回: bindkey 字符串（CameraApi.getBindKeyAndExpireTime 同接口，JSON 响应含过期时间）
 *      ↓
 * ② 设备端把 bindkey 编进二维码展示（QRCameraStep / CameraBarcodeGenActivity）
 *      ↓
 * ③ 米家 APP 扫该二维码
 *     内容无 mihome:// 前缀、非插件 scheme → FDDeviceApi.verifyQrcodeNew(ctx, qrContent, cb)
 *     POST /v2/home/bind_with_bindkey
 *     参数: bind_key = 扫码得到的原始字符串（原样回传，App 无本地计算）
 *          uid + home_id（仅当当前用户 permitLevel==9 才带）
 *      ↓
 * ④ 返回 ret(int, 0=成功) + bind_did（绑定成功的新设备 did）
 *     scan_type=100 → setResult(scan_result=bind_did) 交设备添加流程
 *     scan_type=200 → 启动 Wi-Fi 配网跳转（xwg, extra scan_result=bind_did）
 *     ret!=0/null   → push 走查统计 + 重试扫码
 *      ↓
 * ⑤ 绑定结果入库不依赖此接口，拿 bind_did 继续走 /v2/device/deviceinfo 拉取设备详情
 *
 * @param {object} params - 业务参数
 * - {string} params.did - 设备 DID
 * - {string} [params.regist_by] - 注册来源（米家服务 SID）
 * @returns `Promise<MiotResult<string>>` ""
 */
export async function reportNewBind(params: { did: string, regist_by?: string }): Promise<MiotResult<string>> {
    return await miotPost<string>('/v2/home/report_new_bind', {
        regist_by: getMiotClient().sid,
        ...params,
    });
}

/**
 * IP 探测上报，纯上报接口，服务端已弃用
 *
 * 端点：`/home/reportips`
 *
 * @param {object} params - 业务参数
 * - {string[]} params.ipcost - 探测到的 IP 结果数组
 * - {string} [params.net="wifi"] - 网络类型（APP 固定 "wifi"）
 * - {string} [params.Trigger] - 触发来源（如"scan"、"app"等）
 * @returns `Promise<MiotResult<string>>` ""
 */
export async function reportips(params: { ipcost: string[], net?: string, Trigger?: string }): Promise<MiotResult<string>> {
    return await miotPost<string>('/home/reportips', {
        net: 'wifi',
        ...params,
    });
}

/**
 * 扫码绑定
 *
 * 端点：`/v2/home/bind_with_bindkey`
 * `/v2/user/get_bindkey` 签发 → 生成二维码 → `/v2/user/check_bind` 校验绑定 → `/v2/home/bind_with_bindkey` 绑定
 * 绑定方式：
 * - 带屏设备自行获取 Bind Key 信息，并以二维码的形式展现在屏幕上。用户使用米家 App 扫描二维码，并上报 Bind Key 信息，完成绑定；
自带摄像头的设备通过扫描手机上展示的二维码获取 Bind Key 信息，并上报 Bind Key 信息，完成绑定。
 * - 通过接口 `/v2/user/get_bindkey` 或 `/user/get_bindkey` 获取bind_key
 *
 * @param {object} params - 业务参数
 * - {string} params.qrcode - 二维码
 * - {string} params.model - 设备型号
 * - {string} params.bind_key - 绑定密钥
 * - {number} [params.home_id] - 用户 ID （仅当用户有管理员权限才传）
 * - {number} [params.uid] - 家庭所有者 ID （仅当用户有管理员权限才传）
 * @returns `Promise<MiotResult<object>>`
 * - {number} ret - 绑定结果 （-1=失败|0=成功）
 * - {string} bind_did - 绑定成功设备DID
 */
export async function bindWithBindkey(params: { qrcode: string, model: string, bind_key: string, home_id?: number, uid?: number }): Promise<MiotResult<{ ret: number, bind_did: string }>> {
    return await miotPost<{ ret: number, bind_did: string }>('/v2/home/bind_with_bindkey', params);
}

/**
 * RSSI 阈值
 *
 * 端点：`/v2/home/rssi_threshold`
 *
 * @param {object} params - 业务参数
 * - {string} params.phonekey - 手机型号
 * @param {object} [options] - 控制选项
 * - {boolean} [options.cache=true] - 是否启用缓存（默认 true）
 * @returns `Promise<MiotResult<Record<string, { pdid: number, rssi: number, message: string }>>>`
 * - {number} pdid - 设备 DID
 * - {number} rssi - 信号强度
 * - {string} message - 信号描述
 */
export async function rssiThreshold(params: { phonekey: string }, options: { cache?: boolean } & Record<string, unknown> = {}): Promise<MiotResult<Record<string, { pdid: number, rssi: number, message: string }>>> {
    return await miotPost<Record<string, { pdid: number, rssi: number, message: string }>>('/v2/home/rssi_threshold', params, { cache: true, ...options });
}

/**
 * 设备证书
 *
 * 端点：`/v2/home/get_device_cert`
 * ① 网关 → OT → 手机:  {"id":123, "method":"_sync.device_get_cert", "params":{...}}
 * ② OTProxyPhone.sendMsg() 解析 → 存 id → onCertificateRequest(params.toString())
 * ③ (App 侧 Central-M 宿主) 实现回调:
 *     (str) → POST /v2/home/get_device_cert  data=str 原样提交
 * ④ 云端签发证书 → {"code":0,"result":{...证书blob...}}
 * ⑤ 取整个 result → CentralClientPhone.replyCertificateRequest(result)
 * ⑥ OTProxyPhone.replyCertificateRequest 包成 {"id":123,"result":<证书>} 经 OT 回传给网关
 *     （certificateRequestId 复用 ① 的 id，用完复位 -1）
 *
 * @param {object} params - 业务参数
 * - {string} params.data - OT 协议返回数据
 * @param {object} [options] - 控制选项
 * - {boolean} [options.cache=true] - 是否启用缓存（默认 true）
 * @returns `Promise<MiotResult<unknown>>`
 */
export async function getDeviceCert(params: { did: string } & Record<string, unknown>, options: { cache?: boolean } & Record<string, unknown> = {}): Promise<MiotResult<unknown>> {
    return await miotPost<unknown>('/v2/home/get_device_cert', params, { cache: true, ...options });
}

/**
 * 拆分设备设置
 *
 * 端点：`/v2/home/freq_device_set`
 * 某些父设备（网关/路由器/红外遥控类）下挂的子设备特别多（如路由器端口映射、红外控制的家电列表），App 默认把它们拆成多页/折叠展示。用户可在设备页手动开启/关闭这种"拆分"展示——freq_device_set 就是持久化这个开关（按父 did）
 *
 * @param {object} params - 业务参数
 * - {string[]} params.dids - 拆分设备的父 DID 列表
 * - {number} [params.home_owner] - 家庭所属会员 ID（默认 登录会员 ID）
 * @returns `Promise<MiotResult<unknown>>`
 */
export async function freqDeviceSet(params: { dids: string[], home_owner?: number }): Promise<MiotResult<unknown>> {
    return await miotPost<unknown>('/v2/home/freq_device_set', {
        home_owner: getMiotClient().userId,
        ...params,
    });
}

/**
 * 拆分设备删除
 *
 * 端点：`/v2/home/freq_device_del`
 *
 * @param {object} params - 业务参数
 * - {string[]} params.dids - 移除拆分设备配置的 DID 列表
 * - {number} [params.home_owner] - 家庭所属会员 ID（默认 登录会员 ID）
 * @returns `Promise<MiotResult<unknown>>`
 */
export async function freqDeviceDel(params: { dids: string[], home_owner?: number }): Promise<MiotResult<unknown>> {
    return await miotPost<unknown>('/v2/home/freq_device_del', {
        home_owner: getMiotClient().userId,
        ...params,
    });
}

/**
 * 标准耗材
 *
 * 端点：`/v2/home/standard_consumable_items`
 * 返回设备标准耗材信息（电池/滤芯/墨盒等）
 *
 * @param {object} [params] - 业务参数
 * - {boolean} [params.filter_ignore=true] - 是否过滤忽略
 * - {number} [params.home_id] - 家庭 ID（默认留空获取所有家庭下耗材信息）
 * - {number} [params.home_owner] - 家庭所属会员 ID（默认 登录会员 ID）
 * @param {object} [options] - 控制选项
 * - {boolean} [options.cache=true] - 是否启用缓存（默认 true）
 * @returns `Promise<MiotResult<StandardConsumableResult>>`
 */
export async function standardConsumableItems(params: { filter_ignore?: boolean, home_id?: number, home_owner?: number }, options: { cache?: boolean } & Record<string, unknown> = {}): Promise<MiotResult<StandardConsumableResult>> {
    return await miotPost<StandardConsumableResult>('/v2/home/standard_consumable_items', {
        filter_ignore: true,
        home_id: 0,
        home_owner: getMiotClient().userId,
        ...params,
    }, { cache: true, ...options });
}

/**
 * 华米解绑
 *
 * 端点：`/v2/home/unbind_huami_devs`
 *
 * @param {object} params - 业务参数
 * - {string} params.did - 设备 DID
 * @returns `Promise<MiotResult<object>>` {}
 */
export async function unbindHuamiDevs(params: { did: string }): Promise<MiotResult<object>> {
    return await miotPost<object>('/v2/home/unbind_huami_devs', params);
}

/**
 * 设备卡片缩放设置
 *
 * 端点：`/v2/home/card_scale_set`
 *
 * @param {object} params - 业务参数
 * - {number} params.homeId - 家庭 ID
 * - {number} [params.card_size=0] - 卡片尺寸档位（0=中 | 1=小 | 2=大）
 * - {number} [params.owner_uid] - 家庭所属会员 ID（默认 登录会员 ID）
 * - {string[]} [params.dids] - 设备 DID 数组，（留空按"全屋统一档位"处理）
 * @returns `Promise<MiotResult<CardScaleResult>>`
 */
export async function cardScaleSet(params: { homeId: number, card_size?: number, owner_uid?: number, dids?: unknown }): Promise<MiotResult<CardScaleResult>> {
    return await miotPost<CardScaleResult>('/v2/home/card_scale_set', {
        card_size: 0,
        owner_uid: getMiotClient().userId,
        dids: [],
        ...params,
    });
}

/**
 * RPC 控制（单设备）
 *
 * 端点：`/home/rpc/{did}`
 * aiid=动作id, in=入参数组
 * 唤醒摄像头参数 `{ id: 1, method: "wakeup", params: { video: "1" } }`
 *
 * @param {object} params - 业务参数
 * - {string} params.did - 操作设备 DID
 * - {string} [params.id] - 请求序号，默认 `Math.floor(Math.random() * 100000) + 100000`
 * - {get_properties|set_properties|properties_changed|action|event_occured|wakeup} [params.method=get_properties] - 方法（get_properties=读属性 | set_properties=写属性 | properties_changed=上报属性 | action=调操作动作 | event_occured=操作事件 | wakeup=唤醒摄像头）
 * - {array} [params.params] - 参数列表（属性项 {did, siid, piid, value} 或动作项 {did, siid, aiid, in}）；
 *   省略时默认探测该设备的供电开关（{did, siid:2, piid:1}，不带 value，读取当前值）
 * @param {object} [options] - 控制选项
 * - {boolean} [options.cache=true] - 是否启用缓存（默认 true）
 * @returns `Promise<MiotResult<RpcResult[]>>` 响应 result 为与 params 一一对应的数组，每项 `{code, did, siid, piid, value}`（get_properties 带 value）
 */
export async function rpc(params: { did: string, id?: number, method?: string, params?: Record<string, unknown>[] }, options: { cache?: boolean } & Record<string, unknown> = {}): Promise<MiotResult<RpcResult[]>> {
    return await miotPost<RpcResult[]>(`/home/rpc/${params.did}`, {
        id: Math.floor(Math.random() * 100000) + 100000,
        method: 'get_properties',
        params: params.params ?? [{ did: params.did, siid: 2, piid: 1 }],
        ...params
    }, { cache: true, ...options });
}

/**
 * RPCv2 控制（单设备）
 *
 * 端点：`/home/rpcv2/{did}`
 * aiid=动作id, in=入参数组
 * 唤醒摄像头参数 `{ id: 1, method: "wakeup", params: { video: "1" } }`
 *
 * @param {object} params - 业务参数
 * - {string} params.did - 操作设备 DID
 * - {string} [params.id] - 请求序号，默认 `Math.floor(Math.random() * 100000) + 100000`
 * - {get_properties|set_properties|properties_changed|action|event_occured|wakeup} [params.method=get_properties] - 方法（get_properties=读属性 | set_properties=写属性 | properties_changed=上报属性 | action=调操作动作 | event_occured=操作事件 | wakeup=唤醒摄像头）
 * - {array} [params.params] - 参数列表（属性项 {did, siid, piid, value} 或动作项 {did, siid, aiid, in}）； 省略时默认探测该设备的供电开关（{did, siid:2, piid:1}，不带 value，读取当前值）
 * @param {object} [options] - 控制选项
 * - {boolean} [options.cache=true] - 是否启用缓存（默认 true）
 * @returns `Promise<MiotResult<RpcResult[]>>` 响应 result 为与 params 一一对应的数组，每项 `{code, did, siid, piid, value}`（get_properties 带 value）
 */
export async function rpcv2(params: { did: string, id?: number, method?: string, params?: Record<string, unknown>[] }, options: { cache?: boolean } & Record<string, unknown> = {}): Promise<MiotResult<RpcResult[]>> {
    return await miotPost<RpcResult[]>(`/home/rpcv2/${params.did}`, {
        id: Math.floor(Math.random() * 100000) + 100000,
        method: 'get_properties',
        params: params.params ?? [{ did: params.did, siid: 2, piid: 1 }],
        ...params
    }, { cache: true, ...options });
}

/**
 * RPC 批量控制，服务端已弃用
 *
 * 端点：`/home/batchrpc`
 *
 * @param {object} params - 业务参数
 * - {array} params.devList - 设备列表，每项 { did, pid, ownerUid }
 * - {string} [params.id] - 请求序号，默认 `Math.floor(Math.random() * 100000) + 100000`
 * - {get_properties|set_properties|properties_changed|action|event_occured|wakeup} [params.method=get_properties] - 方法（get_properties=读属性 | set_properties=写属性 | properties_changed=上报属性 | action=调操作动作 | event_occured=操作事件 | wakeup=唤醒摄像头）
 * - {array} [params.params] - 参数列表（属性项 {did, siid, piid, value} 或动作项 {did, siid, aiid, in}）； 省略时默认探测该设备的供电开关（{did, siid:2, piid:1}，不带 value，读取当前值）
 * @param {object} [options] - 控制选项
 * - {boolean} [options.cache=true] - 是否启用缓存（默认 true）
 * @returns `Promise<MiotResult<RpcResult[]>>` 响应 result 为与 params 一一对应的数组，每项 `{code, did, siid, piid, value}`（get_properties 带 value）
 */
export async function batchRpc(params: { devList: { did: string, pid: number, ownerUid: number }[], id?: number, method?: string, params?: Record<string, unknown>[] }, options: { cache?: boolean } & Record<string, unknown> = {}): Promise<MiotResult<RpcResult[]>> {
    return await miotPost<RpcResult[]>('/home/batchrpc', {
        id: Math.floor(Math.random() * 100000) + 100000,
        method: 'get_properties',
        params: params.params ?? [{ did: params.devList?.[0].did, siid: 2, piid: 1 }],
        ...params
    }, { cache: true, ...options });
}