/**
 * @deusmi/miot 统一入口。
 *
 * 用法：
 *   import { createMiotClient, MiotClient } from '@deusmi/miot';
 *   const miot = createMiotClient({ deviceId, machineCode: 'cn', newDomain: true });
 *   await miot.user.login('password', { username, password });
 *   const homes = await miot.homeroom.getHome();
 *   miot.serverUrl; miot.sid; miot.ua; miot.sdkVersion;
 */
export {
    MiotClient,
    createMiotClient,
    getMiotClient,
    isBrowser,
    isTauri,
} from './core';
export type {
    AuthApi,
    UserApi,
    DeviceApi,
    HomeroomApi,
    FamilyApi,
    HomeApi,
    SmhApi,
    SceneApi,
    NotificationApi,
    MessageApi,
    CameraApi,
    ShareApi,
    BluetoothMeshApi,
    VoiceCtrlApi,
    GroupApi,
    ThirdCloudApi,
    ProductApi,
} from './core';

export * from './types';
// spec 映射（设备列表 → 应用层 Device，填充 properties/state/type）
export { loadSpecsFor, mapMiotDeviceToDevice, enrichDevice } from './client/miot-spec';
export type { MiotDeviceRaw } from './client/miot-spec';

// miot path 模式请求（签名 + RC4/AES 加密 + 解密）与抓包参数解密（调试页用）
export { miotPost, miotPostPage, signMiotRequest, decryptMiotParams, parseMiotContent } from './request';
export type { DecryptContext } from './request';
export type { MiotEncMethod } from './crypto';
export { encryptRc4, decryptRc4, signNonce, generateMiotNonce, genEncSignature, genAesSignature } from './crypto';

export * from './servers';

export {
    URL_ACCOUNT,
    SID_XIAOMIIO,
    SID_MIJIA,
    resolveServer,
    UA_APP,
    UA_OTP,
    SDK_VERSION,
} from './constant';
export type { ServerResolution } from './constant';

// 登录 UI 钩子 / 错误类型 / 换 token（供宿主应用使用）
export {
    getQrLoginInfo,
    setOtpHandler,
    setCaptchaHandler,
    refreshServiceToken,
    QrLoginExpiredError,
    type OtpCallback,
    type CaptchaAction,
    type CaptchaCallback,
} from './client/auth';
