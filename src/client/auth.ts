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

import { URL_ACCOUNT, UA_APP, SID_MIJIA } from '../constant';
import { get, post } from '../request';
import type { HttpResponse } from '../types';
import { getMiotClient } from '../core';
import { Base64, WordArray, md5Hex, sha256Hex } from '../crypto';

import type { MiCredential } from '../types';

// ---------------------------------------------------------------------------
// 类型
// ---------------------------------------------------------------------------

interface ServiceLoginPage {
    _sign: string;
    qs: string;
    callback?: string;
    sid?: string;
}


/** OTP 两步验证回调 —— UI 层传入，弹出验证码输入框后 resolve 用户输入的验证码 */
export type OtpCallback = (method: 'Phone' | 'Email', info: string) => Promise<string | null>;

let otpHandler: OtpCallback | null = null;

/** 设置 OTP 验证码处理器（LoginModal 在发起登录前调用） */
export function setOtpHandler(handler: OtpCallback | null) {
    otpHandler = handler;
}

// ---------------------------------------------------------------------------
// 人机验证（图形验证码，code 87001）
// ---------------------------------------------------------------------------

/** 图形验证码回调动作：提交验证码 / 刷新图片 / 取消 */
export type CaptchaAction =
    | { type: 'submit'; code: string }
    | { type: 'refresh' }
    | { type: 'cancel' };

/** 图形验证码回调 —— UI 层弹出验证码图片 + 输入框，可刷新图片 */
export type CaptchaCallback = (imageUrl: string) => Promise<CaptchaAction>;

let captchaHandler: CaptchaCallback | null = null;

/** 设置图形验证码处理器（LoginForm 在发起登录前调用） */
export function setCaptchaHandler(handler: CaptchaCallback | null) {
    captchaHandler = handler;
}

/**
 * 拉取验证码图片并弹窗输入；支持「刷新」重拉（每次拉图都会种新的 ick cookie）。
 * @returns 用户输入的验证码，以及图片响应种下的 cookie（含 ick）
 */
async function requestCaptchaCode(captchaUrl: string): Promise<{ code: string; cookies: Record<string, string> }> {
    if (!captchaHandler) {
        throw new Error('此账号需要图形验证码，但未提供验证码输入回调。请在登录界面重新尝试。');
    }
    const url = captchaUrl.startsWith('http') ? captchaUrl : `${URL_ACCOUNT}${captchaUrl}`;
    for (;;) {
        const imgResp = await get<Blob>(url, {}, { responseType: 'blob' });
        const buf = new Uint8Array(await imgResp.content.arrayBuffer());
        const imageUrl = `data:image/jpeg;base64,${Base64.stringify(new WordArray(buf))}`;
        const action = await captchaHandler(imageUrl);
        if (action.type === 'submit' && action.code.trim()) {
            return { code: action.code.trim(), cookies: imgResp.cookies };
        }
        if (action.type === 'cancel') {
            throw new Error('用户取消了图形验证码');
        }
        // 'refresh' → 重新拉图
    }
}

// ---------------------------------------------------------------------------
// 常量与辅助
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// 步骤 1：获取 serviceLogin 页面参数
// ---------------------------------------------------------------------------

export async function getServiceLoginParams(sid: string): Promise<ServiceLoginPage> {
    const resp = await get(`${URL_ACCOUNT}/pass/serviceLogin`, {sid, _json: true});
    const json = resp.content as Record<string, unknown>;
    let _sign = (json._sign as string) || '';
    const qs = (json.qs as string) || '';
    const callback = (json.callback as string) || '';
    if (!_sign) {
        // 尝试从原始响应体中提取 _sign 值
        const rawData = (resp.raw as { data?: unknown }).data as string | undefined;
        const m = rawData?.match(/name="_sign"[^>]*value="([^"]*)"/);
        if (m) _sign = m[1];
    }
    return { _sign, qs, callback };
}

