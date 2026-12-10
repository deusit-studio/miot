import { AxiosResponse, Method, ResponseType } from 'axios';

declare const URL_ACCOUNT: string;
/** 设备 API 的 service id（sid）：老域名 / 海外 → xiaomiio；CN 新域名 → mijia */
declare const SID_XIAOMIIO = "xiaomiio";
declare const SID_MIJIA = "mijia";
/** 区域 → 服务器解析结果 */
interface ServerResolution {
    machineCode: string;
    /** 设备 API 的 service id（换区时若 sid 变化，需用 passToken 换 serviceToken） */
    sid: string;
    /** 请求 host（不含 https:// 与 /app 前缀） */
    host: string;
}
/**
 * machineCode + 新旧域名 → { sid, host }。
 * 反编译结论（对齐 reverse-skill 的 region.ts resolveServer）：
 *   - 海外（sg/us/de/ru/i2）→ sid=xiaomiio, host={mc}.api.io.mi.com
 *   - 大陆 cn → 新域名 sid=mijia / api.mijia.tech；老域名 sid=xiaomiio / api.io.mi.com
 */
declare function resolveServer(machineCode: string, newDomain?: boolean): ServerResolution;
declare const UA_APP: string;
declare const UA_OTP: string;
declare const SDK_VERSION: string;

interface MiotConfig {
    /** 设备指纹 ID（用于请求 cookie） */
    deviceId: string;
    /** 服务器区域码（cn/sg/us/de/ru/i2），默认 cn */
    machineCode?: string;
    /** CN 是否使用新域名 api.mijia.tech（false = api.io.mi.com），默认 true */
    newDomain?: boolean;
    /** Tauri 环境注入 @tauri-apps/plugin-http 的 fetch（浏览器环境无需传，走原生 fetch） */
    tauriFetch?: typeof fetch;
    /** 是否走 Vite dev proxy（把 URL 重写到 /xiaomi-* 前缀），浏览器 dev 环境传 true */
    useViteProxy?: boolean;
}
interface RequestOptions {
    method?: Method;
    params?: Record<string, any>;
    data?: any;
    headers?: Record<string, string>;
    timeout?: number;
    responseType?: ResponseType;
    forceProxy?: boolean;
    userAgent?: string;
    cookie?: string | string[] | Record<string, string>;
    /** 跳过默认 cookie（credential + deviceId/sdkVersion），仅使用 options.cookie（默认 false） */
    skipDefaultCookie?: boolean;
    contentType?: string;
    connection?: string;
    signal?: AbortSignal;
    /** 进程内缓存：相同请求（method+url+params+data）命中缓存直接返回；仅缓存 2xx 结果（默认关） */
    cache?: boolean;
    /** 并发去重：相同请求进行中时共享同一个 Promise（默认开，dedupe: false 关闭） */
    dedupe?: boolean;
    /** 自定义缓存键（默认用 method+url+params+data 生成 */
    cacheKey?: string;
    /** 缓存有效期（毫秒），默认 180000（3 分钟），超过后视为未命中、重新请求 */
    cacheTime?: number;
}
interface HttpResponse<T = any> {
    code: number;
    status: string;
    headers: Record<string, string>;
    cookies: Record<string, string>;
    finalUrl: string;
    content: T;
    raw: Response | AxiosResponse;
}
interface MiotResult<T = unknown> {
    code?: number;
    message?: string;
    result?: T;
}

interface HomeList {
    has_more: boolean;
    homelist: HomeInfo[];
    max_id?: string;
}
interface HomeInfo {
    address: string;
    appear_home_list: unknown | null;
    background: string;
    bssid: string;
    car_did: string;
    city_id: number;
    create_time: number;
    dids: string[];
    icon: string;
    id: string;
    latitude: number;
    longitude: number;
    name: string;
    permit_level: number;
    popup_flag: number;
    popup_time_stamp: number;
    roomlist: RoomInfo[];
    shareflag: number;
    smart_room_background: string;
    smart_scene_background: string;
    status: number;
    temp_dids: unknown | null;
    uid: number;
}
interface RoomInfo {
    background: string;
    bssid: string;
    create_time: number;
    dids: string[];
    icon: string;
    id: string;
    name: string;
    parentid: string;
    shareflag: number;
}
interface Home {
    id: number;
    name: string;
    rooms: Room[];
    /** 家庭坐标（/homeroom/gethome 的 latitude/longitude，用于按「离当前设备最近」排序默认家庭） */
    latitude?: number;
    longitude?: number;
}
interface Room {
    id: number;
    name: string;
    dids: string[];
}
/** 创建家庭参数 */
interface AddHomeParams {
    name: string;
    bssid?: string;
    background?: string;
    icon?: string;
    city_id?: string;
    address?: string;
    latitude?: number;
    longitude?: number;
    /** 预设房间 id */
    roomid?: number[];
    /** 预设房间名（默认 客厅/卧室…） */
    room_names?: string[];
}
/** 编辑家庭参数（ctrhome type=set） */
interface UpdateHomeParams {
    id: number;
    name?: string;
    icon?: string;
    smart_room_background?: string;
    smart_scene_background?: string;
    latitude?: number;
    longitude?: number;
    city_id?: string;
    address?: string;
}
/** 新增房间参数 */
interface AddRoomParams {
    name: string;
    /** 所属家庭 id（顶层 parent_id = homeId） */
    homeId: number;
    background?: string;
    /** 初始放入房间的设备 did */
    dids?: string[];
}
/** 编辑房间参数（ctrroom type=set） */
interface UpdateRoomParams {
    id: number;
    name?: string;
    icon?: string;
    background?: string;
    /** 移入设备 did */
    add?: string[];
    /** 移出设备 did */
    delete?: string[];
}
/** 邀请成员参数 */
interface InviteMemberParams {
    /** 目标用户 id */
    share_target: string | number;
    home_id: number;
    /** 权限等级 */
    permit_level: number;
    note?: string;
}
/** 移除成员参数 */
interface RemoveMemberParams {
    /** 待移除用户 id 数组 */
    share_target: (string | number)[];
    home_id: number;
    del_member?: boolean;
}
/** 设备转移给他人参数 */
interface TransferDevicesParams {
    from_owner: string | number;
    from_home_id: number;
    to_owner: string | number;
    to_home_id: number;
    to_room_id: number;
    dids: string[];
}

/** 应用层设备（由原始设备 DeviceInfo 映射而来） */
interface Device {
    id: string;
    name: string;
    model: string;
    type: DeviceType;
    room: string;
    roomId?: string;
    homeId?: string;
    homeName?: string;
    localIp?: string;
    online: boolean;
    props: DeviceProps;
    properties: DeviceProperty[];
    state: Record<string, number | boolean | string>;
}
/** 设备能力描述，驱动详情弹窗的动态表单（由 MiOT spec 动态派生） */
interface DeviceProps {
    power?: boolean;
    brightness?: {
        min: number;
        max: number;
    };
    colorTemp?: {
        min: number;
        max: number;
    };
    mode?: string[];
    humidity?: boolean;
    temperature?: boolean;
}
/** MiOT 属性格式 → 应用控件类型 */
type DevicePropertyType = 'bool' | 'number' | 'string';
interface PropertyEnumValue {
    value: number | string;
    label: string;
    /** 中文标签（来自 multiLanguage zh_cn，缺失时回退英文 label） */
    zhLabel?: string;
}
/**
 * 单个 MiOT 属性（service.property）对应的应用控件描述。
 * 由 miot-spec.org 的 instance JSON 动态解析生成，覆盖所有小米设备的可读写属性。
 */
interface DeviceProperty {
    /** 稳定 key：`${siid}.${piid}`，同时是 state 的键 */
    key: string;
    siid: number;
    piid: number;
    /** 归一化语义：power/brightness/colorTemp/mode/fanLevel/targetTemp/temperature/humidity/swing/position，其余为 'prop' */
    kind: string;
    /** 人类可读名称（spec description，UI 层优先按 kind 走 i18n） */
    name: string;
    /** 中文名称（来自 miot-spec.org multiLanguage zh_cn，缺失时回退英文） */
    zhName?: string;
    type: DevicePropertyType;
    writable: boolean;
    readable: boolean;
    unit?: string;
    /** number 属性的原始值范围（来自 value-range） */
    min?: number;
    max?: number;
    step?: number;
    /** enum 属性可选值（来自 value-list） */
    values?: PropertyEnumValue[];
    /** 亮度等做了归一化的属性，展示给用户的应用层范围（如 1–100%） */
    appMin?: number;
    appMax?: number;
    appStep?: number;
}

/** 设备类型 */
type DeviceType = 'light' | 'switch' | 'plug' | 'sensor' | 'climate' | 'curtain' | 'vacuum' | 'camera' | 'other';
interface DeviceList {
    list: DeviceInfo[];
    has_more?: boolean;
    next_start_did?: string;
}
interface HomeDeviceList {
    device_info: DeviceInfo[];
    home_info?: {
        id: number;
        dids: string[];
        roomlist: {
            id: number;
            dids: string[];
        }[];
    };
    has_more?: boolean;
    max_did?: string;
}
/** 设备列表项（原始字段 + 应用层派生字段，properties/state 由 spec 映射层填充） */
interface DeviceInfo {
    /** 应用层设备类型（由 spec/型号推断，缺失时前端按 model 兜底） */
    type?: DeviceType;
    /** MiOT 属性列表（驱动卡片快捷按钮；有 spec 时填充） */
    properties?: DeviceProperty[];
    /** 当前属性值快照，key = `${siid}.${piid}` */
    state?: Record<string, number | boolean | string>;
    /** 所属房间名（映射层填充） */
    room?: string;
    /** 房间 id */
    roomId?: string;
    /** 家庭 id */
    homeId?: string;
    /** 家庭名称 */
    homeName?: string;
    bssid: string;
    carPicInfo: string;
    city_id: number;
    cnt: number;
    comFlag: number;
    did: string;
    extra: Record<string, unknown>;
    freqFlag: boolean;
    hide_mode: number;
    internet_ip: string;
    isOnline: boolean;
    latitude: string;
    localip: string;
    longitude: string;
    mac: string;
    model: string;
    name: string;
    orderTime: number;
    permitLevel: number;
    pid: number;
    remote_controllable: boolean;
    rssi: number;
    show_mode: number;
    spec_type: string;
    /** spec 类型 URN（camelCase 变体） */
    specType?: string;
    ssid: string;
    token: string;
    uid: number;
}
interface UnionOrder {
    info: OrderInfo[];
}
interface OrderInfo {
    cate_order?: [];
    choosed: boolean;
    default_camera_switch?: string;
    freq_camera_order?: (number | string)[];
    /** 全屋 tab 顺序（dids 与集合标记交错；标记："env"=环境集合、"light"=灯光集合 等） */
    front_order?: (number | string)[];
    /** 全屋 tab 排序 v2（dids 与集合标记交错，如 ["did", "env", "light", ...]） */
    front_order_v2?: (number | string)[];
    /** 离线设备 did 集合 */
    id_offline_category?: (number | string)[];
    home_id: number | string;
    large_card_order?: (number | string)[];
    module_order?: Record<string, DidOrder[]>;
    other: string;
    room_order?: DidOrder[];
    room_order_v2?: DidOrder[];
    source: string;
}
interface DidOrder {
    parent_id?: string;
    module?: string;
    room_id?: number | string;
    did_order: (number | string)[] | null;
}

