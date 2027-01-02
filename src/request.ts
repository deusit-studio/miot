import axios, { type Method, type ResponseType } from 'axios';
import { getMiotClient, getTauriFetch } from './core';
import { SDK_VERSION, UA_APP } from './constant';
import { signNonce, generateMiotNonce, encryptRc4, decryptRc4, genEncSignature, aesGcmDecrypt, genAesSignature, generateAesIv, aesGcmEncrypt, type MiotEncMethod } from './crypto';
import type { MiotResult, RequestOptions, HttpResponse } from './types';

const DEFAULT_CACHE = false;        /** 缓存默认开关（默认关） */
const DEFAULT_CACHE_TIME = 1800e3;  /** 缓存默认有效期（毫秒） */
const DEFAULT_DEDUPE = true;        /** 去重默认开关（默认开） */

const PROXY_PATH = '/__proxy';
const RAW_PREFIX = '&&&START&&&';
const MAX_REDIRECTS = 10;

const IS_TAURI = typeof window !== 'undefined' && ('__TAURI_INTERNALS__' in window || '__TAURI__' in window);

// ---------- 工具 ----------
function buildUrl(url: string, params?: Record<string, any>): string {
    if (!params) return url;
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
        if (v !== undefined && v !== null) qs.append(k, String(v));
    }
    const s = qs.toString();
    return s ? url + (url.includes('?') ? '&' : '?') + s : url;
}

/** 表单编码：qs 值已是 URL 编码不再二次编码；其余 encodeURIComponent（对齐 transport.ts） */
function encodeForm(form: Record<string, any>): string {
    return Object.entries(form)
        .map(([k, v]) => `${encodeURIComponent(k)}=${k === 'qs' ? String(v) : encodeURIComponent(String(v))}`)
        .join('&');
}

function hasHeader(h: Record<string, string>, name: string) {
    const n = name.toLowerCase();
    return Object.keys(h).some((k) => k.toLowerCase() === n);
}

function stripRawPrefix(s: string): string {
    if (s.startsWith(RAW_PREFIX)) return s.slice(RAW_PREFIX.length).trimStart();
    return s;
}

function parseContent(input: any): any {
    if (typeof input !== 'string') return input;
    const cleaned = stripRawPrefix(input);
    if (!cleaned) return cleaned;
    try { return JSON.parse(cleaned); } catch { return cleaned; }
}

/** gzip 解压（miot-accept-encoding: GZIP 时，服务端在 RC4 密文内再套一层 gzip） */
async function gunzip(bytes: Uint8Array): Promise<Uint8Array> {
    const ds = new DecompressionStream('gzip');
    const stream = new Blob([bytes.buffer as ArrayBuffer]).stream().pipeThrough(ds);
    return new Uint8Array(await new Response(stream).arrayBuffer());
}

/** 响应解密上下文：rc4 → sn；aes → key（=sn）+ iv（=请求 aes_hash__） */
export type DecryptContext =
    | { enc: 'rc4'; sn: string }
    | { enc: 'aes'; key: string; iv: string };

/** 单个密文值解密（rc4 → RC4Drop(sn)；aes → AES-256-GCM(key, iv)），返回明文字节；抛错表示解密失败 */
async function decryptMiotValue(value: string, ctx: DecryptContext): Promise<Uint8Array> {
    return ctx.enc === 'rc4'
        ? decryptRc4(ctx.sn, value)
        : await aesGcmDecrypt(value, ctx.key, ctx.iv);
}

/**
 * 解析 miot 加密响应，返回可直接回填到 resp.content 的结果（调试页「抓包解密」的响应侧复用）。
 * 输入可能是：
 *   - 已解析的对象（明文 JSON，如 {code:0,message:'auth error'}）→ 原样返回；
 *   - 密文字符串 → RC4 / AES-256-GCM 解密后解析（优先 UTF-8 JSON，失败再 gzip 解压，最后明文回退）。
 */
