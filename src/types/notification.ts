export interface NotificationItem {
  id: string;
  title: string;
  content: string;
  time: string; // ISO 时间
  read: boolean;
  level: 'info' | 'warn' | 'error';
}
