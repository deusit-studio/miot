/**
 * MiOT-Spec 动态属性映射。
 *
 * 不再维护手工型号映射表，而是从 miot-spec.org 拉取每个型号的 instance JSON，
 * 解析其 services/properties（siid/piid、format、value-range、value-list、access），
 * 生成通用的 DeviceProperty 控件描述。这样任意小米设备（吸顶灯/空调/风扇/…）都能
 * 自动获得控制能力，无需逐个硬编码。
 *
 * 语义归一化：property type URN 的第 4 段（urn:miot-spec-v2:property:<name>:…）
 * 即语义名（on/brightness/fan-level/…），映射到 kind 供卡片快捷操作与 i18n 使用。
 */

import { get } from '../request';
import type { Device, DeviceProperty, DeviceProps, DeviceInfo } from '../types';

// ---------------------------------------------------------------------------
// MiOT 原始类型（instance JSON）
// ---------------------------------------------------------------------------

export interface MiotDeviceRaw {
  did: string;
  name: string;
  model: string;
  isOnline?: boolean;
  /** 设备列表返回的 spec 类型 URN（字段名因版本而异，兼容 snake/camel） */
  spec_type?: string;
  specType?: string;
  /** 局域网 IP（device_list 返回，用于 go2rtc 摄像头拉流；可能缺失） */
  localip?: string;
  ip?: string;
}

interface MiotPropertyRaw {
  iid: number;
  type: string;
  description?: string;
  format?: string;
  access?: string[];
  unit?: string;
  'value-range'?: [number, number, number];
  'value-list'?: Array<{ value: number | string; description?: string }>;
}

interface MiotServiceRaw {
  iid: number;
  type: string;
  description?: string;
  properties?: MiotPropertyRaw[];
  actions?: unknown[];
}

/** `/instance?type=` 实例文档响应（type/description + services 树） */
interface MiotInstanceDoc {
  type: string;
  description?: string;
  services?: MiotServiceRaw[];
}

/** 解析后的 MiOT 规格（含扁平化属性列表） */
export interface MiotSpec {
  type: string;
  description: string;
  model: string;
  services: MiotServiceRaw[];
  properties: DeviceProperty[];
}

// ---------------------------------------------------------------------------
// 规格缓存与拉取
// ---------------------------------------------------------------------------

/**
 * 所有设备类型
 * 读取所有的 DeviceType，官方文档 https://iot.mi.com/v2/new/doc/resources-and-services/design/feature-define/feature-define#读取%20Type%20列表
 *
 * 端点：`https://miot-spec.org/miot-spec-v2/spec/devices`
 *
 * @param {object} [params] - 业务参数
 * @param {object} [options] - 控制选项
 * - {boolean} [options.cache=true] - 是否启用缓存（默认 true）
 * @returns `Promise<{types: string[]}>`
 * - {string[]} types - 设备类型，格式 `urn:miot-spec-v2:device:***`
 */
export async function specDevices(params = {}, options: { cache?: boolean } & Record<string, unknown> = {}): Promise<{types: string[]}> {
    const resp = await get<{types: string[]}>('https://miot-spec.org/miot-spec-v2/spec/devices', params, { cache: true, ...options });
    if (resp.code !== 200) throw new Error(`HTTP ${resp.code} for ${resp.finalUrl}`);
    return resp.content;
}

/**
 * 所有服务类型
 * 读取所有的 ServiceType，官方文档 https://iot.mi.com/v2/new/doc/resources-and-services/design/feature-define/feature-define#读取%20Type%20列表
 *
 * 端点：`https://miot-spec.org/miot-spec-v2/spec/services`
 *
 * @param {object} [params] - 业务参数
 * @param {object} [options] - 控制选项
 * - {boolean} [options.cache=true] - 是否启用缓存（默认 true）
 * @returns `Promise<{types: string[]}>`
 * - {string[]} types - 服务类型，格式 `urn:miot-spec-v2:service:***`
 */
export async function specServices(params = {}, options: { cache?: boolean } & Record<string, unknown> = {}): Promise<{types: string[]}> {
    const resp = await get<{types: string[]}>('https://miot-spec.org/miot-spec-v2/spec/services', params, { cache: true, ...options });
    if (resp.code !== 200) throw new Error(`HTTP ${resp.code} for ${resp.finalUrl}`);
    return resp.content;
}

