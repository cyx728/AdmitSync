# Flyn 账号与申请同步 API 交接

账号功能是可选模块。访客仍可在浏览器本地标记项目、固定倒计时和保存偏好。登录后，连接同一后端的设备可共享账号资料和申请数据。前端使用当前站点的地址，无需写入生产 IP 或域名。

## 页面如何判断环境

[auth-client.js](scripts/auth-client.js) 负责探测、请求和导航栏状态。[账号页](pages/verification.html) 支持 `#login`、`#register` 和 `#reset`。登录后点击头像打开[我的申请](pages/flags.html)，由 [applications.js](scripts/applications.js) 展示封面、头像、自述、存储统计、固定时间线、标记对比和账号设置。访客访问同一页面时保留原来的标记对比功能。

| 打开方式 | API 根路径 | 行为 |
| --- | --- | --- |
| 双击前端 start 脚本，在本地 HTTP 打开 | 当前本地主机的 8787 端口下的 `/api/v1/` | 使用相同的 127.0.0.1 或 localhost 主机名，支持不同预览端口 |
| 从本地后端直接打开前端 | `/api/v1/` | 默认端口 8787。自定义端口的内置预览会在返回的 HTML 标注同源 API |
| 生产 HTTPS 站点 | 同源 `/api/v1/` | 站点代理该路径，保留 Host。仅接受 production |
| GitHub Pages、file 协议、其他非本地 HTTP | 不发请求 | 隐藏账号入口和账号搜索结果，保留静态浏览 |

HTTPS 站点在导航栏就绪后即显示登录入口和账号搜索结果。GitHub Pages 仍隐藏入口，本地预览在后端可用后显示入口。入口可见性由 `flynAuth.showEntry()` 判断，实际连接状态由 `flynAuth.available()` 判断。

页面先请求 `GET health`，要求 `service` 为 flyn、`version` 为数字 1，并核对运行环境。随后请求 `GET me`。两次检查各有 15 秒的超时时间，均通过后才显示登录、注册或重置密码表单。网络中断时，HTTPS 账号页可点击「重新连接」，不需要刷新整个页面。

从 health.features 读取渠道能力。phoneRegistration 默认为 false，注册页仅显示邮箱。phoneOtp 控制已注册用户的手机验证码登录、找回和绑定。emailDelivery 为 console、outlook、graph 或 gateway，只有 console 邮件验证码在本机控制台显示。测试环境启用 outlook 或 graph 后也会真实发信。通过 `flynAuth.consoleCode(channel)` 选择取码提示。Graph 只由后端调用，前端不接触发件账号和授权凭据。请求成功仅表示受理，邮件可能延迟到达。

在控制台可用 `document.documentElement.dataset.backend` 查看 pending、offline、test 或 production。页面可见时，已连接每 30 秒复查，本地离线每 8 秒重试。HTTPS 首次失败后 2 秒自动重试，后续间隔依次为 4、8、16 秒，最长 30 秒。恢复网络、切回标签页也会触发检查。

## 浏览器调用

在常规脚本中使用全站已加载的 `flynAuth`。新页面用 defer 依次加载 sync-model.js、sync.js、main.js、auth-client.js 和页面脚本。请勿把用户名、联系方式、验证码、密码或令牌写入 URL、埋点或 localStorage。

```js
function updateAccountEntry() {
  entry.hidden = !flynAuth.showEntry();
  entry.textContent = flynAuth.user?.username ?? admitSync.translate("login");
}
window.addEventListener("flyn:auth", updateAccountEntry);
updateAccountEntry();
```

`flynAuth.environment` 为当前模式，`flynAuth.user` 为账号资料或 null。可调用 `await flynAuth.probe()` 立即刷新。`flynAuth.submit(action, body)` 处理以下 POST 请求，action 取 auth/ 之后的部分。失败时读取 `error.message` 和可选的 `error.retryAfter`。

所有端点相对于 `/api/v1/`。使用 JSON，POST 请求须带 `Content-Type: application/json`。浏览器请求须使用 `credentials: "include"`，让浏览器处理 HttpOnly 会话 Cookie。生产写请求需同源 HTTPS Origin。生产会话 Cookie 带 Secure 标志。测试和生产分别使用独立的会话 Cookie 和数据库。