// ---------------------------------------------------------------------------
// OTP 两步验证
// ---------------------------------------------------------------------------

/**
 * 当 serviceLoginAuth2 返回 notificationUrl 时，执行身份验证流程：
 *   1. GET notificationUrl → 建立会话
 *   2. GET /identity/list → 获取可用验证方式（flag: 4=手机, 8=邮箱）
 *   3. GET /identity/auth/verify{method} → 触发验证码发送
 *   4. 手机模式额外 POST /identity/auth/sendPhoneTicket → 下发短信
 *   5. 回调 otpHandler 获取用户输入的验证码
 *   6. POST /identity/auth/verify{method} → 提交验证码
 *   7. 跟随 location 重定向完成 cookie 建立
 *   8. GET serviceLogin → 获取凭据
 */
async function performOtpVerification(notificationUrl: string): Promise<MiCredential> {
    if (!otpHandler) {
        throw new Error('此账号需要两步验证，但未提供验证码输入回调。请在登录界面重新尝试。');
    }
    const sid = getMiotClient().sid;

    // 从 notificationUrl 提取 context 和 sid 参数
    const ntfUrl = notificationUrl.startsWith('http') ? notificationUrl : `${URL_ACCOUNT}${notificationUrl}`;
    const parsedNtf = new URL(ntfUrl);
    const sidParam = parsedNtf.searchParams.get('sid') || sid;
    const context = parsedNtf.searchParams.get('context') || '';

    // Step 1: 访问 notificationUrl 建立会话
    await get(ntfUrl);

    // Step 2: 查询可用验证方式
    const listResp = await get(`${URL_ACCOUNT}/identity/list`, { sid: sidParam, context, supportedMask: 0, _locale: 'zh_CN'});
    const listJson = listResp.content as Record<string, unknown>;
    const flag = (listJson.flag as number) || 4; // 4=Phone, 8=Email
    const otpMethod: 'Phone' | 'Email' = flag === 8 ? 'Email' : 'Phone';
    const phoneOrEmail = (listJson.phone as string) || (listJson.email as string) || (listJson.phoneInfo as string) || '';

    // Step 3: 查询掩码手机号
    const triggerUrl = `${URL_ACCOUNT}/identity/auth/verify${otpMethod}?_flag=${flag}&_json=true`;
    const triggerResp = await get(triggerUrl, {}, { cookie: listResp.cookies });
    const triggerJson = triggerResp.content as Record<string, unknown>;
    if (triggerJson.code !== undefined && (triggerJson.code as number) !== 0) {
        throw new Error(`触发${otpMethod === 'Phone' ? '短信' : '邮件'}验证码失败: ${triggerJson.desc || triggerJson.description || JSON.stringify(triggerJson)}`);
    }

    // Step 4: 手机模式需额外 POST sendPhoneTicket 实际下发短信
    if (otpMethod === 'Phone') {
        let ticketResp = await post(`${URL_ACCOUNT}/identity/auth/sendPhoneTicket`, {}, { cookie: listResp.cookies });
        let ticketJson = ticketResp.content as Record<string, unknown>;
        // 人机验证（图形验证码）风控：code 87001 时弹窗输入验证码后重发短信
        if (ticketJson.code !== undefined && ticketJson.code == 87001) {
            const captchaUrl = (ticketJson.captchaUrl as string) || '';
            if (!captchaUrl) throw new Error('需要图形验证码，但未返回验证码图片地址');
            const { code: icode, cookies: captchaCookies } = await requestCaptchaCode(captchaUrl);
            ticketResp = await post(`${URL_ACCOUNT}/identity/auth/sendPhoneTicket`, { retry: 1, icode, _json: true }, {
                cookie: { ...listResp.cookies, ...captchaCookies }
            });
            ticketJson = ticketResp.content as Record<string, unknown>;
        }
        if (ticketJson.code !== undefined && (ticketJson.code as number) !== 0) {
            throw new Error(`短信下发失败: ${ticketJson.desc || ticketJson.description || JSON.stringify(ticketJson)}`);
        }
    }

    // Step 5: 通过回调获取用户输入的验证码
    const code = await otpHandler(otpMethod, phoneOrEmail);
    if (!code) throw new Error('用户取消了验证');

    // Step 6: 提交验证码
    const submitUrl = `${URL_ACCOUNT}/identity/auth/verify${otpMethod}?_dc=${Date.now()}`;
    const submitResp = await post(submitUrl, { _flag: String(flag), ticket: code.trim(), trust: false, _json: true }, { cookie: listResp.cookies });
    const submitJson = submitResp.content as Record<string, unknown>;
    if (submitJson.code && (submitJson.code as number) !== 0) {
        throw new Error(String(submitJson.desc || submitJson.description || '验证码错误'));
    }

    // Step 7: 跟随 location 重定向建立已验证 cookie
    const locationUrl = (submitJson.location as string) || '';
    if (locationUrl) {
        const locUrl = locationUrl.startsWith('http') ? locationUrl : `${URL_ACCOUNT}${locationUrl}`;
        const locResp = await get(locUrl, {}, { cookie: listResp.cookies });
        // 从最终 URL 提取 confirmUrl 并跟随（fetch 已自动跟随重定向，res.url 即最终地址）
        try {
            const finalUrl = locResp.content.url || locUrl;
            const confirmUrl = new URL(finalUrl).searchParams.get('confirmUrl');
            if (confirmUrl) {
                await get(confirmUrl, {}, { cookie: listResp.cookies });
            } else {
                console.log('[deusmi] OTP step 7: no confirmUrl in final URL:', finalUrl);
                throw new Error('URL不存在');
            }
        } catch (e) {
            console.warn('[deusmi] OTP confirmUrl follow failed:', e);
        }
    }

    // Step 8: 重新调用 serviceLogin 获取凭据
    return loginWithPassword();
    const slResp = await get(`${URL_ACCOUNT}/pass/serviceLogin`, {sid, _json: true});
    const slJson = slResp.content as Record<string, unknown>;
    if (!slJson.ssecurity) {
        // serviceLogin 没返回凭据 —— 尝试再调用 serviceLoginAuth2
        const loginParams = await getServiceLoginParams(sid);
        const authResp = await post(`${URL_ACCOUNT}/pass/serviceLoginAuth2`, {
            // 手机号账号必须携带国家码
            cc: '+86',
            user: '',
            hash: '',
            qs: loginParams.qs,
            _sign: loginParams._sign,
            _json: 'true',
            sid,
            callback: loginParams.callback || `https://sts.api.io.mi.com/sts`,
        });

        const data = authResp.content as unknown as Record<string, unknown>;
        return {
            userId: (data.userId as string) || (slJson.userId as string) || '',
            ssecurity: (data.ssecurity as string) || '',
            passToken: (data.passToken as string) || '',
            cUserId: (data.cUserId as string) || (data.userId as string) || '',
        };
    }

    return {
        userId: (slJson.userId as string) || '',
        ssecurity: slJson.ssecurity as string,
        passToken: (slJson.passToken as string) || '',
        cUserId: (slJson.cUserId as string) || (slJson.userId as string) || '',
    };
}