/**
 * 所有属性类型
 * 读取所有的 PropertyType，官方文档 https://iot.mi.com/v2/new/doc/resources-and-services/design/feature-define/feature-define#读取%20Type%20列表
 *
 * 端点：`https://miot-spec.org/miot-spec-v2/spec/properties`
 *
 * @param {object} [params] - 业务参数
 * @param {object} [options] - 控制选项
 * - {boolean} [options.cache=true] - 是否启用缓存（默认 true）
 * @returns `Promise<{types: string[]}>`
 * - {string[]} types - 属性类型，格式 `urn:miot-spec-v2:property:***`
 */
export async function specProperties(params = {}, options: { cache?: boolean } & Record<string, unknown> = {}): Promise<{types: string[]}> {
    const resp = await get<{types: string[]}>('https://miot-spec.org/miot-spec-v2/spec/properties', params, { cache: true, ...options });
    if (resp.code !== 200) throw new Error(`HTTP ${resp.code} for ${resp.finalUrl}`);
    return resp.content;
}

/**
 * 所有方法类型
 * 读取所有的 ActionType，官方文档 https://iot.mi.com/v2/new/doc/resources-and-services/design/feature-define/feature-define#读取%20Type%20列表
 *
 * 端点：`https://miot-spec.org/miot-spec-v2/spec/actions`
 *
 * @param {object} [params] - 业务参数
 * @param {object} [options] - 控制选项
 * - {boolean} [options.cache=true] - 是否启用缓存（默认 true）
 * @returns `Promise<{types: string[]}>`
 * - {string[]} types - 方法类型，格式 `urn:miot-spec-v2:action:***`
 */
export async function specActions(params = {}, options: { cache?: boolean } & Record<string, unknown> = {}): Promise<{types: string[]}> {
    const resp = await get<{types: string[]}>('https://miot-spec.org/miot-spec-v2/spec/actions', params, { cache: true, ...options });
    if (resp.code !== 200) throw new Error(`HTTP ${resp.code} for ${resp.finalUrl}`);
    return resp.content;
}

/**
 * 所有事件类型
 * 读取所有的 EventType，官方文档 https://iot.mi.com/v2/new/doc/resources-and-services/design/feature-define/feature-define#读取%20Type%20列表
 *
 * 端点：`https://miot-spec.org/miot-spec-v2/spec/events`
 *
 * @param {object} [params] - 业务参数
 * @param {object} [options] - 控制选项
 * - {boolean} [options.cache=true] - 是否启用缓存（默认 true）
 * @returns `Promise<{types: string[]}>`
 * - {string[]} types - 事件类型，格式 `urn:miot-spec-v2:event:***`
 */
export async function specEvents(params = {}, options: { cache?: boolean } & Record<string, unknown> = {}): Promise<{types: string[]}> {
    const resp = await get<{types: string[]}>('https://miot-spec.org/miot-spec-v2/spec/events', params, { cache: true, ...options });
    if (resp.code !== 200) throw new Error(`HTTP ${resp.code} for ${resp.finalUrl}`);
    return resp.content;
}

/**
 * 单个设备类型
 * DeviceType 的具体定义，官方文档 https://iot.mi.com/v2/new/doc/resources-and-services/design/feature-define/feature-define#读取具体%20Type%20定义
 *
 * 端点：`https://miot-spec.org/miot-spec-v2/spec/device`
 *
 * @param {object} [params] - 业务参数
 * - {string} params.type - 设备类型
 * @param {object} [options] - 控制选项
 * - {boolean} [options.cache=true] - 是否启用缓存（默认 true）
 * @returns `Promise<{required-services: string[], optional-services: string[], type: string, description: string}>`
 * - {string} type - 查询的设备类型
 * - {string} description - 设备描述
 * - {string[]} required-services - 必需服务数组，格式 `urn:miot-spec-v2:service:***`
 * - {string[]} optional-services - 可选服务数组，格式 `urn:miot-spec-v2:service:***`
 */
export async function specDevice(params: { type: string }, options: { cache?: boolean } & Record<string, unknown> = {}): Promise<{ type: string, description: string, 'required-services': string[], 'optional-services': string[] }> {
    const resp = await get<{ type: string, description: string, 'required-services': string[], 'optional-services': string[] }>('https://miot-spec.org/miot-spec-v2/spec/device', params, { cache: true, ...options });
    if (resp.code !== 200) throw new Error(`HTTP ${resp.code} for ${resp.finalUrl}`);
    return resp.content;
}

