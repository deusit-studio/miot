/**
 * miot 服务核心 —— 自包含的 MiotClient + 全局单例。
 *
 * 对外暴露两级子 API（auth / user / homeroom / family / home / smh / device / scene /
 * notification / message / camera / share / bluetoothmesh / voicectrl / group /
 * thirdcloud / product / miotspec），以及 serverUrl/sid 等派生信息。
 */
import { resolveServer, URL_ACCOUNT, UA_APP, SDK_VERSION } from './constant';
import type { MiCredential, MiotConfig } from './types';
import * as authApi from './client/auth';
import * as userApi from './client/user';
import * as homeApi from './client/home';
import * as miotspecApi from './client/miotspec';
import * as homeroomApi from './client/homeroom';
import * as deviceApi from './client/device';
import * as smhApi from './client/smh';
import * as familyApi from './client/family';
import * as sceneApi from './client/scene';
import * as notificationApi from './client/notification';
import * as messageApi from './client/message';
import * as cameraApi from './client/camera';
import * as shareApi from './client/share';
import * as bluetoothmeshApi from './client/bluetoothmesh';
import * as voicectrlApi from './client/voicectrl';
import * as groupApi from './client/group';
import * as thirdcloudApi from './client/thirdcloud';
import * as productApi from './client/product';

/** 是否运行在浏览器环境 */
export const isBrowser = typeof window !== 'undefined';
/** 是否运行在 Tauri 环境（webview 内有 __TAURI_INTERNALS__ / __TAURI__） */
export const isTauri = isBrowser && ('__TAURI_INTERNALS__' in window || '__TAURI__' in window);

// ---------------------------------------------------------------------------
// 两级子 API 类型
// ---------------------------------------------------------------------------
export type HomeroomApi = typeof import('./client/homeroom');
export type HomeApi = typeof import('./client/home');
export type DeviceApi = typeof import('./client/device');
export type SmhApi = typeof import('./client/smh');
export type SceneApi = typeof import('./client/scene');
export type MiotspecApi = typeof import('./client/miotspec');
export type AuthApi = typeof import('./client/auth');
export type UserApi = typeof import('./client/user');
export type NotificationApi = typeof import('./client/notification');
export type MessageApi = typeof import('./client/message');
export type FamilyApi = typeof import('./client/family');
export type GroupApi = typeof import('./client/group');
export type CameraApi = typeof import('./client/camera');
export type ShareApi = typeof import('./client/share');
export type BluetoothMeshApi = typeof import('./client/bluetoothmesh');
export type VoiceCtrlApi = typeof import('./client/voicectrl');
export type ThirdCloudApi = typeof import('./client/thirdcloud');
export type ProductApi = typeof import('./client/product');

// ---------------------------------------------------------------------------
// 客户端
// ---------------------------------------------------------------------------
export class MiotClient {
    readonly deviceId: string;
    machineCode: string;
    newDomain: boolean;
    /** 是否走 Vite dev proxy */
    readonly useViteProxy: boolean;
    /** 当前登录凭证（login / 切区换 token 后由宿主同步进来） */
    credential: MiCredential = {};

    /** 两级子 API */
    readonly auth: AuthApi;
    readonly user: UserApi;
    readonly miotspec: MiotspecApi;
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

    constructor(config: MiotConfig) {
        this.deviceId = config.deviceId;
        this.machineCode = config.machineCode ?? 'cn';
        this.newDomain = config.newDomain ?? true;
        this.useViteProxy = config.useViteProxy ?? false;

        this.auth = authApi;
        this.user = userApi;
        this.miotspec = miotspecApi;
        this.homeroom = homeroomApi;
        this.family = familyApi;
        this.home = homeApi;
        this.smh = smhApi;
        this.device = deviceApi;
        this.scene = sceneApi;
        this.notification = notificationApi;
        this.message = messageApi;
        this.camera = cameraApi;
        this.share = shareApi;
        this.bluetoothmesh = bluetoothmeshApi;
        this.voicectrl = voicectrlApi;
        this.group = groupApi;
        this.thirdcloud = thirdcloudApi;
        this.product = productApi;
    }

    /** 直接注入凭证（登录恢复 / 切换账号时由宿主调用） */
    setCredential(credential: MiCredential): void {
        this.credential = credential;
    }

    /** 切换 CN 新旧域名 */
    async setNewDomain(value: boolean): Promise<void> {
        const target = resolveServer(this.machineCode, value);
        if (target.sid !== this.sid && this.isLoggedIn) {
            if (!this.credential.passToken || !this.credential.userId) {
                throw new Error('切换接口版本需要更换 serviceToken，但缺少 passToken/userId，请先重新登录');
            }
            await authApi.refreshServiceToken(target.sid);
        }
        this.newDomain = value;
    }

    /** 切换服务器区域 */
    async switchRegion(machineCode: string): Promise<void> {
        const target = resolveServer(machineCode, this.newDomain);
        if (target.sid !== this.sid && this.isLoggedIn) {
            if (!this.credential.passToken || !this.credential.userId) {
                throw new Error(`切换区域到 ${machineCode} 需要更换 serviceToken，但缺少 passToken/userId，请先重新登录`);
            }
            await authApi.refreshServiceToken(target.sid);
        }
        this.machineCode = machineCode;
    }

    // ---- 派生信息（constant 封装返回） ----
    get resolution() {
        return resolveServer(this.machineCode, this.newDomain);
    }
    get sid(): string {
        return this.resolution.sid;
    }
    get serverUrl(): string {
        return `https://${this.resolution.host}/app`;
    }
    get accountUrl(): string {
        return URL_ACCOUNT;
    }
    get ua(): string {
        return UA_APP;
    }
    get sdkVersion(): string {
        return SDK_VERSION;
    }
    get isLoggedIn(): boolean {
        return !!this.credential.userId && !!this.credential.ssecurity;
    }
    get userId(): string {
        return this.credential.userId ?? '';
    }
}

let client: MiotClient | null = null;

/** Tauri 注入的 fetch（浏览器环境为 null，走原生 fetch / axios） */
let tauriFetchFn: typeof fetch | null = null;

/**
 * 设置 Tauri fetch 由 createMiotClient 内部调用
 *
 * @param fn - 请求参数
 * @returns void
 */
export function setTauriFetch(fn: typeof fetch | null): void {
    tauriFetchFn = fn;
}

/**
 * 获取 Tauri fetch 未注入时返回 null
 *
 * @returns typeof fetch | null
 */
export function getTauriFetch(): typeof fetch | null {
    return tauriFetchFn;
}

/**
 * 创建/配置全局客户端单例 应用启动时调用一次
 *
 * @param config - 请求参数
 * @returns MiotClient
 */
export function createMiotClient(config: MiotConfig): MiotClient {
    setTauriFetch(config.tauriFetch ?? null);
    client = new MiotClient(config);
    return client;
}

/**
 * 取全局客户端单例 未初始化时抛错
 *
 * @returns MiotClient
 */
export function getMiotClient(): MiotClient {
    if (!client) throw new Error('[miot] MiotClient 未初始化，请先调用 createMiotClient()');
    return client;
}