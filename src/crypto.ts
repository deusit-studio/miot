/**
 * Xiaomi API 密码学工具
 *
 * 对应 MiService / 米家 App 的算法：
 *   - 密码登录: hash = MD5(password).toUpperCase()
 *   - 换取 serviceToken: clientSign = base64(SHA1("nonce={nonce}&{ssecurity}"))
 *   - miot 设备接口签名: genEncSignature + encryptRc4（RC4 加密协议，见下方）
 */
import { MD5, SHA1, SHA256, Base64, Hex, RC4Drop, WordArray, Latin1 } from 'crypto-es';

/** MD5 哈希 → 大写 hex（密码登录哈希） */
export function md5Hex(input: string): string {
    return MD5(input).toString(Hex).toUpperCase();
}

/** SHA256 → 小写 hex 字符串 */
export function sha256Hex(input: string): string {
    return SHA256(input).toString(Hex).toLowerCase();
}

/** clientSign = base64(SHA1("nonce={nonce}&{ssecurity}"))，换取 serviceToken */
export function securityTokenClientSign(nonce: string, ssecurity: string): string {
    return Base64.stringify(SHA1(`nonce=${nonce}&${ssecurity}`));
}

/** base64(SHA256(base64decode(ssecurity) + base64decode(nonce)))，对应 sign_nonce */
export function signNonce(ssecurity: string, nonce: string): string {
    return Base64.stringify(SHA256(Base64.parse(ssecurity).concat(Base64.parse(nonce))));
}

/** miot nonce = base64(8 随机字节 + 4 字节大端分钟时间戳) */
export function generateMiotNonce(): string {
    const minutes = new WordArray([Math.floor(Date.now() / 60000) >>> 0], 4);
    return Base64.stringify(WordArray.random(8).concat(minutes));
}

// ---------------------------------------------------------------------------
// 米家加密协议（对应参考实现 mihome.ts 的 signedRequest，新版 App 唯一协议）
//   sn = signNonce(ssecurity, nonce)；data / rc4_hash__ 用 RC4 加密（密钥 sn，
//   丢弃前 1024 字节密钥流）；响应体用 RC4(signNonce(ssecurity, nonce)) 解密。
// ---------------------------------------------------------------------------

/** RC4 加密：base64(RC4Drop(sn, utf8(payload)))，drop=256 字 = 丢弃前 1024 字节密钥流 */
export function encryptRc4(sn: string, payload: string): string {
    return Base64.stringify(RC4Drop.encrypt(payload, Base64.parse(sn), { drop: 256 }).ciphertext!);
}

/** RC4 解密：RC4Drop(sn, b64dec(payload))，结果转回原始字节 */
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

export * from 'crypto-es';