/**
 * 单个服务类型
 * ServiceType 的具体定义，官方文档 https://iot.mi.com/v2/new/doc/resources-and-services/design/feature-define/feature-define#读取具体%20Type%20定义
 *
 * 端点：`https://miot-spec.org/miot-spec-v2/spec/service`
 *
 * @param {object} [params] - 业务参数
 * - {string} params.type - 服务类型
 * @param {object} [options] - 控制选项
 * - {boolean} [options.cache=true] - 是否启用缓存（默认 true）
 * @returns `Promise<{required-properties: string[], optional-properties: string[], required-actions: string[], optional-actions: string[], required-events: string[], optional-events: string[], type: string, description: string}>`
 * - {string} type - 查询的服务类型
 * - {string} description - 服务描述
 * - {string[]} required-properties - 必需属性数组，格式 `urn:miot-spec-v2:property:***`
 * - {string[]} optional-properties - 可选属性数组，格式 `urn:miot-spec-v2:property:***`
 * - {string[]} required-actions - 必需方法数组，格式 `urn:miot-spec-v2:action:***`
 * - {string[]} optional-actions - 可选方法数组，格式 `urn:miot-spec-v2:action:***`
 * - {string[]} required-events - 必需事件数组，格式 `urn:miot-spec-v2:event:***`
 * - {string[]} optional-events - 可选事件数组，格式 `urn:miot-spec-v2:event:***`
 */
export async function specService(params: { type: string }, options: { cache?: boolean } & Record<string, unknown> = {}): Promise<{ type: string, description: string, 'required-properties': string[], 'optional-properties': string[], 'required-actions': string[], 'optional-actions': string[], 'required-events': string[], 'optional-events': string[] }> {
    const resp = await get<{ type: string, description: string, 'required-properties': string[], 'optional-properties': string[], 'required-actions': string[], 'optional-actions': string[], 'required-events': string[], 'optional-events': string[] }>('https://miot-spec.org/miot-spec-v2/spec/service', params, { cache: true, ...options });
    if (resp.code !== 200) throw new Error(`HTTP ${resp.code} for ${resp.finalUrl}`);
    return resp.content;
}

/**
 * 单个属性类型
 * PropertyType 的具体定义，官方文档 https://iot.mi.com/v2/new/doc/resources-and-services/design/feature-define/feature-define#读取具体%20Type%20定义
 *
 * 端点：`https://miot-spec.org/miot-spec-v2/spec/property`
 *
 * @param {object} [params] - 业务参数
 * - {string} params.type - 属性类型
 * @param {object} [options] - 控制选项
 * - {boolean} [options.cache=true] - 是否启用缓存（默认 true）
 * @returns `Promise<{access: string[], type: string, description: string, format: string}>`
 * - {string} type - 查询的属性类型
 * - {string} description - 属性描述
 * - {string} format - 数据类型（bool|uint8|uint16|uint32|int8|int16|int32|int64|float|string）
 * - {string[]} access - 访问权限
 */
export async function specProperty(params: { type: string }, options: { cache?: boolean } & Record<string, unknown> = {}): Promise<{ type: string, description: string, format: string, access: string[] }> {
    const resp = await get<{ type: string, description: string, format: string, access: string[] }>('https://miot-spec.org/miot-spec-v2/spec/property', params, { cache: true, ...options });
    if (resp.code !== 200) throw new Error(`HTTP ${resp.code} for ${resp.finalUrl}`);
    return resp.content;
}

/**
 * 单个方法类型
 * ActionType 的具体定义，官方文档 https://iot.mi.com/v2/new/doc/resources-and-services/design/feature-define/feature-define#读取具体%20Type%20定义
 *
 * 端点：`https://miot-spec.org/miot-spec-v2/spec/action`
 *
 * @param {object} [params] - 业务参数
 * - {string} params.type - 方法类型
 * @param {object} [options] - 控制选项
 * - {boolean} [options.cache=true] - 是否启用缓存（默认 true）
 * @returns `Promise<{in: string[], out: string[], type: string, description: string}>`
 * - {string} type - 查询的方法类型
 * - {string} description - 方法描述
 * - {number[]} in - 输入参数
 * - {number[]} out - 输出参数
 */
