/**
 * 派生通知 —— 基于设备状态变更检测。
 *
 * Mi Home API 不直接提供第三方客户端通知端点。
 * 通过逐次对比设备列表快照，检测在线/离线变化和显著状态变化，
 * 生成本应用内生命周期通知。
 *
 * 通知仅在当前会话中存储（内存），不跨重启持久化。
 */

import type { Device, NotificationItem } from '../types';

// ---------------------------------------------------------------------------
// 通知生成器
// ---------------------------------------------------------------------------

interface DeviceSnapshot {
  online: boolean;
  state: Record<string, number | boolean | string>;
}

class NotificationManager {
  private previousStates = new Map<string, DeviceSnapshot>();
  private notifications: NotificationItem[] = [];
  private idCounter = 0;

  /**
   * 对比当前设备列表与前次快照，生成通知。
   */
  sync(currentDevices: Device[]): NotificationItem[] {
    const newNotes: NotificationItem[] = [];

    for (const device of currentDevices) {
      const prev = this.previousStates.get(device.id);

      if (prev && prev.online !== device.online) {
        newNotes.push(this.make(
          device.online ? '设备上线' : '设备离线提醒',
          device.online
            ? `${device.name} 已恢复在线`
            : `${device.name} 已离线`,
          device.online ? 'info' : 'warn',
        ));
      }

      this.previousStates.set(device.id, {
        online: device.online,
        state: { ...device.state },
      });
    }

    this.notifications = [...newNotes, ...this.notifications];
    return this.notifications;
  }

  /**
   * 返回所有已累积的通知。
   */
  getAll(): NotificationItem[] {
    return this.notifications;
  }

  /**
   * 标记单个通知为已读。
   */
  markRead(id: string): void {
    const n = this.notifications.find((x) => x.id === id);
    if (n) n.read = true;
  }

  /**
   * 全部标记为已读。
   */
  markAllRead(): void {
    this.notifications.forEach((n) => (n.read = true));
  }

  // ---- 私有 ----

  private make(
    title: string,
    content: string,
    level: NotificationItem['level'],
  ): NotificationItem {
    return {
      id: `n_real_${++this.idCounter}`,
      title,
      content,
      time: new Date().toISOString(),
      read: false,
      level,
    };
  }
}

/** 全局实例 —— 保持整个应用生命周期中的前次状态跟踪。 */
const notificationManager = new NotificationManager();

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

// ---------------------------------------------------------------------------
// 通知 API（对 NotificationManager 的薄封装）
// ---------------------------------------------------------------------------

/**
 * 返回所有已累积的通知
 *
 * @returns NotificationItem[]
 */
export async function getNotifications(): Promise<NotificationItem[]> {
    return notificationManager.getAll();
}

/**
 * 标记单个通知为已读
 *
 * @param id - 请求参数
 * @returns void
 */
export async function setNotificationRead(id: string): Promise<void> {
    await delay(20);
    notificationManager.markRead(id);
}

/**
 * 全部标记为已读
 *
 * @returns void
 */
export async function markAllNotificationsRead(): Promise<void> {
    await delay(20);
    notificationManager.markAllRead();
}