// ---------------------------------------------------------------------------
// sid 换取 ServiceToken
// ---------------------------------------------------------------------------

export async function refreshServiceToken(sid?: string): Promise<void> {
    const targetSid = sid ?? getMiotClient().sid;
    const slResp = await get(`${URL_ACCOUNT}/pass/serviceLogin`, {sid: targetSid, _json: true});
    const slJson = slResp.content as Record<string, unknown>;
    if (slJson.location) {
        const { cookies } = await get(slJson.location as string, {sid: targetSid, _json: true});
        if (!cookies.serviceToken) throw new Error('获取ServiceToken失败，请重试');
        const cred = getMiotClient().credential;
        cred.serviceToken = cookies.serviceToken;
        // ssecurity / cUserId 也是 sid 级凭证，必须和 serviceToken 一起换，否则签名（signNonce(ssecurity, nonce)）失效 → invalid signature
        if (slJson.ssecurity) cred.ssecurity = slJson.ssecurity as string;
        if (slJson.cUserId) cred.cUserId = slJson.cUserId as string;
    }
}

// ---------------------------------------------------------------------------
// 密码登录
// ---------------------------------------------------------------------------

export async function loginWithPassword(username?: string, password?: string): Promise<MiCredential> {
    const sid = getMiotClient().sid;  // 新域名→mijia，老域名→xiaomiio

    // Step 1: 获取登录参数
    const loginParams = await getServiceLoginParams(sid);

    // Step 2: 提交登录 —— 端点 serviceLoginAuth2 + Xiaomi APP UA + 固定 8 字段
    const authResp = await post(`${URL_ACCOUNT}/pass/serviceLoginAuth2`, {
        sid,
        cc: '+86',  // 手机号账号必须携带国家码
        user: username,
        hash: password ? md5Hex(password) : '',
        qs: loginParams.qs,
        callback: loginParams.callback || `https://sts.api.io.mi.com/sts`,
        _sign: loginParams._sign,
        _json: true,
    });

    const authJson = authResp.content as Record<string, unknown>;
    if (authJson.code !== undefined && authJson.code !== 0) {
        throw new Error(String(authJson.description || authJson.desc || 'Login failed'));
    }

    // ---- 检查是否需要两步验证 ----
    if (authJson.notificationUrl) {
        return performOtpVerification(authJson.notificationUrl as string);
    }
    if (authJson.location) {
        const { cookies } = await get(authJson.location as string, { sid, _json: true });
        if (!cookies.serviceToken) throw new Error('获取serviceToken失败，请重试');
        return {
            userId: (authJson.userId as string) || '',
            ssecurity: (authJson.ssecurity as string) || '',
            passToken: (authJson.passToken as string) || '',
            cUserId: (authJson.cUserId as string) || (authJson.userId as string) || '',
            serviceToken: cookies.serviceToken,
        };
    }
    throw new Error('Login failed');
}