| 方法和路径 | 请求体 | 成功响应 |
| --- | --- | --- |
| GET health | 无 | 200，`{"service":"flyn","version":1,"environment":"test","features":{"phoneRegistration":false,"phoneOtp":true,"emailDelivery":"console","syncEvents":true}}` |
| GET me | 可选查询参数 profileRevision | 200，`{"user":null}` 或 `{"user":{…}}`，版本相同时可只返回 userId 和 invitations |
| GET friends | 无 | 当前账号的好友、收到及发出的请求 |
| POST friends | userId、action 和对应参数 | 关系、可见范围或指定好友的分享内容 |
| GET me/cover | 无 | 200，当前账号的 WebP 封面，无自定义封面返回 404 |
| POST auth/profile | userId、profileRevision 以及修改的字段 | 200，返回更新后的 user |
| GET sync | 可选查询参数 since 和 profileRevision | 200，独立比较申请和资料版本，按需返回更新 |
| GET sync/events | 登录后用 EventSource 订阅 | 200，text/event-stream，仅推送变更通知 |
| POST sync | userId、revision、data | 200，返回写入后的版本与快照 |
| POST auth/code | channel、value、purpose | 200，通常为 `{"expiresIn":300,"retryAfter":60}`。第 5 封后 retryAfter 可能更长 |
| POST auth/register | primary、username、password、confirmPassword，可选 avatar | 201，设置会话并返回 user |
| POST auth/login | method 与下文对应字段 | 200，设置会话并返回 user |
| POST auth/reset-password | channel、value、code、password、confirmPassword | 200，`{"ok":true}`。原会话失效，需重新登录 |
| POST auth/logout | `{}` | 200，`{"ok":true}`，清除当前会话 |

### 获取验证码和注册

```js
const email = { channel: "email", value: "user@example.com" };
await flynAuth.submit("code", { ...email, purpose: "register" });
await flynAuth.submit("register", {
  username: "FlynUser",
  password,
  confirmPassword,
  primary: { ...email, code: emailCode },
});
```

- 当前仅允许 email 作为 primary，省略 secondary。注册时请求手机验证码，或在任一联系方式中提交手机号，都会返回 400。将来后端明确开启 phoneRegistration 且支持 phoneOtp 后，才能重新使用原来的双渠道注册。旧账号仍可以用绑定过的手机号和密码登录。
- 验证码为六位字符串，按联系方式与用途隔离，5 分钟有效。申请新码替代旧码，单码可尝试 5 次，成功后失效。注册只向未绑定的联系方式发码，登录和重置只向已绑定的联系方式发码。接口的统一成功响应不保证已实际投递，响应体始终不含验证码。
- 一个邮箱只能关联一个账号。服务端去除首尾空白，按小写地址比较。注册或换绑已占用的邮箱不会发送验证码，页面不会根据发信响应透露账号是否存在。
- 用户名为 2–32 个字符，支持 Unicode 文字、数字、点、下划线、短横线，至少一个文字字符。使用 NFKC 规范化，按小写比较唯一性。密码最长 128 个 UTF-16 单元，去除首尾空白后至少 8 位，原文必须与确认值相同。
- avatar 为可选的 JPEG、PNG、WebP 静态图 Data URL。原文件不超过 2 MiB 和 1600 万像素，服务端居中裁剪为 256 × 256 的 WebP。省略时按用户 ID 生成对称像素头像。注册 JSON 上限 2,810,000 字节，资料修改上限 9,800,000 字节，同步上限 1 MiB，其余写请求上限 8192 字节。

### 登录、找回密码与退出

```js
// identifier 接受用户名、邮箱或手机号。
await flynAuth.submit("login", { method: "password", identifier, password });

await flynAuth.submit("code", { ...email, purpose: "login" });
await flynAuth.submit("login", { method: "code", ...email, code: loginCode });

// 使用已验证的任一联系方式重置。
await flynAuth.submit("code", { ...email, purpose: "reset" });
await flynAuth.submit("reset-password", {
  ...email, code: resetCode, password: newPassword, confirmPassword: newPasswordAgain,
});
await flynAuth.submit("logout", {});
```

会话有效期为 7 天。注册、登录和查询会话返回相同的 user 结构，含 id、username、email、phone、primaryChannel、createdAt 和 avatar。未填写的联系方式为 null。createdAt 为 UTC ISO 时间。avatar 可赋给 img.src，用户名和联系方式通过 textContent 展示。重置成功后，两个渠道的未用验证码和该账号在所有设备上的会话都会失效。

### 编辑账号

user 还包含自述 `bio`、封面版本 `coverVersion` 和独立的资料版本 `profileRevision`。无自述时返回空字符串，无自定义封面时版本为 null。用 `flynAuth.coverUrl` 读取带版本参数的图片，值为 null 时显示本站默认封面。封面接口只允许登录用户读取自己的图片。