export async function specAction(params: { type: string }, options: { cache?: boolean } & Record<string, unknown> = {}): Promise<{ type: string, description: string, in: string[], out: string[] }> {
    const resp = await get<{ type: string, description: string, in: string[], out: string[] }>('https://miot-spec.org/miot-spec-v2/spec/action', params, { cache: true, ...options });
    if (resp.code !== 200) throw new Error(`HTTP ${resp.code} for ${resp.finalUrl}`);
    return resp.content;
}


/**
 * 所有设备实例列表
 * 读取所有的 DeviceType，官方文档 https://iot.mi.com/v2/new/doc/resources-and-services/design/feature-define/feature-define#读取实例定义
 *
 * 端点：`https://miot-spec.org/miot-spec-v2/instances`
 *
 * @param {object} [params] - 业务参数
 * @param {object} [options] - 控制选项
 * - {boolean} [options.cache=true] - 是否启用缓存（默认 true）
 * @returns `Promise<{instances: string[]}>`
 * - {string[]} instances - 设备实例列表，格式 `urn:miot-spec-v2:device:***`
 */
export async function instances(params = {}, options: { cache?: boolean } & Record<string, unknown> = {}): Promise<{instances: string[]}> {
    const resp = await get<{instances: string[]}>('https://miot-spec.org/miot-spec-v2/instances', params, { cache: true, ...options });
    if (resp.code !== 200) throw new Error(`HTTP ${resp.code} for ${resp.finalUrl}`);
    return resp.content;
}

/**
 * 单个实例的详细定义，读取设备描述文档
 * DeviceType 的具体定义，官方文档 https://iot.mi.com/v2/new/doc/resources-and-services/design/feature-define/feature-define#读取实例定义
 *
 * 端点：`https://miot-spec.org/miot-spec-v2/instance`
 *
 * @param {object} [params] - 业务参数
 * - {string} params.type - 实例类型
 * @param {object} [options] - 控制选项
 * - {boolean} [options.cache=true] - 是否启用缓存（默认 true）
 * @returns `Promise<{services: string[], type: string, description: string}>`
 * - {string} type - 查询的设备实例类型
 * - {string} description - 设备实例描述
 */
export async function instance(params: { type: string }, options: { cache?: boolean } & Record<string, unknown> = {}): Promise<{ type: string, description: string, 'required-services': string[], 'optional-services': string[] }> {
    const resp = await get<{ type: string, description: string, 'required-services': string[], 'optional-services': string[] }>('https://miot-spec.org/miot-spec-v2/instance', params, { cache: true, ...options });
    if (resp.code !== 200) throw new Error(`HTTP ${resp.code} for ${resp.finalUrl}`);
    return resp.content;
}




const specCache = new Map<string, MiotSpec>();      // model → spec
let typeIndexLoading: Promise<Map<string, string>> | null = null;

const SPEC_BASE = 'https://miot-spec.org/miot-spec-v2';
/** 多语言翻译端点（返回 data.<lang> 映射，中文 key 为 zh_cn） */
const MULTI_LANG_URL = 'https://miot-spec.org/instance/v2/multiLanguage';

/** 从 miot-spec.org 拉取 JSON（Tauri 走 reqwest 代理，浏览器走 Vite 代理） */
async function specFetch<T>(url: string): Promise<T> {
  const r = await get<T>(url, undefined, { headers: { Accept: 'application/json' } });
  if (r.code !== 200) throw new Error(`HTTP ${r.code} for ${url}`);
  return r.content;
}

/** 一次性拉取 model→type 索引（instances?status=all，较大；仅在设备列表缺失 spec_type 时兜底） */
function loadTypeIndex(): Promise<Map<string, string>> {
  if (typeIndexLoading) return typeIndexLoading;
  typeIndexLoading = (async () => {
    const json = await specFetch<{ instances?: Array<{ model?: string; type?: string }> }>(
      `${SPEC_BASE}/instances?status=all`,
    );
    const map = new Map<string, string>();
    for (const inst of json.instances ?? []) {
      if (inst.model && inst.type) map.set(inst.model, inst.type);
    }
    return map;
  })();
  return typeIndexLoading;
}

async function resolveSpecType(model: string): Promise<string> {
  const index = await loadTypeIndex();
  const exact = index.get(model);
  if (exact) return exact;
  // 子串匹配（对齐 MiService._resolve_spec_type 的兜底）
  for (const [m, t] of index) {
    if (m.includes(model) || model.includes(m)) return t;
  }
  throw new Error(`Cannot resolve MiOT spec type for model "${model}"`);
}