// ---------------------------------------------------------------------------
// 二维码登录（米家 App 扫码）
// ---------------------------------------------------------------------------

interface QrLoginInfo {
    loginUrl: string;
    lp: string;
    qr: string;
    qrTips?: string;
    timeout: number;
}

interface QrLoginResult {
    ssecurity?: string;
    passToken?: string;
    userId?: string;
    cUserId?: string;
    nonce?: string;
    location?: string;
    code?: number;
    desc?: string;
    message?: string;
    description?: string;
}
/** 把 serviceLogin 返回的 location 拆成查询参数（供 longPolling/loginUrl 使用） */
function locationQueryParams(location: string): Record<string, string> {
    const params: Record<string, string> = {};
    try {
        new URL(location).searchParams.forEach((v, k) => (params[k] = v));
    } catch {
        /* location 缺失或非法时返回空 */
    }
    return params;
}

/** 获取米家扫码登录所需的二维码数据（loginUrl / qr / lp），不阻塞等待扫码 */
export async function getQrLoginInfo(): Promise<QrLoginInfo> {
    const passO: string = sha256Hex(getMiotClient().deviceId).slice(0, 16)
    // Step 1: serviceLogin(sid=mijia) → location 查询参数
    const slResp = await get(`${URL_ACCOUNT}/pass/serviceLogin?_json=true&sid=${SID_MIJIA}&_locale=zh_CN`, {
        userAgent: UA_APP,
        cookie: `deviceId=${getMiotClient().deviceId}; pass_o=${passO}; passToken=; userId=; cUserId=; uLocale=zh_CN`,
        contentType: 'application/x-www-form-urlencoded',
        connection: 'keep-alive',
    });
    const slJson = slResp.content as { location?: string };
    const params = locationQueryParams(slJson.location || '');

    // Step 2: longPolling/loginUrl → { loginUrl, qr, lp }
    Object.assign(params, { theme: '', bizDeviceType: '', _hasLogo: 'false', _qrsize: '240', _dc: String(Date.now()) });
    const loginUrl = `${URL_ACCOUNT}/longPolling/loginUrl?${new URLSearchParams(params).toString()}`;
    const loginResp = await get(loginUrl, {
        userAgent: UA_APP,
        contentType: 'application/x-www-form-urlencoded',
        connection: 'keep-alive',
    });

    const loginJson = loginResp.content as QrLoginInfo & { code?: number; message?: string };
    if (!loginJson.lp) {
        throw new Error(loginJson.message || '获取登录二维码失败');
    }
    // qr 图片链接可能是相对路径，统一补全
    let qr = loginJson.qr || '';
    if (qr && !qr.startsWith('http')) qr = `${URL_ACCOUNT}${qr}`;
    return { loginUrl: loginJson.loginUrl || '', lp: loginJson.lp, qr, qrTips: loginJson?.qrTips, timeout: loginJson?.timeout ? loginJson.timeout : 300 };
}

