import type { Method, ResponseType, AxiosResponse } from 'axios';

export interface MiotConfig {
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

export interface RequestOptions {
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

export interface HttpResponse<T = any> {
    code: number;
    status: string;
    headers: Record<string, string>;
    cookies: Record<string, string>;
    finalUrl: string;
    content: T;
    raw: Response | AxiosResponse;
    /** 请求发起时间（毫秒时间戳） */
    requestStartTime: number;
    /** 响应返回时间（毫秒时间戳） */
    responseTime: number;
    /** 请求总耗时（毫秒） */
    elapsedMs: number;
}

export interface MiotResult<T = unknown> {
  /** 返回结果（0=成功） */
  code: number;
  /** 返回结果描述 */
  message: string;
  /** 返回内容 */
  result: T;
}