export async function parseMiotContent<T>(raw: unknown, ctx: DecryptContext): Promise<T> {
    if (typeof raw !== 'string') return raw as T;

    // 1) 解密（RC4 / AES-GCM 共用 decryptMiotValue）
    try {
        const decrypted = await decryptMiotValue(raw, ctx);
        // 1a) 直接 UTF-8 JSON（非 gzip 场景）
        try {
            const text = new TextDecoder('utf-8', { fatal: true }).decode(decrypted);
            const json = JSON.parse(text);
            if (json && typeof json === 'object') return json as T;
        } catch {
            /* 可能是 gzip 压缩过的密文，继续尝试 */
        }
        // 1b) gzip 解压后再解析
        try {
            const inflated = await gunzip(decrypted);
            const text = new TextDecoder('utf-8', { fatal: true }).decode(inflated);
            return JSON.parse(text) as T;
        } catch {
            /* 非 gzip，回退明文 */
        }
    } catch {
        /* 解密失败，回退明文 */
    }

    // 2) 明文回退（剥 &&&XXX&&& 前缀）
    const cleaned = raw.replace(/^&&&[A-Z]+&&&/, '').trim();
    try {
        return JSON.parse(cleaned) as T;
    } catch {
        return raw as T;
    }
}

function parseCookieLine(line: string, out: Record<string, string>) {
    const firstEq = line.indexOf('=');
    if (firstEq <= 0) return;
    const name = line.slice(0, firstEq).trim();
    if (!name) return;
    const rest = line.slice(firstEq + 1);
    const firstSemi = rest.indexOf(';');
    out[name] = (firstSemi === -1 ? rest : rest.slice(0, firstSemi)).trim();
}

function parseCookieLines(lines: string[]): Record<string, string> {
    const result: Record<string, string> = {};
    for (const line of lines) {
        if (typeof line === 'string') parseCookieLine(line, result);
    }
    return result;
}

function extractCookies(headers: Record<string, string>): Record<string, string> {
    let lines: string[] = [];
    const raw = headers['x-set-cookie'];
    if (raw) {
        try {
            const arr = JSON.parse(raw);
            if (Array.isArray(arr)) lines = arr.map(String);
        } catch { /* ignore */ }
    }
    if (!lines.length) {
        const sc = headers['set-cookie'];
        if (sc) lines = [sc];
    }
    return parseCookieLines(lines);
}

// 解析请求侧的 Cookie 头（"a=1; b=2"）
function parseCookieHeaderString(str: string): Record<string, string> {
    const result: Record<string, string> = {};
    for (const part of str.split(';')) {
        const eq = part.indexOf('=');
        if (eq > 0) {
            const name = part.slice(0, eq).trim();
            const value = part.slice(eq + 1).trim();
            if (name) result[name] = value;
        }
    }
    return result;
}

/** 将 cookie 键值对序列化为 "k=v; k=v" */
function stringifyCookies(cookies: Record<string, string>): string {
    return Object.entries(cookies)
        .filter(([, v]) => v !== undefined && v !== null && v !== '')
        .map(([k, v]) => `${k}=${v}`)
        .join('; ');
}

/**
 * 构建请求 Cookie
 *   1) 默认值：已登录 → session.credential 序列化 + deviceId/sdkVersion；未登录 → 仅 deviceId/sdkVersion；
 *   2) 与 options.cookie（字符串 / 字符串数组 / JSON 键值对）合并：同名覆盖默认值，异名追加；
 *   3) 返回 "k=v; k=v" 字符串，交由 tauriRequest（直传 Cookie 头）或 browserRequest（转 X-Forwarded-Cookie）发送。
 */
function buildRequestCookie(custom?: string | string[] | Record<string, string>, skipDefault = false): string {
    const defaults: Record<string, string> = {};

    const auth = getMiotClient();
    if (!skipDefault && auth.isLoggedIn) {
        for (const [k, v] of Object.entries(auth.credential)) {
            if (v !== undefined && v !== null && v !== '') defaults[k] = String(v);
        }
    }
    defaults['deviceId'] = auth.deviceId;
    defaults['sdkVersion'] = SDK_VERSION;

    if (custom == null) return stringifyCookies(defaults);

    const merged = { ...defaults };

    if (typeof custom === 'string') {
        Object.assign(merged, parseCookieHeaderString(custom));
    } else if (Array.isArray(custom)) {
        for (const part of custom) {
            if (part == null || part === '') continue;
            Object.assign(merged, parseCookieHeaderString(String(part)));
        }
    } else {
        // JSON 键值对
        for (const [k, v] of Object.entries(custom)) {
            if (v !== undefined && v !== null && v !== '') merged[k] = String(v);
        }
    }

    return stringifyCookies(merged);
}