function parseSpec(json: MiotInstanceDoc, model: string, translations?: Record<string, Record<string, string>>): MiotSpec {
  const j = json;
  const services = (j.services ?? []).map((s) => ({
    iid: s.iid,
    type: s.type,
    description: s.description,
    properties: s.properties ?? [],
    actions: s.actions ?? [],
  }));
  const zh = translations?.['zh_cn'] ?? translations?.['zh-Hans'] ?? translations?.['zh'] ?? {};
  const en = translations?.['en'] ?? {};
  const properties = buildDeviceProperties(services, zh, en);
  return { type: j.type ?? '', description: j.description ?? '', model, services, properties };
}

/**
 * 拉取该型号的多语言翻译（属性名 / 枚举值），返回 data 全语言映射。
 * 拉取失败不阻断规格解析，仅回退英文描述。
 */
async function fetchTranslations(type: string): Promise<Record<string, Record<string, string>>> {
  try {
    const json = await specFetch<{ data?: Record<string, Record<string, string>> }>(
      `${MULTI_LANG_URL}?urn=${encodeURIComponent(type)}`,
    );
    return json.data ?? {};
  } catch (e) {
    console.warn(`[deusmi] miot spec translations unavailable for "${type}":`, e);
    return {};
  }
}

async function fetchSpec(model: string, specType?: string): Promise<MiotSpec> {
  let type = specType && specType.startsWith('urn') ? specType : undefined;
  if (!type) type = await resolveSpecType(model);
  const [json, translations] = await Promise.all([
    specFetch<MiotInstanceDoc>(`${SPEC_BASE}/instance?type=${encodeURIComponent(type)}`),
    fetchTranslations(type),
  ]);
  return parseSpec(json, model, translations);
}

/**
 * 确保给定原始设备的规格已加载到缓存（并发拉取 + 缓存）。
 * 拉取失败仅告警并跳过 —— 该设备会回退为「无控件」而非阻断整个列表。
 */
export async function loadSpecsFor(raws: MiotDeviceRaw[]): Promise<void> {
  const models = [...new Set(raws.map((r) => r.model).filter(Boolean))];
  await Promise.all(
    models.map(async (model) => {
      if (specCache.has(model)) return;
      const raw = raws.find((r) => r.model === model);
      const specType = raw?.spec_type ?? raw?.specType;
      try {
        specCache.set(model, await fetchSpec(model, specType));
      } catch (e) {
        console.warn(`[deusmi] miot spec fetch failed for "${model}":`, e);
      }
    }),
  );
}

/**
 * 获取已缓存的规格 未加载返回 undefined
 *
 * @param model - 请求参数
 * @returns MiotSpec | undefined
 */
export function getSpec(model: string): MiotSpec | undefined {
  return specCache.get(model);
}

// ---------------------------------------------------------------------------
// 属性解析
// ---------------------------------------------------------------------------

/** property type URN 第 4 段即语义名，如 on/brightness/color-temperature/fan-level */
function semanticOf(type: string): string {
  const parts = type.split(':');
  return parts.length > 3 ? parts[3] : '';
}

const KIND_SETS: Array<[Set<string>, string]> = [
  [new Set(['on', 'power', 'switch', 'switch-status', 'onoff']), 'power'],
  [new Set(['brightness']), 'brightness'],
  [new Set(['color-temperature', 'color-temp', 'colour-temperature']), 'colorTemp'],
  [new Set(['mode', 'work-mode', 'workmode', 'drying-mode', 'wash-mode', 'dryer-mode']), 'mode'],
  [new Set(['fan-level', 'speed-level', 'wind-level', 'fan-speed', 'speed', 'heat-level', 'level', 'gear']), 'fanLevel'],
  [new Set(['target-temperature', 'temperature-set', 'set-temperature', 'target-temp']), 'targetTemp'],
  [new Set(['temperature', 'indoor-temperature']), 'temperature'],
  [new Set(['relative-humidity', 'humidity']), 'humidity'],
  [new Set(['swing-mode', 'horizontal-swing', 'vertical-swing', 'swing', 'up-down-swing', 'left-right-swing']), 'swing'],
  [new Set(['target-position', 'curtain-position', 'position', 'curtain-level', 'current-position']), 'position'],
];

function kindOf(semantic: string): string {
  const s = semantic.toLowerCase();
  for (const [set, kind] of KIND_SETS) if (set.has(s)) return kind;
  return 'prop';
}

