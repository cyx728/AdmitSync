# Flyn 账号 API 交接

账号功能是可选模块。首页、课程、地图、时间线等静态内容保持独立可用。标记、倒计时、语言和时段偏好仍保存在当前浏览器，账号接口不会上传或同步这些数据。

## 页面如何判断环境

[auth-client.js](scripts/auth-client.js) 负责探测、请求和导航栏状态。[account.js](scripts/account.js) 管理账号表单与中英文文案，[account.css](css/account.css) 复用站点三套时段主题。[账号页](pages/verification.html) 支持 `#login`、`#register` 和 `#reset`，已登录时显示账号资料和退出按钮。

| 打开方式 | API 根路径 | 行为 |
| --- | --- | --- |
| 双击前端 start 脚本，在本地 HTTP 打开 | 当前本地主机的 8787 端口下的 `/api/v1/` | 使用相同的 127.0.0.1 或 localhost 主机名，支持不同预览端口 |
| 从本地后端直接打开前端 | `/api/v1/` | 默认端口 8787。自定义端口的内置预览会在返回的 HTML 标注同源 API |
| 未来的生产 HTTPS 站点 | 同源 `/api/v1/` | 站点代理该路径，保留 Host。仅接受 production。当前未指定任何生产 IP 或域名 |
| GitHub Pages、file 协议、其他非本地 HTTP | 不发请求 | 隐藏账号入口和账号搜索结果，保留静态浏览 |

页面首先调用 `GET health`，要求 `service` 为 flyn、`version` 为数字 1，且环境为 test 或 production。随后请求 `GET me`。两者通过后才显示账号功能。单次探测请求超时为 3 秒。网络错误或响应不符合约定时，表单会隐藏，直接访问账号页也只显示返回首页的提示。测试环境显示标记并提示从后端控制台取码。

在控制台可用 `document.documentElement.dataset.backend` 查看 pending、offline、test 或 production。页面可见时，已连接每 30 秒复查，本地离线每 8 秒重试，HTTPS 离线每 60 秒重试。恢复网络、切回标签页也会触发检查。

## 浏览器调用

在常规脚本中使用全站已加载的 `flynAuth`。新页面应先加载 main.js，再加载 auth-client.js，最后加载依赖它的页面脚本。请勿把账号、验证码、密码或令牌写入 URL、埋点或 localStorage。

```js
function updateAccountEntry() {
  entry.hidden = !flynAuth.available();
  entry.textContent = flynAuth.user?.username ?? admitSync.translate("login");
}
window.addEventListener("flyn:auth", updateAccountEntry);
updateAccountEntry();
```

`flynAuth.environment` 为当前模式，`flynAuth.user` 为账号资料或 null。可调用 `await flynAuth.probe()` 立即刷新。`flynAuth.submit(action, body)` 处理以下 POST 请求，action 取 auth/ 之后的部分。失败时读取 `error.message` 和可选的 `error.retryAfter`。

所有端点相对于 `/api/v1/`。使用 JSON，POST 请求须带 `Content-Type: application/json`。浏览器请求须使用 `credentials: "include"`，让浏览器处理 HttpOnly 会话 Cookie。生产写请求需同源 HTTPS Origin。生产会话 Cookie 带 Secure 标志。测试和生产分别使用独立的会话 Cookie 和数据库。

| 方法和路径 | 请求体 | 成功响应 |
| --- | --- | --- |
| GET health | 无 | 200，`{"service":"flyn","version":1,"environment":"test"}` |
| GET me | 无 | 200，`{"user":null}` 或 `{"user":{…}}` |
| POST auth/code | channel、value、purpose | 200，`{"expiresIn":300,"retryAfter":60}` |
| POST auth/register | primary、username、password、confirmPassword，可选 secondary、avatar | 201，设置会话并返回 user |
| POST auth/login | method 与下文对应字段 | 200，设置会话并返回 user |
| POST auth/reset-password | channel、value、code、password、confirmPassword | 200，`{"ok":true}`。原会话失效，需重新登录 |
| POST auth/logout | `{}` | 200，`{"ok":true}`，清除当前会话 |

