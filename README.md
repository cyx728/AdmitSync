# AdmitSync

AdmitSync 汇集面向国际申请者的本科和夏校信息。美国夏校页面把申请窗口、放榜窗口和活动日期放在同一时间轴上，项目字段与时间节点附有出处。

## 本地预览

Windows 双击 [`start.bat`](start.bat)，macOS 双击 [`start.command`](start.command)。脚本优先使用可用的 Python 3，也可自动使用 Node.js。它会启动本地静态服务器并打开默认浏览器。关闭启动窗口可停止预览。

也可在仓库根目录运行以下命令。终端会显示实际访问地址，默认端口被占用时会自动选用可用端口。

```sh
python scripts/serve.py
```

## GitHub Pages

在仓库的 **Settings → Pages** 中选择 **Deploy from a branch**，将发布源设为 `main` 分支的 `/(root)`。站点使用相对路径，`.nojekyll` 让 GitHub Pages 直接发布仓库里的静态文件。[GitHub Pages 发布源文档](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## 夏校数据

[`data/us-summer.json`](data/us-summer.json) 包含双语项目字段、官方原文摘录与译文、日期精度和来源。SSP 的四个研究方向共用一行和一条申请时间线，各方向的介绍收录在 `tracks` 内。日期格式为 `YYYY-MM-DD` 或 `YYYY-MM`，月份格式用于官方只公布到月份的事件。

时间节点可用 `time` 记录官方公布的当地时间，格式为 `HH:MM`。`timeZone` 使用 IANA 时区名称，可在数据集、事件或节点上指定。只有日期时以当天当地零时计算时间差，只有月份时以图上节点对应日期的当地零时为参考。