function propType(format?: string): DeviceProperty['type'] {
  if (format === 'bool') return 'bool';
  if (format === 'string') return 'string';
  // int8/16/32/64, uint8/16/32/64, float, double → number
  return 'number';
}

/** iid → 3 位零填充，与 multiLanguage 翻译 key（service:002:property:002）对齐 */
function pad3(n: number): string {
  return String(n).padStart(3, '0');
}

/**
 * 常见 MiOT 语义名 → 中文兜底。
 * 仅用于 miot-spec.org 未提供中文翻译的旧设备；新设备优先走 multiLanguage 的 zh_cn。
 */
const PROP_NAME_ZH: Record<string, string> = {
  'eco': '节能模式',
  'anion': '负离子',
  'heater': '电辅热',
  'dryer': '干燥',
  'sleep-mode': '睡眠模式',
  'child-lock': '童锁',
  'battery': '电量',
  'charging-state': '充电状态',
  'electric-current': '电流',
  'electric-power': '功率',
  'voltage': '电压',
  'energy-consumption': '用电量',
  'pm2-5-density': 'PM2.5',
  'pm10-density': 'PM10',
  'co2-density': '二氧化碳',
  'air-quality': '空气质量',
  'air-quality-index': '空气质量指数',
  'device-fault': '设备故障',
  'fault': '故障',
  'alarm': '报警',
  'status': '状态',
  'filter-life': '滤芯寿命',
  'filter-used-time': '滤芯已用时间',
  'tds': '水质 TDS',
  'water-level': '水位',
  'target-humidity': '目标湿度',
  'uv': '紫外线',
  'indicator-light': '指示灯',
  'night-light': '夜灯',
  'motor-control': '电机控制',
  'motor-position': '电机位置',
  'door-state': '门状态',
  'lock-state': '锁状态',
};

function buildDeviceProperties(
  services: MiotServiceRaw[],
  zh: Record<string, string>,
  en: Record<string, string>,
): DeviceProperty[] {
  const out: DeviceProperty[] = [];
  for (const svc of services) {
    for (const p of svc.properties ?? []) {
      const semantic = semanticOf(p.type);
      const kind = kindOf(semantic);
      const type = propType(p.format);
      const access = p.access ?? [];
      const propKey = `service:${pad3(svc.iid)}:property:${pad3(p.iid)}`;
      const name = en[propKey] || p.description || kind;
      const zhName = zh[propKey] || PROP_NAME_ZH[semantic.toLowerCase()] || name;
      const prop: DeviceProperty = {
        key: `${svc.iid}.${p.iid}`,
        siid: svc.iid,
        piid: p.iid,
        kind,
        name,
        zhName,
        type,
        writable: access.includes('write'),
        readable: access.includes('read'),
        unit: p.unit,
      };
      if (type === 'number' && Array.isArray(p['value-range']) && p['value-range'].length >= 2) {
        prop.min = p['value-range'][0];
        prop.max = p['value-range'][1];
        prop.step = p['value-range'][2] ?? 1;
      }
      if (Array.isArray(p['value-list']) && p['value-list'].length) {
        prop.values = p['value-list'].map((v, idx) => {
          const label = en[`${propKey}:valuelist:${pad3(idx)}`] || v.description || String(v.value);
          const zhLabel = zh[`${propKey}:valuelist:${pad3(idx)}`] || label;
          return { value: v.value, label, zhLabel };
        });
      }
      // 亮度统一归一化到应用层 1–100%（设备原始值可能是 0–255 / 1–65535 等）
      if (kind === 'brightness' && prop.min != null && prop.max != null) {
        prop.appMin = 1;
        prop.appMax = 100;
        prop.appStep = 1;
      }
      out.push(prop);
    }
  }
  return out;
}

/**
 * 型号 → 设备类型推断
 *
 * @param model - 请求参数
 * @returns Device['type']
 */
