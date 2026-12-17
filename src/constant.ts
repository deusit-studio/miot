export const URL_ACCOUNT: string = "https://account.xiaomi.com";

/** 设备 API 的 service id（sid）：老域名 / 海外 → xiaomiio；CN 新域名 → mijia */
export const SID_XIAOMIIO = 'xiaomiio';
export const SID_MIJIA = 'mijia';

/** 区域 → 服务器解析结果 */
export interface ServerResolution {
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
export function resolveServer(machineCode: string, newDomain = true): ServerResolution {
    const mc = (machineCode ?? 'cn').toLowerCase();
    if (mc === 'cn') {
        return newDomain
            ? { machineCode: mc, sid: SID_MIJIA, host: 'api.mijia.tech' }
            : { machineCode: mc, sid: SID_XIAOMIIO, host: 'api.io.mi.com' };
    }
    return { machineCode: mc, sid: SID_XIAOMIIO, host: `${mc}.api.io.mi.com` };
}

export const UA_APP: string = 'APP/com.xiaomi.mihome APPV/11.10.621 iosPassportSDK/4.2.50 iOS/27.2.1 MK/aVBob25lMTcsMg== DEVT/aVBob25l DEVS/aU9T BRA/QXBwbGU= L/zh_CN';
export const UA_OTP: string = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 iOS/27.2.1 MiHome/11.10.621 iPhone/iPhone17,2 DeviceId/D84D9205859533D504042022029B988E6F7DD180 UserId/12871797 APP/com.xiaomi.mihome APPV/11.10.621 Platform/iPhone Region/CN /xiaomi/miuibrowser/4.3/smartHome/ios/iPhone17,2/11.10.621 APP/com.xiaomi.mihome APPV/11.10.621 iosPassportSDK/4.2.50 iOS/27.2.1 MK/aVBob25lMTcsMg== DEVT/aVBob25l DEVS/aU9T BRA/QXBwbGU= L/zh_CN';

export const SDK_VERSION: string = "3.9";