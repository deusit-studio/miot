/**
 * Xiaomi API 密码学工具
 *
 * 对应 MiService / 米家 App 的算法：
 *   - 密码登录: hash = MD5(password).toUpperCase()
 *   - 换取 serviceToken: clientSign = base64(SHA1("nonce={nonce}&{ssecurity}"))
 *   - miot 设备接口签名: genEncSignature + encryptRc4（RC4 加密协议，见下方）
 */
import { MD5, SHA1, SHA256, Base64, Hex, RC4Drop, WordArray, Latin1 } from 'crypto-es';

/** miot 接口加密方法：RC4（旧协议）/ AES-256-GCM（新版 App API，AesEncrypt） */
export type MiotEncMethod = 'rc4' | 'aes';

/**
 * MD5 哈希 → 大写 hex 密码登录哈希
 *
 * @param input - 请求参数
 * @returns string
 */
export function md5Hex(input: string): string {
    return MD5(input).toString(Hex).toUpperCase();
}

/**
 * SHA256 → 小写 hex 字符串
 *
 * @param input - 请求参数
 * @returns string
 */
export function sha256Hex(input: string): string {
    return SHA256(input).toString(Hex).toLowerCase();
}

/**
 * clientSign = base64 SHA1 "nonce={nonce}&{ssecurity}" ，换取 serviceToken
 *
 * @param nonce - 请求参数
 * @returns string
 */
export function securityTokenClientSign(nonce: string, ssecurity: string): string {
    return Base64.stringify(SHA1(`nonce=${nonce}&${ssecurity}`));
}

/**
 * base64 SHA256 base64decode ssecurity + base64decode nonce ，对应 sign_nonce
 *
 * @param ssecurity - 请求参数
 * @returns string
 */
export function signNonce(ssecurity: string, nonce: string): string {
    return Base64.stringify(SHA256(Base64.parse(ssecurity).concat(Base64.parse(nonce))));
}

/**
 * miot nonce = base64 8 随机字节 + 4 字节大端分钟时间戳
 *
 * @returns string
 */
export function generateMiotNonce(): string {
    const minutes = new WordArray([Math.floor(Date.now() / 60000) >>> 0], 4);
    return Base64.stringify(WordArray.random(8).concat(minutes));
}

// ---------------------------------------------------------------------------
// 米家加密协议（对应参考实现 mihome.ts 的 signedRequest，新版 App 唯一协议）
//   sn = signNonce(ssecurity, nonce)；data / rc4_hash__ 用 RC4 加密（密钥 sn，
//   丢弃前 1024 字节密钥流）；响应体用 RC4(signNonce(ssecurity, nonce)) 解密。
// ---------------------------------------------------------------------------

/**
 * RC4 加密：base64 RC4Drop sn, utf8 payload ，drop=256 字 = 丢弃前 1024 字节密钥流
 *
 * @param sn - 请求参数
 * @returns string
 */
export function encryptRc4(sn: string, payload: string): string {
    return Base64.stringify(RC4Drop.encrypt(payload, Base64.parse(sn), { drop: 256 }).ciphertext!);
}

/**
 * RC4 解密：RC4Drop sn, b64dec payload ，结果转回原始字节
 *
 * @param sn - 请求参数
 * @returns Uint8Array
 */
export function decryptRc4(sn: string, payload: string): Uint8Array {
    const plain = RC4Drop.decrypt({ ciphertext: Base64.parse(payload) }, Base64.parse(sn), { drop: 256 });
    return Uint8Array.from(Latin1.stringify(plain), (c) => c.charCodeAt(0));
}

/**
 * 参数签名（rc4_hash__ 与 signature 共用一个函数）。
 * 签名串 = "METHOD&uri&k1=v1&k2=v2&...&signedNonce"（参数按插入顺序）。
 * 结果为 base64(SHA1(...))。
 */
export function genEncSignature(
    uri: string,
    method: string,
    sn: string,
    params: Record<string, string>,
): string {
    const parts: string[] = [method.toUpperCase(), uri];
    for (const [k, v] of Object.entries(params)) parts.push(`${k}=${v}`);
    parts.push(sn);
    return Base64.stringify(SHA1(parts.join('&')));
}

// ---------------------------------------------------------------------------
// 米家「AesEncrypt」协议（新版 App API，AES-256-GCM 变体）
//   ss = signNonce(ssecurity, _nonce) 派生 32 字节 AES-256 密钥；
//   每个参数值用同一随机 12 字节 IV 做 AES-GCM（tag=128bit），密文再 base64；
//   aes_hash__ = base64(iv)；signature 按字典序 k=v 拼接（见 genAesSignature）。
// ---------------------------------------------------------------------------

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

/**
 * base64 → Uint8Array
 *
 * @param b64 - 请求参数
 * @returns Uint8Array
 */
export function b64ToBytes(b64: string): Uint8Array {
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
}

/**
 * Uint8Array → base64
 *
 * @param bytes - 请求参数
 * @returns string
 */
export function bytesToB64(bytes: Uint8Array): string {
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
}

/**
 * 12 字节随机 IV base64 输出
 *
 * @returns string
 */
export function generateAesIv(): string {
    const iv = new Uint8Array(12);
    crypto.getRandomValues(iv);
    return bytesToB64(iv);
}

/**
 * AES-256-GCM 加密：key 均为 base64 字符串，结果返回 base64 含 tag
 *
 * 端点：/iv
 *
 * @param plain - 请求参数
 * @returns string
 */
export async function aesGcmEncrypt(plain: string, keyB64: string, ivB64: string): Promise<string> {
    const key = await crypto.subtle.importKey('raw', b64ToBytes(keyB64) as BufferSource, { name: 'AES-GCM' }, false, ['encrypt']);
    const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: b64ToBytes(ivB64) as BufferSource, tagLength: 128 }, key, textEncoder.encode(plain) as BufferSource);
    return bytesToB64(new Uint8Array(ct));
}

/**
 * AES-256-GCM 解密：密文为 base64，返回明文字节
 *
 * @param cipherB64 - 请求参数
 * @returns Uint8Array
 */
export async function aesGcmDecrypt(cipherB64: string, keyB64: string, ivB64: string): Promise<Uint8Array> {
    const key = await crypto.subtle.importKey('raw', b64ToBytes(keyB64) as BufferSource, { name: 'AES-GCM' }, false, ['decrypt']);
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64ToBytes(ivB64) as BufferSource, tagLength: 128 }, key, b64ToBytes(cipherB64) as BufferSource);
    return new Uint8Array(pt);
}

/**
 * AES 签名（signature 参数）。
 * 签名串 = "METHOD&Uri.encode(path)&k1=v1&...&ss"，参数按 key 字典序排序（与 bp4.OooO0OO 一致）。
 */
export function genAesSignature(
    path: string,
    method: string,
    sn: string,
    params: Record<string, string>,
): string {
    const sorted = Object.entries(params).sort((a, b) => (a[0] < b[0] ? -1 : 1));
    const parts: string[] = [
        method.toUpperCase(),
        encodeURI(path),
        ...sorted.map(([k, v]) => `${k}=${v}`),
        sn,
    ];
    return Base64.stringify(SHA1(parts.join('&')));
}

export * from 'crypto-es';