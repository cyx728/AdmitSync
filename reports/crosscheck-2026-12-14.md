# 2026 年 12 月 14 日申请数据库交叉核对

本轮对美国、英国、香港、其他地区本科和两份夏校目录执行结构检查，覆盖 391 条院校或项目记录、1,882 个事件和 2,449 个起止点及中间节点。官网内容核对集中在交叉审核提出的问题和本次改动。未逐一重新核实所有事件的原文。

## 申请时间线

| 院校 | 核对依据与处理 |
| --- | --- |
| 香港浸会大学 | [招生系统日历](https://iss.hkbu.edu.hk/amsappl_nj/eventcalendar.jsf)区分了两类申请人。补齐 11 月 17 日、1 月 5 日和 2 月 2 日开放节点的申请轨道。新增 2026 年 10 月 2 日 12:00 至 2027 年 9 月 3 日 23:59 的材料上传及成绩更新时段，均为香港时间。各专业的材料期限仍须单独遵守。 |
| 岭南大学 | [文化研究系](https://www.ln.edu.hk/cht/cultural/programmes/bacs/admission)非本地直申于 2027 年 6 月 30 日截止。该节点已有轨道，把它作为 2 月 28 日常规批截止至 7 月 31 日最终截止区间的中间节点，保留不同人群的说明。 |
| 香港教育大学、香港城市大学 | [教大](https://www.apply.eduhk.hk/ug/nonlocal_dates)的面试和滚动录取为 2026 年 12 月至 2027 年 5 月，标明暂定。[城大](https://www.cityu.edu.hk/admo/admissions/international-admissions)保留原有 2 至 5 月的常规批窗口并补充双语月份标签。本轮未能从城大原页独立复核分批边界，[常见问题](https://www.cityu.edu.hk/admo/faq)仅给出主要录取季。 |
| 宾夕法尼亚大学、康奈尔大学 | 根据 [Common App 当季公告](https://www.commonapp.org/blog/common-app-opens-application-launch-2026-27-season/)、[宾大](https://admissions.upenn.edu/how-to-apply/first-year-applicants)和[康奈尔](https://admissions.cornell.edu/how-to-apply/first-year-applicants)，将 2026 年 8 月 1 日作为 Common App 通道的开放日，分别连接 ED 和 RD 截止日。宾大官网仅给出 2026 年 12 月和 2027 年 4 月，具体放榜时间至少提前一周通知。 |
| 斯坦福大学、明尼苏达大学双城分校 | 补齐两个艺术材料截止节点和一个护理专业申请截止节点的轨道，保留既有日期。 |
| 波士顿学院 | 六周荣誉课程旧申请要求链接返回 404。难度及资格说明改引[当季申请页](https://www.bc.edu/content/bc-web/sites/bc-experience/apply.html)，并保留[课程资格页](https://www.bc.edu/content/bc-web/sites/bc-experience/programs/honors-program.html)。 |

## 维护规则

- 按来源精度保存日期。完整日使用 `YYYY-MM-DD`，仅公布月份时使用 `YYYY-MM`。只有来源给出具体时刻时才填写 `time`，同时核对事件或目录的时区。申请人当地时间使用 `applicant`。
- `dateLabel` 用于双语表达暂定、上中下旬、时区等信息。普通日期由界面自动格式化。`anchorDay` 仅用于月内定位，不作为已公布的日期。仅公布月份的区间由界面按月界显示。
- 独立时段使用 `start` 和 `end`。同一项目的命名区间用两个 `periods` 端点，内部节点使用 `withinPeriods`，避免第三个端点让整个区间失效。保留香港四校在用的 `early-to-main`，清理其他地区本科的八个未引用定义和夏校的一个未引用定义。
- 保留教大校园照片的双语公有领域说明。界面支持字符串和本地化对象，单一英文字符串会丢失中文显示。
- 运行 `node --test tests/*.test.cjs`。新增检查覆盖区间端点、内部节点、未引用定义、月内定位和美港本科轨道。课程索引按生成器的 LF 格式计算版本，避免 Windows 检出时转换换行符引发误报。

## 外链

[逐地址记录](crosscheck-links-2026-12-14.csv)覆盖上述六份目录和美国早申政策文件中的 HTTP(S) 地址。移除页内定位后去重，合并当日本机已有的代理和直连 GET 结果与本轮复测。每条记录保留两次检查时间。修复后共 1,219 个地址，其中 679 个两路通过、156 个仅一路通过、384 个未通过自动确认，后者含 321 个维基百科或维基媒体地址。未发现仍返回 404 或 410 的地址。

自动检查跟随跳转，并排查常见验证页。000 表示未收到 HTTP 状态码。自动通过不保证表单可提交，访问被拒或限流也不能单独证明地址已失效。此前的[日期核查表](date-audit-2026-12-14.csv)和[全库链接表](link-access-2026-12-14.csv)保留当时的快照。