资料弹窗只传修改过的字段。个人介绍最多 150 字，用 Intl.Segmenter 按字素簇计数。组合表情按一个字计算。封面格式和像素上限与头像相同，原图最多 5 MiB，保存为 1600 × 540 的 WebP。传 `avatar: null` 或 `cover: null` 恢复默认图。

```js
// 每个例子代表一次独立操作。打开弹窗时记录版本，提交时沿用该值。
const { id: userId, profileRevision } = flynAuth.user;
await flynAuth.submit("profile", { userId, profileRevision, username, bio, avatar, cover });

// 新增或更换联系方式时，验证码发给新的邮箱或手机，且只适用于当前账号。
const phone = { channel: "phone", value: "+8613800138000" };
await flynAuth.submit("code", { ...phone, purpose: "bind" });
await flynAuth.submit("profile", { userId, profileRevision, contact: { ...phone, code }, currentPassword });
await flynAuth.submit("profile", { userId, profileRevision, primaryChannel: "phone", currentPassword });
await flynAuth.submit("profile", { userId, profileRevision, password: nextPassword, confirmPassword, currentPassword });
```

更改联系方式、切换主要联系方式和修改密码均要求当前密码。绑定时也可同时提交 primaryChannel。主要联系方式须已绑定。上述敏感修改会注销其他设备的会话，并作废相关的未使用验证码。

### 管理员入口

`user.role` 为 `user` 或 `admin`，注册和编辑接口不接受客户端授予权限。个人主页只在 `flynAuth.adminUrl` 有效时展示「网站管理」。管理台及其脚本由后端在 `/api/v1/admin/` 输出，访问时重新校验会话与管理员身份。不要将管理员界面、账号数据、发件凭证或登录密码写进静态页面。

管理台仅向同源 API 请求数据，以下路径相对 `/api/v1/admin/`。未登录的接口请求返回 401，权限不足返回 403。查询条件通过 POST JSON 传递，避免在 URL 中记录联系方式。

| 方法与路径 | 参数与结果 |
| --- | --- |
| GET overview | 本环境的用户、同步、运行资源、数据库、接口请求和发信情况 |
| POST users | 可选 query、filter 和 page。filter 取 all、active、disabled 或 admin，每页 20 条 |
| POST detail | userId，返回联系方式、个人资料和存储计数，记录查看操作 |
| POST manage | action、管理员当前 password。针对普通用户的 disable、enable、revoke 另传 userId。open_registration、close_registration 控制本环境的新账号注册 |
| GET history | 最近 100 条管理记录 |
| POST check-mail / check-site | 传空对象。分别检查个人 Graph 发件账号授权、服务器到固定公开站点的可达性 |
| GET / POST speed | 下载 1 MiB 或提交最多 256 KiB 的 application/octet-stream 进行测速 |
| GET logs | 管理员实时日志 SSE。首帧为最多 200 条事件组成的数组，后续每帧一条。收到 revoked 事件立即关闭连接并退出管理台 |
| POST versions | 可传 force。返回 frontend、backend 的当前 Git 提交、修订序号、最新提交、比对状态和检查时间 |
| POST backup | 仅永久管理员可用。再次提交 password，返回当前环境的 .sqlite.gz 附件。包含密码哈希和用户信息，不含会话、验证码和临时限流记录 |
| POST role-code | 提交 action、userId、password，服务器检查管理员密码并向永久管理员邮箱发送专用验证码 |
| POST role | 提交同一个 action、userId、password 及 6 位字符串 code。权限改变后目标用户所有会话失效 |

暂停注册时，注册验证码及注册提交返回 `403 registration_closed`，现有用户仍可正常登录。管理接口不提供账号删除操作。

`user.permanentAdmin` 标识永久管理员。该账号保留 `role=admin`，无法被停用、降级或换绑邮箱。管理员可以对正常启用的普通账号执行 `grant_admin`，仅永久管理员可以执行 `remove_admin`。验证码仅对当前操作者、会话、目标账号、环境及指定操作生效，5 分钟有效，最多试错 5 次。验证码只由管理接口签发，不能用登录或重置验证码代替。

导航头像悬浮卡读取当前用户与 `flynModel.counts(flynSync.data)`，不额外请求完整用户列表。用户退出时先尝试同步待保存的更改，再提交 logout。

### 多设备更新

生产设备使用同一 HTTPS 站点和同一后端。服务端使用已授权的 Outlook.com 邮箱通过 Microsoft Graph 发信，浏览器只调用 `auth/code`。请勿在前端配置发件凭证。各设备独立登录，不复制 Cookie。测试和生产账号相互隔离。

