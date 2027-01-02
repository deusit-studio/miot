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
 * {"did":846281325, "siid":1, "piid":2}
 */

import { get, miotPost } from '../request';
import type { PropItem, PropResult, EventItem,         Device, DeviceProperty, DeviceProps, DeviceInfo, MiotResult } from '../types';

/**
 * 批量读取属性值
 *
 * 端点：`/miotspec/prop/get`
 * result 数组与请求 params 一一对应，每项 { did, miid, siid, piid, code, value, updateTime }
 * 批量读，每批 ≤90 项（App 侧 DeviceCardApi 常量，semi-plugins 实测 100 项亦可）
 *
 * @param {object} params - 业务参数
 * - {array} params.params - 属性查询项数组，每项 { did, siid, piid }；多 SPEC 实例设备（同 model 多个 urn）每项还需带 miid
 * - {number} [params.datasource] - 数据源
 * @param {object} [options] - 控制选项
 * - {boolean} [options.cache=true] - 是否启用缓存（默认 true）
 * @returns `Promise<MiotResult<PropResult[]>>`
 */
export async function propGet(params: { params: PropItem[]; datasource?: number }, options: { cache?: boolean } & Record<string, unknown> = {}): Promise<MiotResult<PropResult[]>> {
    return await miotPost<PropResult[]>('/miotspec/prop/get', params, { cache: true, ...options });
}

/**
 * 批量设置属性值
 *
 * 端点：`/miotspec/prop/set`
 * result 数组与请求 params 一一对应，结构与 prop/get 相同（value 回显写入值）
 *
 * @param {object} params - 业务参数
 * - {array} params.params - 属性写入项数组，每项 { did, siid, piid, value }；多 SPEC 实例设备每项还需带 miid
 * @returns `Promise<MiotResult<PropResult[]>>`
 */
export async function propSet(params: { params: PropItem[] }): Promise<MiotResult<PropResult[]>> {
    return await miotPost<PropResult[]>('/miotspec/prop/set', params);
}

/**
 * 设备动作，调用 SPEC 定义的方法
 *
 * 端点：`/miotspec/action`（/v2/miotspec/action 变体同义）
 * 注意 action 的 data 是**对象**（非数组）：{ did, miid?, siid, aiid, in }
 * result 为单对象 { code, value }，code!=0 表示动作被设备拒绝
 *
 * @param {object} params - 业务参数
 * - {string} params.did - 设备 DID
 * - {number} [params.miid] - spec 实例 id（多 SPEC 实例设备必带）
 * - {number} params.siid - 服务 ID
 * - {number} params.aiid - 方法 ID
 * - {array} params.in - 动作入参数组
 * @returns `Promise<MiotResult<ActionResult>>`
 */
export async function action(params: { did: string; miid?: number; siid: number; aiid: number; in: unknown[] }): Promise<MiotResult<PropResult>> {
    return await miotPost<PropResult>('/miotspec/action', params);
}

/**
 * 批量读取事件
 *
 * 端点：`/v2/miotspec/event/get`
 * result 数组与请求 params 一一对应，每项用 eiid（事件 id）替换 piid
 *
 * @param {object} params - 业务参数
 * - {array} params.params - 事件查询项数组，每项 { did, siid, eiid }；多 spec 实例设备每项还需带 miid
 * @param {object} [options] - 控制选项
 * - {boolean} [options.cache=true] - 是否启用缓存（默认 true）
 * @returns `Promise<MiotResult<PropResult[]>>`
 */
export async function eventGet(params: { params: EventItem[] }, options: { cache?: boolean } & Record<string, unknown> = {}): Promise<MiotResult<PropResult[]>> {
    return await miotPost<PropResult[]>('/v2/miotspec/event/get', params, { cache: true, ...options });
}

/**
 * 所有设备类型
 *
 * 端点：`https://miot-spec.org/miot-spec-v2/spec/devices`
 * 读取所有的 DeviceType，官方文档 https://iot.mi.com/v2/new/doc/resources-and-services/design/feature-define/feature-define#读取%20Type%20列表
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
 * 单个设备类型
 *
 * 端点：`https://miot-spec.org/miot-spec-v2/spec/device`
 * DeviceType 的具体定义，官方文档 https://iot.mi.com/v2/new/doc/resources-and-services/design/feature-define/feature-define#读取具体%20Type%20定义
 * 示例：http://miot-spec.org/miot-spec-v2/spec/device?type=urn:miot-spec-v2:device:light:0000A001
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
 * 所有服务类型
 *
 * 端点：`https://miot-spec.org/miot-spec-v2/spec/services`
 * 读取所有的 ServiceType，官方文档 https://iot.mi.com/v2/new/doc/resources-and-services/design/feature-define/feature-define#读取%20Type%20列表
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
 * 单个服务类型
 *
 * 端点：`https://miot-spec.org/miot-spec-v2/spec/service`
 * ServiceType 的具体定义，官方文档 https://iot.mi.com/v2/new/doc/resources-and-services/design/feature-define/feature-define#读取具体%20Type%20定义
 * 示例：http://miot-spec.org/miot-spec-v2/spec/service?type=urn:miot-spec-v2:service:fan:00007808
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
 * 所有属性类型
 *
 * 端点：`https://miot-spec.org/miot-spec-v2/spec/properties`
 * 读取所有的 PropertyType，官方文档 https://iot.mi.com/v2/new/doc/resources-and-services/design/feature-define/feature-define#读取%20Type%20列表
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
 * 单个属性类型
 *
 * 端点：`https://miot-spec.org/miot-spec-v2/spec/property`
 * PropertyType 的具体定义，官方文档 https://iot.mi.com/v2/new/doc/resources-and-services/design/feature-define/feature-define#读取具体%20Type%20定义
 * 示例：http://miot-spec.org/miot-spec-v2/spec/property?type=urn:miot-spec-v2:property:on:00000006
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
 * 所有方法类型
 *
 * 端点：`https://miot-spec.org/miot-spec-v2/spec/actions`
 * 读取所有的 ActionType，官方文档 https://iot.mi.com/v2/new/doc/resources-and-services/design/feature-define/feature-define#读取%20Type%20列表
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
 * 单个方法类型
 * ActionType 的具体定义，官方文档 https://iot.mi.com/v2/new/doc/resources-and-services/design/feature-define/feature-define#读取具体%20Type%20定义
 * 示例：http://miot-spec.org/miot-spec-v2/spec/action?type=urn:miot-spec-v2:action:play:0000280B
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
 * 所有事件类型
 *
 * 端点：`https://miot-spec.org/miot-spec-v2/spec/events`
 * 读取所有的 EventType，官方文档 https://iot.mi.com/v2/new/doc/resources-and-services/design/feature-define/feature-define#读取%20Type%20列表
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
 * 示例：http://miot-spec.org/miot-spec-v2/instance?type=urn:miot-spec-v2:device:light:0000A001:philips-bulb:1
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