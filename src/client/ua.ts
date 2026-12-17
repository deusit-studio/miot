/**
 * 小米米家客户端 UA 常量。
 * 纯常量、无任何运行时副作用，可同时被前端与 vite.config.ts（Node）引用。
 */

/** 米家 App UA（对齐 MiService UA_LOGIN，反爬校验关键） */
export const MIJIA_APP_UA =
  'APP/com.xiaomi.mihome APPV/11.3.203 iosPassportSDK/4.2.50 iOS/26.3.1 MK/aVBob25lMTcsMg== DEVT/aVBob25l DEVS/aU9T BRA/QXBwbGU= L/zh_CN';

/** OTP 两步验证专用 UA（iPhone 浏览器 UA，对应 MiService UA_OTP） */
export const MIJIA_OTP_UA =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 iOS/26.3.1 MiHome/11.3.203 iPhone/iPhone17,2 DeviceId/D84D9205859533D504042022029B988E6F7DD180 UserId/12871797 APP/com.xiaomi.mihome APPV/11.3.203 Platform/iPhone Region/CN /xiaomi/miuibrowser/4.3/smartHome/ios/iPhone17,2/11.3.203 APP/com.xiaomi.mihome APPV/11.3.203 iosPassportSDK/4.2.50 iOS/26.3.1 MK/aVBob25lMTcsMg== DEVT/aVBob25l DEVS/aU9T BRA/QXBwbGU= L/zh_CN';

/**
 * 米家加密协议 UA（Android，对齐参考实现 mihome.ts 构造函数）。
 * 新版 api.io.mi.com/app 的加密请求必须用 Android UA；旧 iOS UA 走明文
 * sign_data 协议会被限流（429）。
 */
const MIJIA_ANDROID_AGENT_ID = Array.from(
  { length: 13 },
  () => 'ABCDEF'[Math.floor(Math.random() * 6)],
).join('');
export const MIJIA_ANDROID_UA = `Android-7.1.1-1.0.0-ONEPLUS A3010-136-${MIJIA_ANDROID_AGENT_ID} APP/xiaomi.smarthome APPV/62830`;