资料版本从 0 开始，每次修改递增。旧客户端仍可省略版本，新代码应始终传入打开弹窗时的版本。如果另一台设备已更新，服务端返回 `409 profile_conflict`。前端保留草稿，重新读取资料，只对互不重叠的普通字段自动重试一次。同字段冲突需用户选择，敏感资料变更需重新核对。

当 `features.syncEvents` 为 true，前台页面用带会话的 EventSource 订阅 `sync/events`。收到 ready、profile、data 或 friends 时重新检查快照，session 表示该会话失效。流中不含资料、申请内容或令牌。每个会话最多 3 个连接，每个账号最多 16 个，额外连接返回 204。没有事件流时仍可轮询或使用「立即同步」。代理应关闭流式响应缓冲及缓存。

例如 `GET sync?since=3&profileRevision=2` 可同时检查两种版本。若申请版本仍是 3，省略 data 和 counts。资料版本变化时附带最新 profile，否则只附加 invitations。`GET me?profileRevision=2` 同样避免重复下载头像。若返回的 userId 与本地账号不符，须重新请求完整的 `GET me` 并切换账号副本。

## 好友

登录后，`user.invitations` 返回待处理的好友申请数。`GET friends` 返回 `{ userId, items, sharing }`，每项仅含关系的 `id`、对方的 `username` 和 `state`（incoming、outgoing 或 friends）。`sharing` 是当前账号已开启的字段列表，初始为空。

`POST friends` 传当前账号的 `userId`、操作 `action` 以及下列参数。除 view 外，成功后返回和查询相同的结构。

| action | 参数 | 操作方 |
| --- | --- | --- |
| request | username，完整用户名，忽略大小写 | 申请人 |
| accept、decline | requestId，即关系 id | 收件人 |
| cancel | requestId | 申请人 |
| remove | requestId | 已成为好友的任一方 |
| share | field、enabled（布尔值） | 本人 |
| view | requestId | 已成为好友的任一方 |

`share` 逐项设置所有已确认好友可见的内容。可选字段为 universities（按地区分组的本科院校标记 ID）、summer（夏校标记 ID）、countdowns（倒计时标题、时间和精度）、avatar、cover、bio。倒计时标题可能包含院校和项目名称。名单反映最新同步的标记，不代表已经递交申请。

`view` 返回 `{ userId, shared }`，其中 userId 为查看人。每次读取时服务端检查双方关系和对方设置，只返回用户名和已开启的内容。邮箱、手机、申请身份、筛选偏好等均不返回。取消分享或删除好友后，后续请求不再获得相应资料。

同一对账号只能有一条关系。状态已改变时刷新列表。每个账号每 5 分钟最多尝试发送 15 次申请，好友关系变更合计不超过 60 次。

## 申请数据同步

[sync.js](scripts/sync.js) 管理本地副本与请求，[sync-model.js](scripts/sync-model.js) 负责去重、合并与计数。页面通过 `admitSync.readPreference` 和 `admitSync.writePreference` 读写原有 `admitsync:` 键，删除可调用 `flynSync.write(key, null)`。订阅 `flyn:sync` 读取 `flynSync.status`、`flynSync.lastSync` 和 `flynSync.data`。用户点击立即同步时调用 `await flynSync.sync()`。

### 传输结构

`GET sync` 返回 `{userId, revision, updatedAt, data, counts}`。新账号的 revision 为 0、updatedAt 为 null、data 为空对象。若 `GET sync?since=3` 的版本仍是 3，响应只含前三个字段。写入必须 POST 完整快照，字段使用 JSON 原生类型。下例中的 revision 应替换成读取到的最新值。

```json
{
  "userId": "<当前用户 ID>",
  "revision": 3,
  "data": {
    "undergraduate-flags": ["mit", "stanford"],
    "summer-flags": ["rsi"],
    "pinned-countdowns": [
      { "id": "example", "timestamp": 1798761600000, "precision": "day", "title": { "zh-CN": "申请", "en-US": "Application" } }
    ],
    "language": "zh-CN",
    "applicant-status": "international",
    "daylight": { "period": "day", "until": 1798794000000 },
    "summer-filters": { "selections": {}, "sorting": { "field": "program", "order": "ascending" }, "geographicRegion": "" }
  }
}
```