// ---------- Tauri ----------
async function tauriRequest<T>(
    url: string,
    method: Method,
    data: any,
    headers: Record<string, string>,
    timeout: number,
    responseType: ResponseType,
    signal?: AbortSignal
): Promise<HttpResponse<T>> {
    const init: any = { method, headers: { ...headers }, connectTimeout: timeout };
    if (signal) init.signal = signal;

    if (data !== undefined && data !== null) {
        const isRaw =
            typeof data === 'string' ||
            data instanceof Uint8Array ||
            data instanceof ArrayBuffer ||
            data instanceof FormData ||
            data instanceof Blob;
        if (isRaw) {
            init.body = data;
        } else {
            init.body = JSON.stringify(data);
            if (!hasHeader(headers, 'content-type')) {
                init.headers['Content-Type'] = 'application/json';
            }
        }
    }

    // Tauri 侧 reqwest 会自动跟随重定向（无 CORS 概念，安全）
    const start = Date.now();
    const fetchFn = getTauriFetch();
    if (!fetchFn) throw new Error('Tauri fetch 未注入，请通过 createMiotClient({ tauriFetch }) 提供');
    const res = await fetchFn(url, init);
    const responseTime = Date.now();
    let content: any;
    if (responseType === 'arraybuffer') content = await res.arrayBuffer();
    else if (responseType === 'blob') content = await res.blob();
    else if (responseType === 'text') content = stripRawPrefix(await res.text());
    else {
        const txt = await res.text();
        content = txt ? parseContent(txt) : null;
    }

    const respHeaders: Record<string, string> = {};
    res.headers.forEach((v, k) => { respHeaders[k.toLowerCase()] = v; });

    const cookieLines: string[] = [];
    const h = res.headers as any;
    if (typeof h.getSetCookie === 'function') {
        cookieLines.push(...h.getSetCookie());
    } else {
        const sc = res.headers.get('set-cookie');
        if (sc) cookieLines.push(sc);
    }

    return {
        code: res.status,
        status: res.statusText,
        headers: respHeaders,
        cookies: parseCookieLines(cookieLines),
        finalUrl: (res as any).url || url,   // Tauri 下 res.url 即最终地址
        content,
        raw: res,
        requestStartTime: start,
        responseTime,
        elapsedMs: responseTime - start,
    };
}

// ---------- Browser ----------
async function browserRequest<T>(
    url: string,
    method: Method,
    data: any,
    headers: Record<string, string>,
    timeout: number,
    responseType: ResponseType,
    forceProxy: boolean,
    signal?: AbortSignal
): Promise<HttpResponse<T>> {
    // 分离 UA / Cookie / 其他头
    const baseHeaders: Record<string, string> = {};
    const currentCookies: Record<string, string> = {};

    for (const [k, v] of Object.entries(headers)) {
        const lk = k.toLowerCase();
        if (lk === 'user-agent') {
            baseHeaders['X-Forwarded-User-Agent'] = v;
        } else if (lk === 'cookie') {
            Object.assign(currentCookies, parseCookieHeaderString(v));
        } else {
            baseHeaders[k] = v;
        }
    }

    let currentUrl = url;
    let currentMethod: Method = method;
    let currentData: any = data;
    let finalUrl = url;
    let lastRaw: any = null;
    const start = Date.now(); // 请求发起时间

    // 手动跟随重定向：每一步都走同源代理
    for (let i = 0; i <= MAX_REDIRECTS; i++) {
        const requestHeaders = { ...baseHeaders };

        const cookieStr = Object.entries(currentCookies).map(([k, v]) => `${k}=${v}`).join('; ');
        if (cookieStr) {
            requestHeaders['X-Forwarded-Cookie'] = cookieStr;
        }

        const proxyUrl = forceProxy ? `${PROXY_PATH}?url=${encodeURIComponent(new URL(currentUrl, window.location.href).toString())}` : currentUrl;

        const res = await axios.request({
            url: proxyUrl,
            method: currentMethod,
            data: currentData,
            headers: requestHeaders,
            timeout,
            signal,
            responseType: responseType as any,
            validateStatus: () => true,
        });
        const responseTime = Date.now(); // 响应到达时刻（与 tauriRequest 语义一致）
        lastRaw = res;

        const respHeaders: Record<string, string> = {};
        for (const [k, v] of Object.entries(res.headers || {})) {
            if (v != null) respHeaders[k.toLowerCase()] = String(v);
        }

        // 合并新 cookies
        Object.assign(currentCookies, extractCookies(respHeaders));

        // 检查是否还有下一跳
        const redirectLocation = respHeaders['x-redirect-location'];
        if (redirectLocation) {
            const nextUrl = redirectLocation.startsWith('http')
                ? redirectLocation
                : new URL(redirectLocation, currentUrl).toString();
            finalUrl = nextUrl;
            currentUrl = nextUrl;

            // 302/303 时把 POST 降级成 GET
            const orig = parseInt(respHeaders['x-original-status'] || '302', 10);
            if (orig === 303 || (orig === 302 && currentMethod !== 'GET')) {
                currentMethod = 'GET';
                currentData = undefined;
            }
            continue;
        }

        // 无重定向，结束
        return {
            code: res.status,
            status: res.statusText,
            headers: respHeaders,
            cookies: currentCookies,
            finalUrl,
            content: parseContent(res.data) as T,
            raw: res,
            requestStartTime: start,
            responseTime,
            elapsedMs: responseTime - start,
        };
    }

    // 超过最大重定向
    const responseTime = Date.now();
    return {
        code: 310,
        status: 'Too Many Redirects',
        headers: {},
        cookies: currentCookies,
        finalUrl,
        content: null as any,
        raw: lastRaw,
        requestStartTime: start,
        responseTime,
        elapsedMs: responseTime - start,
    };
}

