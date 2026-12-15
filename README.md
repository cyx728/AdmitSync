# <img src="assets/images/flyn.svg" alt="Flyn 飞临" width="180" />

Flyn 飞临 是面向国际申请者的申请信息索引。它把各项目的申请、放榜和活动日期放在同一条时间线上，帮助申请者比较日程、发现冲突并核对官方要求。

## 当前覆盖

[美国夏校](pages/us-summer.html)收录 185 个项目，另按项目名称标注手册中的法国和西班牙项目。可用中英文项目名、缩写、承办方和学科搜索，并叠加申请身份与表头筛选。待确认的 2027 届班期在项目行内注明。

[美国本科](pages/us-undergraduate.html)收录 2027 年秋季本科新生申请数据，包括按 [QS 2027 世界榜](https://www.topuniversities.com/where-to-study/north-america/united-states/ranked-top-100-us-universities)选取的 50 所美国院校和 [U.S. News 2027 文理学院榜单](https://www.usnews.com/best-colleges/rankings/national-liberal-arts-colleges)中排名最高的 30 所非军事院校。表格逐行标注排名来源，学校类型可按公立、私立或文理筛选。申请日期、日期精度和官方出处保存在 [美国本科数据](data/us-undergraduate.json)。

## 大学课程

[大学课程](pages/university-courses.html)覆盖院校地图中的全部 231 所院校，涉及 20 个国家和地区。可按地区、学校和专业类型查看[课程选录](pages/university-courses.html?kind=courses)，也可以按 AP 科目、成绩和认定方式筛选，例如[微积分 BC 取得 5 分可抵课程学分的结果](pages/university-courses.html?ap=bc&score=5&kind=credit)。各校申请时间线也可直接打开对应学校的课程页。

- [课程数据](data/university-courses.json)复用地图中的学校 ID。845 条代表课程与 45 所院校的 374 条 AP 规则分别计数。每校至少两条具名课程，部分取自往年教学手册。记录数不能当作学校开课总数，具体学期开课情况请核对校方最新目录。
- 有分科 AP 规则的学校通过 `source` 引用政策，通过 `courseSource` 或 `catalog` 引用课程资料。其他学校通过 `source` 引用课程资料，`policy` 可链接到校方的学分说明。仅有政策链接时仍标明 AP 对应关系未核实。研究生课程标为不适用。
- AP 规则中的 `ap` 列出必须同时满足的考试，`scores` 列出各科适用分数，`credits` 缺省时请查原文。分班、免修和不给学分分开标注。同一考试的不同分数档可能对应不同课程组合。

### 本科专业与课程

[分专业目录](pages/university-courses.html?view=programs)单独整理校方培养方案、院系课程目录和本科课表。选定学校可按专业、课程原名和课号搜索，例如[香港科技大学的 COMP 1023](pages/university-courses.html?view=programs&school=hkust&q=COMP%201023)。[仅看有课程明细的目录](pages/university-courses.html?view=programs&detail=courses)会排除仅提供官网链接的项目。未核对到分专业课表的学校仍可检索[课程选录](pages/university-courses.html?view=programs&detail=samples)，这些选录不计入分专业明细。

- 2026-12-14 整理。范围不完整，含不同学年的培养方案、选修清单、跨专业课程和部分往年手册。专业类型由站点为检索归类。请按入学年度查看校方原文，确认课程层次、必修与选修、学期安排和专业限制。分专业数据与原有课程选录存在重叠，两者数量不能相加。
- [索引](data/undergraduate/index.json)使用地图学校 ID。`subjects` 标识以学科、院系或课程选录为主的资料。`mixed` 标识同时提供专业和学科资料的学校。每个 `programs` 数组项依次记录校方名称、专业分类、原文 URL、站内课程数和关联表行号。没有明细时课程数为 0、行号为 `null`，不代表该校没有开课。
- 选校搜索或展开时加载对应的 `data/undergraduate/<学校 ID>.json`。`links` 按专业列出 `courses` 中的行号，`courses` 每行是课号与官方课名。同校用课号去重，未列课号时按原名合并。目录统计为已收录记录数。
- 维护时用 `python3 scripts/undergraduate_catalog.py 学校ID 本地官网快照` 预览提取结果。HTML 依赖 lxml，PDF 使用 pdfplumber，Trinity College 的双栏手册使用 pypdfium2。同一手册列出多个专业时，预览需用 `--source "索引中的原文URL"` 指定专业对应的起始页。校对页面和提取结果后，追加 `--update "索引中的原文URL"` 可替换对应条目并重建关联和版本号。官网版式不同的学校需按来源适配解析规则。
- 运行 `node --test tests/undergraduate.test.cjs tests/university-courses.test.cjs` 校验来源域名、课程关联、去重、文件版本、AP 规则及导航。

## 真实录取案例

[录取案例](pages/admission-cases.html)收录 2024–2026 年入学的本科申请者。按申请时的就读地筛选美国、中国大陆、中国港澳台或其他地区，再按入学年、院校地区、院校及材料类型缩小范围。中国大陆细分北京、上海、深圳和其它。点开一行可对照成绩、经历、荣誉、申请过程和逐校出处。点击校名查看该校的申请时间线。

- [北京申请者](pages/admission-cases.html?region=mainland&area=BJ)、[斯坦福大学案例](pages/admission-cases.html?school=stanford)和[校方公开文书](pages/admission-cases.html?essay=1)均可通过网址直接分享。文书保留校方原文链接，站内仅提供双语概述。文书类案例的方向指写作主题。
- [独立 JSON 数据](data/admission-cases.json)中的 `profiles` 按申请者组织，`offers[].school` 复用本科目录与院校地图的 ID。同一申请者获同校多个项目录取时合并保留来源。各校公开内容详略不一，成绩沿用原量表。学校未逐人披露的地区统计放在 `regionalReports`，不计入个人案例数。
- 案例中的 `highSchool` 对应 `highSchools` 里的高中或项目，`curriculum` 单独记录 AP、IB、OSSD 或 A-Level。只公布分数、单科考试或学校名称时，不推断课程体系。搜索框支持学校简称与体系组合，例如 [101ID IB](pages/admission-cases.html?q=101ID+IB)。仅有美国本科毕业届次的在读自述保留 `classYear`，详情中注明按四年学制估算入学年。
- `prioritySchools` 使用站内 2027 QS 世界大学排名和 U.S. News 美国综合大学排名前 20（含并列）。运行 `node --test tests/admission-cases.test.cjs` 可复核榜单、院校关联、每校至少三份案例的覆盖情况及双语字段。
- 来源包括学校公告、机构案例、媒体采访和申请者自述。不同来源无法保证完全去重，未独立核验录取信。案例仅供阅读申请经历，不能用来估算录取概率。

## 浏览时间线

- 展开项目行可以阅读双语介绍和集中列出的原文来源。点击名称访问院校或主办方主页，点击「去申请」打开申请页。
- 项目类型、学科类型和申请难度用胶囊标签显示。悬停或点按标签、线段和节点可查看出处。表格随整页滚动，在窄屏上把项目字段排到相应时间线上方。
- 节点显示项目本地时间、浏览器本地时间和绝对时间差。差值少于 3 天时标红，3 天至不足 7 天时标黄。
- 使用 Flag 可以标记感兴趣的项目。访客标记保存在当前浏览器，登录后可跨设备同步。Flag 表头可单独筛选已标记或未标记的项目。
- 表头可筛选并排序。展开学科父类可单独选择子类。申请难度从中低到极高，按主办方公开的资格、审阅流程和名额等信息估计。未公布的日期留空，暂定或有冲突的日期在出处中标明。

## 主页与时段

导航栏的[时段切换键](scripts/daylight.js)用太阳、落日和月亮图标表示三个时段，支持键盘和读屏操作。自动切换使用设备当地时间。06:00 开始白天，17:00 进入夕阳，19:00 进入黑夜。手动选择保存在本地并随登录账号同步，跨页和刷新后仍然有效，到原定的切换时间后恢复自动。午夜不会重置选择。切换时段会改变站点配色、首屏天空和云层光照，以及纸飞机在各屏和地球轨道上的颜色。

[主页](index.html)保留九屏布局。[三维纸飞机](scripts/flight.js)在首屏保留原有停靠位置和折角。后续各屏的[往返航线](scripts/flight-route.js)分别设计，按曲线长度分配飞行进度。机头沿航线切线转向，跨页飞行使用与地球环绕相同的[动态尾迹](scripts/flight-wake.js)，沿实际航线从机尾展开，接近文字和停靠点时淡出。飞机依次飞过 MIT 圆顶右上方、维港右下方、英国本科页右上方和地球正面，再飞到美国夏校左侧、标记页右上方、校园周边左上方，最后落在末屏底部中央的留白处。除首屏和地球外，停靠时机头上扬约 8°，随鼠标或手机倾斜轻微摆动。滚轮翻一整屏通常约需 1.41 秒，中途反向时沿原路折返。

首屏的[二维云层和尾流](scripts/clouds.js)共用 Three.js 渲染循环，云层横移、形态变化和尾流各自计时。美国、香港和英国本科页使用[照片视差](scripts/parallax.js)，用 Canvas 2D 和 CSS 分层呈现实景。支持 OffscreenCanvas 的浏览器在后台线程解码照片并裁切图层，减少翻页时的停顿。移动鼠标或倾斜手机可以观察前后景的位移差。接近相应页面时先准备当前时段，再缓存另外两张照片。切换时段时复用图层，连续切换时从正在显示的混合画面接续过渡。

[美国与英国本科页](scripts/campus-views.js)各用三张独立拍摄的照片。美国从 MIT 的 Killian Court 望向 10 号楼大穹顶，英国从 King's Parade 望向剑桥大学国王学院门楼。拍摄距离、角度和季节各有不同。网页按穹顶或塔尖、建筑中轴和基座对齐各时段，分别标出天空、地面、建筑轮廓和门楼或穹顶。MIT 另外分出柱廊后的窗格。窄屏会把建筑主体移到文案下方，画幅外的边缘采用同张照片的近邻颜色延展。

美国的夕阳档是 2021 年 2 月 8 日 16:09 拍摄的冬日下午斜阳，拍摄时太阳尚未落下。英国夜景摄于圣诞颂歌节目录制期间，前景保留了转播车。六张原片均来自 Wikimedia Commons。网页提供署名与许可链接。各照片缩放转码为 WebP，显示时裁切、分层并近似补全遮挡边缘。每张照片的改编版本沿用该行所列的许可。

| 地点和时段 | 照片及来源 | 摄影者 | 许可 | 站点用图 |
| --- | --- | --- | --- | --- |
| MIT 白天 | [Massachusetts Institute of Technology (MIT)](https://commons.wikimedia.org/wiki/File:Massachusetts_Institute_of_Technology_(MIT)_(54960815718).jpg) | Ajay Suresh (ajay_suresh) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | 3840 × 2160 |
| MIT 夕阳 | [Great dome of MIT, Feb 2021 (2) (cropped)](https://commons.wikimedia.org/wiki/File:Great_dome_of_MIT,_Feb_2021_(2)_(cropped).jpg) | Peacearth | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | 3840 × 2199 |
| MIT 黑夜 | [MIT, MA, USA](https://commons.wikimedia.org/wiki/File:MIT,_MA,_USA_-_panoramio.jpg) | René Schwietzke | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) | 2048 × 1151 |
| 剑桥白天 | [Cambridge 14000 12](https://commons.wikimedia.org/wiki/File:Cambridge_14000_12.jpg) | FrDr | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | 3840 × 2560 |
| 剑桥夕阳 | [King's College, Cambridge](https://commons.wikimedia.org/wiki/File:King%27s_College,_Cambridge_-_geograph.org.uk_-_4369767.jpg) | Hugh Chevallier (Geograph) | [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/) | 1200 × 650 |
| 剑桥黑夜 | [Filming Carols from King's](https://commons.wikimedia.org/wiki/File:Filming_Carols_from_King%27s_(8384392489).jpg) | James Petts | [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/) | 3477 × 2501 |

[维港视差](scripts/central-parallax.js)按实拍照片分别标注山脊、楼群、独立塔楼、码头和水线。塔楼的上部随视角轻微偏移，底部与相邻屋顶保持衔接。白天两艘船独立起伏，桅杆、旗帜和船体一起移动。夕阳和夜景里的摩天轮随码头移动，窗灯跟随各自的楼面。三个时段以夕阳照片的水线为基准，按国金二期的可见高度等比缩放楼群。白天照片下方的海面较短，额外空间由水面图层填满。手机竖屏会在标题下方保留国金二期的塔冠和海面。

三个地点共用一张 [AI 补绘纹理图](assets/images/home/edge-fills.webp)。从上到下依次是 MIT、剑桥和维港，从左到右依次是白天、夕阳和黑夜。每格参照对应的实拍照片生成，署名和许可见各照片的来源表。[图层合成](scripts/photo-edges.js)按原片边缘校正颜色，只在树枝、屋顶和楼群遮挡的天空与山坡处使用补绘纹理。遮挡处的细节为推测，山脊轮廓按原片手工标注。纹理图加载失败时，网页改用同一层的邻近像素补全边缘。

[海面动画](scripts/harbour-water.js)通过多组方向和速度不同的波纹扰动原照片中的倒影，靠岸的位置逐渐减弱。浏览器支持离屏 WebGL 2 时，三个时段共享一个绘制上下文。其余浏览器使用 Canvas 2D 分带绘制。开启系统的减少动态效果选项后，画面会静止，仍可直接切换时段。

维港的三张照片均来自 Wikimedia Commons，使用 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) 发布。香港页右下角可打开当前照片的来源与许可。

| 时段 | 摄影者和来源 | 原始尺寸 | 站点用图 |
| --- | --- | --- | --- |
| 白天 | [Daderot，DSC00674](https://commons.wikimedia.org/wiki/File:Hong_Kong_Island_from_Kowloon_-_DSC00674.JPG) | 5472 × 3648 | 保留全幅 |
| 夕阳 | [lumoplank，HongKong8643](https://commons.wikimedia.org/wiki/File:Hong_Kong,_Part_3_-_HongKong8643.jpg) | 5187 × 3458 | 保留全幅 |
| 黑夜 | [lumoplank，HongKong8660](https://commons.wikimedia.org/wiki/File:Hong_Kong,_Part_1_-_HongKong8660.jpg) | 5382 × 2964 | 校平后裁切至 3940 × 2330 |

电脑端用鼠标控制机身倾斜和视差，触屏电脑也不显示陀螺仪按钮。手机通过 HTTPS 打开主页时，能直接读取设备方向的浏览器会静默启用倾斜控制。需要授权时，点按首屏左下角的「启用陀螺仪」，授权后可用同一按钮关闭。从首屏到「美国夏校」的六屏均支持倾斜控制。横竖屏切换或重新进入支持倾斜的区域时，以当前握持姿势为基准。传感器读数仅在当前页面内使用。

「其他海外本科」的[交互地球](scripts/satellite-earth.js)使用 NASA 的地表、云层和夜间灯光合成影像，按站点时段模拟白天、黄昏和夜晚的光照。地表和云层分开渲染，云影随光照方向偏移。鼠标跟随和拖动只绕倾斜地轴旋转。沿赤道方向拖动可连续查看不同经度，松手后短暂滑行，约 5 秒后恢复自转。左右键旋转，上下键微调，双击或按 Home 键复位。开启减少动态效果时保留手动旋转，关闭跟随、惯性和自转。

「美国夏校」按站点时段切换普林斯顿大学拿骚楼的三张实拍照片。日景和夕照取自 Cannon Green 草坪一侧，夜景展示另一侧的正门。每张照片均有 1600 和 3200 像素宽的版本。[分层视差](scripts/princeton.js)以钟楼中轴、山墙尖顶和墙脚为基准对齐三张照片，分别控制树冠、钟楼、墙面、窗格和地面的位移。[图片来源与授权](assets/images/README.md#satellite-earth-and-princeton)。

「其他海外本科」的地球绕倾斜的地轴自转，约 48 秒一周。进入该屏时，飞机沿[垂直于地轴的圆形轨道](scripts/orbit.js)绕行四分之一圈，停在地球正面中央，机头顺着切线向右下方。向下翻页时，飞机快速绕行四分之三圈，从地球左侧向下飞往美国夏校，沿用当前时段的纸张颜色。地球随本屏一起滚动，机身和半环形尾迹在地球背面时会被遮挡。

云层、地球、维港和校园照片离开视口或页面进入后台时暂停更新。末屏的 231 枚校徽分成四组，仅在该屏可见时浮动。开启系统的减少动态效果后，场景静止，纸飞机保留各屏的固定位置。WebGL 2 不可用时，美国、香港和英国本科页仍可独立显示视差，地球和普林斯顿校园显示对应的静态图。

模型比对页保留[英国街区三维模型](scripts/oxford.js)，可从侧面或高处观察学院楼、塔楼、中央圆顶、坡屋顶和围墙。该页也保留地球原版固定视角的材质和轨道，用于对照旧图。

[模型比对页](https://cyx728.github.io/AdmitSync/tests/home-models.html)可切换六张参考图、查看白模、[检查中环楼群与渡轮](https://cyx728.github.io/AdmitSync/tests/home-models.html#central)、[鸟瞰英国街区](https://cyx728.github.io/AdmitSync/tests/home-models.html#britain)或[转到地球背面](https://cyx728.github.io/AdmitSync/tests/home-models.html#earth)。分数按原始分辨率比较初始正面渲染和参考图的亮度 SSIM，采用 11 × 11 高斯窗口、标准差 1.5，结果乘以 100。原图参与材质制作，分数只反映该视角的画面一致性，无法衡量独立建模精度、动画中每一帧或背面还原度。

## 院校地图

[院校地图](pages/university-map.html)收录 231 所院校，可按中英文校名、当地名称或常用缩写搜索。点击院校标记后选择「周边信息」，或直接搜索学校，均可进入同一面板。交通页在 220 个国际机场和 584 个主要城市中按 150 公里直线距离筛选，同时显示 IATA 与 ICAO 代码。面板底部仍可在新标签页打开该校申请时间线。

### 校园周边数据

[生活设施与机构样本](data/campus-places.json)以校区坐标为中心，筛选直线距离不超过 2.5 公里的具名地点。点名称可在站内定位，点右侧的「Google 地图 ↗」可按经纬度打开对应位置。院校、机场和城市也提供 Google 地图链接。

周边数据来自 [OpenStreetMap](https://www.openstreetmap.org/copyright) 的 Overpass 查询结果及 [OpenFreeMap](https://openfreemap.org/) 提供的 [OpenMapTiles](https://openmaptiles.org/) 矢量数据。© OpenStreetMap contributors，衍生地点数据按 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供。

- 每校每类列出至多 5 条记录，公司与机构至多 9 条。按类别优先保留医院、商场、轨道交通等，按名称去重，按直线距离展示。面状地点采用数据源的代表点，实际步行距离会有差异。
- 仅当便利店明确标注 `opening_hours=24/7` 时才纳入全天筛选。数据为 2026 年 12 月整理的静态样本，未收录不代表当地没有该设施。
- [地区指标](data/campus-regions.json)中的安全得分与地区就业率采用 [OECD Regional Well-Being](https://www.oecdregionalwellbeing.org/) 工作簿的 Score_Last、Indicator_Last 和 Reference_year。新西兰等地区仅有较早年份的数据。地区就业率和学校毕业生去向分开列出。
- 治安统计另参考 [美国州级暴力犯罪率汇总](https://en.wikipedia.org/wiki/List_of_U.S._states_and_territories_by_violent_crime_rate)、[英国 ONS 2025 年 12 月表 P3](https://www.ons.gov.uk/peoplepopulationandcommunity/crimeandjustice/datasets/policeforceareadatatables) 和[香港警务处年报](https://www.police.gov.hk/info/review/2025/html/en/hkpf_04.html)。部分学校只提供[世界银行全国指标](https://data.worldbank.org/indicator/VC.IHR.PSRC.P5)，各地定义不同，不进行跨国排名。
- 发展指标采用 [Global Data Lab 2023 年地区人类发展指数](https://globaldatalab.org/shdi/table/shdi/) 或其国家值，香港采用 [UNDP](https://hdr.undp.org/data-center/country-insights#/ranks) 数据。学校对应地图中所标的校区，跨校区学校不合并多个地区。
- 就业方向由[周边模块](scripts/neighborhood.js)将机构类型与[现有学科和就业资料](data/university-outcomes.json)匹配。仅供寻找实习线索，不推断雇佣关系、岗位空缺或个人录取概率。

点位和补充申请日程保存在 [university-map.json](data/university-map.json)。院校坐标逐项保留出处，机场坐标来自 [OurAirports](https://ourairports.com/data/)，取与所列校区相关的客运机场。主要城市来自 [Natural Earth 1:10m Populated Places](https://www.naturalearthdata.com/downloads/10m-cultural-vectors/10m-populated-places/)，按五万以上人口或行政首府筛选。地图使用 [OpenStreetMap](https://www.openstreetmap.org/copyright) 底图和 [Leaflet](https://leafletjs.com/)，弹窗附校园照片署名与许可。

## 本地预览

账号服务可选。独立预览时，页面会自动检测同一本地主机的 8787 端口，连接成功后显示账号入口。没有后端时仍可使用原有静态功能。登录后点击头像进入[我的申请](pages/flags.html)，可查看各类存储数量、固定时间线和标记对比，在底部单独编辑资料、修改密码或管理联系方式。首次登录会将本机已有的院校与夏校标记、固定倒计时、个人偏好和筛选条件与云端合并，保留原访客记录。断网修改会在同一账号恢复连接后继续同步。跨设备同步需连接同一后端。在「我的申请」顶部可以更换背景图、填写最多 150 字的个人介绍，或按完整用户名发送好友申请。好友需双方确认，默认只看到用户名。在「好友 → 好友可见范围」中可分别开放已标记本科院校、夏校、固定倒计时、头像、背景图和个人介绍。每项开关独立保存，对所有已确认好友生效。倒计时标题可能包含校名或项目名。详见 [Flyn 账号与申请同步 API 交接](API.md)。

Windows 双击 [`start.bat`](start.bat)，macOS 双击 [`start.command`](start.command)。脚本优先使用可用的 Python 3，也可自动使用 Node.js。它会启动本地静态服务器并打开默认浏览器。关闭启动窗口可停止预览。

也可在仓库根目录运行以下命令。终端会显示实际访问地址，默认端口被占用时会自动选用可用端口。

```sh
python scripts/serve.py
```

### 更新首页静态资源

首页直接使用仓库内的字体和图片，预览与发布时无需构建。修改对应素材后，在仓库根目录重新生成并一并提交产物。

- 修改首页、账号页、导航栏文案或项目名称后，运行 `python scripts/subset-home-fonts.py`（需要 fonttools 和 Brotli）。脚本从原版普惠体生成首页和账号页共用的 WOFF2 和 WOFF 子集，并更新 CSS 中的字体版本号。同步更新两个页面引用的样式表版本号。固定倒计时的扩展字符按需加载。账号页输入的其他字符使用系统字体，首页仍保留完整字体回退。
- 修改旧版夏校模型、标记或校徽模型后，运行 `node scripts/bake-home.cjs`（需要 Playwright、Chrome 和 sharp）。脚本按原画布尺寸导出无损 WebP 并校验像素。纸飞机和四层校徽的运动仍由浏览器控制。
- 重新导出美英校园照片时，按校园照片表中的顺序下载六张原始 JPEG，安装 FFmpeg 后运行 `node scripts/bake-courts.cjs mit-day.jpg mit-sunset.jpg mit-night.jpg kings-day.jpg kings-sunset.jpg kings-night.jpg`。脚本检查文件重复并等比缩放至多 3840 像素宽。替换原片时需同步更新 `scripts/campus-views.js` 中的轮廓、定位点与署名，并运行 `node --test tests/home-assets.test.cjs` 校验。
- 如需重新导出维港照片，下载上表的原始 JPEG 后，用安装了 FFmpeg 的电脑运行 `node scripts/bake-central.cjs day.jpg sunset.jpg night.jpg`。脚本生成全尺寸和 1920 像素宽的 WebP，接近香港本科页时，网页按屏幕尺寸选择分辨率，优先准备当前时段，再缓存其余场景。在本页切换时段会复用已有图层，连续选择时从当前混合画面接续过渡。用 `node --test tests/daylight.test.cjs` 检查时段、缓存有效期、分层轮廓、画面过渡和纸飞机配色。
- 旧版中环三维模型仅在模型比对页中保留。修改该模型后，运行 `node --test tests/central.test.cjs` 核对相机、射线命中、裁切和纸飞机路线，再打开 `tests/home-models.html#central` 检查原机位、平移和白模。旧版维港 SVG 与导出脚本保留供对照，首页无需加载或重新生成这些图层。

## GitHub Pages

在仓库的 **Settings → Pages** 中选择 **Deploy from a branch**，将发布源设为 `main` 分支的 `/(root)`。站点使用相对路径，`.nojekyll` 让 GitHub Pages 直接发布仓库里的静态文件。[GitHub Pages 发布源文档](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## 访问与点击统计

Umami Cloud 统计页面浏览量及下表中的操作。统计脚本在 `https://cyx728.github.io/AdmitSync/` 下加载，本地预览、其他站点以及浏览器启用 DNT 或 GPC 时跳过。发送的站内页面地址省略查询参数和片段。点击事件使用固定字段，无需读取用户输入或外链完整地址。[统计配置](scripts/main.js) · [Umami 跟踪配置](https://docs.umami.is/docs/tracker-configuration)

| 事件 | 触发操作 | 属性 |
| --- | --- | --- |
| `site-navigation-click` | 点击顶栏导航或首页入口 | `destination`（站内路径）、`entry`（入口位置） |
| `language-change` | 切换中英文 | `language` |
| `summer-application-click` | 点击夏校「去申请」进入申请页 | `programId`、`sourceId` |
| `summer-source-click` | 点击项目介绍、资料说明或时间线浮窗中的来源链接 | `sourceId`，链接属于具体项目时附 `programId` |
| `summer-program-expand` | 展开项目介绍 | `programId` |
| `summer-flag-change` | 设置或取消项目标记 | `programId`、`flagged`（当前状态） |
| `summer-filter-apply` | 在表头对话框应用筛选或排序 | `field`（列）、`filtered`（该列是否有筛选）、`order` |
| `summer-filter-reset` | 重置筛选和排序 | 无 |

在 Umami 中打开 AdmitSync 的 **Realtime** 可查看实时入站事件，打开 **Events** 可按事件和属性查看汇总。发布后可打开正式站点，点击一个夏校申请入口，再核对 `summer-application-click` 的 `programId`。[Umami 事件文档](https://docs.umami.is/docs/track-events)

更换统计站点时，在 `scripts/main.js` 更新 `umamiWebsiteId` 为新站点跟踪代码中的 `data-website-id`。清空该值可关闭统计。[Umami 安装文档](https://docs.umami.is/docs/collect-data)

## 夏校数据

夏校页读取[原有数据库](data/us-summer.json)与[补充数据库](data/us-summer-supplement.json)。SSP 的四个研究方向可在同一行内展开查看。日期格式为 `YYYY-MM-DD` 或 `YYYY-MM`，月份格式用于官方只公布到月份的事件。

时间节点可用 `time` 记录官方公布的当地时间，格式为 `HH:MM`。`timeZone` 使用 IANA 时区名称，可在数据集、事件或节点上指定。只有日期时以当天当地零时计算时间差，只有月份时以图上节点对应日期的当地零时为参考。

项目字段和事件通过来源标识关联到官方出处。维护日期时同时保留主办方公布的精度和适用的申请类别。根据公开资料整理的项目分类或申请难度标注为推断。

## 仓库贡献者

[About 页面](pages/about.html)读取随站点发布的[贡献者名单](data/contributors.json)，按 GitHub Insights → Contributors 的提交数降序显示头像、显示名称和用户名。推送到 `main` 后和每天定时运行的 [GitHub Actions 工作流](.github/workflows/sync-contributors.yml)从 GitHub 贡献活动统计接口同步名单。有变更时，工作流更新文件并请求 GitHub Pages 重新发布。统计暂不可用时保留上次成功同步的名单。[GitHub 贡献活动统计接口文档](https://docs.github.com/en/rest/metrics/statistics#get-all-contributor-commit-activity)