### 获取验证码和注册

```js
const email = { channel: "email", value: "user@example.com" };
const phone = { channel: "phone", value: "+8613800138000" };
await flynAuth.submit("code", { ...email, purpose: "register" });
// 仅在绑定第二凭证时申请第二个验证码。
await flynAuth.submit("code", { ...phone, purpose: "register" });
await flynAuth.submit("register", {
  username: "FlynUser",
  password,
  confirmPassword,
  primary: { ...email, code: emailCode },
  secondary: { ...phone, code: phoneCode },
});
```

- primary 可选 email 或 phone。只注册一种联系方式时省略 secondary。提供第二种时必须与第一种渠道不同，且两者都用 register 验证码。邮箱转为小写，手机号保存为国际格式。中国大陆可省略 +86，其他地区请加国家区号。
- 验证码为六位字符串，按联系方式与用途隔离，5 分钟有效。申请新码替代旧码，单码可尝试 5 次，成功后失效。注册只向未绑定的联系方式发码，登录和重置只向已绑定的联系方式发码。接口的统一成功响应不保证已实际投递，响应体始终不含验证码。
- 用户名为 2–32 个字符，支持 Unicode 文字、数字、点、下划线、短横线，至少一个文字字符。使用 NFKC 规范化，按小写比较唯一性。密码最长 128 个 UTF-16 单元，去除首尾空白后至少 8 位，原文必须与确认值相同。
- avatar 为可选的 JPEG、PNG、WebP 静态图 Data URL。原文件不超过 2 MiB 和 1600 万像素，服务端居中裁剪为 256 × 256 的 WebP。省略时按用户 ID 生成对称像素头像。注册 JSON 上限 2,810,000 字节，其余写请求上限 8192 字节。

### 登录、找回密码与退出

```js
// identifier 接受用户名、邮箱或手机号。
await flynAuth.submit("login", { method: "password", identifier, password });

// 验证码登录也可将 phone 换为 email。
await flynAuth.submit("code", { ...phone, purpose: "login" });
await flynAuth.submit("login", { method: "code", ...phone, code: loginCode });

// 使用已验证的任一联系方式重置。
await flynAuth.submit("code", { ...email, purpose: "reset" });
await flynAuth.submit("reset-password", {
  ...email, code: resetCode, password: newPassword, confirmPassword: newPasswordAgain,
});
await flynAuth.submit("logout", {});
```

会话有效期为 7 天。注册、登录和查询会话返回相同的 user 结构，含 id、username、email、phone、primaryChannel、createdAt 和 avatar。未填写的联系方式为 null。createdAt 为 UTC ISO 时间。avatar 可赋给 img.src，用户名和联系方式通过 textContent 展示。重置成功后，两个渠道的未用验证码和该账号在所有设备上的会话都会失效。

## 错误和重试

错误响应形如 `{"error":"invalid_code"}`。限流响应还包含秒数 retryAfter 及 Retry-After 响应头。

| HTTP | 代表性错误码 | 页面处理 |
| --- | --- | --- |
| 400 | invalid_email、invalid_phone、invalid_channel、invalid_username、invalid_password、password_mismatch、invalid_avatar、invalid_code | 核对相应字段，过期或用完尝试次数后重新取码 |
| 401 | invalid_login | 提示账号或密码有误 |
| 403 | origin_denied | 检查访问来源、本地主机或 HTTPS 反向代理 |
| 409 | account_conflict | 更换已使用的用户名或联系方式 |
| 413 / 415 | too_large、json_required | 缩小图片或改用 JSON |
| 429 | rate_limited | 等待 retryAfter 秒，避免自动重复提交 |
| 503 | delivery_failed | 投递网关暂不可用，稍后重试 |

同一联系方式每个用途间隔 60 秒，所有用途合计 24 小时最多申请 20 次。同一 IP 每 10 分钟最多申请 40 次验证码，每 5 分钟最多 100 次写请求。同一登录标识每 5 分钟最多尝试 15 次密码登录。