export function inferDeviceType(model: string, specType?: string): Device['type'] {
  const m = model.toLowerCase();
  let category = '';
  if (specType?.startsWith('urn')) {
    const parts = specType.split(':');
    if (parts.length > 3) category = parts[3].toLowerCase();
  }
  const hay = `${category} ${m}`;
  if (category === 'light' || /light|lamp|ceiling|strip|bulb|downlight/.test(hay)) return 'light';
  if (category === 'aircondition' || /aircondition|air-?condition|climate|acpartner/.test(hay)) return 'climate';
  if (category === 'camera' || /camera|ipc/.test(hay)) return 'camera';
  if (category === 'curtain' || /curtain/.test(hay)) return 'curtain';
  if (category === 'vacuum' || /vacuum|roborock|rockrobo/.test(hay)) return 'vacuum';
  if (category === 'plug' || /plug|outlet|socket/.test(hay)) return 'plug';
  if (category === 'switch' || /switch|wireless/.test(hay)) return 'switch';
  if (category === 'sensor' || /sensor|magnet|motion|detector/.test(hay)) return 'sensor';
  return 'other';
}

/**
 * 从属性列表派生语义能力快照 供 dashboard 等旧消费方
 *
 * @param properties - 请求参数
 * @returns DeviceProps
 */
export function buildDeviceProps(properties: DeviceProperty[]): DeviceProps {
  const props: DeviceProps = {};
  for (const p of properties) {
    switch (p.kind) {
      case 'power':
        props.power = true;
        break;
      case 'brightness':
        props.brightness = { min: p.appMin ?? p.min ?? 1, max: p.appMax ?? p.max ?? 100 };
        break;
      case 'colorTemp':
        if (p.min != null && p.max != null) props.colorTemp = { min: p.min, max: p.max };
        break;
      case 'mode':
        if (p.values?.length) props.mode = p.values.map((v) => String(v.value));
        break;
      case 'temperature':
        props.temperature = true;
        break;
      case 'humidity':
        props.humidity = true;
        break;
    }
  }
  return props;
}

// ---------------------------------------------------------------------------
// 原始设备 → 应用 Device
// ---------------------------------------------------------------------------

export interface DeviceLocation {
  roomName: string;
  roomId?: string;
  homeId?: string;
  homeName?: string;
}

/**
 * 原始设备 + spec → DeviceInfo 保留 did 等原始字段，补 type
 *
 * 端点：/properties/state/room
 *
 * @param raw - 请求参数
 * @returns DeviceInfo
 */
export function enrichDevice(raw: DeviceInfo, loc: DeviceLocation): DeviceInfo {
  const spec = getSpec(raw.model);
  const properties = spec?.properties ?? [];
  const state: Record<string, number | boolean | string> = {};
  for (const p of properties) state[p.key] = defaultValue(p);
  return {
    ...raw,
    type: inferDeviceType(raw.model, spec?.type ?? raw.spec_type ?? raw.specType),
    properties,
    state,
    room: loc.roomName,
    roomId: loc.roomId,
    homeId: loc.homeId,
    homeName: loc.homeName,
  };
}

export function mapMiotDeviceToDevice(raw: MiotDeviceRaw, loc: DeviceLocation): Device {
  const spec = getSpec(raw.model);
  const properties = spec?.properties ?? [];
  const state: Record<string, number | boolean | string> = {};

  for (const p of properties) {
    state[p.key] = defaultValue(p);
  }

  return {
    id: raw.did,
    name: raw.name,
    model: raw.model,
    type: inferDeviceType(raw.model, spec?.type ?? raw.spec_type ?? raw.specType),
    room: loc.roomName,
    roomId: loc.roomId,
    homeId: loc.homeId,
    homeName: loc.homeName,
    online: !!raw.isOnline,
    localIp: raw.localip ?? raw.ip,
    props: buildDeviceProps(properties),
    properties,
    state,
  };
}

function defaultValue(p: DeviceProperty): number | boolean | string {
  if (p.type === 'bool') return false;
  if (p.type === 'number') return p.appMin ?? p.min ?? 0;
  if (p.values?.length) return p.values[0].value;
  return '';
}

// ---------------------------------------------------------------------------
// 应用状态变更 → MiOT prop/set 参数
// ---------------------------------------------------------------------------

export interface MiotSetParam {
  did: string;
  siid: number;
  piid: number;
  value: unknown;
}

/** 应用值 → 设备原始值（亮度等做了归一化线性映射） */
function toRaw(value: unknown, prop?: DeviceProperty): unknown {
  if (!prop) return value;
  if (prop.type === 'bool') return value === true || value === 1 || value === '1' || value === 'true';
  if (prop.type === 'number') {
    const n = typeof value === 'number' ? value : Number(value);
    if (!Number.isFinite(n)) return value;
    if (prop.appMin != null && prop.appMax != null && prop.min != null && prop.max != null) {
      const ratio = (n - prop.appMin) / (prop.appMax - prop.appMin);
      return Math.round(prop.min + ratio * (prop.max - prop.min));
    }
    return n;
  }
  return value;
}

