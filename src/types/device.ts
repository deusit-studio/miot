


import type { DeviceType } from './home';

/** 应用层设备（由原始设备 DeviceInfo 映射而来） */
export interface Device {
  id: string;
  name: string;
  model: string;
  type: DeviceType;
  room: string;
  roomId?: string;
  homeId?: string;
  homeName?: string;
  localIp?: string;
  online: boolean;
  props: DeviceProps;
  properties: DeviceProperty[];
  state: Record<string, number | boolean | string>;
}

/** 设备能力描述，驱动详情弹窗的动态表单（由 MiOT spec 动态派生） */
export interface DeviceProps {
  power?: boolean; // 开关
  brightness?: { min: number; max: number }; // 亮度
  colorTemp?: { min: number; max: number }; // 色温
  mode?: string[]; // 模式列表
  humidity?: boolean;
  temperature?: boolean;
}

/** MiOT 属性格式 → 应用控件类型 */
export type DevicePropertyType = 'bool' | 'number' | 'string';

export interface PropertyEnumValue {
  value: number | string;
  label: string;
  /** 中文标签（来自 multiLanguage zh_cn，缺失时回退英文 label） */
  zhLabel?: string;
}

/**
 * 单个 MiOT 属性（service.property）对应的应用控件描述。
 * 由 miot-spec.org 的 instance JSON 动态解析生成，覆盖所有小米设备的可读写属性。
 */
export interface DeviceProperty {
  /** 稳定 key：`${siid}.${piid}`，同时是 state 的键 */
  key: string;
  siid: number;
  piid: number;
  /** 归一化语义：power/brightness/colorTemp/mode/fanLevel/targetTemp/temperature/humidity/swing/position，其余为 'prop' */
  kind: string;
  /** 人类可读名称（spec description，UI 层优先按 kind 走 i18n） */
  name: string;
  /** 中文名称（来自 miot-spec.org multiLanguage zh_cn，缺失时回退英文） */
  zhName?: string;
  type: DevicePropertyType;
  writable: boolean;
  readable: boolean;
  unit?: string;
  /** number 属性的原始值范围（来自 value-range） */
  min?: number;
  max?: number;
  step?: number;
  /** enum 属性可选值（来自 value-list） */
  values?: PropertyEnumValue[];
  /** 亮度等做了归一化的属性，展示给用户的应用层范围（如 1–100%） */
  appMin?: number;
  appMax?: number;
  appStep?: number;
}
