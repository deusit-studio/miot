/**
 * 服务器区域列表 —— 从本地 servers.json 读取，并支持宿主外部覆盖。
 *
 * servers.json 结构：{ [locale]: [[ { machineCode, countryCode, name }, ... ]] }
 * locale key 为下划线小写（zh_cn / en / de / pt_BR …）。
 */
import serversJson from './servers.json';

/** 国家/地区 → 米家服务器区域映射 */
export interface ServerCountry {
    /** 服务器区域码：cn / de / i2 / ru / sg / us */
    machineCode: string;
    /** ISO 国家码（如 CN / US） */
    countryCode: string;
    /** 国家名（按语言本地化） */
    name: string;
}

const raw = serversJson as Record<string, ServerCountry[][]>;

/** 外部覆盖表：locale key → 国家列表 */
const overrides = new Map<string, ServerCountry[]>();

/** 把 BCP47（zh-CN / en-US）映射到 servers.json 的 key（zh_cn / en） */
function resolveKey(locale?: string | null): string {
    const input = (locale || '').toLowerCase().replace(/-/g, '_');
    const keys = Object.keys(raw);
    if (!input) return 'en';

    // 1. 精确匹配（忽略大小写，覆盖 zh_cn / pt_BR 等）
    const exact = keys.find((k) => k.toLowerCase() === input);
    if (exact) return exact;

    // 2. 语言前缀匹配（en-US → en）
    const prefix = input.split('_')[0];
    const byPrefix = keys.find(k => k.toLowerCase() === prefix);
    if (byPrefix) return byPrefix;

    // 3. 前缀 + 地区匹配（zh-TW → zh_tw）
    const byRegion = keys.find(k => k.toLowerCase().startsWith(`${prefix}_`));
    if (byRegion) return byRegion;

    return 'en';
}

/** 读取指定 locale 的国家列表（外部可用 setServers 覆盖） */
export function getServers(locale?: string | null): ServerCountry[] {
    const key = resolveKey(locale);
    return overrides.get(key) ?? raw[key]?.[0] ?? raw.en?.[0] ?? [];
}

/** 从外部修改/覆盖某个 locale 的国家列表（locale 传 null 则覆盖默认 'en'） */
export function setServers(locale: string | null, list: ServerCountry[]): void {
    overrides.set(resolveKey(locale), list);
}

/** 按国家码（countryCode）查找服务器区域（供 setRegion(string) 使用），找不到返回 undefined */
export function resolveServerCountry(countryCode: string, locale?: string | null): ServerCountry | undefined {
    const code = countryCode.trim().toUpperCase();
    return getServers(locale).find(server => server.countryCode.toUpperCase() === code);
}