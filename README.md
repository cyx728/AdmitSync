# AdmitSync

AdmitSync 是面向国际申请者的申请信息索引。它把各项目的申请、放榜和活动日期放在同一条时间线上，帮助申请者比较日程、发现冲突并核对官方要求。

## 当前覆盖

[美国夏校](pages/us-summer.html)收录 60 个 2027 年项目，包括科研、数学、创意写作、商科、领导力与大学先修课程。RSI 在同一行展示 MIT 与 Stanford 两个校区的日程。SSP 的四个研究方向共用一行，展开后可分别查看。

[美国本科](pages/us-undergraduate.html)收录 2027 年秋季本科新生申请数据，包括按 [QS 2027 世界榜](https://www.topuniversities.com/where-to-study/north-america/united-states/ranked-top-100-us-universities)选取的 50 所美国院校和 [U.S. News 2027 文理学院榜单](https://www.usnews.com/best-colleges/rankings/national-liberal-arts-colleges)中排名最高的 30 所非军事院校。表格逐行标注排名来源，学校类型可按公立、私立或文理筛选。申请日期、日期精度和官方出处保存在 [美国本科数据](data/us-undergraduate.json)。

## 浏览时间线

- 展开项目行可以阅读双语介绍和集中列出的原文来源。点击带 ↗ 的项目名称可以打开承办方的申请入口。
- 项目类型、学科类型和申请难度用胶囊标签显示。悬停或点按标签、线段和节点可查看出处。表格随整页滚动，在窄屏上把项目字段排到相应时间线上方。
- 节点显示项目本地时间、浏览器本地时间和绝对时间差。差值少于 3 天时标红，3 天至不足 7 天时标黄。
- 使用 Flag 可以标记感兴趣的项目。标记保存在当前浏览器，Flag 表头可单独筛选已标记或未标记的项目。
- 表头可筛选并排序。展开学科父类可单独选择子类。申请难度从中低到极高，按主办方公开的资格、审阅流程和名额等信息估计。未公布的日期留空，暂定或有冲突的日期在出处中标明。

## 本地预览

Windows 双击 [`start.bat`](start.bat)，macOS 双击 [`start.command`](start.command)。脚本优先使用可用的 Python 3，也可自动使用 Node.js。它会启动本地静态服务器并打开默认浏览器。关闭启动窗口可停止预览。

也可在仓库根目录运行以下命令。终端会显示实际访问地址，默认端口被占用时会自动选用可用端口。

```sh
python scripts/serve.py
```

## GitHub Pages

在仓库的 **Settings → Pages** 中选择 **Deploy from a branch**，将发布源设为 `main` 分支的 `/(root)`。站点使用相对路径，`.nojekyll` 让 GitHub Pages 直接发布仓库里的静态文件。[GitHub Pages 发布源文档](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## 访问与点击统计

Umami Cloud 统计页面浏览量及下表中的操作。统计脚本在 `https://cyx728.github.io/AdmitSync/` 下加载，本地预览、其他站点以及浏览器启用 DNT 或 GPC 时跳过。发送的站内页面地址省略查询参数和片段。点击事件使用固定字段，无需读取用户输入或外链完整地址。[统计配置](scripts/main.js) · [Umami 跟踪配置](https://docs.umami.is/docs/tracker-configuration)

| 事件 | 触发操作 | 属性 |
| --- | --- | --- |
| `site-navigation-click` | 点击顶栏导航或首页入口 | `destination`（站内路径）、`entry`（入口位置） |
| `language-change` | 切换中英文 | `language` |
| `summer-application-click` | 点击夏校项目名称进入申请页 | `programId`、`sourceId` |
| `summer-source-click` | 点击项目介绍、资料说明或时间线浮窗中的来源链接 | `sourceId`，链接属于具体项目时附 `programId` |
| `summer-program-expand` | 展开项目介绍 | `programId` |
| `summer-flag-change` | 设置或取消项目标记 | `programId`、`flagged`（当前状态） |
| `summer-filter-apply` | 在表头对话框应用筛选或排序 | `field`（列）、`filtered`（该列是否有筛选）、`order` |
| `summer-filter-reset` | 重置筛选和排序 | 无 |

在 Umami 中打开 AdmitSync 的 **Realtime** 可查看实时入站事件，打开 **Events** 可按事件和属性查看汇总。发布后可打开正式站点，点击一个夏校申请入口，再核对 `summer-application-click` 的 `programId`。[Umami 事件文档](https://docs.umami.is/docs/track-events)

更换统计站点时，在 `scripts/main.js` 更新 `umamiWebsiteId` 为新站点跟踪代码中的 `data-website-id`。清空该值可关闭统计。[Umami 安装文档](https://docs.umami.is/docs/collect-data)

## 夏校数据

[`data/us-summer.json`](data/us-summer.json) 包含双语项目字段、官方原文摘录与译文、日期精度和来源。SSP 的四个研究方向共用一行和一条申请时间线，各方向的介绍收录在 `tracks` 内。日期格式为 `YYYY-MM-DD` 或 `YYYY-MM`，月份格式用于官方只公布到月份的事件。

时间节点可用 `time` 记录官方公布的当地时间，格式为 `HH:MM`。`timeZone` 使用 IANA 时区名称，可在数据集、事件或节点上指定。只有日期时以当天当地零时计算时间差，只有月份时以图上节点对应日期的当地零时为参考。

项目字段和事件通过来源标识关联到官方出处。维护日期时同时保留主办方公布的精度和适用的申请类别。根据公开资料整理的项目分类或申请难度标注为推断。

## 仓库贡献者

[About 页面](pages/about.html)读取随站点发布的[贡献者名单](data/contributors.json)，按 GitHub Insights → Contributors 的提交数降序显示头像、显示名称和用户名。推送到 `main` 后和每天定时运行的 [GitHub Actions 工作流](.github/workflows/sync-contributors.yml)从 GitHub 贡献活动统计接口同步名单。有变更时，工作流更新文件并请求 GitHub Pages 重新发布。统计暂不可用时保留上次成功同步的名单。[GitHub 贡献活动统计接口文档](https://docs.github.com/en/rest/metrics/statistics#get-all-contributor-commit-activity)