// ---------- 进程内缓存 + 并发去重（Http.request 的 cache / dedupe 选项） ----------

const httpCache = new Map<string, { resp: HttpResponse; expires: number }>();
const httpInflight = new Map<string, Promise<HttpResponse>>();

function httpCacheKey(url: string, options: RequestOptions): string {
    const method = (options.method ?? 'GET').toUpperCase();
    const params = options.params ? JSON.stringify(options.params) : '';
    const data = options.data !== undefined ? JSON.stringify(options.data) : '';
    return `${method} ${url}?${params}#${data}`;
}

/**
 * 清空 Http 层与 miot 解密层的请求缓存 需要强制刷新时调用
 *
 * @returns void
 */
export function clearHttpCache(): void {
    httpCache.clear();
}

// ---------- 主类 ----------
export class Http {
    static defaultHeaders: Record<string, string> = {
        'Content-Type': "application/x-www-form-urlencoded",
        'User-Agent': UA_APP,
    };

    static setHeaders(h: Record<string, string>) {
        Object.assign(Http.defaultHeaders, h);
    }

    /** 统一请求入口：进程内缓存 + 并发去重，命中直接返回，否则才发起网络请求 */
    static async request<T = any>(url: string, options: RequestOptions = {}): Promise<HttpResponse<T>> {
        const useCache = options.cache ?? DEFAULT_CACHE;
        const useDedupe = options.dedupe ?? DEFAULT_DEDUPE;
        if (!useCache && !useDedupe) {
            return Http.doRequest<T>(url, options);
        }

            console.log(options)
        const key = options.cacheKey ?? httpCacheKey(url, options);
        if (useCache) {
            const hit = httpCache.get(key);
            console.log(key)
            console.log(hit)
            if (hit) {
                if (Date.now() < hit.expires) return hit.resp as HttpResponse<T>;
                httpCache.delete(key); // 已过期，视为未命中
            }
        }
        if (useDedupe) {
            const flying = httpInflight.get(key);
            if (flying) return flying as Promise<HttpResponse<T>>;
        }
        const resp = Http.doRequest<T>(url, options);
        httpInflight.set(key, resp);
        const cleanup = () => {
            if (httpInflight.get(key) === resp) httpInflight.delete(key);
        };
        resp.then(cleanup, cleanup);
        if (useCache) resp.then((res) => {
            if (res.code >= 200 && res.code < 300) {
                const expires = Date.now() + (options.cacheTime ?? DEFAULT_CACHE_TIME);
                httpCache.set(key, { resp: res, expires });
            }
        }, () => {});
        return resp;
    }

    static async doRequest<T = any>(url: string, options: RequestOptions = {}): Promise<HttpResponse<T>> {
        const {
            method = 'GET',
            params,
            data,
            headers = {},
            timeout = 30000,
            responseType = 'json',
            forceProxy = true,
            signal,
        } = options;

        const finalHeaders: Record<string, string> = {...Http.defaultHeaders, ...headers};
        finalHeaders['Cookie'] = buildRequestCookie(options.cookie, options.skipDefaultCookie);

        if (options.userAgent) finalHeaders['User-Agent'] = options.userAgent;
        if (options.contentType) finalHeaders['Content-Type'] = options.contentType;
        if (options.connection) finalHeaders['Connection'] = options.connection;

        // 对象类型 data + form-urlencoded 时，统一转成表单字符串（Tauri 端不会像 axios 那样自动序列化）
        let body = data;
        if (
            data !== undefined && data !== null &&
            typeof data === 'object' &&
            !(data instanceof FormData) &&
            !(data instanceof Blob) &&
            !(data instanceof ArrayBuffer) &&
            !(data instanceof Uint8Array)
        ) {
            const reqContentType = (finalHeaders['Content-Type'] || finalHeaders['content-type'] || '').toLowerCase();
            if (reqContentType.includes('application/x-www-form-urlencoded')) {
                body = encodeForm(data as Record<string, any>);
            }
        }

        const target = buildUrl(url, params);

        if (IS_TAURI) {
            return tauriRequest<T>(target, method, body, finalHeaders, timeout, responseType, signal);
        }
        return browserRequest<T>(target, method, body, finalHeaders, timeout, responseType, forceProxy, signal);
    }

