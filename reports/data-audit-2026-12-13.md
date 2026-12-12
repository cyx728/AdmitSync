# 2026 年 12 月 13 日数据核查

[逐条链接结果](link-access-2026-12-13.csv)覆盖 data 目录全部 10 个 JSON 文件中的完整 HTTP(S) 地址。按地址去重，保留片段标识符。HTTP 请求只发送片段之前的部分。时间线引用项目 ID 一栏包含事件、端点与中间节点的直接引用，不含仅用于介绍、地图或其他字段的引用。

| 目录 | 项目 | 事件 | 起止点和中间节点 | 暂无时间线 |
| --- | ---: | ---: | ---: | ---: |
| 夏校 | 185 | 473 | 740 | 30 |
| 美国本科 | 80 | 622 | 631 | 0 |
| 英国本科 | 50 | 415 | 565 | 0 |
| 香港本科 | 8 | 45 | 47 | 0 |
| 其他地区本科 | 68 | 155 | 209 | 3 |

同一天可以属于多个申请轮次，节点数按记录统计。全部目录经过日期格式、窗口先后、时区、来源引用和跨文件关联检查。另将日期与可读取的来源文字比对，并对部分项目进行人工核对。日期文本相符不能单独证明年份、轮次或适用身份相符。未逐项独立验证全部排名、简介、申请难度和资格。

## 本轮核实的日程

- [CEE 公告](https://www.cee.org/newsevents/press-releases/applications-being-accepted-2027-research-science-institute)明确给出 RSI 申请截止时间及两校区活动日期，截止节点改指公告。[SSP 申请页](https://ssp.org/application/)与[研究方向页](https://ssp.org/astrophysics/)仅支持精确到月的两类截止日。
- [宾大文理学院](https://hs.sas.upenn.edu/summer-programs)列出四类课程的入读年级、场次和国际生资格。[申请页](https://hs.sas.upenn.edu/summer-programs/application-information)说明按材料齐全顺序审核，满额停止。
- [CMU 申请日程](https://www.cmu.edu/pre-college/admission/index.html)区分常规申请、奖学金及全额资助项目。[国际生说明](https://www.cmu.edu/pre-college/admission/international-applicants.html)限定 I-20 签发条件。课程各期日期取自各自项目页。
- [得州大学奥斯汀分校](https://www.cs.utexas.edu/engage/k-12-outreach/academies)的选拔项目与开放注册项目分别记录。[CEU 亚太代表处](https://www.ceuasia.org/en/ceu-summer-camp)公布两个方向的共同日程，简章与 FAQ 的年龄表述有差异。
- [岭南大学招生简章](https://www.ln.edu.hk/admissions/ug/index.php/f/letusexplorelu/96/UGLeaflet_Internatinoal_6pp_2026oct_PDF.pdf)列出 7 月 31 日。[文化研究系](https://www.ln.edu.hk/cht/cultural/programmes/bacs/admission)列出非本地直申 6 月 30 日截止。两项均保留并标明范围。
- [UCAS](https://www.ucas.com/advisers/help-and-training/key-dates-timeline)列明英国各轮日期和答复分档。[Common App 要求表](https://content.commonapp.org/Files/ReqGrid.pdf)使用 2026 年 12 月 4 日版。表中卫斯理大学 1 月 1 日与[校方](https://www.wesleyan.edu/admission/undergraduate-admission/first-year.html)的 1 月 15 日仍有出入，保留两个来源。

## 数据与链接检查范围

[College Scorecard](https://collegescorecard.ed.gov/data/) 的 Most-Recent-Cohorts-Institution_11022026 数据中，按 UNITID 比对的 103 条美国平均年收入均与 MN_EARN_WNE_P10 一致。102 条同口径收入人数占比与 COUNT_WNE_P10 和 COUNT_NWNE_P10 计算结果相符。Rose-Hulman 另用校方去向统计。[OurAirports](https://ourairports.com/data/) 中 220 个机场的 IATA、站点代码及坐标均匹配，坐标差在 0.001 度以内。21 个本地校园图片路径均存在。

更新后共 1,636 个不同外链。1,231 个直接响应，2 个经跳转响应，311 个限流，73 个拒绝自动访问，12 个需在浏览器核对，4 个返回 HTTP 202，3 个连接失败。共 4 个地址观察到跳转，其中 2 个为验证请求。未将临时验证地址写入数据库。访问结果仅反映本次网络环境，直接响应表示获得 HTTP 200 且未命中简单异常检测，不能保证所有地区都能访问或网页正文完全支持引用。时间线的 402 个不同来源中有 355 个直接响应，其余可按 CSV 的访问结果和项目 ID 复查。