/** 二维码长轮询结束但未扫码成功（过期 / 未确认），区别于网络错误、主动取消等其它异常 */
export class QrLoginExpiredError extends Error {
    constructor(message = '二维码过期') {
        super(message);
        this.name = 'QrLoginExpiredError';
    }
}

/** 判断是否为「请求超时」（浏览器 axios 超时错误码 ECONNABORTED） */
function isTimeoutError(e: unknown): boolean {
    return typeof e === 'object' && e !== null && (e as { code?: string }).code === 'ECONNABORTED';
}

/** 长轮询 lp 直至扫码确认，返回完整登录会话 */
export async function completeQrLogin(lp: string, timeout?: number, signal?: AbortSignal): Promise<MiCredential> {
    let resp: HttpResponse<QrLoginResult>;
    try {
        resp = await get<QrLoginResult>(lp, {}, { connection: 'keep-alive', timeout, signal });
    } catch (e) {
        if (signal?.aborted) throw e; // 主动取消：保持 AbortError，让上层静默处理
        if (isTimeoutError(e)) throw new QrLoginExpiredError(); // 长轮询超时 = 二维码过期
        throw e; // 其它（网络错误等）原样抛出
    }
    const json = resp.content;
    if (!json.ssecurity || !json.userId) {
        throw new QrLoginExpiredError(`${json.desc || json.description || json.message || '二维码过期'}${json.code ? `（${json.code}）` : ''}`);
    }
    //refreshServiceToken();
    return {
        userId: (json.userId as string) || '',
        ssecurity: (json.ssecurity as string) || '',
        passToken: (json.passToken as string) || '',
        cUserId: (json.cUserId as string) || (json.userId as string) || '',
        //serviceToken: cookies.serviceToken,
    };
}

/** 统一入口：client/index.ts 的 login('qr') 调用；lp 未预取时先取二维码再长轮询 */
export async function loginWithQR(lp?: string, timeout?: number, signal?: AbortSignal): Promise<MiCredential> {
    let pollUrl = lp;
    let pollTimeout = timeout;
    if (!pollUrl) {
        const info = await getQrLoginInfo();
        pollUrl = info.lp;
        pollTimeout = info.timeout - 12;
    }
    if (!pollUrl) throw new Error('无法获取二维码长轮询地址');
    return completeQrLogin(pollUrl, pollTimeout, signal);
}

// ---------------------------------------------------------------------------
// 登出
// ---------------------------------------------------------------------------

export async function logout(): Promise<void> {
    getMiotClient().credential = {};
}

// ---------------------------------------------------------------------------
// 检查凭据是否有效
// ---------------------------------------------------------------------------

export function hasCredential(): boolean {
    const creds = getMiotClient().credential;
    return !!(creds.userId && creds.ssecurity);
}