    static get<T = any>(url: string, params?: Record<string, any>, options: Omit<RequestOptions, 'method' | 'params'> = {}) {
        return Http.request<T>(url, { ...options, method: 'GET', params });
    }

    static post<T = any>(url: string, data?: any, options: Omit<RequestOptions, 'method' | 'data'> = {}) {
        return Http.request<T>(url, { ...options, method: 'POST', data });
    }
}

export const get = <T = any>(url: string, params?: Record<string, any>, options?: Omit<RequestOptions, 'method' | 'params'>) => Http.get<T>(url, params, options);
export const post = <T = any>(url: string, data?: any, options?: Omit<RequestOptions, 'method' | 'data'>) => Http.post<T>(url, data, options);
export const request = <T = any>(url: string, options?: RequestOptions) => Http.request<T>(url, options);

/**
 * 解密抓包到的请求参数（rc4 / aes 通用）。
 * 需提供 ssecurity 与 _nonce（登录凭证里取）；带 aes_hash__ 的走 AES-256-GCM，否则 RC4。
 * 返回业务参数的明文（如 { data: '{"…":…}' }），signature/_nonce/ssecurity 等元数据跳过。
 */
export async function decryptMiotParams(params: Record<string, string>, ssecurity: string): Promise<Record<string, string>> {
    const nonce = params['_nonce'];
    if (!nonce || !ssecurity) throw new Error('缺少 _nonce / ssecurity，无法派生密钥');
    // 与 parseMiotContent 共用同一份解密逻辑：ctx 描述加密方式与密钥派生结果
    const ctx: DecryptContext = params['aes_hash__']
        ? { enc: 'aes', key: signNonce(ssecurity, nonce), iv: params['aes_hash__'] }
        : { enc: 'rc4', sn: signNonce(ssecurity, nonce) };
    const skip = new Set(['signature', '_nonce', 'ssecurity', 'aes_hash__', 'rc4_hash__']);
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(params)) {
        if (skip.has(k) || v === '') continue;
        out[k] = new TextDecoder().decode(await decryptMiotValue(v, ctx));
    }
    return out;
}

/**
 * path 模式：对米家接口做签名 + 加密（rc4 | aes）。
 * 返回最终请求体（表单字符串）、完整 URL、Cookie 与解密上下文（resp 用它解密）。
 */
