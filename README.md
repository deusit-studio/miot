# @deusmi/miot

米家（小米智能家居）云端客户端 SDK，支持浏览器 / Vue / Tauri 环境。

- **零框架依赖**：不依赖 Vue / React / Pinia，纯 TypeScript。
- **自包含**：无 `@/` 别名、无宿主项目内部依赖。
- **环境可适配**：浏览器走原生 `fetch`，Tauri 通过注入 `fetch` 适配，Vite dev 可走代理。

## 安装

```bash
npm install @deusmi/miot
```

## 快速开始

```ts
import { createMiotClient } from '@deusmi/miot';

const miot = createMiotClient({
  deviceId: 'your-device-fingerprint',
  machineCode: 'cn',   // cn / sg / us / de / ru / i2，默认 cn
  newDomain: true,     // CN 是否用新域名 api.mijia.tech（默认 true）
});

// 登录（成功后 SDK 自管理凭证）
await miot.auth.login('password', { username, password });

// 家庭 / 设备
const homes = await miot.device.getHome();
const devices = await miot.device.getDevices();

// 场景
const scenes = await miot.scene.getScenes();
await miot.scene.runScene(scenes[0].id);

// 通知
const list = await miot.notification.getNotifications();
```

## 配置 `MiotConfig`

| 字段 | 类型 | 默认 | 说明 |
|---|---|---|---|
| `deviceId` | `string` | 必填 | 设备指纹 ID，用于请求 cookie |
| `machineCode` | `string` | `'cn'` | 服务器区域码 |
| `newDomain` | `boolean` | `true` | CN 是否用新域名 `api.mijia.tech` |
| `tauriFetch` | `typeof fetch` | 无 | Tauri 环境注入 `@tauri-apps/plugin-http` 的 `fetch` |
| `useViteProxy` | `boolean` | `false` | 浏览器 dev 是否走 Vite 代理（`/xiaomi-*` 前缀重写） |

## 两级子 API

### `auth`

| 方法 | 说明 |
|---|---|
| `login(mode, payload, signal?)` | 登录，`mode` 为 `'qr'` 或 `'password'` |
| `getProfile()` | 获取用户资料 |
| `logout()` | 登出并清空凭证 |
| `refreshServiceToken(sid?)` | 用 passToken 静默换新 sid 的 serviceToken |
| `hasCredential()` | 是否有有效凭证 |

### `device`

| 方法 | 说明 |
|---|---|
| `getHome()` | 家庭 / 房间结构 |
| `getDevices()` | 设备列表（含状态） |
| `setDeviceState(id, patch, model?)` | 设置设备属性 |
| `refreshDeviceState(device)` | 刷新单台设备状态 |
| `sync()` | 全量同步 |

### `home`

| 方法 | 说明 |
|---|---|
| `renameDevice({ did, name })` | 重命名设备（`/home/rename_device`） |
| `reportIps({ ipcost, net?, Trigger?, sign? })` | IP 探测上报（`/home/reportips`，纯上报无响应） |

### `scene`

| 方法 | 说明 |
|---|---|
| `getScenes()` | 场景列表 |
| `runScene(id)` | 执行场景 |
| `addScene(s)` / `updateScene(s)` / `deleteScene(id)` | 场景增删改 |

### `notification`

| 方法 | 说明 |
|---|---|
| `getNotifications()` | 通知列表 |
| `setNotificationRead(id)` | 标记已读 |
| `markAllNotificationsRead()` | 全部已读 |

## 派生信息

客户端上可直接读取：

```ts
miot.serverUrl;   // https://api.mijia.tech/app
miot.sid;         // mijia / xiaomiio
miot.accountUrl;  // https://account.xiaomi.com
miot.ua;          // User-Agent
miot.sdkVersion;  // '3.9'
miot.isLoggedIn;  // boolean
miot.userId;      // string
```

## 状态管理

客户端自己持有并管理状态：

```ts
miot.credential;    // 当前凭证（MiCredential）
miot.machineCode;   // 当前区域码
miot.newDomain;     // 当前域名开关

miot.setCredential(credential);          // 注入凭证（登录恢复 / 切账号）
await miot.setNewDomain(false);          // 切新旧域名（sid 变时自动换 token）
await miot.switchRegion('us');           // 切区域（sid 变时自动换 token）
```

宿主应用（如 Pinia store）只需在登录 / 登出 / 切区 / 切域名后，把 `miot.credential` 镜像回自己的持久化状态即可。

## 环境适配

```ts
import { fetch as tauriFetch } from '@tauri-apps/plugin-http';

// 纯浏览器（不装 Tauri）
createMiotClient({ deviceId });

// Vue + Vite 浏览器 dev（走代理）
createMiotClient({ deviceId, useViteProxy: true });

// Tauri
createMiotClient({ deviceId, tauriFetch, useViteProxy: import.meta.env.DEV });
```

## 登录 UI 钩子（可选）

SDK 也导出扫码登录 / OTP / 验证码所需的钩子，供 UI 层接入：

```ts
import {
  getQrLoginInfo,
  setOtpHandler,
  setCaptchaHandler,
  QrLoginExpiredError,
} from '@deusmi/miot';
```

## 类型

所有公共类型从包根导出：`MiCredential`、`AuthSession`、`UserProfile`、`Device`、`Home`、`Scene`、`NotificationItem`、`ExchangedCredential` 等。

## 构建 / 发布

```bash
npm run build   # tsup 产出 dist/（ESM + CJS + .d.ts）
npm publish
```


## **免责声明**
>
> 1. **适用范围** 本项目为开源非营利项目，仅供学术研究或个人测试用途。严禁用于商业服务、网络攻击、数据窃取、系统破坏等违反《网络安全法》及使用者所在地司法管辖区的法律规定的场景。
> 2. **非官方声明** 本项目由第三方开发者独立开发，与小米集团及其关联方（下称"权利方"）无任何隶属/合作关系，亦未获其官方授权/认可或技术支持。项目中涉及的商标、固件、云服务的所有权利归属小米集团。若权利方主张权益，使用者应立即主动停止使用并删除本项目。
>
> 继续下载或运行本项目，即表示您已完整阅读并同意[用户协议](./agreement.md)，否则请立即终止使用并彻底删除本项目。


## License

见仓库根目录。