- 美国、香港、英国、其他海外本科和夏校依次使用 `undergraduate`、`hk-undergraduate`、`uk-undergraduate`、`overseas-undergraduate`、`summer` 前缀，后接 `-flags` 或 `-filters`。对比页筛选为 `flags-filters`。可选的 ranking 保存 mode（qs 或 subject）及 subjects 数组。
- 每张表最多 2048 个唯一标记，固定倒计时最多 512 个，时间取 Unix 毫秒。普通手动固定沿用首页 5 个的限制，首次合并后即使超过 5 个也都保留。
- counts 中 universities 和 summer 按项目计数，countdowns 按固定节点计数，preferences 按语言、申请身份和仍有效的手动时段计数，filters 按有筛选、排序或排名设置的表数计数。total 为五者之和，账号资料单独保存。

### 合并和离线行为

1. 未登录时沿用当前站点的访客存储。浏览器会区分协议、主机和端口，迁移旧数据时先在原预览地址登录。首次登录保留访客原件，按项目或节点 ID 合并并去重。已有云端单值偏好优先，筛选按列合并。
2. 登录后的本地副本按用户 ID 隔离，记录上次同步的快照、版本和未提交的修改。断网时保留该副本，后端恢复并确认会话后重试。明确退出后切回访客存储。已导入的访客记录不会反复导入，避免恢复已取消的标记或复制给其他账号。
3. 修改约 250 毫秒后提交，可见页面每 15 秒复查，恢复网络或切回页面会触发同步。服务端用当前会话确认 userId 并在事务内比对 revision。写入成功版本加一。
4. 收到 409 时读取最新快照，以上次同步结果为基准保留双方增删。单值偏好如双方都修改，以本轮提交端为准。每轮最多尝试 5 次，未完成的修改在本机等待下一轮重试。不要直接用旧快照覆盖新版本。

## 错误和重试

错误响应形如 `{"error":"invalid_code"}`。限流响应还包含秒数 retryAfter 及 Retry-After 响应头。

| HTTP | 代表性错误码 | 页面处理 |
| --- | --- | --- |
| 400 | invalid_email、invalid_phone、invalid_channel、invalid_username、invalid_password、password_mismatch、invalid_avatar、invalid_code | 核对相应字段，过期或用完尝试次数后重新取码 |
| 400 | invalid_bio、invalid_cover、invalid_revision、invalid_application_data | 检查资料长度、图片或快照字段 |
| 400 | phone_registration_disabled、sms_unavailable | 使用邮箱注册或改用已绑定的邮箱验证 |
| 401 | invalid_login | 密码错误、账号不存在、账号已停用或登录验证码无效时只显示「输入有误」 |
| 401 | authentication_required | 重新登录 |
| 403 | invalid_login | 管理操作再次验证失败时只显示「输入有误」 |
| 403 | account_changed | 停止当前写入，重新检测会话 |
| 409 | sync_conflict | 读取新版本并合并重试 |
| 409 | profile_conflict | 保留草稿，核对新资料后再提交 |
| 403 | origin_denied | 检查访问来源、本地主机或 HTTPS 反向代理 |
| 409 | account_conflict | 更换已使用的用户名或联系方式 |
| 413 / 415 | too_large、json_required | 缩小图片或改用 JSON |
| 429 | rate_limited | 等待 retryAfter 秒，避免自动重复提交 |
| 503 | delivery_failed | 邮箱客户端或网关提交失败，本次验证码已失效 |

同一设备每 60 秒最多申请 1 封邮件，滚动 30 分钟内最多 5 封。注册、登录、重置、换绑和管理员权限审批共用此额度，切换账号或邮箱不会重置。通过资格校验前即预留额度，未投递和投递失败也计数。限流拒绝不占额度，也不撤销旧码。刷新页面不会让验证码失效或延长其 300 秒有效期。

先请求 `GET health`，后续请求携带 Cookie。服务端用签名的 HttpOnly Cookie 区分浏览器配置，未携带有效标识时按来源 IP 限制。`health` 和管理台 `overview` 的 `emailRetryAfter` 返回该设备发信还需等待的秒数。发码时按返回的 `retryAfter` 设置倒计时，遇到 429 或 503 时还可读取 `emailRetryAfter` 区分设备限额和特定地址限额。请勿写死 60 秒。

同一联系方式每个用途间隔 60 秒，所有用途合计 24 小时最多申请 20 次。同一 IP 每 10 分钟最多申请 40 次验证码，每 5 分钟最多 100 次账号写请求。同一登录标识每 5 分钟最多尝试 15 次密码登录。每个账号每 5 分钟最多 15 次敏感资料修改尝试，每分钟最多 120 次同步写入。