/** 场景列表项（GetManualSceneList / scene/list 原始返回） */
interface SceneItemRaw {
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
interface GetScenesParams {
    home_id?: number | string;
    owner_uid?: number | string;
    source?: string;
    get_type?: number;
    /** /scene/list 专用：st_id=场景类型, did?, name?, identify? */
    st_id?: number;
}
/** 场景执行请求 */
interface RunSceneParams {
    scene_id: string;
    owner_uid?: number | string;
    scene_type?: number;
    home_id?: number | string;
}
/** 场景写入请求体（NewCreateScene / NewUpdateScene 公共字段） */
interface SceneWritePayload {
    scene_name: string;
    scene_type: number;
    enable: boolean;
    icon: string;
    owner_uid?: number | string;
    home_id?: number | string;
    action_list: Record<string, unknown>[];
}
/** 场景删除请求 */
interface DeleteSceneParams {
    scene_id: string;
    owner_uid?: number | string;
    scene_type?: number;
    home_id?: number | string;
}
/** 场景（应用层） */
interface Scene {
    id: string;
    name: string;
    icon: string;
    enabled: boolean;
    deviceIds: string[];
}

interface NotificationItem {
    id: string;
    title: string;
    content: string;
    time: string;
    read: boolean;
    level: 'info' | 'warn' | 'error';
}

/** 小米 API 凭据 */
interface MiCredential {
    cUserId?: string;
    passToken?: string;
    serviceToken?: string;
    ssecurity?: string;
    userId?: string;
}
/** 小米登录会话 */
interface AuthSession {
    credential: MiCredential;
    loginTime: string;
    mode: 'qr' | 'password';
    newDomain: boolean;
    region?: string;
    sid: string;
}
interface UserProfile {
    account?: string;
    nickName?: string;
    icon?: string;
    region?: string;
    safeEmail?: string;
    safePhone?: string;
    userId: string;
}

/** 消息中心请求参数（API.md 五 /v2/message/*） */
/** 消息列表请求 */
interface GetMessageListParams {
    /** 设备 did（可选） */
    did?: string;
    /** 消息类型（来自 typelist） */
    type?: unknown;
    /** 分页游标 = 上页最后一条时间戳 */
    timestamp?: number | string;
    /** 每页条数 */
    limit?: number;
    /** 强制已读 */
    force_read?: boolean;
}
/** 消息类型列表请求 */
interface GetMessageTypelistParams {
    timestamp?: number | string;
    limit?: number;
}
/** 删除单条消息请求 */
interface DeleteMessageParams {
    /** 消息 id */
    id: string | number;
}
/** 批量删除消息请求 */
interface BatchDeleteMsgParams {
    did: string;
    home_id: number;
    home_owner: number;
}
/** 批量已读请求 */
interface BatchReadMsgParams {
    homes: Array<{
        home_id: number;
        home_owner: number;
    }>;
}
/** 按 id 查消息请求 */
interface GetMsgByIdsParams {
    ids: (string | number)[];
}
/** 设备消息开关请求 */
interface DevMsgSwitchParams {
    /** 0 关 / 1 开 */
    switch: number;
    owner_uid?: number;
    home_id?: number;
    p0_setting?: unknown[];
}

/** 摄像头请求参数（API.md 六） */
/** vendor/密钥请求 */
interface MissGetVendorParams {
    did?: string;
}
/** 分享响应请求 */
interface CameraShareResponseParams {
    msg_id?: string | number;
    inv_id?: number;
    /** accept / deny */
    status?: string;
}
/** 人脸/人形/相册通用请求（did + 资源 id + 可选图片字节） */
interface CameraFaceParams {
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
interface CameraFeedbackParams {
    did: string;
    content: string;
}
/** VIP 状态请求 */
interface CameraVipStatusParams {
    did: string;
}

/** 设备分享请求参数（API.md 八 /share/*） */
/** 分享请求（share_request） */
interface ShareRequestParams {
    command: 'share_request';
    /** 设备 did */
    did: string;
    /** 对方 userId */
    userid: number;
    type?: number;
}
/** 分享响应请求 */
interface ShareResponseParams {
    /** 消息 id */
    msg_id: string | number;
    /** 邀请 id */
    inv_id: number;
    /** accept / deny */
    status: string;
}
/** 批量分享请求 */
interface ShareRequestBatchParams extends Omit<ShareRequestParams, 'userid'> {
    userids: number[];
}

/** 蓝牙 mesh 请求参数（API.md 9.1 /v2/blemesh/*） */
/** 认证请求 */
interface BleMeshAuthParams {
    pdid: string;
    dev_mesh_pub: string;
    manu_cert_id: string;
    dev_cert: string;
    dev_info: string;
    code: string;
}
/** 绑定请求 */
interface BleMeshBindParams {
    pdid: string;
    mac: string;
    sign: string;
    did: string;
    token: string;
}
/** did + token 通用请求 */
interface BleMeshDevParams {
    did: string;
    token: string;
}
/** dids 数组通用请求 */
interface BleMeshDidsParams {
    dids: string[];
}

/** 语音控制请求参数（API.md 9.2 /v2/voicectrl/*） */
/** AI 分类设备列表请求 */
interface AiCateDevlistParams {
    did: string;
    room_id: string;
}
/** AI 分类请求 */
interface AiCategoryParams {
    address: string;
    allRoomBackground: string;
    app_ver: number;
    city_id: string;
}
/** AI 设备提示请求 */
interface AiDeviceTipsParams {
    ctrl_did: string;
    device_id: string;
    dids: string[];
    env: string;
    member_uid: number;
    permit_level: number;
    tip_type: string;
    to_home_id: number;
    to_owner: number;
    to_room_id: number;
}
/** 授权场景设备请求 */
interface GetAuthSceneDeviceParams {
    scene_ids: string[];
    uid: number;
}
/** 房间主设备请求 */
interface GetRoomMaindevParams {
    room_id: string;
}
/** 设备授权请求 */
interface GetVoiceDeviceAuthParams {
    ctrl_device_detail: string;
    voice_did: string;
    voice_model: string;
}
/** 主设备列表请求 */
interface GetVoiceMainDevListParams {
    ctrl_device_detail: string;
    did: string;
    time: number;
}
/** 设房间主设备请求 */
interface SetRoomMaindevParams {
    ctrl_dids: string[];
    desc: string;
    detail: string;
    did: string;
    use_default: boolean;
}
/** 更新授权场景请求 */
interface UpdateAuthSceneParams {
    authdata: string;
    deny_scenes: string[];
    voice_device_model: string;
}
/** 更新授权设备请求 */
interface UpdateAuthSceneDeviceNewParams {
    authdata: string;
    is_allow: boolean;
    uid: number;
    voice_dev_id: string;
}
/** 更新设备授权请求 */
interface UpdateVoiceDeviceAuthParams {
    auth_all_device: boolean;
    auth_all_room: boolean;
    auth_type: number;
    auto_auth_switch: boolean;
    ctrl_devices: string[];
    ctrl_othercloud_device: string[];
    ctrl_share_device: string[];
    ctrlable: boolean;
    did: string;
    rooms: string[];
    voice_did: string;
    voice_model: string;
}

/** 设备分组请求参数（API.md 9.3 /v2/group/* + /v2/groupv2/*） */
/** 创建组请求 */
interface GroupCreateParams {
    home_id: number;
    member_dids: string[];
    name: string;
    owner_uid: number;
}
/** 改成员请求 */
interface GroupModMemberParams {
    add_dids: string[];
    group_did: string;
    home_id: number;
    owner_uid: number;
    remove_dids: string[];
}
/** 改成员 v2 请求（同 mod_member + keep_model） */
interface GroupModMemberV2Params extends GroupModMemberParams {
    keep_model: boolean;
}
/** 查询模型请求 */
interface GroupQueryModelFuncParams {
    models: string[];
    tags: string[];
}
/** 查询状态请求 */
interface GroupQueryStatusParams {
    group_did: string;
    home_id: number;
    owner_uid: number;
    ssid_before: string;
    ssid_current: string;
}
/** 显示成员开关请求 */
interface GroupDisplayMemberSwitchParams {
    group_did: string;
    home_id: number;
    switch_status: boolean;
}

/** 第三方云请求参数（API.md 9.4 /v2/thirdcloud2cloud/*） */
/** 设备列表请求 */
interface TcDeviceListParams {
    command: string;
    group_ids: number[];
    start_did: string;
}
/** 查开关请求 */
interface TcQueryDeviceSwitchParams {
    did: string;
}
/** 切换请求 */
interface TcSwitchDeviceParams {
    action: string;
    did: string;
    room_id: number;
}
/** 同步请求 */
interface TcSyncParams {
    group_id: number;
}
/** 解绑请求 */
interface TcUnbindParams {
    group_id: number;
    type: number;
    userid: number;
}

/** 产品 / 插件 / 房间选项 / 路由 / NFC / 车机 / 红外 / 推送 / 版本请求参数（API.md 9.5–9.10） */
/** 拉插件请求 */
interface FetchPluginParams {
    api_level: number;
    api_version: number;
    app_platform: string;
    backup_req: boolean;
    latest_req: boolean;
    model: string;
    package_type: number;
    plugins: string[];
    stand_plugins: string[];
    version: string;
}
/** 可用选项请求 */
interface RoomAvaiableOptionsParams {
    msgIds: string[];
}
/** 设备描述请求 */
interface RoomDeviceDescriptionParams {
    ownerId: number;
}
/** 按家庭设备描述请求 */
interface RoomDeviceDescriptionsByHomeParams {
    fetch_home: boolean;
    home_id: number;
    ownerId: number;
}
/** 路由本地密码请求 */
interface RouterApplyLocalPwdParams {
    app_pub: string;
    router_id: string;
}
/** 取消配置请求 */
interface RouterCancelConfigParams {
    dev_offline_push_switch: boolean;
    dev_un_read_tip: boolean;
    device_setting: Record<string, unknown>;
    did: string;
    router_did: string;
}
/** NFC 连接信息请求 */
interface NfcGetDeviceConnectInfoParams {
    dids: string[];
}
/** NFC 执行场景请求 */
interface NfcRunSceneParams {
    dids: string[];
}
/** 华米品牌签名请求 */
interface HuamiGetBrandSignParams {
    appid: string;
    publickeyhash: string;
    random: string;
}
/** OAuth 状态请求 */
interface OAuthGetStatesParams {
    command: string;
    sender: string;
}
/** 订阅用户事件请求 */
interface UserEventSubParams {
    client: string;
    events: string[];
    expire: number;
    fcmToken: string;
    pushId: string;
    region: string;
    user_scene_switch_changed: boolean;
}
/** 取消订阅用户事件请求 */
interface UserEventUnsubParams {
    events: string[];
    pushId: string;
    user_scene_switch_changed: boolean;
}
/** 升级体验检查请求 */
interface CheckUpgradeExperienceParams {
    models: string[];
    client_name: string;
    version: string;
    did_list: string[];
    app_level: number;
}
/** 版本上报请求 */
interface ReportVersionParams {
    models: string[];
    client_name: string;
    version: string;
}

/** 城市环境信息（home_data.city_env_info；is_daytime/图标 URL 等未列字段由索引签名兜底） */
interface CityEnvInfo {
    /** 天气描述，如「多云」 */
    weather: string;
    /** 城市名 */
    city_name: string;
    /** 温度（℃） */
    temp: string;
    /** 日出时间戳 */
    sunrise_time?: string;
    /** 日落时间戳 */
    sunset_time?: string;
    /** 其余字段（is_daytime、front_icon_rise/set、wea_groud_* 等 CDN URL） */
    [key: string]: unknown;
}
/** 环境数据（CO2/HCHO/hum/PM25/temp + 范围） */
interface EnvInfo {
    /** CO2（ppm，字符串） */
    co2: string;
    /** 甲醛（mg/m³，字符串） */
    hcho: string;
    /** 湿度（%） */
    hum: string;
    /** 湿度范围 [min, max] */
    hum_range: [string, string];
    /** PM2.5（μg/m³） */
    pm25: string;
    /** PM2.5 最差值 */
    pm25_worst: string;
    /** 温度（℃） */
    temp: string;
    /** 温度范围 [min, max] */
    temp_range: [string, string];
}
/** 房屋环境数据（/smh/get_home_env_data 顶层） */
interface HomeEnvData {
    /** 房屋维度：城市天气 + 全屋环境 */
    home_data: {
        city_env_info: CityEnvInfo;
        env_info: EnvInfo;
    };
    list: unknown[];
    polling_interval: number | string;
    /** 各房间环境数据 */
    room_data: RoomEnvData[];
}
/** 房间环境数据 */
interface RoomEnvData {
    env_info: EnvInfo;
    room_id: number | string;
    room_name: string;
}
/** 模块开关数据（get_module_switch 返回，格式由服务端约定，按需放宽字段） */
interface ModuleSwitchData {
    /** 各模块开关状态（module_key → 状态值） */
    [key: string]: unknown;
}
/** 模块设备数据（get_module_devices 返回，格式由服务端约定） */
interface ModuleDevicesData {
    /** 模块下的设备列表 */
    list?: unknown[];
    /** 模块下设备数量 */
    count?: number;
    [key: string]: unknown;
}
/** 家庭综合数据（get_home_data_new 返回，格式由服务端约定） */
interface HomeDataNew {
    [key: string]: unknown;
}
/** 设备活动数据（get_act_data 返回：开关次数/能耗等） */
interface ActData {
    [key: string]: unknown;
}
/** 家庭数据聚合（get_home_data_aggregation 返回：能耗/统计等） */
interface HomeDataAggregation {
    [key: string]: unknown;
}
/** Wi-Fi 热力图（get_wifi_heatmap 返回：Wi-Fi 信号热力图） */
interface WifiHeatmap {
    [key: string]: unknown;
}
/** 离线设备列表（get_offline_device_list 返回） */
interface OfflineDeviceList {
    /** 离线设备列表 */
    list?: unknown[];
    [key: string]: unknown;
}

/**
 * 产品 / 插件 / 房间选项 / 路由 / NFC / 华米 / 开发者 / oauth / 车机 / 红外 / 版本（API.md 9.5–9.10）。
 */

/** 分类 v3（POST /v2/product/category_v3；data: did） */
declare function productCategoryV3(did: string): Promise<unknown>;
/** 品牌（POST /v2/product/get_product_brands；data: latitude, longitude） */
declare function getProductBrands(data: unknown): Promise<unknown>;
/** 拉插件（POST /v2/plugin/fetch_plugin；data: 见 FetchPluginParams） */
declare function fetchPlugin(data: FetchPluginParams): Promise<unknown>;
/** 插件状态上报（POST /v2/plugin/flag_upload_status） */
declare function pluginFlagUploadStatus(data: unknown): Promise<unknown>;
/** 预签名 URL（POST /v2/plugin/gen_presigned_url） */
declare function pluginGenPresignedUrl(data: unknown): Promise<unknown>;
/** 可用选项（POST /v2/room/avaiable_options；data: msgIds） */
declare function roomAvaiableOptions(data: RoomAvaiableOptionsParams): Promise<unknown>;
/** 设备描述（POST /v2/room/device_description；data: ownerId） */
declare function roomDeviceDescription(data: RoomDeviceDescriptionParams): Promise<unknown>;
/** 按家庭设备描述（POST /v2/room/device_descriptions_by_home；data: fetch_home, home_id, ownerId） */
declare function roomDeviceDescriptionsByHome(data: RoomDeviceDescriptionsByHomeParams): Promise<unknown>;
/** 路由本地密码（POST /v2/router/apply_local_pwd；data: app_pub, router_id） */
declare function routerApplyLocalPwd(data: RouterApplyLocalPwdParams): Promise<unknown>;
/** 取消配置（POST /v2/router/cancel_config；data: dev_offline_push_switch, dev_un_read_tip, device_setting, did, router_did） */
declare function routerCancelConfig(data: RouterCancelConfigParams): Promise<unknown>;
/** NFC 连接信息（POST /v2/nfctag/get_device_connect_info；data: dids） */
declare function nfcGetDeviceConnectInfo(data: NfcGetDeviceConnectInfoParams): Promise<unknown>;
/** NFC 执行场景（POST /v2/nfctag/run_scene；data: dids） */
declare function nfcRunScene(data: NfcRunSceneParams): Promise<unknown>;
/** 华米品牌签名（POST /v2/huami/get_brand_sign；data: appid, publickeyhash, random） */
declare function huamiGetBrandSign(data: HuamiGetBrandSignParams): Promise<unknown>;
/** 白名单（POST /v2/developer/get_whitelist；data: uid） */
declare function developerGetWhitelist(data: unknown): Promise<unknown>;
/** miot-spec 语音设备（POST /v2/miotspec/voice_device_list；data: ctrl_did, dids） */
declare function miotspecVoiceDeviceList(data: unknown): Promise<unknown>;
/** OAuth 状态（POST /v2/oauth/getstates；data: command, sender） */
declare function oauthGetStates(data: OAuthGetStatesParams): Promise<unknown>;
/** 车机设备列表（POST /v2/cariot/*；data: 见 API.md 9.7 car_id/home_id/owner_id/state/status） */
declare function cariotDeviceList(data: unknown): Promise<unknown>;
/** 车机家庭（POST /v2/cariot/carhome_device_list） */
declare function cariotCarhomeDeviceList(data: unknown): Promise<unknown>;
/** 车机模型列表（POST /v2/cariot/model/cariot_list；data: car_model_infos） */
declare function cariotModelList(data: unknown): Promise<unknown>;
/** 红外控制器列表（POST /v2/irdevice/controllers） */
declare function irControllers(params?: Record<string, unknown>): Promise<unknown>;
/** 红外按键（POST /v2/irdevice/controller/keys） */
declare function irControllerKeys(params: Record<string, unknown>): Promise<unknown>;
/** 红外点击（POST /v2/irdevice/controller/key/click） */
declare function irKeyClick(params: Record<string, unknown>): Promise<unknown>;
/** 红外发送（POST /v2/irdevice/send_key） */
declare function irSendKey(params: Record<string, unknown>): Promise<unknown>;
/** 订阅用户事件（POST /v2/mipush/user_event_sub；data: 见 UserEventSubParams） */
declare function userEventSub(data: UserEventSubParams): Promise<unknown>;
/** 取消订阅用户事件（POST /v2/mipush/user_event_unsub） */
declare function userEventUnsub(data: UserEventUnsubParams): Promise<unknown>;
/** 升级体验检查（POST /v2/version/check_upgrade_experience；data: 见 CheckUpgradeExperienceParams） */
declare function checkUpgradeExperience(data: CheckUpgradeExperienceParams): Promise<unknown>;
/** 版本上报（POST /v2/version/report_version；data: 见 ReportVersionParams） */
declare function reportVersion(data: ReportVersionParams): Promise<unknown>;

declare const __client_product_cariotCarhomeDeviceList: typeof cariotCarhomeDeviceList;
declare const __client_product_cariotDeviceList: typeof cariotDeviceList;
declare const __client_product_cariotModelList: typeof cariotModelList;
declare const __client_product_checkUpgradeExperience: typeof checkUpgradeExperience;
declare const __client_product_developerGetWhitelist: typeof developerGetWhitelist;
declare const __client_product_fetchPlugin: typeof fetchPlugin;
declare const __client_product_getProductBrands: typeof getProductBrands;
declare const __client_product_huamiGetBrandSign: typeof huamiGetBrandSign;
declare const __client_product_irControllerKeys: typeof irControllerKeys;
declare const __client_product_irControllers: typeof irControllers;
declare const __client_product_irKeyClick: typeof irKeyClick;
declare const __client_product_irSendKey: typeof irSendKey;
declare const __client_product_miotspecVoiceDeviceList: typeof miotspecVoiceDeviceList;
declare const __client_product_nfcGetDeviceConnectInfo: typeof nfcGetDeviceConnectInfo;
declare const __client_product_nfcRunScene: typeof nfcRunScene;
declare const __client_product_oauthGetStates: typeof oauthGetStates;
declare const __client_product_pluginFlagUploadStatus: typeof pluginFlagUploadStatus;
declare const __client_product_pluginGenPresignedUrl: typeof pluginGenPresignedUrl;
declare const __client_product_productCategoryV3: typeof productCategoryV3;
declare const __client_product_reportVersion: typeof reportVersion;
declare const __client_product_roomAvaiableOptions: typeof roomAvaiableOptions;
declare const __client_product_roomDeviceDescription: typeof roomDeviceDescription;
declare const __client_product_roomDeviceDescriptionsByHome: typeof roomDeviceDescriptionsByHome;
declare const __client_product_routerApplyLocalPwd: typeof routerApplyLocalPwd;
declare const __client_product_routerCancelConfig: typeof routerCancelConfig;
declare const __client_product_userEventSub: typeof userEventSub;
declare const __client_product_userEventUnsub: typeof userEventUnsub;
declare namespace __client_product {
  export { __client_product_cariotCarhomeDeviceList as cariotCarhomeDeviceList, __client_product_cariotDeviceList as cariotDeviceList, __client_product_cariotModelList as cariotModelList, __client_product_checkUpgradeExperience as checkUpgradeExperience, __client_product_developerGetWhitelist as developerGetWhitelist, __client_product_fetchPlugin as fetchPlugin, __client_product_getProductBrands as getProductBrands, __client_product_huamiGetBrandSign as huamiGetBrandSign, __client_product_irControllerKeys as irControllerKeys, __client_product_irControllers as irControllers, __client_product_irKeyClick as irKeyClick, __client_product_irSendKey as irSendKey, __client_product_miotspecVoiceDeviceList as miotspecVoiceDeviceList, __client_product_nfcGetDeviceConnectInfo as nfcGetDeviceConnectInfo, __client_product_nfcRunScene as nfcRunScene, __client_product_oauthGetStates as oauthGetStates, __client_product_pluginFlagUploadStatus as pluginFlagUploadStatus, __client_product_pluginGenPresignedUrl as pluginGenPresignedUrl, __client_product_productCategoryV3 as productCategoryV3, __client_product_reportVersion as reportVersion, __client_product_roomAvaiableOptions as roomAvaiableOptions, __client_product_roomDeviceDescription as roomDeviceDescription, __client_product_roomDeviceDescriptionsByHome as roomDeviceDescriptionsByHome, __client_product_routerApplyLocalPwd as routerApplyLocalPwd, __client_product_routerCancelConfig as routerCancelConfig, __client_product_userEventSub as userEventSub, __client_product_userEventUnsub as userEventUnsub };
}

/**
 * 第三方云（API.md 9.4 /v2/thirdcloud2cloud/*）。
 */

/** 设备列表（POST /v2/thirdcloud2cloud/device_list；data: command, group_ids, start_did） */
declare function tcDeviceList(data: TcDeviceListParams): Promise<unknown>;
/** 查开关（POST /v2/thirdcloud2cloud/query_device_switch；data: did） */
declare function tcQueryDeviceSwitch(data: TcQueryDeviceSwitchParams): Promise<unknown>;
/** 切换（POST /v2/thirdcloud2cloud/switch_device；data: action, did, room_id） */
declare function tcSwitchDevice(data: TcSwitchDeviceParams): Promise<unknown>;
/** 同步（POST /v2/thirdcloud2cloud/sync；data: group_id） */
declare function tcSync(data: TcSyncParams): Promise<unknown>;
/** 解绑（POST /v2/thirdcloud2cloud/unbind；data: group_id, type, userid） */
declare function tcUnbind(data: TcUnbindParams): Promise<unknown>;

declare const __client_thirdcloud_tcDeviceList: typeof tcDeviceList;
declare const __client_thirdcloud_tcQueryDeviceSwitch: typeof tcQueryDeviceSwitch;
declare const __client_thirdcloud_tcSwitchDevice: typeof tcSwitchDevice;
declare const __client_thirdcloud_tcSync: typeof tcSync;
declare const __client_thirdcloud_tcUnbind: typeof tcUnbind;
declare namespace __client_thirdcloud {
  export { __client_thirdcloud_tcDeviceList as tcDeviceList, __client_thirdcloud_tcQueryDeviceSwitch as tcQueryDeviceSwitch, __client_thirdcloud_tcSwitchDevice as tcSwitchDevice, __client_thirdcloud_tcSync as tcSync, __client_thirdcloud_tcUnbind as tcUnbind };
}

/**
 * 设备分组（API.md 9.3 /v2/group/* + /v2/groupv2/*）。
 */

/** 创建组（POST /v2/group/create 或 /v2/groupv2/create；data: home_id, member_dids, name, owner_uid） */
declare function groupCreate(data: GroupCreateParams, v2?: boolean): Promise<unknown>;
/** 改成员（POST /v2/group/mod_member；data: add_dids, group_did, home_id, owner_uid, remove_dids） */
declare function groupModMember(data: GroupModMemberParams): Promise<unknown>;
/** 改成员 v2（POST /v2/groupv2/mod_member；data: 同上 + keep_model） */
declare function groupModMemberV2(data: GroupModMemberV2Params): Promise<unknown>;
/** 查询模型（POST /v2/group/query_model_func；data: models, tags） */
declare function groupQueryModelFunc(data: GroupQueryModelFuncParams): Promise<unknown>;
/** 查询状态（POST /v2/groupv2/query_status；data: group_did, home_id, owner_uid, ssid_before, ssid_current） */
declare function groupQueryStatus(data: GroupQueryStatusParams): Promise<unknown>;
/** 显示成员开关（POST /v2/groupv2/display_member_switch；data: group_did, home_id, switch_status） */
declare function groupDisplayMemberSwitch(data: GroupDisplayMemberSwitchParams): Promise<unknown>;

declare const __client_group_groupCreate: typeof groupCreate;
declare const __client_group_groupDisplayMemberSwitch: typeof groupDisplayMemberSwitch;
declare const __client_group_groupModMember: typeof groupModMember;
declare const __client_group_groupModMemberV2: typeof groupModMemberV2;
declare const __client_group_groupQueryModelFunc: typeof groupQueryModelFunc;
declare const __client_group_groupQueryStatus: typeof groupQueryStatus;
declare namespace __client_group {
  export { __client_group_groupCreate as groupCreate, __client_group_groupDisplayMemberSwitch as groupDisplayMemberSwitch, __client_group_groupModMember as groupModMember, __client_group_groupModMemberV2 as groupModMemberV2, __client_group_groupQueryModelFunc as groupQueryModelFunc, __client_group_groupQueryStatus as groupQueryStatus };
}

/**
 * 语音控制（API.md 9.2 /v2/voicectrl/*）。
 */

/** AI 分类设备列表（POST /v2/voicectrl/ai_cate_devlist；data: did, room_id） */
declare function aiCateDevlist(data: AiCateDevlistParams): Promise<unknown>;
/** AI 分类（POST /v2/voicectrl/ai_category；data: address, allRoomBackground, app_ver, city_id） */
declare function aiCategory(data: AiCategoryParams): Promise<unknown>;
/** AI 设备提示（POST /v2/voicectrl/ai_device_tips；data: ctrl_did, device_id, dids, env, member_uid, permit_level, tip_type, to_home_id, to_owner, to_room_id） */
declare function aiDeviceTips(data: AiDeviceTipsParams): Promise<unknown>;
/** 授权场景设备（POST /v2/voicectrl/get_auth_scene_device；data: scene_ids, uid） */
declare function getAuthSceneDevice(data: GetAuthSceneDeviceParams): Promise<unknown>;
/** 房间主设备（POST /v2/voicectrl/get_room_maindev；data: room_id） */
declare function getRoomMaindev(data: GetRoomMaindevParams): Promise<unknown>;
/** 设备授权（POST /v2/voicectrl/get_voice_device_auth；data: ctrl_device_detail, voice_did, voice_model） */
declare function getVoiceDeviceAuth(data: GetVoiceDeviceAuthParams): Promise<unknown>;
/** 主设备列表（POST /v2/voicectrl/get_voice_main_dev_list；data: ctrl_device_detail, did, time） */
declare function getVoiceMainDevList(data: GetVoiceMainDevListParams): Promise<unknown>;
/** 设房间主设备（POST /v2/voicectrl/set_room_maindev；data: ctrl_dids, desc, detail, did, use_default） */
declare function setRoomMaindev(data: SetRoomMaindevParams): Promise<unknown>;
/** 更新授权场景（POST /v2/voicectrl/update_auth_scene；data: authdata, deny_scenes, voice_device_model） */
declare function updateAuthScene(data: UpdateAuthSceneParams): Promise<unknown>;
/** 更新授权设备（POST /v2/voicectrl/update_auth_scene_device_new；data: authdata, is_allow, uid, voice_dev_id） */
declare function updateAuthSceneDeviceNew(data: UpdateAuthSceneDeviceNewParams): Promise<unknown>;
/** 更新设备授权（POST /v2/voicectrl/update_voice_device_auth；data: 见 API.md 9.2） */
declare function updateVoiceDeviceAuth(data: UpdateVoiceDeviceAuthParams): Promise<unknown>;

declare const __client_voicectrl_aiCateDevlist: typeof aiCateDevlist;
declare const __client_voicectrl_aiCategory: typeof aiCategory;
declare const __client_voicectrl_aiDeviceTips: typeof aiDeviceTips;
declare const __client_voicectrl_getAuthSceneDevice: typeof getAuthSceneDevice;
declare const __client_voicectrl_getRoomMaindev: typeof getRoomMaindev;
declare const __client_voicectrl_getVoiceDeviceAuth: typeof getVoiceDeviceAuth;
declare const __client_voicectrl_getVoiceMainDevList: typeof getVoiceMainDevList;
declare const __client_voicectrl_setRoomMaindev: typeof setRoomMaindev;
declare const __client_voicectrl_updateAuthScene: typeof updateAuthScene;
declare const __client_voicectrl_updateAuthSceneDeviceNew: typeof updateAuthSceneDeviceNew;
declare const __client_voicectrl_updateVoiceDeviceAuth: typeof updateVoiceDeviceAuth;
declare namespace __client_voicectrl {
  export { __client_voicectrl_aiCateDevlist as aiCateDevlist, __client_voicectrl_aiCategory as aiCategory, __client_voicectrl_aiDeviceTips as aiDeviceTips, __client_voicectrl_getAuthSceneDevice as getAuthSceneDevice, __client_voicectrl_getRoomMaindev as getRoomMaindev, __client_voicectrl_getVoiceDeviceAuth as getVoiceDeviceAuth, __client_voicectrl_getVoiceMainDevList as getVoiceMainDevList, __client_voicectrl_setRoomMaindev as setRoomMaindev, __client_voicectrl_updateAuthScene as updateAuthScene, __client_voicectrl_updateAuthSceneDeviceNew as updateAuthSceneDeviceNew, __client_voicectrl_updateVoiceDeviceAuth as updateVoiceDeviceAuth };
}

/**
 * 蓝牙 mesh（API.md 9.1 /v2/blemesh/*）。
 * 全部走 miotPost，data 见各函数注释。
 */

/** 认证（POST /v2/blemesh/auth；data: pdid, dev_mesh_pub, manu_cert_id, dev_cert, dev_info, code） */
declare function blemeshAuth(data: BleMeshAuthParams): Promise<unknown>;
/** 绑定（POST /v2/blemesh/bind；data: pdid, mac, sign, did, token） */
declare function blemeshBind(data: BleMeshBindParams): Promise<unknown>;
/** 查询设备（POST /v2/blemesh/query_dev；data: did, token） */
declare function blemeshQueryDev(data: BleMeshDevParams): Promise<unknown>;
/** 查询模型（POST /v2/blemesh/query_model；data: did, token） */
declare function blemeshQueryModel(data: BleMeshDevParams): Promise<unknown>;
/** 控制信息（POST /v2/blemesh/ctl_info；data: did, token） */
declare function blemeshCtlInfo(data: BleMeshDevParams): Promise<unknown>;
/** 设备信息（POST /v2/blemesh/dev_info；data: did, token） */
declare function blemeshDevInfo(data: BleMeshDevParams): Promise<unknown>;
/** 配网完成（POST /v2/blemesh/provision_done；data: did, token） */
declare function blemeshProvisionDone(data: BleMeshDevParams): Promise<unknown>;
/** 检查开关（POST /v2/blemesh/check_enable_switch；data: dids） */
declare function blemeshCheckEnableSwitch(data: BleMeshDidsParams): Promise<unknown>;
/** 设备归属（POST /v2/blemesh/dev_belong；data: dids） */
declare function blemeshDevBelong(data: BleMeshDidsParams): Promise<unknown>;

declare const __client_bluetoothmesh_blemeshAuth: typeof blemeshAuth;
declare const __client_bluetoothmesh_blemeshBind: typeof blemeshBind;
declare const __client_bluetoothmesh_blemeshCheckEnableSwitch: typeof blemeshCheckEnableSwitch;
declare const __client_bluetoothmesh_blemeshCtlInfo: typeof blemeshCtlInfo;
declare const __client_bluetoothmesh_blemeshDevBelong: typeof blemeshDevBelong;
declare const __client_bluetoothmesh_blemeshDevInfo: typeof blemeshDevInfo;
declare const __client_bluetoothmesh_blemeshProvisionDone: typeof blemeshProvisionDone;
declare const __client_bluetoothmesh_blemeshQueryDev: typeof blemeshQueryDev;
declare const __client_bluetoothmesh_blemeshQueryModel: typeof blemeshQueryModel;
declare namespace __client_bluetoothmesh {
  export { __client_bluetoothmesh_blemeshAuth as blemeshAuth, __client_bluetoothmesh_blemeshBind as blemeshBind, __client_bluetoothmesh_blemeshCheckEnableSwitch as blemeshCheckEnableSwitch, __client_bluetoothmesh_blemeshCtlInfo as blemeshCtlInfo, __client_bluetoothmesh_blemeshDevBelong as blemeshDevBelong, __client_bluetoothmesh_blemeshDevInfo as blemeshDevInfo, __client_bluetoothmesh_blemeshProvisionDone as blemeshProvisionDone, __client_bluetoothmesh_blemeshQueryDev as blemeshQueryDev, __client_bluetoothmesh_blemeshQueryModel as blemeshQueryModel };
}

/**
 * 设备分享（API.md 八 /share/* + 最近联系人/拉黑）。
 *
 * 端点（POST path 模式，经 request.ts 的 RC4 加密协议）：
 *   /share/share_request → 分享请求（command="share_request", did, userid）
 *   /share/share_response → 分享响应（msg_id, inv_id, accept/deny）
 *   /share/receive_share_list → 收到的分享
 *   /share/share_history_query → 分享历史
 *   /share/create_share_sns → 创建分享
 *   /share/batch_del_share_list → 批量删除
 *   /share/askbluetoothkey, /share/bluetoothkeyshare → 蓝牙锁
 *   /v2/share/recent_contacts → 最近联系人
 *   /v2/share/sharelist_block_list + add/del_sharelist_block_uid → 拉黑
 */

/** 分享请求（POST /share/share_request；data: command="share_request", did=设备, userid=对方, type?） */
declare function shareRequest(data: ShareRequestParams): Promise<unknown>;
/** 批量分享请求（POST /share/share_request_batch） */
declare function shareRequestBatch(data: ShareRequestBatchParams): Promise<unknown>;
/** 分享响应（POST /share/share_response；data: msg_id=消息 id, inv_id(int 邀请 id), 响应状态 accept/deny） */
declare function shareResponse(data: ShareResponseParams): Promise<unknown>;
/** 分享到家庭请求（POST /share/share_to_family_request） */
declare function shareToFamilyRequest(data: unknown): Promise<unknown>;
/** 收到的分享列表（POST /share/receive_share_list） */
declare function receiveShareList(data?: unknown): Promise<unknown>;
/** 分享历史（POST /share/share_history_query） */
declare function shareHistoryQuery(data?: unknown): Promise<unknown>;
/** 创建分享（POST /share/create_share_sns） */
declare function createShareSns(data: unknown): Promise<unknown>;
/** 批量删除分享列表（POST /share/batch_del_share_list；data: 分享列表 id） */
declare function batchDelShareList(data: unknown): Promise<unknown>;
/** 请求蓝牙 key（POST /share/askbluetoothkey；蓝牙锁） */
declare function askBluetoothKey(data: unknown): Promise<unknown>;
/** 分享蓝牙 key（POST /share/bluetoothkeyshare；蓝牙锁） */
declare function bluetoothKeyShare(data: unknown): Promise<unknown>;
/** 最近联系人（POST /v2/share/recent_contacts） */
declare function recentContacts(data?: unknown): Promise<unknown>;
/** 拉黑列表（POST /v2/share/sharelist_block_list） */
declare function sharelistBlockList(data?: unknown): Promise<unknown>;
/** 加入拉黑（POST /v2/share/add_sharelist_block_uid） */
declare function addSharelistBlockUid(uid: number): Promise<unknown>;
/** 移出拉黑（POST /v2/share/del_sharelist_block_uid） */
declare function delSharelistBlockUid(uid: number): Promise<unknown>;

declare const __client_share_addSharelistBlockUid: typeof addSharelistBlockUid;
declare const __client_share_askBluetoothKey: typeof askBluetoothKey;
declare const __client_share_batchDelShareList: typeof batchDelShareList;
declare const __client_share_bluetoothKeyShare: typeof bluetoothKeyShare;
declare const __client_share_createShareSns: typeof createShareSns;
declare const __client_share_delSharelistBlockUid: typeof delSharelistBlockUid;
declare const __client_share_receiveShareList: typeof receiveShareList;
declare const __client_share_recentContacts: typeof recentContacts;
declare const __client_share_shareHistoryQuery: typeof shareHistoryQuery;
declare const __client_share_shareRequest: typeof shareRequest;
declare const __client_share_shareRequestBatch: typeof shareRequestBatch;
declare const __client_share_shareResponse: typeof shareResponse;
declare const __client_share_shareToFamilyRequest: typeof shareToFamilyRequest;
declare const __client_share_sharelistBlockList: typeof sharelistBlockList;
declare namespace __client_share {
  export { __client_share_addSharelistBlockUid as addSharelistBlockUid, __client_share_askBluetoothKey as askBluetoothKey, __client_share_batchDelShareList as batchDelShareList, __client_share_bluetoothKeyShare as bluetoothKeyShare, __client_share_createShareSns as createShareSns, __client_share_delSharelistBlockUid as delSharelistBlockUid, __client_share_receiveShareList as receiveShareList, __client_share_recentContacts as recentContacts, __client_share_shareHistoryQuery as shareHistoryQuery, __client_share_shareRequest as shareRequest, __client_share_shareRequestBatch as shareRequestBatch, __client_share_shareResponse as shareResponse, __client_share_shareToFamilyRequest as shareToFamilyRequest, __client_share_sharelistBlockList as sharelistBlockList };
}

/**
 * 摄像头（API.md 六：
 *   6.1 拉流/密钥（客户端核心）：
 *     /v2/device/miss_get_vendor  → vendor/密钥（p2p_id/license/crc_key/init_string/public_key）
 *     /device/devicepass         → 设备密钥
 *     /v2/home/get_union_order  → 云存储购买
 *     /v2/camera/share/share_response → 分享响应
 *   6.2 AI/人脸/相册（/miot/camera/*）：人脸、人形、相册接口，统一带 did + 资源 id（faceId/figureId/fileId）+ 图片字节。
 */

/** vendor/密钥（POST /v2/device/miss_get_vendor；data: did=摄像头 did；返回 p2p_id/license/crc_key/init_string/public_key） */
declare function missGetVendor(params?: MissGetVendorParams): Promise<unknown>;
/** 设备密钥（POST /device/devicepass；data: did） */
declare function devicePass(did: string): Promise<unknown>;
/** 云存储购买（POST /v2/home/get_union_order；data: 云服务参数） */
declare function getUnionOrder$1(data: unknown): Promise<unknown>;
/** 摄像头分享响应（POST /v2/camera/share/share_response；data: 分享响应参数） */
declare function cameraShareResponse(data: CameraShareResponseParams): Promise<unknown>;
/** 人脸：添加（POST /miot/camera/app/v1/add/face；data: did, faceId, name, 图片字节） */
declare function cameraAddFace(data: CameraFaceParams): Promise<unknown>;
/** 人脸：删除（POST /miot/camera/app/v1/delete/face；data: did, faceId） */
declare function cameraDeleteFace(data: CameraFaceParams): Promise<unknown>;
/** 人脸：批量删除（POST /miot/camera/app/v1/delete/faces；data: did, faceIds[]） */
declare function cameraDeleteFaces(data: CameraFaceParams): Promise<unknown>;
/** 人脸：查询列表（POST /miot/camera/app/v1/get/faces；data: did, pageNum?, pageSize?） */
declare function cameraGetFaces(data: CameraFaceParams): Promise<unknown>;
/** 人脸：获取图片（POST /miot/camera/app/v1/get/face/img） */
declare function cameraGetFaceImg(data: CameraFaceParams): Promise<unknown>;
/** 人脸：搜索（POST /miot/camera/app/v1/faces/search；data: did, query, 分页） */
declare function cameraFacesSearch(data: CameraFaceParams): Promise<unknown>;
/** 人脸：聚类（POST /miot/camera/app/v1/get/facesCluster） */
declare function cameraGetFacesCluster(data: CameraFaceParams): Promise<unknown>;
/** 人脸：取消标记（POST /miot/camera/app/v1/get/unmarkFaces） */
declare function cameraUnmarkFaces(data: CameraFaceParams): Promise<unknown>;
/** 人脸：文件元数据（POST /miot/camera/app/v1/get/fileIdMetas） */
declare function cameraGetFileIdMetas(data: CameraFaceParams): Promise<unknown>;
/** 人脸：误聚类修正（POST /miot/camera/app/v1/mark/faceClustering/mistake） */
declare function cameraMarkFaceClusteringMistake(data: CameraFaceParams): Promise<unknown>;
/** 人脸：开关（POST /miot/camera/app/v1/put/faceSwitch） */
declare function cameraPutFaceSwitch(data: CameraFaceParams): Promise<unknown>;
/** 人脸：哭声开关（POST /miot/camera/app/v1/put/babyCrySwitch） */
declare function cameraPutBabyCrySwitch(data: CameraFaceParams): Promise<unknown>;
/** 集群人脸添加（POST /miot/camera/app/v1/add/cluster/face） */
declare function cameraAddClusterFace(data: CameraFaceParams): Promise<unknown>;
/** 人形：添加（POST /miot/camera/app/v1/add/figure） */
declare function cameraAddFigure(data: CameraFaceParams): Promise<unknown>;
/** 人形：删除（POST /miot/camera/app/v1/delete/figure） */
declare function cameraDeleteFigure(data: CameraFaceParams): Promise<unknown>;
/** 人形：批量删除（POST /miot/camera/app/v1/delete/figures） */
declare function cameraDeleteFigures(data: CameraFaceParams): Promise<unknown>;
/** 人形：查询列表（POST /miot/camera/app/v1/get/figures） */
declare function cameraGetFigures(data: CameraFaceParams): Promise<unknown>;
/** 人形：按标记人脸查（POST /miot/camera/app/v1/get/figureByMarkedFace） */
declare function cameraGetFigureByMarkedFace(data: CameraFaceParams): Promise<unknown>;
/** 人形：按名查（POST /miot/camera/app/v1/get/figureByName） */
declare function cameraGetFigureByName(data: CameraFaceParams): Promise<unknown>;
/** 人形：人脸列表（POST /miot/camera/app/v1/get/figureFaces） */
declare function cameraGetFigureFaces(data: CameraFaceParams): Promise<unknown>;
/** 人形：修改（POST /miot/camera/app/v1/modify/figure） */
declare function cameraModifyFigure(data: CameraFaceParams): Promise<unknown>;
/** 相册：上传（POST /miot/camera/app/v1/add/photo） */
declare function cameraAddPhoto(data: CameraFaceParams): Promise<unknown>;
/** 每日故事 m3u8（POST /miot/camera/app/v1/dailyStory/m3u8） */
declare function cameraDailyStoryM3u8(data: CameraFaceParams): Promise<unknown>;
/** 九秒视频 m3u8（POST /miot/camera/app/v1/nineSeconds/m3u8） */
declare function cameraNineSecondsM3u8(data: CameraFaceParams): Promise<unknown>;
/** 相册图片（POST /miot/camera/app/v1/img） */
declare function cameraImg(data: CameraFaceParams): Promise<unknown>;
/** 反馈（POST /miot/camera/app/v1/feedback） */
declare function cameraFeedback(data: CameraFeedbackParams): Promise<unknown>;
/** VIP 状态（POST /miot/camera/app/v1/vip/status） */
declare function cameraVipStatus(data: CameraVipStatusParams): Promise<unknown>;

declare const __client_camera_cameraAddClusterFace: typeof cameraAddClusterFace;
declare const __client_camera_cameraAddFace: typeof cameraAddFace;
declare const __client_camera_cameraAddFigure: typeof cameraAddFigure;
declare const __client_camera_cameraAddPhoto: typeof cameraAddPhoto;
declare const __client_camera_cameraDailyStoryM3u8: typeof cameraDailyStoryM3u8;
declare const __client_camera_cameraDeleteFace: typeof cameraDeleteFace;
declare const __client_camera_cameraDeleteFaces: typeof cameraDeleteFaces;
declare const __client_camera_cameraDeleteFigure: typeof cameraDeleteFigure;
declare const __client_camera_cameraDeleteFigures: typeof cameraDeleteFigures;
declare const __client_camera_cameraFacesSearch: typeof cameraFacesSearch;
declare const __client_camera_cameraFeedback: typeof cameraFeedback;
declare const __client_camera_cameraGetFaceImg: typeof cameraGetFaceImg;
declare const __client_camera_cameraGetFaces: typeof cameraGetFaces;
declare const __client_camera_cameraGetFacesCluster: typeof cameraGetFacesCluster;
declare const __client_camera_cameraGetFigureByMarkedFace: typeof cameraGetFigureByMarkedFace;
declare const __client_camera_cameraGetFigureByName: typeof cameraGetFigureByName;
declare const __client_camera_cameraGetFigureFaces: typeof cameraGetFigureFaces;
declare const __client_camera_cameraGetFigures: typeof cameraGetFigures;
declare const __client_camera_cameraGetFileIdMetas: typeof cameraGetFileIdMetas;
declare const __client_camera_cameraImg: typeof cameraImg;
declare const __client_camera_cameraMarkFaceClusteringMistake: typeof cameraMarkFaceClusteringMistake;
declare const __client_camera_cameraModifyFigure: typeof cameraModifyFigure;
declare const __client_camera_cameraNineSecondsM3u8: typeof cameraNineSecondsM3u8;
declare const __client_camera_cameraPutBabyCrySwitch: typeof cameraPutBabyCrySwitch;
declare const __client_camera_cameraPutFaceSwitch: typeof cameraPutFaceSwitch;
declare const __client_camera_cameraShareResponse: typeof cameraShareResponse;
declare const __client_camera_cameraUnmarkFaces: typeof cameraUnmarkFaces;
declare const __client_camera_cameraVipStatus: typeof cameraVipStatus;
declare const __client_camera_devicePass: typeof devicePass;
declare const __client_camera_missGetVendor: typeof missGetVendor;
declare namespace __client_camera {
  export { __client_camera_cameraAddClusterFace as cameraAddClusterFace, __client_camera_cameraAddFace as cameraAddFace, __client_camera_cameraAddFigure as cameraAddFigure, __client_camera_cameraAddPhoto as cameraAddPhoto, __client_camera_cameraDailyStoryM3u8 as cameraDailyStoryM3u8, __client_camera_cameraDeleteFace as cameraDeleteFace, __client_camera_cameraDeleteFaces as cameraDeleteFaces, __client_camera_cameraDeleteFigure as cameraDeleteFigure, __client_camera_cameraDeleteFigures as cameraDeleteFigures, __client_camera_cameraFacesSearch as cameraFacesSearch, __client_camera_cameraFeedback as cameraFeedback, __client_camera_cameraGetFaceImg as cameraGetFaceImg, __client_camera_cameraGetFaces as cameraGetFaces, __client_camera_cameraGetFacesCluster as cameraGetFacesCluster, __client_camera_cameraGetFigureByMarkedFace as cameraGetFigureByMarkedFace, __client_camera_cameraGetFigureByName as cameraGetFigureByName, __client_camera_cameraGetFigureFaces as cameraGetFigureFaces, __client_camera_cameraGetFigures as cameraGetFigures, __client_camera_cameraGetFileIdMetas as cameraGetFileIdMetas, __client_camera_cameraImg as cameraImg, __client_camera_cameraMarkFaceClusteringMistake as cameraMarkFaceClusteringMistake, __client_camera_cameraModifyFigure as cameraModifyFigure, __client_camera_cameraNineSecondsM3u8 as cameraNineSecondsM3u8, __client_camera_cameraPutBabyCrySwitch as cameraPutBabyCrySwitch, __client_camera_cameraPutFaceSwitch as cameraPutFaceSwitch, __client_camera_cameraShareResponse as cameraShareResponse, __client_camera_cameraUnmarkFaces as cameraUnmarkFaces, __client_camera_cameraVipStatus as cameraVipStatus, __client_camera_devicePass as devicePass, getUnionOrder$1 as getUnionOrder, __client_camera_missGetVendor as missGetVendor };
}

/**
 * 米家消息中心（API.md 五 /v2/message/* + mipush）。
 *
 * 端点（POST path 模式，经 request.ts 的 RC4 加密协议）：
 *   /v2/message/v2/list     → 消息列表（分页：timestamp = 上页最后一条时间戳游标）
 *   /v2/message/v2/typelist → 消息类型列表
 *   /v2/message/v2/delete   → 删除单条
 *   /v2/message/v2/batch_del_msg / batch_read_msg → 批量删除 / 批量已读
 *   /v2/message/v2/check_new_msg → 检查新消息
 *   /v2/message/get_msg_by_ids → 按 id 查
 *   /v2/message/clear → 清空
 *   /v2/message/mijia_notice → 米家通知
 *   /v2/mipush/* → 设备消息开关
 */

/** 消息列表（POST /v2/message/v2/list；data: did?=设备, type?=类型, timestamp?=游标, limit?=条数, force_read=true） */
declare function getMessageList(params?: GetMessageListParams): Promise<unknown>;
/** 消息类型列表（POST /v2/message/v2/typelist；data: timestamp?, limit?） */
declare function getMessageTypelist(params?: GetMessageTypelistParams): Promise<unknown>;
/** 删除单条消息（POST /v2/message/v2/delete；data: 消息 id） */
declare function deleteMessage(data: DeleteMessageParams): Promise<unknown>;
/** 批量删除消息（POST /v2/message/v2/batch_del_msg；data: did, home_id, home_owner） */
declare function batchDeleteMsg(data: BatchDeleteMsgParams): Promise<unknown>;
/** 批量已读（POST /v2/message/v2/batch_read_msg；data: homes=家庭数组） */
declare function batchReadMsg(data: BatchReadMsgParams): Promise<unknown>;
/** 检查新消息（POST /v2/message/v2/check_new_msg；data={}） */
declare function checkNewMsg(): Promise<unknown>;
/** 按 id 查消息（POST /v2/message/get_msg_by_ids；data: id 数组） */
declare function getMsgByIds(data: GetMsgByIdsParams): Promise<unknown>;
/** 清空消息（POST /v2/message/clear） */
declare function clearMessage(params?: Record<string, unknown>): Promise<unknown>;
/** 米家通知（POST /v2/message/mijia_notice） */
declare function mijiaNotice(data: unknown): Promise<unknown>;
/** 设备消息开关（POST /v2/mipush/set_dev_msg_switch；data: switch=0/1, owner_uid?, home_id?, p0_setting?=数组） */
declare function setDevMsgSwitch(data: DevMsgSwitchParams): Promise<unknown>;
/** 查消息开关（POST /v2/mipush/get_dev_msg_switch；data: 设备/家庭） */
declare function getDevMsgSwitch(data: unknown): Promise<unknown>;

declare const __client_message_batchDeleteMsg: typeof batchDeleteMsg;
declare const __client_message_batchReadMsg: typeof batchReadMsg;
declare const __client_message_checkNewMsg: typeof checkNewMsg;
declare const __client_message_clearMessage: typeof clearMessage;
declare const __client_message_deleteMessage: typeof deleteMessage;
declare const __client_message_getDevMsgSwitch: typeof getDevMsgSwitch;
declare const __client_message_getMessageList: typeof getMessageList;
declare const __client_message_getMessageTypelist: typeof getMessageTypelist;
declare const __client_message_getMsgByIds: typeof getMsgByIds;
declare const __client_message_mijiaNotice: typeof mijiaNotice;
declare const __client_message_setDevMsgSwitch: typeof setDevMsgSwitch;
declare namespace __client_message {
  export { __client_message_batchDeleteMsg as batchDeleteMsg, __client_message_batchReadMsg as batchReadMsg, __client_message_checkNewMsg as checkNewMsg, __client_message_clearMessage as clearMessage, __client_message_deleteMessage as deleteMessage, __client_message_getDevMsgSwitch as getDevMsgSwitch, __client_message_getMessageList as getMessageList, __client_message_getMessageTypelist as getMessageTypelist, __client_message_getMsgByIds as getMsgByIds, __client_message_mijiaNotice as mijiaNotice, __client_message_setDevMsgSwitch as setDevMsgSwitch };
}

/**
 * 派生通知 —— 基于设备状态变更检测。
 *
 * Mi Home API 不直接提供第三方客户端通知端点。
 * 通过逐次对比设备列表快照，检测在线/离线变化和显著状态变化，
 * 生成本应用内生命周期通知。
 *
 * 通知仅在当前会话中存储（内存），不跨重启持久化。
 */

/** 返回所有已累积的通知 */
declare function getNotifications(): Promise<NotificationItem[]>;
/** 标记单个通知为已读 */
declare function setNotificationRead(id: string): Promise<void>;
/** 全部标记为已读 */
declare function markAllNotificationsRead(): Promise<void>;

declare const __client_notification_getNotifications: typeof getNotifications;
declare const __client_notification_markAllNotificationsRead: typeof markAllNotificationsRead;
declare const __client_notification_setNotificationRead: typeof setNotificationRead;
declare namespace __client_notification {
  export { __client_notification_getNotifications as getNotifications, __client_notification_markAllNotificationsRead as markAllNotificationsRead, __client_notification_setNotificationRead as setNotificationRead };
}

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

declare function getScenes(homeId?: number | string, options?: {
    cache?: boolean;
}): Promise<Scene[]>;
declare function runScene(sceneId: string, homeId?: number | string): Promise<void>;
declare function addScene(scene: Scene, homeId?: number | string): Promise<void>;
declare function updateScene(scene: Scene, homeId?: number | string): Promise<void>;
declare function deleteScene(id: string, homeId?: number | string): Promise<void>;
/** 场景列表（POST /scene/list；data: st_id=场景类型, did?, name?, identify?, support_second?） */
declare function getSceneListOld(params: Record<string, unknown>): Promise<unknown>;
/** 执行场景（POST /scene/start；data: us_id=场景 id, key=""） */
declare function runSceneOld(usId: string, key?: string): Promise<void>;
/** 编辑场景（POST /scene/edit；data: us_id, identify, name?, st_id, setting=完整设置 JSON, authed=授权 JSONArray） */
declare function editSceneOld(params: Record<string, unknown>): Promise<void>;
/** 编辑场景 v2（POST /scene/editv2；data = 整个 scene 对象 JSON） */
declare function editSceneV2(scene: Record<string, unknown>): Promise<void>;
/** 删除场景（POST /scene/delete；data: us_id=场景 id） */
declare function deleteSceneOld(usId: string): Promise<void>;
/** 置顶/状态（POST /scene/setuserscene；data: us_id, type=1, status=0, st_id=15） */
declare function setUserSceneStatus(usId: string): Promise<void>;
/** 场景历史（POST /scene/history；data: home_id?, other_home_ids?, owner_uid?, did?, command="cleanHistory"） */
declare function sceneHistory(params: Record<string, unknown>): Promise<unknown>;
/** 推荐场景（POST /scene/userrecomv2；data={}） */
declare function userRecomV2(): Promise<unknown>;
/** 场景分组（POST /scene/grouplist；data 见 RemoteSpecSceneApi） */
declare function sceneGroupList(params: Record<string, unknown>): Promise<unknown>;

declare const __client_scene_addScene: typeof addScene;
declare const __client_scene_deleteScene: typeof deleteScene;
declare const __client_scene_deleteSceneOld: typeof deleteSceneOld;
declare const __client_scene_editSceneOld: typeof editSceneOld;
declare const __client_scene_editSceneV2: typeof editSceneV2;
declare const __client_scene_getSceneListOld: typeof getSceneListOld;
declare const __client_scene_getScenes: typeof getScenes;
declare const __client_scene_runScene: typeof runScene;
declare const __client_scene_runSceneOld: typeof runSceneOld;
declare const __client_scene_sceneGroupList: typeof sceneGroupList;
declare const __client_scene_sceneHistory: typeof sceneHistory;
declare const __client_scene_setUserSceneStatus: typeof setUserSceneStatus;
declare const __client_scene_updateScene: typeof updateScene;
declare const __client_scene_userRecomV2: typeof userRecomV2;
declare namespace __client_scene {
  export { __client_scene_addScene as addScene, __client_scene_deleteScene as deleteScene, __client_scene_deleteSceneOld as deleteSceneOld, __client_scene_editSceneOld as editSceneOld, __client_scene_editSceneV2 as editSceneV2, __client_scene_getSceneListOld as getSceneListOld, __client_scene_getScenes as getScenes, __client_scene_runScene as runScene, __client_scene_runSceneOld as runSceneOld, __client_scene_sceneGroupList as sceneGroupList, __client_scene_sceneHistory as sceneHistory, __client_scene_setUserSceneStatus as setUserSceneStatus, __client_scene_updateScene as updateScene, __client_scene_userRecomV2 as userRecomV2 };
}

/**
 * Mi Home 设备操作 —— 设备列表 + 属性控制。
 *
 * 端点（path 模式，经 RC4 加密协议 POST 到 api.io.mi.com/app）：
 *   /home/device_list   → 获取设备列表（身份/元数据 + spec_type）
 *   /miotspec/prop/set  → 设置设备属性（MiOT-Spec）
 *   /miotspec/prop/get  → 读取设备当前属性值
 * 设备规格（services/properties）从 miot-spec.org 动态拉取，见 miot-spec.ts。
 */

/** 获取设备列表（含状态回填）；cache=false 强制重拉，进程内并发去重 */
declare function getDevices(options?: {
    cache?: boolean;
}): Promise<Device[]>;
declare function setDeviceState(did: string, patch: Record<string, number | boolean | string>, model: string): Promise<Record<string, number | boolean | string>>;
/**
 * 只刷新单台设备的当前状态（/miotspec/prop/get），不重拉设备列表。
 * 用于控制动作后回填真实值；失败时原样返回传入设备，避免覆盖本地状态。
 */
declare function refreshDeviceState(device: Device): Promise<Device>;
/** 重命名设备（云端操作，对应 MiService /home/rename_device） */
declare function renameDevice(did: string, name: string): Promise<void>;
/** 设备信息（POST /v2/device/deviceinfo；data: dids=did 数组, value_format=值格式, get_sub_relation=拉子设备关系, edit_from=编辑来源, edit=编辑态, scene_setting=场景设置） */
declare function getDeviceInfo(params: {
    dids: string[];
    value_format?: number;
    get_sub_relation?: boolean;
    edit_from?: number;
    edit?: boolean;
    scene_setting?: boolean;
}): Promise<unknown>;
/** 批量设备数据（POST /v2/device/batchgetdatas；批量设备当前属性值） */
declare function batchGetDeviceDatas(params: Record<string, unknown>): Promise<unknown>;
/** 家庭房间设备信息（POST /v2/device/get_homeroom_device_info） */
declare function getHomeRoomDeviceInfo(params: Record<string, unknown>): Promise<unknown>;
/** 新绑定上报（POST /v2/home/report_new_bind） */
declare function reportNewBind(params: Record<string, unknown>): Promise<unknown>;
/** 带 key 绑定（POST /v2/home/bind_with_bindkey；data: bindkey 相关） */
declare function bindWithBindkey(params: Record<string, unknown>): Promise<unknown>;
/** 单设备 RPC（POST /home/rpc/{did}；data: method=set_properties|get_properties|action, params=[{did,siid,piid,value} 或 {did,siid,aiid,in}]） */
declare function rpc(did: string, data: unknown): Promise<unknown>;
/** 单设备 RPCv2（POST /home/rpcv2/{did}） */
declare function rpcv2(did: string, data: unknown): Promise<unknown>;
/** 批量 RPC（POST /home/batchrpc；同 method/params 结构） */
declare function batchRpc(data: unknown): Promise<unknown>;
/** 设置属性（POST /v2/device/set_props；data: did, props={prop.siid.piid: value}） */
declare function setProps(did: string, props: Record<string, number | boolean | string>): Promise<unknown>;
/** 设备动作（POST /v2/miotspec/action；data: did, siid, aiid, params） */
declare function action(did: string, siid: number, aiid: number, params: unknown[]): Promise<unknown>;
/** 房间选项执行（POST /v2/room/excute_option） */
declare function roomExcuteOption(params: Record<string, unknown>): Promise<unknown>;
/** 唤醒摄像头（POST /home/rpc/{did}，method=wakeup, params={video:"1"}） */
declare function wakeupCamera(did: string): Promise<void>;

declare const __client_device_action: typeof action;
declare const __client_device_batchGetDeviceDatas: typeof batchGetDeviceDatas;
declare const __client_device_batchRpc: typeof batchRpc;
declare const __client_device_bindWithBindkey: typeof bindWithBindkey;
declare const __client_device_getDeviceInfo: typeof getDeviceInfo;
declare const __client_device_getDevices: typeof getDevices;
declare const __client_device_getHomeRoomDeviceInfo: typeof getHomeRoomDeviceInfo;
declare const __client_device_refreshDeviceState: typeof refreshDeviceState;
declare const __client_device_renameDevice: typeof renameDevice;
declare const __client_device_reportNewBind: typeof reportNewBind;
declare const __client_device_roomExcuteOption: typeof roomExcuteOption;
declare const __client_device_rpc: typeof rpc;
declare const __client_device_rpcv2: typeof rpcv2;
declare const __client_device_setDeviceState: typeof setDeviceState;
declare const __client_device_setProps: typeof setProps;
declare const __client_device_wakeupCamera: typeof wakeupCamera;
declare namespace __client_device {
  export { __client_device_action as action, __client_device_batchGetDeviceDatas as batchGetDeviceDatas, __client_device_batchRpc as batchRpc, __client_device_bindWithBindkey as bindWithBindkey, __client_device_getDeviceInfo as getDeviceInfo, __client_device_getDevices as getDevices, __client_device_getHomeRoomDeviceInfo as getHomeRoomDeviceInfo, __client_device_refreshDeviceState as refreshDeviceState, __client_device_renameDevice as renameDevice, __client_device_reportNewBind as reportNewBind, __client_device_roomExcuteOption as roomExcuteOption, __client_device_rpc as rpc, __client_device_rpcv2 as rpcv2, __client_device_setDeviceState as setDeviceState, __client_device_setProps as setProps, __client_device_wakeupCamera as wakeupCamera };
}

declare function getHomeEnvData(params: {
    home_id: number | string;
    owner_id?: number | string;
} & Record<string, unknown>, options?: {
    cache?: boolean;
} & Record<string, unknown>): Promise<MiotResult<HomeEnvData>>;
declare function getModuleSwitch(params: {
    uid: number | string;
    owner_id: number | string;
    home_id: (number | string)[];
    platform?: string;
    get_cariot_dev_order?: boolean;
    get_iot_module_order?: boolean;
} & Record<string, unknown>, options?: {
    cache?: boolean;
} & Record<string, unknown>): Promise<MiotResult<ModuleSwitchData>>;
declare function getModuleDevices(params: {
    home_id: number | string;
    owner_id: number | string;
    module: string;
    ignore_status?: boolean;
    version?: string;
} & Record<string, unknown>, options?: {
    cache?: boolean;
} & Record<string, unknown>): Promise<MiotResult<ModuleDevicesData>>;
declare function moduleEditStatusBatch(params: {
    owner_id: number | string;
    home_id: number | string;
    room_id?: number | string;
    query: Record<string, unknown>;
    merge_room?: boolean;
} & Record<string, unknown>, options?: {
    cache?: boolean;
} & Record<string, unknown>): Promise<MiotResult<unknown>>;
declare function setModuleSwitch(params: {
    home_id: number | string;
    owner_id: number | string;
    status: Record<string, unknown>;
} & Record<string, unknown>, options?: {
    cache?: boolean;
} & Record<string, unknown>): Promise<MiotResult<unknown>>;
declare function setModuleCariotSelect(params: {
    home_id: number | string;
    platform: string;
    type?: string;
    order_data: unknown[];
} & Record<string, unknown>, options?: {
    cache?: boolean;
} & Record<string, unknown>): Promise<MiotResult<unknown>>;
declare function getHomeDataNew(params: {
    home_id: number | string;
    owner_id?: number | string;
    modules?: string[];
} & Record<string, unknown>, options?: {
    cache?: boolean;
} & Record<string, unknown>): Promise<MiotResult<HomeDataNew>>;
declare function getActData(params: {
    did: string;
} & Record<string, unknown>, options?: {
    cache?: boolean;
} & Record<string, unknown>): Promise<MiotResult<ActData>>;
declare function getHomeDataAggregation(params: {
    home_id: number | string;
} & Record<string, unknown>, options?: {
    cache?: boolean;
} & Record<string, unknown>): Promise<MiotResult<HomeDataAggregation>>;
declare function getWifiHeatmap(params: {
    did: string;
} & Record<string, unknown>, options?: {
    cache?: boolean;
} & Record<string, unknown>): Promise<MiotResult<WifiHeatmap>>;
declare function getOfflineDeviceList(params: {
    home_id: number | string;
} & Record<string, unknown>, options?: {
    cache?: boolean;
} & Record<string, unknown>): Promise<MiotResult<OfflineDeviceList>>;

declare const __client_smh_getActData: typeof getActData;
declare const __client_smh_getHomeDataAggregation: typeof getHomeDataAggregation;
declare const __client_smh_getHomeDataNew: typeof getHomeDataNew;
declare const __client_smh_getHomeEnvData: typeof getHomeEnvData;
declare const __client_smh_getModuleDevices: typeof getModuleDevices;
declare const __client_smh_getModuleSwitch: typeof getModuleSwitch;
declare const __client_smh_getOfflineDeviceList: typeof getOfflineDeviceList;
declare const __client_smh_getWifiHeatmap: typeof getWifiHeatmap;
declare const __client_smh_moduleEditStatusBatch: typeof moduleEditStatusBatch;
declare const __client_smh_setModuleCariotSelect: typeof setModuleCariotSelect;
declare const __client_smh_setModuleSwitch: typeof setModuleSwitch;
declare namespace __client_smh {
  export { __client_smh_getActData as getActData, __client_smh_getHomeDataAggregation as getHomeDataAggregation, __client_smh_getHomeDataNew as getHomeDataNew, __client_smh_getHomeEnvData as getHomeEnvData, __client_smh_getModuleDevices as getModuleDevices, __client_smh_getModuleSwitch as getModuleSwitch, __client_smh_getOfflineDeviceList as getOfflineDeviceList, __client_smh_getWifiHeatmap as getWifiHeatmap, __client_smh_moduleEditStatusBatch as moduleEditStatusBatch, __client_smh_setModuleCariotSelect as setModuleCariotSelect, __client_smh_setModuleSwitch as setModuleSwitch };
}

declare function getDevice(params?: Record<string, unknown>, options?: {
    all?: boolean;
    cache?: boolean;
} & Record<string, unknown>): Promise<MiotResult<DeviceList>>;
declare function getHomeDevice(params?: {
    home_id?: number | string;
    home_owner?: number | string;
    limit?: number | string;
} & Record<string, unknown>, options?: {
    all?: boolean;
    cache?: boolean;
} & Record<string, unknown>): Promise<MiotResult<HomeDeviceList>>;
declare function getSubDevice(params?: {
    dids: (number | string)[];
    uid?: number | string;
} & Record<string, unknown>, options?: {
    cache?: boolean;
} & Record<string, unknown>): Promise<MiotResult<DeviceList>>;
declare function getLocalDevice(params?: {}, options?: {
    cache?: boolean;
} & Record<string, unknown>): Promise<MiotResult<DeviceList>>;
declare function getUnionOrder(params?: {
    home_id: (number | string)[];
    owner_uid: number | string;
}, options?: {
    cache?: boolean;
} & Record<string, unknown>): Promise<MiotResult<UnionOrder>>;

declare const __client_home_getDevice: typeof getDevice;
declare const __client_home_getHomeDevice: typeof getHomeDevice;
declare const __client_home_getLocalDevice: typeof getLocalDevice;
declare const __client_home_getSubDevice: typeof getSubDevice;
declare const __client_home_getUnionOrder: typeof getUnionOrder;
declare namespace __client_home {
  export { __client_home_getDevice as getDevice, __client_home_getHomeDevice as getHomeDevice, __client_home_getLocalDevice as getLocalDevice, __client_home_getSubDevice as getSubDevice, __client_home_getUnionOrder as getUnionOrder };
}

/**
 * 家庭旧接口（POST path 模式，经 request.ts 的 RC4 加密协议）。
 * 这是早期「家庭管理中台」端点（API.md 1.6），与 homeroom 同名 CRUD 并存。
 *
 *   /family/list           → 家庭分组列表
 *   /family/detail         → 家庭详情 + 成员 + 设备
 *   /family/create        → 创建家庭
 *   /family/add_member    → 添加成员
 *   /family/delete_member → 删除成员
 *   /family/device_list   → 该家庭所有设备
 *   /family/add_device     → 添加设备
 *   /family/remove_device → 移除设备
 *   /family/updatenickname → 改名
 *   /family/newrelation   → 发出家庭邀请
 *   /family/acceptrelation → 接受邀请
 *   /family/denyrelation   → 拒绝邀请
 *   /family/revokerelation → 撤销邀请
 *   /family/quit           → 退出 / 解散家庭
 */
/** 家庭列表（data: {}；返回家庭分组列表 family_id + 成员列表） */
declare function familyList(data?: unknown): Promise<unknown>;
/** 家庭详情（data: family_id=家庭 id；返回家庭详情 + 成员 + 设备） */
declare function familyDetail(familyId: number): Promise<unknown>;
/** 创建家庭（data: family_id=家庭 id, name=家庭名, nickname?=昵称） */
declare function familyCreate(data: {
    family_id: number;
    name: string;
    nickname?: string;
}): Promise<unknown>;
/** 添加成员（data: family_id=家庭 id, share_target=受邀人 userId） */
declare function familyAddMember(familyId: number, shareTarget: number): Promise<unknown>;
/** 删除成员（data: family_id=家庭 id, share_target=移除成员的 userId 数组） */
declare function familyDeleteMember(familyId: number, shareTargets: number[]): Promise<unknown>;
/** 设备列表（data: family_id=家庭 id；返回该家庭所有设备） */
declare function familyDeviceList(familyId: number): Promise<unknown>;
/** 添加设备（data: family_id=家庭 id, did=设备 did） */
declare function familyAddDevice(familyId: number, did: string): Promise<unknown>;
/** 移除设备（data: family_id=家庭 id, did=移出的设备 did） */
declare function familyRemoveDevice(familyId: number, did: string): Promise<unknown>;
/** 改名（data: family_id=家庭 id, nickname=新家庭昵称） */
declare function familyUpdateNickname(familyId: number, nickname: string): Promise<unknown>;
/** 新关系（data: family_id=家庭 id, share_target=受邀人 userId；发出家庭邀请） */
declare function familyNewRelation(familyId: number, shareTarget: number): Promise<unknown>;
/** 接受关系（data: share_target=受邀人, family_id=家庭 id；接受家庭邀请） */
declare function familyAcceptRelation(shareTarget: number, familyId: number): Promise<unknown>;
/** 拒绝关系（data: share_target=受邀人, family_id=家庭 id；拒绝家庭邀请） */
declare function familyDenyRelation(shareTarget: number, familyId: number): Promise<unknown>;
/** 撤销关系（data: share_target=撤销的成员 userId 数组；撤销已发出的家庭邀请） */
declare function familyRevokeRelation(shareTargets: number[]): Promise<unknown>;
/** 退出 / 解散家庭（data: family_id=家庭 id） */
declare function quitFamily(familyId: number): Promise<unknown>;

declare const __client_family_familyAcceptRelation: typeof familyAcceptRelation;
declare const __client_family_familyAddDevice: typeof familyAddDevice;
declare const __client_family_familyAddMember: typeof familyAddMember;
declare const __client_family_familyCreate: typeof familyCreate;
declare const __client_family_familyDeleteMember: typeof familyDeleteMember;
declare const __client_family_familyDenyRelation: typeof familyDenyRelation;
declare const __client_family_familyDetail: typeof familyDetail;
declare const __client_family_familyDeviceList: typeof familyDeviceList;
declare const __client_family_familyList: typeof familyList;
declare const __client_family_familyNewRelation: typeof familyNewRelation;
declare const __client_family_familyRemoveDevice: typeof familyRemoveDevice;
declare const __client_family_familyRevokeRelation: typeof familyRevokeRelation;
declare const __client_family_familyUpdateNickname: typeof familyUpdateNickname;
declare const __client_family_quitFamily: typeof quitFamily;
declare namespace __client_family {
  export { __client_family_familyAcceptRelation as familyAcceptRelation, __client_family_familyAddDevice as familyAddDevice, __client_family_familyAddMember as familyAddMember, __client_family_familyCreate as familyCreate, __client_family_familyDeleteMember as familyDeleteMember, __client_family_familyDenyRelation as familyDenyRelation, __client_family_familyDetail as familyDetail, __client_family_familyDeviceList as familyDeviceList, __client_family_familyList as familyList, __client_family_familyNewRelation as familyNewRelation, __client_family_familyRemoveDevice as familyRemoveDevice, __client_family_familyRevokeRelation as familyRevokeRelation, __client_family_familyUpdateNickname as familyUpdateNickname, __client_family_quitFamily as quitFamily };
}

/**
 * Mi Home 家庭 / 房间 / 成员（homeroom）。
 *
 * 端点（POST path 模式，经 request.ts 的 RC4 加密协议）：
 *   /v2/homeroom/gethome_merged          → 家庭列表（含分页游标）
 *   /v2/homeroom/get_dev_room_page       → 家庭列表翻页
 *   /homeroom/addhome / ctrhome          → 家庭增改
 *   /homeroom/addroom / ctrroom / batchdelroom / getroom → 房间增删改查
 *   /homeroom/bind_device_to_room / batch_device_to_room / transfer_devices_to_others → 设备 ↔ 房间
 *   /v2/homeroom/member_*                → 成员管理
 *   /family/quit                         → 退出 / 解散家庭
 */

declare function getHome(params?: {
    limit?: number;
} & Record<string, unknown>, options?: {
    cache?: boolean;
} & Record<string, unknown>): Promise<MiotResult<HomeList>>;
declare function getHomePage(params?: {
    start_id?: number;
    limit?: number;
} & Record<string, unknown>, options?: {
    cache?: boolean;
} & Record<string, unknown>): Promise<MiotResult<HomeList>>;
declare function addHome(params: AddHomeParams): Promise<unknown>;
declare function updateHome(params: UpdateHomeParams): Promise<unknown>;
declare function addRoom(params: AddRoomParams): Promise<unknown>;
declare function updateRoom(params: UpdateRoomParams): Promise<unknown>;
/** 删除单个房间（data: type="delete", id=房间 id, app_ver=11, home_owner=家庭 owner uid） */
declare function deleteRoom(roomId: number): Promise<unknown>;
/** 批量删除房间（data: ids=房间 id 数组, home_owner=家庭 owner uid） */
declare function batchDeleteRooms(ids: number[]): Promise<unknown>;
/** 查询家庭下的房间（data: id=家庭 id；返回该家庭所有房间 + 每房间 dids） */
declare function getRooms(homeId: number): Promise<RoomInfo[]>;
declare function bindDeviceToRoom(roomOrHomeId: number, did: string): Promise<unknown>;
declare function batchMoveDevicesToRoom(roomOrHomeId: number, dids: string[]): Promise<unknown>;
declare function transferDevicesToOthers(params: TransferDevicesParams): Promise<unknown>;
declare function listMembers(homeId?: number): Promise<unknown>;
declare function inviteMember(params: InviteMemberParams): Promise<unknown>;
declare function inviteMembersBatch(data: unknown): Promise<unknown>;
declare function inviteHistory(): Promise<unknown>;
declare function removeMember(params: RemoveMemberParams): Promise<unknown>;
declare function respondInvite(data: unknown): Promise<unknown>;
declare function alterMemberPermit(data: unknown): Promise<unknown>;
declare function qrMemberInvite(data: unknown): Promise<unknown>;
declare function qrMemberResponse(data: unknown): Promise<unknown>;
declare function wechatMemberInvite(data: unknown): Promise<unknown>;
declare function wechatMemberResponse(data: unknown): Promise<unknown>;
/** 全房间背景（POST /homeroom/ctrhome，type="generalize"：data: id=家庭 id, allRoomBackground=全房间背景图 URL, app_ver=11, home_owner=owner uid） */
declare function generalizeRoomBackground(homeId: number, allRoomBackground: string): Promise<unknown>;

declare const __client_homeroom_addHome: typeof addHome;
declare const __client_homeroom_addRoom: typeof addRoom;
declare const __client_homeroom_alterMemberPermit: typeof alterMemberPermit;
declare const __client_homeroom_batchDeleteRooms: typeof batchDeleteRooms;
declare const __client_homeroom_batchMoveDevicesToRoom: typeof batchMoveDevicesToRoom;
declare const __client_homeroom_bindDeviceToRoom: typeof bindDeviceToRoom;
declare const __client_homeroom_deleteRoom: typeof deleteRoom;
declare const __client_homeroom_generalizeRoomBackground: typeof generalizeRoomBackground;
declare const __client_homeroom_getHome: typeof getHome;
declare const __client_homeroom_getHomePage: typeof getHomePage;
declare const __client_homeroom_getRooms: typeof getRooms;
declare const __client_homeroom_inviteHistory: typeof inviteHistory;
declare const __client_homeroom_inviteMember: typeof inviteMember;
declare const __client_homeroom_inviteMembersBatch: typeof inviteMembersBatch;
declare const __client_homeroom_listMembers: typeof listMembers;
declare const __client_homeroom_qrMemberInvite: typeof qrMemberInvite;
declare const __client_homeroom_qrMemberResponse: typeof qrMemberResponse;
declare const __client_homeroom_removeMember: typeof removeMember;
declare const __client_homeroom_respondInvite: typeof respondInvite;
declare const __client_homeroom_transferDevicesToOthers: typeof transferDevicesToOthers;
declare const __client_homeroom_updateHome: typeof updateHome;
declare const __client_homeroom_updateRoom: typeof updateRoom;
declare const __client_homeroom_wechatMemberInvite: typeof wechatMemberInvite;
declare const __client_homeroom_wechatMemberResponse: typeof wechatMemberResponse;
declare namespace __client_homeroom {
  export { __client_homeroom_addHome as addHome, __client_homeroom_addRoom as addRoom, __client_homeroom_alterMemberPermit as alterMemberPermit, __client_homeroom_batchDeleteRooms as batchDeleteRooms, __client_homeroom_batchMoveDevicesToRoom as batchMoveDevicesToRoom, __client_homeroom_bindDeviceToRoom as bindDeviceToRoom, __client_homeroom_deleteRoom as deleteRoom, __client_homeroom_generalizeRoomBackground as generalizeRoomBackground, __client_homeroom_getHome as getHome, __client_homeroom_getHomePage as getHomePage, __client_homeroom_getRooms as getRooms, __client_homeroom_inviteHistory as inviteHistory, __client_homeroom_inviteMember as inviteMember, __client_homeroom_inviteMembersBatch as inviteMembersBatch, __client_homeroom_listMembers as listMembers, __client_homeroom_qrMemberInvite as qrMemberInvite, __client_homeroom_qrMemberResponse as qrMemberResponse, __client_homeroom_removeMember as removeMember, __client_homeroom_respondInvite as respondInvite, __client_homeroom_transferDevicesToOthers as transferDevicesToOthers, __client_homeroom_updateHome as updateHome, __client_homeroom_updateRoom as updateRoom, __client_homeroom_wechatMemberInvite as wechatMemberInvite, __client_homeroom_wechatMemberResponse as wechatMemberResponse };
}

/**
 * Xiaomi 账户认证 —— 密码登录 / 二维码登录 / 登出。
 *
 * 所有 HTTP 请求统一通过 transport.ts → request()，
 * 在 Tauri 环境下自动中转到 Rust reqwest 代理（绕过 CORS）。
 *
 * 密码登录流程（5 步）：
 *   1. GET  serviceLogin 页面 → 提取 _sign 和 qs
 *   2. 密码哈希：SHA-256(password).toUpperCase()  →  MD5(hash + nonce)
 *   3. POST serviceLoginAuth  → 返回 ssecurity / passToken / userId / cUserId / location
 *   4. 从 Set-Cookie 提取 serviceToken
 *   5. GET  miotspecv2serviceauth?serviceToken=xxx  → 延长令牌有效期
 *
 * 二维码登录流程（米家 App 扫码，对齐 MiHome-Windows / mijia-api 的 longPolling）：
 *   1. GET  serviceLogin?sid=mijia → 取 location 查询参数
 *   2. GET  longPolling/loginUrl → 取 loginUrl / qr（二维码图片）/ lp（长轮询地址）
 *   3. 展示 qr 图片，长轮询 lp（单次阻塞，直至扫码确认或超时）
 *   4. lp 返回 ssecurity / passToken / userId / location → 跟随 location 换 serviceToken
 */

/** OTP 两步验证回调 —— UI 层传入，弹出验证码输入框后 resolve 用户输入的验证码 */
type OtpCallback = (method: 'Phone' | 'Email', info: string) => Promise<string | null>;
/** 设置 OTP 验证码处理器（LoginModal 在发起登录前调用） */
declare function setOtpHandler(handler: OtpCallback | null): void;
/** 图形验证码回调动作：提交验证码 / 刷新图片 / 取消 */
type CaptchaAction = {
    type: 'submit';
    code: string;
} | {
    type: 'refresh';
} | {
    type: 'cancel';
};
/** 图形验证码回调 —— UI 层弹出验证码图片 + 输入框，可刷新图片 */
type CaptchaCallback = (imageUrl: string) => Promise<CaptchaAction>;
/** 设置图形验证码处理器（LoginForm 在发起登录前调用） */
declare function setCaptchaHandler(handler: CaptchaCallback | null): void;
declare function refreshServiceToken(sid?: string): Promise<void>;
interface QrLoginInfo {
    loginUrl: string;
    lp: string;
    qr: string;
    qrTips?: string;
    timeout: number;
}
/** 获取米家扫码登录所需的二维码数据（loginUrl / qr / lp），不阻塞等待扫码 */
declare function getQrLoginInfo(): Promise<QrLoginInfo>;
/** 二维码长轮询结束但未扫码成功（过期 / 未确认），区别于网络错误、主动取消等其它异常 */
declare class QrLoginExpiredError extends Error {
    constructor(message?: string);
}
declare function hasCredential(): boolean;

/** 登录：按模式分派到 auth.ts 低层实现，并把凭证写入全局客户端 */
declare function login(mode: 'qr' | 'password', payload: Record<string, string | number>, signal?: AbortSignal): Promise<MiCredential>;
/** 登出：调用 auth.ts 低层登出并清空凭证 */
declare function logout(): Promise<void>;
/** 获取用户资料 */
declare function getProfile(): Promise<UserProfile>;

/** 用户配置（POST /user/get_user_config） */
declare function getUserConfig(data?: unknown): Promise<unknown>;
/** 用户配置（POST /user/set_user_config） */
declare function setUserConfig(data: unknown): Promise<unknown>;
/** 绑定 key（老，POST /user/get_bindkey；data: area_id, cityId, latitude, longitude） */
declare function getBindkey(data: unknown): Promise<unknown>;
/** 绑定 key（新，POST /v2/user/get_bindkey；data: uid） */
declare function getBindkeyV2(uid: number): Promise<unknown>;
/** 校验绑定 key（POST /v2/user/check_bindkey；data: bindkey, uid, verify_code） */
declare function checkBindkey(data: unknown): Promise<unknown>;
/** 设备数（POST /v2/user/get_device_cnt；data: fetch_home, fetch_own, fetch_share, home_id, home_owner） */
declare function getDeviceCnt(data: unknown): Promise<unknown>;
/** 灰度检查（POST /v2/user/check_gray；data: grey_key, name, platform, version） */
declare function checkGray(data: unknown): Promise<unknown>;
/** 校验绑定（POST /v2/user/check_bind；data: bind_list, dids） */
declare function checkBind(data: unknown): Promise<unknown>;
/** 批量删自有设备（POST /user/del_owner_device_batch；data: devList, ownerUid） */
declare function delOwnerDeviceBatch(data: unknown): Promise<unknown>;
/** 敏感词检查（POST /v2/user/sensitive_work_check；data: begin_at, contents） */
declare function sensitiveWorkCheck(data: unknown): Promise<unknown>;
/** 智能索引（POST /user/smart_index；data: command, sender, userid） */
declare function smartIndex(data: unknown): Promise<unknown>;
/** 位置（POST /user/location；data: command, latitude, longitude, po_id） */
declare function location(data: unknown): Promise<unknown>;
/** 用户资料（POST /user/profile） */
declare function userProfile(data?: unknown): Promise<unknown>;
/** 用户等级（POST /user/level） */
declare function userLevel(data?: unknown): Promise<unknown>;
/** 用户概览（POST /user/overview） */
declare function userOverview(data?: unknown): Promise<unknown>;

declare const __client_user_checkBind: typeof checkBind;
declare const __client_user_checkBindkey: typeof checkBindkey;
declare const __client_user_checkGray: typeof checkGray;
declare const __client_user_delOwnerDeviceBatch: typeof delOwnerDeviceBatch;
declare const __client_user_getBindkey: typeof getBindkey;
declare const __client_user_getBindkeyV2: typeof getBindkeyV2;
declare const __client_user_getDeviceCnt: typeof getDeviceCnt;
declare const __client_user_getProfile: typeof getProfile;
declare const __client_user_getUserConfig: typeof getUserConfig;
declare const __client_user_hasCredential: typeof hasCredential;
declare const __client_user_location: typeof location;
declare const __client_user_login: typeof login;
declare const __client_user_logout: typeof logout;
declare const __client_user_refreshServiceToken: typeof refreshServiceToken;
declare const __client_user_sensitiveWorkCheck: typeof sensitiveWorkCheck;
declare const __client_user_setUserConfig: typeof setUserConfig;
declare const __client_user_smartIndex: typeof smartIndex;
declare const __client_user_userLevel: typeof userLevel;
declare const __client_user_userOverview: typeof userOverview;
declare const __client_user_userProfile: typeof userProfile;
declare namespace __client_user {
  export { __client_user_checkBind as checkBind, __client_user_checkBindkey as checkBindkey, __client_user_checkGray as checkGray, __client_user_delOwnerDeviceBatch as delOwnerDeviceBatch, __client_user_getBindkey as getBindkey, __client_user_getBindkeyV2 as getBindkeyV2, __client_user_getDeviceCnt as getDeviceCnt, __client_user_getProfile as getProfile, __client_user_getUserConfig as getUserConfig, __client_user_hasCredential as hasCredential, __client_user_location as location, __client_user_login as login, __client_user_logout as logout, __client_user_refreshServiceToken as refreshServiceToken, __client_user_sensitiveWorkCheck as sensitiveWorkCheck, __client_user_setUserConfig as setUserConfig, __client_user_smartIndex as smartIndex, __client_user_userLevel as userLevel, __client_user_userOverview as userOverview, __client_user_userProfile as userProfile };
}

/** 是否运行在浏览器环境 */
declare const isBrowser: boolean;
/** 是否运行在 Tauri 环境（webview 内有 __TAURI_INTERNALS__ / __TAURI__） */
declare const isTauri: boolean;
type UserApi = typeof __client_user;
type HomeroomApi = typeof __client_homeroom;
type FamilyApi = typeof __client_family;
type HomeApi = typeof __client_home;
type SmhApi = typeof __client_smh;
type DeviceApi = typeof __client_device;
type SceneApi = typeof __client_scene;
type NotificationApi = typeof __client_notification;
type MessageApi = typeof __client_message;
type CameraApi = typeof __client_camera;
type ShareApi = typeof __client_share;
type BluetoothMeshApi = typeof __client_bluetoothmesh;
type VoiceCtrlApi = typeof __client_voicectrl;
type GroupApi = typeof __client_group;
type ThirdCloudApi = typeof __client_thirdcloud;
type ProductApi = typeof __client_product;
declare class MiotClient {
    readonly deviceId: string;
    machineCode: string;
    newDomain: boolean;
    /** 是否走 Vite dev proxy */
    readonly useViteProxy: boolean;
    /** 当前登录凭证（login / 切区换 token 后由宿主同步进来） */
    credential: MiCredential;
    /** 两级子 API */
    readonly user: UserApi;
    readonly home: HomeApi;
    readonly smh: SmhApi;
    readonly homeroom: HomeroomApi;
    readonly family: FamilyApi;
    readonly device: DeviceApi;
    readonly scene: SceneApi;
    readonly notification: NotificationApi;
    readonly message: MessageApi;
    readonly camera: CameraApi;
    readonly share: ShareApi;
    readonly bluetoothmesh: BluetoothMeshApi;
    readonly voicectrl: VoiceCtrlApi;
    readonly group: GroupApi;
    readonly thirdcloud: ThirdCloudApi;
    readonly product: ProductApi;
    constructor(config: MiotConfig);
    /** 直接注入凭证（登录恢复 / 切换账号时由宿主调用） */
    setCredential(credential: MiCredential): void;
    /** 切换 CN 新旧域名 */
    setNewDomain(value: boolean): Promise<void>;
    /** 切换服务器区域 */
    switchRegion(machineCode: string): Promise<void>;
    get resolution(): ServerResolution;
    get sid(): string;
    get serverUrl(): string;
    get accountUrl(): string;
    get ua(): string;
    get sdkVersion(): string;
    get isLoggedIn(): boolean;
    get userId(): string;
}
/** 创建/配置全局客户端单例（应用启动时调用一次） */
declare function createMiotClient(config: MiotConfig): MiotClient;
/** 取全局客户端单例（未初始化时抛错） */
declare function getMiotClient(): MiotClient;

/**
 * MiOT-Spec 动态属性映射。
 *
 * 不再维护手工型号映射表，而是从 miot-spec.org 拉取每个型号的 instance JSON，
 * 解析其 services/properties（siid/piid、format、value-range、value-list、access），
 * 生成通用的 DeviceProperty 控件描述。这样任意小米设备（吸顶灯/空调/风扇/…）都能
 * 自动获得控制能力，无需逐个硬编码。
 *
 * 语义归一化：property type URN 的第 4 段（urn:miot-spec-v2:property:<name>:…）
 * 即语义名（on/brightness/fan-level/…），映射到 kind 供卡片快捷操作与 i18n 使用。
 */

interface MiotDeviceRaw {
    did: string;
    name: string;
    model: string;
    isOnline?: boolean;
    /** 设备列表返回的 spec 类型 URN（字段名因版本而异，兼容 snake/camel） */
    spec_type?: string;
    specType?: string;
    /** 局域网 IP（device_list 返回，用于 go2rtc 摄像头拉流；可能缺失） */
    localip?: string;
    ip?: string;
}
/**
 * 确保给定原始设备的规格已加载到缓存（并发拉取 + 缓存）。
 * 拉取失败仅告警并跳过 —— 该设备会回退为「无控件」而非阻断整个列表。
 */
declare function loadSpecsFor(raws: MiotDeviceRaw[]): Promise<void>;
interface DeviceLocation {
    roomName: string;
    roomId?: string;
    homeId?: string;
    homeName?: string;
}
/** 原始设备 + spec → DeviceInfo（保留 did 等原始字段，补 type/properties/state/room） */
declare function enrichDevice(raw: DeviceInfo, loc: DeviceLocation): DeviceInfo;
declare function mapMiotDeviceToDevice(raw: MiotDeviceRaw, loc: DeviceLocation): Device;

/** 国家/地区 → 米家服务器区域映射 */
interface ServerCountry {
    /** 服务器区域码：cn / de / i2 / ru / sg / us */
    machineCode: string;
    /** ISO 国家码（如 CN / US） */
    countryCode: string;
    /** 国家名（按语言本地化） */
    name: string;
}
/** 读取指定 locale 的国家列表（外部可用 setServers 覆盖） */
declare function getServers(locale?: string | null): ServerCountry[];
/** 从外部修改/覆盖某个 locale 的国家列表（locale 传 null 则覆盖默认 'en'） */
declare function setServers(locale: string | null, list: ServerCountry[]): void;
/** 按国家码（countryCode）查找服务器区域（供 setRegion(string) 使用），找不到返回 undefined */
declare function resolveServerCountry(countryCode: string, locale?: string | null): ServerCountry | undefined;

export { type ActData, type AddHomeParams, type AddRoomParams, type AiCateDevlistParams, type AiCategoryParams, type AiDeviceTipsParams, type AuthSession, type BatchDeleteMsgParams, type BatchReadMsgParams, type BleMeshAuthParams, type BleMeshBindParams, type BleMeshDevParams, type BleMeshDidsParams, type BluetoothMeshApi, type CameraApi, type CameraFaceParams, type CameraFeedbackParams, type CameraShareResponseParams, type CameraVipStatusParams, type CaptchaAction, type CaptchaCallback, type CheckUpgradeExperienceParams, type CityEnvInfo, type DeleteMessageParams, type DeleteSceneParams, type DevMsgSwitchParams, type Device, type DeviceApi, type DeviceInfo, type DeviceList, type DeviceProperty, type DevicePropertyType, type DeviceProps, type DeviceType, type DidOrder, type EnvInfo, type FamilyApi, type FetchPluginParams, type GetAuthSceneDeviceParams, type GetMessageListParams, type GetMessageTypelistParams, type GetMsgByIdsParams, type GetRoomMaindevParams, type GetScenesParams, type GetVoiceDeviceAuthParams, type GetVoiceMainDevListParams, type GroupApi, type GroupCreateParams, type GroupDisplayMemberSwitchParams, type GroupModMemberParams, type GroupModMemberV2Params, type GroupQueryModelFuncParams, type GroupQueryStatusParams, type Home, type HomeApi, type HomeDataAggregation, type HomeDataNew, type HomeDeviceList, type HomeEnvData, type HomeInfo, type HomeList, type HomeroomApi, type HttpResponse, type HuamiGetBrandSignParams, type InviteMemberParams, type MessageApi, type MiCredential, MiotClient, type MiotConfig, type MiotDeviceRaw, type MiotResult, type MissGetVendorParams, type ModuleDevicesData, type ModuleSwitchData, type NfcGetDeviceConnectInfoParams, type NfcRunSceneParams, type NotificationApi, type NotificationItem, type OAuthGetStatesParams, type OfflineDeviceList, type OrderInfo, type OtpCallback, type ProductApi, type PropertyEnumValue, QrLoginExpiredError, type RemoveMemberParams, type ReportVersionParams, type RequestOptions, type Room, type RoomAvaiableOptionsParams, type RoomDeviceDescriptionParams, type RoomDeviceDescriptionsByHomeParams, type RoomEnvData, type RoomInfo, type RouterApplyLocalPwdParams, type RouterCancelConfigParams, type RunSceneParams, SDK_VERSION, SID_MIJIA, SID_XIAOMIIO, type Scene, type SceneApi, type SceneItemRaw, type SceneWritePayload, type ServerCountry, type ServerResolution, type SetRoomMaindevParams, type ShareApi, type ShareRequestBatchParams, type ShareRequestParams, type ShareResponseParams, type SmhApi, type TcDeviceListParams, type TcQueryDeviceSwitchParams, type TcSwitchDeviceParams, type TcSyncParams, type TcUnbindParams, type ThirdCloudApi, type TransferDevicesParams, UA_APP, UA_OTP, URL_ACCOUNT, type UnionOrder, type UpdateAuthSceneDeviceNewParams, type UpdateAuthSceneParams, type UpdateHomeParams, type UpdateRoomParams, type UpdateVoiceDeviceAuthParams, type UserApi, type UserEventSubParams, type UserEventUnsubParams, type UserProfile, type VoiceCtrlApi, type WifiHeatmap, createMiotClient, enrichDevice, getMiotClient, getQrLoginInfo, getServers, isBrowser, isTauri, loadSpecsFor, mapMiotDeviceToDevice, refreshServiceToken, resolveServer, resolveServerCountry, setCaptchaHandler, setOtpHandler, setServers };