export function statePatchToMiotParams(
  did: string,
  model: string,
  patch: Record<string, number | boolean | string>,
): MiotSetParam[] {
  const spec = getSpec(model);
  const params: MiotSetParam[] = [];
  for (const [key, value] of Object.entries(patch)) {
    const dot = key.indexOf('.');
    if (dot <= 0) continue; // 非 `${siid}.${piid}` 键，跳过
    const siid = Number(key.slice(0, dot));
    const piid = Number(key.slice(dot + 1));
    if (!Number.isInteger(siid) || !Number.isInteger(piid)) continue;
    const prop = spec?.properties.find((p) => p.siid === siid && p.piid === piid);
    params.push({ did, siid, piid, value: toRaw(value, prop) });
  }
  return params;
}

// ---------------------------------------------------------------------------
// 属性读取（/miotspec/prop/get）
// ---------------------------------------------------------------------------

export interface PropGetQuery {
  did: string;
  siid: number;
  piid: number;
}

export interface PropGetResult {
  did: string;
  siid: number;
  piid: number;
  code: number;
  value?: unknown;
}

/** 只读但需要展示的传感器语义（详情弹窗展示用，不含可读写控件语义） */
const DISPLAY_KINDS = new Set([
  'power',
  'brightness',
  'colorTemp',
  'mode',
  'fanLevel',
  'targetTemp',
  'temperature',
  'humidity',
  'swing',
  'position',
]);

/** 收集需要读取的可读属性查询：
 *  - 所有可读写属性（详情弹窗/卡片控件需要正确的当前值）
 *  - 只读但属于展示语义的传感器（温度/湿度等）
 *  仅预取这些，削减 prop/get 请求量。 */
export function collectPropGetQueries(raws: MiotDeviceRaw[]): PropGetQuery[] {
  const queries: PropGetQuery[] = [];
  for (const raw of raws) {
    const spec = getSpec(raw.model);
    if (!spec) continue;
    for (const p of spec.properties) {
      if (p.readable && (p.writable || DISPLAY_KINDS.has(p.kind))) {
        queries.push({ did: raw.did, siid: p.siid, piid: p.piid });
      }
    }
  }
  return queries;
}

/**
 * 单设备属性查询：与列表预取同一筛选口径，用于控制后只刷新这一台设备的状态
 *
 * @param device - 请求参数
 * @returns PropGetQuery[]
 */
export function collectDevicePropGetQueries(device: Device): PropGetQuery[] {
  const spec = getSpec(device.model);
  if (!spec) return [];
  return spec.properties
    .filter((p) => p.readable && (p.writable || DISPLAY_KINDS.has(p.kind)))
    .map((p) => ({ did: device.id, siid: p.siid, piid: p.piid }));
}

/** 设备原始值 → 应用值 */
function fromRaw(value: unknown, prop?: DeviceProperty): string | number | boolean {
  if (!prop) {
    if (typeof value === 'string' || typeof value === 'number') return value;
    return String(value ?? '');
  }
  if (prop.type === 'bool') return value === true || value === 1 || value === '1' || value === 'true';
  if (prop.type === 'number') {
    const n = typeof value === 'number' ? value : Number(value);
    if (!Number.isFinite(n)) return 0;
    if (prop.appMin != null && prop.appMax != null && prop.min != null && prop.max != null) {
      const ratio = (n - prop.min) / (prop.max - prop.min);
      return Math.round(prop.appMin + ratio * (prop.appMax - prop.appMin));
    }
    return n;
  }
  return typeof value === 'string' ? value : String(value ?? '');
}

/**
 * 将 的结果回填到设备状态 仅接受 code === 0
 *
 * 端点：/miotspec/prop/get
 *
 * @param devices - 请求参数
 * @returns void
 */
export function applyPropGetResults(devices: Device[], results: PropGetResult[]): void {
  for (const item of results) {
    if (item.code !== 0) continue;
    const device = devices.find((d) => d.id === item.did);
    if (!device) continue;
    const prop = device.properties.find((p) => p.siid === item.siid && p.piid === item.piid);
    if (!prop) continue;
    device.state[prop.key] = fromRaw(item.value, prop);
  }
}