export async function signMiotRequest(path: string, data: unknown, enc: MiotEncMethod): Promise<{
    url: string;
    body: string;
    cookie: Record<string, string>;
    ctx: DecryptContext;
    headers: Record<string, string>
}> {
    const credential = getMiotClient().credential;
    if (!credential.ssecurity) throw new Error('Not logged in');
    const nonce = generateMiotNonce();
    const sn = signNonce(credential.ssecurity, nonce);

    // 1) 明文 data
    const params: Record<string, string> = { data: JSON.stringify(data ?? {}) };
    // 绝对地址（http(s):// 开头，如 miotspec.org）不拼 serverUrl；相对路径照旧拼接
    const fullUrl = /^https?:\/\//i.test(path) ? path : getMiotClient().serverUrl + path;

    if (enc === 'aes') {
        // AES-256-GCM（新版 App AesEncrypt 协议）：
        //   每个参数值用同一随机 12 字节 IV 加密；aes_hash__ = base64(iv)；
        //   signature 按字典序 k=v 拼接。
        const aesHash = generateAesIv();
        for (const k of Object.keys(params)) params[k] = await aesGcmEncrypt(params[k], sn, aesHash);
        params['aes_hash__'] = aesHash;
        params['signature'] = genAesSignature(path, 'POST', sn, params);
        params['ssecurity'] = credential.ssecurity;
        params['_nonce'] = nonce;
        return {
            url: fullUrl,
            body: new URLSearchParams(params).toString(),
            cookie: {
                cUserId: credential.cUserId || credential.userId || '',
                yetAnotherServiceToken: credential.serviceToken || '',
                serviceToken: credential.serviceToken || '',
                PassportDeviceId: getMiotClient().deviceId,
                channel: 'MI_APP_STORE',
            },
            ctx: { enc: 'aes', key: sn, iv: aesHash },
            headers: { 'MIOT-ENCRYPT-ALGORITHM': 'ENCRYPT-AES' },
        };
    }

    // RC4（旧协议）：
    // 用明文 data 计算 rc4_hash__ → 逐项 RC4 加密 → 用密文参数重算 signature。
    params['rc4_hash__'] = genEncSignature(path, 'POST', sn, params);
    for (const k of Object.keys(params)) params[k] = encryptRc4(sn, params[k]);
    params['signature'] = genEncSignature(path, 'POST', sn, params);
    params['ssecurity'] = credential.ssecurity;
    params['_nonce'] = nonce;

    return {
        url: fullUrl,
        body: new URLSearchParams(params).toString(),
        cookie: {
            cUserId: credential.cUserId || credential.userId || '',
            yetAnotherServiceToken: credential.serviceToken || '',
            serviceToken: credential.serviceToken || '',
            PassportDeviceId: getMiotClient().deviceId,
            channel: 'MI_APP_STORE',
        },
        ctx: { enc: 'rc4', sn },
        headers: { 'MIOT-ENCRYPT-ALGORITHM': 'ENCRYPT-RC4' },
    };
}

/**
 * miot path 模式请求：签名 + 加密 默认 AES，enc: 'aes' 走 AES-256-GCM + 解密，返回 content 业务码非 0 抛错 。缓存/去重针对解密后的明文
 *
 * @param path - 请求参数
 * @returns MiotResult<T>
 */
export async function miotPost<T = any>(path: string, data?: unknown, options?: { cache?: boolean; dedupe?: boolean; signal?: AbortSignal; cacheTime?: number; enc?: MiotEncMethod }): Promise<MiotResult<T>> {
    if (!getMiotClient().isLoggedIn) throw new Error('Not logged in');
    const signed = await signMiotRequest(path, data, options?.enc ?? 'aes');
    const cacheKey = httpCacheKey(signed.url, { method: 'POST', data });
    return Http.request<MiotResult<T>>(signed.url, { method: 'POST', data: signed.body, responseType: 'text', headers: signed.headers, cookie: signed.cookie, signal: options?.signal, cache: options?.cache, cacheTime: options?.cacheTime, cacheKey}).then(async (resp) => {
        const content = await parseMiotContent<MiotResult<T>>(resp.content, signed.ctx);
        const json = content as { code?: number; message?: string, result?: unknown };
        /* 如果是{code:3,message:"auth error"}  需要刷新serviceToken */
        if (json.code !== undefined && json.code !== 0) {
            const err = new Error(json.message || `请求 ${path} 失败 (code ${json.code})`) as Error & { content?: unknown; resp?: unknown };
            err.content = content; // 解析后的完整返回（code / message / result）
            err.resp = resp;     // 原始响应（加密文本 + 状态码等）
            throw err;
        }
        return content as MiotResult<T>;
    });
}

export async function miotPostPage<T = any>(path: string, data?: unknown, options?: { all?: boolean; startKey?: string; itemsKey?: string; hasMoreKey?: string; cursorKey?: string; maxPages?: number; cache?: boolean; dedupe?: boolean; signal?: AbortSignal; cacheTime?: number; enc?: MiotEncMethod }): Promise<MiotResult<T>> {
    const { all = true, startKey = 'start_id', cursorKey = 'max_id', itemsKey = 'list', hasMoreKey = 'has_more', maxPages = 100 } = options ?? {};
    const items: unknown[] = [];
    let result: MiotResult<T> | undefined, hasMore = true, page = 0;
    while (hasMore && page++ < maxPages) {
        result = await miotPost<T>(path, data, options);
        const resp = (result.result ?? {}) as Record<string, unknown>;
        items.push(...((resp[itemsKey] as unknown[]) ?? []));
        (data as Record<string, unknown>)[startKey] = resp[cursorKey] ?? '';
        hasMore = all === true && resp[hasMoreKey] === true;
    }
    if (result) (result.result as Record<string, unknown>)[itemsKey] = items;
    return result!;
}