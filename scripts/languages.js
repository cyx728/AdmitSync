"use strict";

const admitSyncLanguages = {
    "zh-CN": {
      navigation: "主导航",
      language: "语言",
      home: "主页",
      campusMap: "院校地图",
      campusMapTitle: "院校地图 | AdmitSync",
      campusTimelineTitle: "院校申请时间线 | AdmitSync",
      undergraduate: "美国本科",
      undergraduateTitle: "美国本科 | AdmitSync",
      undergraduateIntro: "对照 2027 年秋季本科新生申请。表内收录 2027 QS 世界大学排名中位次最高的 50 所美国院校，以及 2027 U.S. News 文理学院榜单中排名最高的 30 所非军事院校。",
      roundEA: "提前行动。提前提交、提前获知结果，录取后可继续比较其他学校的录取与资助。",
      roundREA: "限制性提前行动。录取后可自由选择入学，但同期申请其他学校的提前轮次可能受限，例外由各校规定。",
      roundED: "提前决定。ED I 和 ED II 是不同批次，录取后须按协议入学并撤回其他申请。",
      roundRD: "常规申请。按学校的常规截止时间提交，多在次年春季放榜。MIT 将常规轮次称为 RA。",
      roundRolling: "滚动录取。材料齐全后陆续审核和通知，每位申请者的放榜日可能不同。",
      roundPriority: "优先日期。按时提交可获得优先审核、奖学金考虑或明确的放榜时限，具体权益和最终截止日以各校为准。",
      roundUC: "加州大学统一申请。各校区共用 UC Application 和提交窗口，由各校区分别审理并公布结果。",
      universityControls: "点按 ▸ 查看各轮截止、放榜及适用条件。点按带 ↗ 的校名打开官方申请页。表头可筛选和排序。",
      fallAdmissionsTimeline: "秋季入学申请时间线",
      university: "学校名称",
      schoolType: "学校类型",
      rounds: "申请轮次",
      platform: "申请平台",
      region: "州／特区",
      collegeRank: "排名",
      enrollment: "确认入学",
      universityTimelineHelp: "QS 为 2027 世界大学综合排名。U.S. News 采用 2027 美国最佳大学榜，综合性大学与文理学院分别排名。= 表示并列。约略日期和「最迟」日期沿用官网口径，滚动放榜见展开说明。点按时间节点可查来源及时间差。Flag 保存在当前浏览器。",
      universityScope: "表内日期适用于所列校区的本科新生。专业补件、作品集、奖助学金和其他特殊申请路径可另设截止日，以招生办和申请门户公告为准。",
      universityFilterEmpty: "没有符合筛选条件的学校。可调整表头筛选。",
      universityNoScript: "请启用 JavaScript 查看学校和时间线。",
      universityCatalogLoading: "正在读取本科数据…",
      universityCatalogError: "本科数据读取失败，请刷新页面重试。",
      universityCatalogFileError: "请从网站或本地静态服务器打开此页面，以读取本科数据。",
      hkUndergraduate: "香港本科",
      hkUndergraduateTitle: "香港本科 | AdmitSync",
      hkIntro: "对照香港八所教资会资助大学的 2027 年秋季本科新生申请。时间线采用国际学历直申日程。",
      hkDirect: "持国际学历的申请者通常通过各校系统直接提交。优先批或提前批先审，常规批及延长批按学校公布的轮次办理。",
      hkRolling: "滚动审核。部分学校从某月起陆续发出录取，答复期限按个人录取通知计算。",
      hkLocal: "香港中学文凭考试申请者按联招（JUPAS）的资格和日程办理。符合香港本地身份且使用其他学历的申请者查阅各校的非联招路径。",
      hkGaokao: "内地高考路径按各校规定办理。申请系统和日程可与国际学历直申不同。",
      hkCampus: "主要校区",
      hkFunding: "资助类别",
      hkScope: "国际学历直申日期适用于表中所列的申请身份。面试、作品集、奖学金及个别专业的要求见各校公告。",
      ukUndergraduate: "英国本科",
      ukUndergraduateTitle: "英国本科 | AdmitSync",
      ukIntro: "对照 2027 年秋季本科新生申请。表内收录 2027 QS 世界大学排名中位次最高的 50 所英国院校。",
      ukEarly: "10 月截止。牛津、剑桥，以及多数医学、牙医和兽医学课程适用较早的 UCAS 期限。",
      ukEqual: "平等审理截止。大多数课程在 1 月接受按时递交的申请，并给予平等审理。此后是否继续收件取决于课程余额。",
      ukDecision: "放榜与答复。学校可提前发出结果。UCAS 的最迟审理日期和答复期限取决于递交时间以及收到全部结果的日期。",
      ukClearing: "补录（Clearing）。仍在招生的课程会公布空位，申请者可通过 UCAS 查询并按课程要求申请。",
      overseasUndergraduate: "其他海外本科",
      overseasUndergraduateTitle: "其他海外本科 | AdmitSync",
      overseasIntro: "对照 2027 年其他海外院校的本科申请，按国家与地区筛选院校及官方申请日程。",
      overseasScope: "所列日期适用于各校标明的入学季、学历或专业。招生轮次、授课语言、奖助资格与答复期限以对应路径的官网为准。",
      overseasCountry: "国家／地区",
      overseasAdmissionsTimeline: "本科入学申请时间线",
      overseasOtherMilestones: "答复／入学",
      ukRegion: "地区",
      ukReply: "答复录取",
      ukScope: "各校中标有 10 月特殊专业期限的行，具体适用课程以 UCAS 和学校招生页为准。校内测试、作品集与面试可有独立日程。",
      regionalTimelineHelp: "QS 为 2027 世界大学综合排名，= 表示并列。点按时间节点可查日期依据、当地时间与时间差。Flag 保存在当前浏览器。",
      flagComparison: "标记对比",
      flagComparisonTitle: "Flag 对比 | AdmitSync",
      flagHeading: "已标记项目对比",
      flagIntro: "同一条时间轴显示你在各申请表标记的本科院校和夏校项目。点按实心旗标可以取消标记。",
      flagTimeline: "已标记项目时间线",
      flagProgram: "院校／项目",
      flagCatalog: "来源表",
      flagType: "类型",
      flagSession: "答复／活动",
      flagHelp: "时间节点保留原表的日期精度、当地时间和来源。标记保存在当前浏览器。",
      flagNoScript: "请启用 JavaScript 查看已标记的项目。",
      flagEmpty: "还没有已标记的院校或项目。请在任一申请表中点按空心旗标。",
      flagFilterEmpty: "当前筛选下没有符合条件的已标记项目。",
      flagCatalogLoading: "正在读取各申请表和已标记项目…",
      flagCatalogError: "未能读取申请表。请刷新页面重试。",
      flagCatalogFileError: "请从网站或本地静态服务器打开此页面，以读取各表的已标记项目。",
      flagCatalogPartial: "部分申请表未能载入。页面显示已载入的标记，刷新可重试。",
      summer: "美国夏校",
      summerTitle: "美国夏校 | AdmitSync",
      summerIntro: "美国夏校通常在秋冬开放申请，春季公布录取结果，暑期开展活动。选项目时，可先核对年级、先修课和国际生适用的截止日。",
      about: "关于",
      aboutTitle: "关于 | AdmitSync",
      aboutHeading: "关于 AdmitSync",
      aboutPurpose: "AdmitSync 面向国际申请者整理本科和夏校信息，把各项目的关键日期放在同一条时间线上，方便比较日程、发现时间冲突并核对申请要求。",
      aboutTimelineHeading: "申请时间线",
      aboutTimeline: "本科表覆盖美国、香港和英国的 2027 年秋季入学申请。美国夏校表可对照申请、放榜和活动日期。展开条目可查看双语说明，点按名称可打开官方申请页。",
      aboutComparison: "点按时间节点可查看当地时间及时间差。用 Flag 标记感兴趣的院校或项目，再打开 Flag 对比页在同一条时间轴上查看。标记保存在当前浏览器。",
      aboutSourcesHeading: "数据与出处",
      aboutSources: "日期和项目说明来自主办方公布的材料。时间线保留原始日期精度，并在浮窗里提供出处。基于资料整理得出的项目分类或申请难度会标注为推断。",
      aboutProject: "AdmitSync 是可直接托管在 GitHub Pages 的静态站点。项目数据以 JSON 保存，与页面和应用脚本一起维护。",
      aboutAnalyticsHeading: "访问统计",
      aboutAnalytics: "正式站点使用 Umami Cloud 统计页面访问和关键操作。点击事件使用项目编号等固定字段，统计脚本不使用 Cookie。",
      aboutAnalyticsPrivacy: "Umami 隐私政策",
      aboutRepositoryLink: "查看项目仓库",
      aboutContributorsHeading: "贡献者",
      aboutContributorsLoading: "正在读取贡献者名单…",
      aboutContributorsEmpty: "GitHub 暂无可显示的贡献者账号。",
      aboutContributorsError: "暂时无法读取名单，可以到 GitHub 查看贡献记录。",
      aboutContributorsLink: "查看 GitHub 贡献记录",
      login: "登录",
      loginTitle: "登录 | AdmitSync",
      loginStatus: "AdmitSync 当前开放浏览，标记保存在此浏览器中。",
      seasonTimeline: "申请时间线",
      application: "申请",
      decision: "放榜",
      session: "活动",
      approximate: "月份或约略日期",
      unknownWindowStart: "起点未确认",
      unknownWindowStartDetail: "起始日期未确认。右侧节点显示已有出处的截止时间。",
      today: "今天",
      index: "序号",
      program: "项目名称",
      organizer: "承办组织",
      format: "项目类型",
      subject: "学科类型",
      difficulty: "申请难度",
      timeline: "时间线",
      timelineControls: "点按 ▸ 展开项目介绍，点按带 ↗ 的项目名称打开申请页。表头的筛选键可筛选和排序。",
      timelineHelp: "悬停或点按可查看出处，时间节点同时显示时间差。Flag 标记保存在本浏览器。",
      filterLabels: "要显示的标签",
      selectAllLabels: "全选",
      selectNoLabels: "全不选",
      sortLabel: "排序",
      sortDefault: "恢复目录顺序",
      sortKeep: "保留当前排序",
      sortAscending: "A–Z（中文按拼音）",
      sortDescending: "Z–A（中文按拼音）",
      sortSubjectAscending: "按主学科 A–Z",
      sortSubjectDescending: "按主学科 Z–A",
      sortDifficultyAscending: "难度从低到高",
      sortDifficultyDescending: "难度从高到低",
      filterCancel: "取消",
      filterApply: "应用",
      filterReset: "重置筛选",
      filterEmpty: "没有符合筛选条件的项目。可调整表头筛选。",
      summerSearch: "搜索夏校",
      summerSearchHint: "项目、学校、学科",
      summerSearchResults: "共 {count} 个匹配项目",
      summerSearchEmpty: "没有匹配的项目。可换个关键词或调整筛选。",
      summerDatesPending: "2027 日程待确认",
      applicantIdentity: "申请身份",
      applicantAll: "全部",
      applicantUS: "美国公民／绿卡",
      applicantInternational: "国际申请者",
      applicantScope: "学校可能另按签证、就读地或居住地划分资格及截止日期。身份待核对的项目只在「全部」中显示。",
      applicantNoDates: "当前目录暂无适用于此身份的日期",
      noScript: "请启用 JavaScript 查看项目和时间线。",
      catalogLoading: "正在读取夏校数据…",
      catalogError: "夏校数据读取失败，请刷新页面重试。",
      catalogFileError: "请通过 GitHub Pages 或本地静态服务器打开此页面，以读取夏校数据。",
      closeSource: "关闭来源详情",
    },
    "en-US": {
      navigation: "Primary navigation",
      language: "Language",
      home: "Home",
      campusMap: "School Map",
      campusMapTitle: "School Map | AdmitSync",
      campusTimelineTitle: "School Admissions Timeline | AdmitSync",
      undergraduate: "U.S. Undergraduate",
      undergraduateTitle: "U.S. Undergraduate | AdmitSync",
      undergraduateIntro: "Compare first-year admission for fall 2027 at the 50 highest-ranked U.S. institutions in the 2027 QS World University Rankings and the 30 highest-ranked civilian institutions on the 2027 U.S. News National Liberal Arts Colleges list.",
      roundEA: "Early Action applicants apply and hear back early. Admitted students can compare other offers and financial aid.",
      roundREA: "Restrictive Early Action or Single-Choice Early Action is nonbinding and limits which other early applications you can submit. Each college publishes its own exceptions.",
      roundED: "Early Decision is binding. ED I and ED II are separate rounds. If admitted, you agree to enroll and withdraw your other applications under the terms of the agreement.",
      roundRD: "Regular Decision is the standard round, with decisions generally released in spring. MIT calls this round Regular Action (RA).",
      roundRolling: "Rolling admission decisions are released as completed applications are reviewed. Notification dates vary by applicant.",
      roundPriority: "Applying by a priority date may affect review, scholarship consideration, or notification. Check each school's terms and final deadline.",
      roundUC: "University of California campuses share the UC Application and filing period. Each campus reviews applications and releases decisions separately.",
      universityControls: "Select ▸ to see deadlines, decisions, and eligibility by round. Select a school name with ↗ to open its official application page. Use the column filters to filter and sort.",
      fallAdmissionsTimeline: "fall admission timeline",
      university: "Institution",
      schoolType: "School type",
      rounds: "Rounds",
      platform: "Application",
      region: "State/D.C.",
      collegeRank: "Rank",
      enrollment: "Reply",
      universityTimelineHelp: "QS shows 2027 overall world ranks. U.S. News shows 2027 ranks for National Universities or National Liberal Arts Colleges, according to each school’s category. = marks a tie. Approximate dates and “by” dates follow the official wording. See expanded rows for rolling decisions. Select timeline points for sources and time differences. Flags are saved in this browser.",
      universityScope: "Dates apply to first-year applicants at the listed campuses. Check the admissions office and applicant portal for deadlines for program supplements, portfolios, aid, and special admission pathways.",
      universityFilterEmpty: "No institutions match. Adjust the column filters to see more schools.",
      universityNoScript: "Enable JavaScript to see the institutions and timeline.",
      universityCatalogLoading: "Loading undergraduate admissions data…",
      universityCatalogError: "The undergraduate data could not be loaded. Reload the page to try again.",
      universityCatalogFileError: "Open this page on the website or through a local static server to load the undergraduate data.",
      hkUndergraduate: "Hong Kong Undergraduate",
      hkUndergraduateTitle: "Hong Kong Undergraduate | AdmitSync",
      hkIntro: "Compare fall 2027 first-year admission at Hong Kong’s eight UGC-funded universities. The timeline follows the direct application route for international qualifications.",
      hkDirect: "International qualification holders generally apply through the university’s own portal. Universities assess priority or early rounds first and publish dates for their main and extended rounds.",
      hkRolling: "Some universities release offers on a rolling basis. Each offer letter specifies when to reply.",
      hkLocal: "HKDSE applicants should check eligibility and dates through JUPAS. Hong Kong local applicants with other qualifications should check the university’s local non-JUPAS route.",
      hkGaokao: "Universities publish separate requirements for mainland Gaokao applicants. Their application portals and dates may differ from the international qualifications route.",
      hkCampus: "Main campus",
      hkFunding: "Funding",
      hkScope: "The direct application dates apply to the international qualifications route shown. Check with each university for interviews, portfolios, scholarships, and course requirements.",
      ukUndergraduate: "UK Undergraduate",
      ukUndergraduateTitle: "UK Undergraduate | AdmitSync",
      ukIntro: "Compare fall 2027 first-year admission at the 50 highest-ranked UK institutions in the 2027 QS World University Rankings.",
      ukEarly: "The October UCAS deadline applies to Oxford, Cambridge, and most courses in medicine, dentistry, and veterinary medicine or science.",
      ukEqual: "Most courses offer equal consideration for applications received by the January deadline. Later applications depend on whether the course still has places.",
      ukDecision: "Universities can issue decisions early. UCAS decision and reply deadlines depend on when you applied and when you received all your decisions.",
      ukClearing: "Clearing lists courses with places available. Check UCAS and follow the course provider’s application instructions.",
      overseasUndergraduate: "Other Overseas Undergraduate",
      overseasUndergraduateTitle: "Other Overseas Undergraduate | AdmitSync",
      overseasIntro: "Compare 2027 first-year admission at overseas universities by country or region and track their published application dates.",
      overseasScope: "Dates apply to the listed intake, qualification or programme. Check the corresponding admissions site for rounds, teaching language, financial aid and reply deadlines.",
      overseasCountry: "Country or region",
      overseasAdmissionsTimeline: "Undergraduate admissions timeline",
      overseasOtherMilestones: "Reply or entry",
      ukRegion: "Nation",
      ukReply: "Reply to offers",
      ukScope: "Check UCAS and the university to see which courses use the October deadline. Tests, portfolios, and interviews may have their own dates.",
      regionalTimelineHelp: "QS gives the 2027 overall world rank. = marks a tie. Select timeline points for their source, local time, and time difference. Flags are saved in this browser.",
      flagComparison: "Flagged",
      flagComparisonTitle: "Flagged comparison | AdmitSync",
      flagHeading: "Compare flagged programmes",
      flagIntro: "See the undergraduate institutions and summer programmes you flagged on one timeline. Select a filled flag to unflag an entry.",
      flagTimeline: "Flagged programme timeline",
      flagProgram: "Institution or programme",
      flagCatalog: "Catalogue",
      flagType: "Type",
      flagSession: "Reply or session",
      flagHelp: "Timeline points retain their source, local time, and date precision. Flags are stored in this browser.",
      flagNoScript: "Enable JavaScript to view flagged programmes.",
      flagEmpty: "You have no flagged institutions or programmes yet. Select the outline flag in any application table.",
      flagFilterEmpty: "No flagged entries match the current filters.",
      flagCatalogLoading: "Loading application tables and flagged entries…",
      flagCatalogError: "The application tables could not be loaded. Reload the page to try again.",
      flagCatalogFileError: "Open this page on the website or through a local static server to load your flagged entries.",
      flagCatalogPartial: "Some application tables could not be loaded. Flags from available tables appear here. Reload the page to try again.",
      summer: "U.S. Summer Programs",
      summerTitle: "U.S. Summer Programs | AdmitSync",
      summerIntro: "U.S. summer programs typically open applications in fall or winter, release decisions in spring, and hold sessions in summer. Check grade eligibility, coursework requirements, and the deadline for international applicants.",
      about: "About",
      aboutTitle: "About | AdmitSync",
      aboutHeading: "About AdmitSync",
      aboutPurpose: "AdmitSync organizes undergraduate and summer program information for international applicants. Its timelines make it easier to compare schedules, spot conflicts, and check requirements with organizers.",
      aboutTimelineHeading: "Application timelines",
      aboutTimeline: "The undergraduate tables cover fall 2027 applications in the U.S., Hong Kong, and the UK. The U.S. summer table compares application, decision, and session dates. Expand an entry for bilingual details or select its name to open the official application page.",
      aboutComparison: "Timeline points show local times and how far away each event is. Flag institutions or programs of interest and open the Flagged page to see them on one timeline. Flags are stored in this browser.",
      aboutSourcesHeading: "Data and sources",
      aboutSources: "Dates and program descriptions come from materials published by the organizers. Timeline points preserve the precision of the published date and link to their sources. Program categories and selectivity ratings inferred from those materials are marked as such.",
      aboutProject: "AdmitSync is a static site that can be hosted directly on GitHub Pages. Program data lives in JSON alongside the pages and scripts.",
      aboutAnalyticsHeading: "Site analytics",
      aboutAnalytics: "The public site uses Umami Cloud to count page views and selected interactions. Click events use fixed fields such as program IDs. The tracker does not use cookies.",
      aboutAnalyticsPrivacy: "Umami privacy policy",
      aboutRepositoryLink: "View the project repository",
      aboutContributorsHeading: "Contributors",
      aboutContributorsLoading: "Loading contributors…",
      aboutContributorsEmpty: "GitHub has no contributor accounts to display yet.",
      aboutContributorsError: "The list could not be loaded. You can check the contribution history on GitHub.",
      aboutContributorsLink: "View contribution history on GitHub",
      login: "Log in",
      loginTitle: "Log in | AdmitSync",
      loginStatus: "AdmitSync is open to browse. Flags are stored in this browser.",
      seasonTimeline: "application timeline",
      application: "Applications",
      decision: "Decisions",
      session: "Sessions",
      approximate: "Month or approximate date",
      unknownWindowStart: "Start unconfirmed",
      unknownWindowStartDetail: "The start date is unconfirmed. The right endpoint shows the deadline given by the source.",
      today: "Today",
      index: "No.",
      program: "Program",
      organizer: "Organizer",
      format: "Type",
      subject: "Subject",
      difficulty: "Difficulty",
      timeline: "Timeline",
      timelineControls: "Select ▸ to expand program details. Select a program name with ↗ to open its application page. Use the column filters to filter and sort programs.",
      timelineHelp: "Hover or tap to see the source. Timeline points also show the time difference. Flags are saved in this browser.",
      filterLabels: "Labels to show",
      selectAllLabels: "Select all",
      selectNoLabels: "Deselect all",
      sortLabel: "Sort",
      sortDefault: "Restore catalog order",
      sortKeep: "Keep current order",
      sortAscending: "A–Z",
      sortDescending: "Z–A",
      sortSubjectAscending: "Primary subject A–Z",
      sortSubjectDescending: "Primary subject Z–A",
      sortDifficultyAscending: "Difficulty: low to high",
      sortDifficultyDescending: "Difficulty: high to low",
      filterCancel: "Cancel",
      filterApply: "Apply",
      filterReset: "Reset filters",
      filterEmpty: "No programs match. Adjust the column filters to see more programs.",
      summerSearch: "Search programs",
      summerSearchHint: "Program, school, or subject",
      summerSearchResults: "{count} matching programs",
      summerSearchEmpty: "No matching programs. Try another keyword or change the filters.",
      summerDatesPending: "2027 schedule pending",
      applicantIdentity: "Applicant status",
      applicantAll: "All",
      applicantUS: "U.S. citizen / green card",
      applicantInternational: "International applicants",
      applicantScope: "Eligibility and deadlines may also depend on visa status, where you attend school, or where you live. Select All to include programs with unverified eligibility.",
      applicantNoDates: "No dates are listed for this applicant status",
      noScript: "Enable JavaScript to view programs and the timeline.",
      catalogLoading: "Loading summer program data…",
      catalogError: "The summer program data could not be loaded. Reload the page to try again.",
      catalogFileError: "Open this page through GitHub Pages or a local static server to load the summer program data.",
      closeSource: "Close source details",
    },
  };

admitSyncLanguages.map = {
    "zh-CN": {
      mapLabel: "院校交互地图", searchLabel: "搜索院校", suggestions: "匹配院校",
      placeholder: "搜索院校名称，例如 MIT", search: "搜索", school: "院校", airport: "国际机场",
      airports: "国际机场", cities: "主要城市", legend: "地图图例", overview: "总览",
      noResults: "没有找到匹配院校。试试中文校名、英文校名或缩写。",
      searchPrompt: "输入一所院校的名称或缩写。", closeNearby: "关闭附近信息",
      radius: (km) => `直线距离 ${km} 公里以内`, distance: (km) => `${km} 公里`,
      noAirports: "此范围内暂无收录的国际机场。", noCities: "此范围内暂无收录的主要城市。",
      timeline: "申请时间线 ↗", photoMissing: "暂时无法显示校园照片。", photo: "校园照片",
      closePopup: "关闭地点详情", tileError: "底图暂时无法加载，仍可搜索并查看院校点位。",
      loading: "正在读取院校与机场点位…", loadError: "点位暂时无法加载，请刷新页面重试。",
      mapError: "地图组件暂时无法打开，请刷新页面重试。",
      fileError: "请通过 AdmitSync 网站或本地预览服务器打开地图。",
      selected: (name) => `已将地图居中到${name}，附近信息已更新。`,
      world: "查看所有院校和机场", zoomIn: "放大地图", zoomOut: "缩小地图",
    },
    "en-US": {
      mapLabel: "Interactive school map", searchLabel: "Search for a school", suggestions: "Matching schools",
      placeholder: "Search school names, e.g. MIT", search: "Search", school: "School", airport: "Intl. airport",
      airports: "International airports", cities: "Major cities", legend: "Map legend", overview: "Overview",
      noResults: "No matching school. Try its Chinese or English name or an abbreviation.",
      searchPrompt: "Enter a school name or abbreviation.", closeNearby: "Close nearby information",
      radius: (km) => `Within ${km} km, straight-line`, distance: (km) => `${km} km`,
      noAirports: "No international airports are listed within this radius.", noCities: "No major cities are listed within this radius.",
      timeline: "Admissions timeline ↗", photoMissing: "The campus photo is unavailable.", photo: "Campus photo",
      closePopup: "Close location details", tileError: "The basemap could not load. You can still search and view locations.",
      loading: "Loading schools and airports…", loadError: "Locations could not load. Reload the page to try again.",
      mapError: "The map could not open. Reload the page to try again.",
      fileError: "Open the map through AdmitSync or the local preview server.",
      selected: (name) => `Map centered on ${name}. Nearby information is available.`,
      world: "View all schools and airports", zoomIn: "Zoom in", zoomOut: "Zoom out",
    },
  };

admitSyncLanguages.campusTimeline = {
    "zh-CN": {
      title: "申请时间线", back: "← 返回院校地图", official: "学校招生官网 ↗", catalog: (name) => `查看${name}比较表 ↗`,
      year: (year) => `${year} 年秋季本科新生`, missing: "请从地图上的院校弹窗打开时间线。",
      loadError: "暂时读不到申请时间线。请刷新页面重试。", noDates: "当前没有已核实的日期，请到学校招生官网确认。",
      genericDate: "日期由学校确认", loading: "正在读取申请时间线…",
      fileError: "请通过 AdmitSync 网站或本地预览服务器打开申请时间线。",
    },
    "en-US": {
      title: "Admissions Timeline", back: "← Back to the school map", official: "Official admissions site ↗", catalog: (name) => `View the ${name} comparison ↗`,
      year: (year) => `Fall ${year} first-year admission`, missing: "Open a school’s timeline from its map popup.",
      loadError: "The timeline could not load. Reload the page to try again.", noDates: "Verified dates are unavailable here. Check the school’s admissions site.",
      genericDate: "Check with the school", loading: "Loading admissions timeline…",
      fileError: "Open the timeline through AdmitSync or the local preview server.",
    },
  };

const admitSyncUniversities = {
  "mit": {
    "zh-CN": "麻省理工学院",
    "en-US": "Massachusetts Institute of Technology",
    "abbreviation": "MIT"
  },
  "harvard": {
    "zh-CN": "哈佛大学",
    "en-US": "Harvard University"
  },
  "yale": {
    "zh-CN": "耶鲁大学",
    "en-US": "Yale University"
  },
  "princeton": {
    "zh-CN": "普林斯顿大学",
    "en-US": "Princeton University"
  },
  "stanford": {
    "zh-CN": "斯坦福大学",
    "en-US": "Stanford University"
  },
  "caltech": {
    "zh-CN": "加州理工学院",
    "en-US": "California Institute of Technology",
    "abbreviation": "Caltech"
  },
  "penn": {
    "zh-CN": "宾夕法尼亚大学",
    "en-US": "University of Pennsylvania",
    "abbreviation": "UPenn"
  },
  "duke": {
    "zh-CN": "杜克大学",
    "en-US": "Duke University"
  },
  "uchicago": {
    "zh-CN": "芝加哥大学",
    "en-US": "University of Chicago"
  },
  "hopkins": {
    "zh-CN": "约翰斯·霍普金斯大学",
    "en-US": "Johns Hopkins University",
    "abbreviation": "JHU"
  },
  "northwestern": {
    "zh-CN": "西北大学",
    "en-US": "Northwestern University"
  },
  "columbia": {
    "zh-CN": "哥伦比亚大学",
    "en-US": "Columbia University"
  },
  "cornell": {
    "zh-CN": "康奈尔大学",
    "en-US": "Cornell University"
  },
  "cmu": {
    "zh-CN": "卡内基梅隆大学",
    "en-US": "Carnegie Mellon University",
    "abbreviation": "CMU"
  },
  "brown": {
    "zh-CN": "布朗大学",
    "en-US": "Brown University"
  },
  "rice": {
    "zh-CN": "莱斯大学",
    "en-US": "Rice University"
  },
  "washu": {
    "zh-CN": "圣路易斯华盛顿大学",
    "en-US": "Washington University in St. Louis"
  },
  "vanderbilt": {
    "zh-CN": "范德堡大学",
    "en-US": "Vanderbilt University"
  },
  "berkeley": {
    "zh-CN": "加州大学伯克利分校",
    "en-US": "University of California, Berkeley",
    "abbreviation": "UCB"
  },
  "ucla": {
    "zh-CN": "加州大学洛杉矶分校",
    "en-US": "University of California, Los Angeles",
    "abbreviation": "UCLA"
  },
  "notre-dame": {
    "zh-CN": "圣母大学",
    "en-US": "University of Notre Dame"
  },
  "emory": {
    "zh-CN": "埃默里大学",
    "en-US": "Emory University"
  },
  "georgetown": {
    "zh-CN": "乔治城大学",
    "en-US": "Georgetown University"
  },
  "michigan": {
    "zh-CN": "密歇根大学安娜堡分校",
    "en-US": "University of Michigan-Ann Arbor"
  },
  "uva": {
    "zh-CN": "弗吉尼亚大学",
    "en-US": "University of Virginia",
    "abbreviation": "UVA"
  },
  "unc": {
    "zh-CN": "北卡罗来纳大学教堂山分校",
    "en-US": "University of North Carolina at Chapel Hill"
  },
  "usc": {
    "zh-CN": "南加州大学",
    "en-US": "University of Southern California",
    "abbreviation": "USC"
  },
  "georgia-tech": {
    "zh-CN": "佐治亚理工学院",
    "en-US": "Georgia Institute of Technology",
    "abbreviation": "Georgia Tech"
  },
  "nyu": {
    "zh-CN": "纽约大学",
    "en-US": "New York University",
    "abbreviation": "NYU"
  },
  "boston-college": {
    "zh-CN": "波士顿学院",
    "en-US": "Boston College"
  },
  "tufts": {
    "zh-CN": "塔夫茨大学",
    "en-US": "Tufts University"
  },
  "florida": {
    "zh-CN": "佛罗里达大学",
    "en-US": "University of Florida"
  },
  "ut-austin": {
    "zh-CN": "得克萨斯大学奥斯汀分校",
    "en-US": "University of Texas at Austin"
  },
  "uc-davis": {
    "zh-CN": "加州大学戴维斯分校",
    "en-US": "University of California, Davis"
  },
  "bu": {
    "zh-CN": "波士顿大学",
    "en-US": "Boston University",
    "abbreviation": "BU"
  },
  "wake-forest": {
    "zh-CN": "维克森林大学",
    "en-US": "Wake Forest University"
  },
  "villanova": {
    "zh-CN": "维拉诺瓦大学",
    "en-US": "Villanova University"
  },
  "rutgers": {
    "zh-CN": "罗格斯大学新布朗斯维克分校",
    "en-US": "Rutgers University–New Brunswick"
  },
  "case-western": {
    "zh-CN": "凯斯西储大学",
    "en-US": "Case Western Reserve University"
  },
  "rochester": {
    "zh-CN": "罗切斯特大学",
    "en-US": "University of Rochester"
  },
  "rockefeller": {
    "zh-CN": "洛克菲勒大学",
    "en-US": "Rockefeller University"
  },
  "rose-hulman": {
    "zh-CN": "罗斯霍曼理工学院",
    "en-US": "Rose–Hulman Institute of Technology"
  },
  "wpi": {
    "zh-CN": "伍斯特理工学院",
    "en-US": "Worcester Polytechnic Institute"
  },
  "stevens": {
    "zh-CN": "史蒂文斯理工学院",
    "en-US": "Stevens Institute of Technology"
  },
  "iowa": {
    "zh-CN": "爱荷华大学",
    "en-US": "University of Iowa"
  },
  "harvey-mudd": {
    "zh-CN": "哈维穆德学院",
    "en-US": "Harvey Mudd College"
  },
  "vassar": {
    "zh-CN": "瓦萨学院",
    "en-US": "Vassar College"
  },
  "wesleyan": {
    "zh-CN": "卫斯理大学",
    "en-US": "Wesleyan University"
  },
  "carleton": {
    "zh-CN": "卡尔顿学院",
    "en-US": "Carleton College"
  },
  "barnard": {
    "zh-CN": "巴纳德学院",
    "en-US": "Barnard College"
  },
  "smith": {
    "zh-CN": "史密斯学院",
    "en-US": "Smith College"
  },
  "macalester": {
    "zh-CN": "玛卡莱斯特学院",
    "en-US": "Macalester College"
  },
  "bucknell": {
    "zh-CN": "巴克内尔大学",
    "en-US": "Bucknell University"
  },
  "lafayette": {
    "zh-CN": "拉法耶特学院",
    "en-US": "Lafayette College"
  },
  "colorado-college": {
    "zh-CN": "科罗拉多学院",
    "en-US": "Colorado College"
  },
  "kenyon": {
    "zh-CN": "凯尼恩学院",
    "en-US": "Kenyon College"
  },
  "hampshire": {
    "zh-CN": "汉普郡学院",
    "en-US": "Hampshire College"
  },
  "babson": {
    "zh-CN": "巴布森学院",
    "en-US": "Babson College"
  },
  "risd": {
    "zh-CN": "罗德岛设计学院",
    "en-US": "Rhode Island School of Design"
  },
  "pratt": {
    "zh-CN": "普拉特学院",
    "en-US": "Pratt Institute"
  },
  "saic": {
    "zh-CN": "芝加哥艺术学院",
    "en-US": "School of the Art Institute of Chicago"
  },
  "sciences-po": {
    "zh-CN": "巴黎政治学院",
    "en-US": "Sciences Po",
    "abbreviation": "Sciences Po"
  },
  "ceu-cardenal-herrera": {
    "zh-CN": "CEU 卡德纳尔埃雷拉大学",
    "en-US": "CEU Cardenal Herrera University"
  },
  "uiuc": {
    "zh-CN": "伊利诺伊大学厄巴纳-香槟分校",
    "en-US": "University of Illinois Urbana-Champaign",
    "abbreviation": "UIUC"
  },
  "ucsd": {
    "zh-CN": "加州大学圣迭戈分校",
    "en-US": "University of California, San Diego",
    "abbreviation": "UCSD"
  },
  "penn-state": {
    "zh-CN": "宾夕法尼亚州立大学",
    "en-US": "Pennsylvania State University"
  },
  "uw": {
    "zh-CN": "华盛顿大学西雅图分校",
    "en-US": "University of Washington"
  },
  "purdue": {
    "zh-CN": "普渡大学",
    "en-US": "Purdue University"
  },
  "wisconsin": {
    "zh-CN": "威斯康星大学麦迪逊分校",
    "en-US": "University of Wisconsin-Madison"
  },
  "tamu": {
    "zh-CN": "得克萨斯农工大学",
    "en-US": "Texas A&M University"
  },
  "asu": {
    "zh-CN": "亚利桑那州立大学",
    "en-US": "Arizona State University"
  },
  "ucsb": {
    "zh-CN": "加州大学圣塔芭芭拉分校",
    "en-US": "University of California, Santa Barbara",
    "abbreviation": "UCSB"
  },
  "msu": {
    "zh-CN": "密歇根州立大学",
    "en-US": "Michigan State University"
  },
  "ohio-state": {
    "zh-CN": "俄亥俄州立大学",
    "en-US": "The Ohio State University"
  },
  "uci": {
    "zh-CN": "加州大学欧文分校",
    "en-US": "University of California, Irvine",
    "abbreviation": "UCI"
  },
  "maryland": {
    "zh-CN": "马里兰大学帕克分校",
    "en-US": "University of Maryland, College Park"
  },
  "minnesota": {
    "zh-CN": "明尼苏达大学双城分校",
    "en-US": "University of Minnesota Twin Cities"
  },
  "umass": {
    "zh-CN": "马萨诸塞大学阿默斯特分校",
    "en-US": "University of Massachusetts Amherst"
  },
  "dartmouth": {
    "zh-CN": "达特茅斯学院",
    "en-US": "Dartmouth College"
  },
  "pitt": {
    "zh-CN": "匹兹堡大学",
    "en-US": "University of Pittsburgh"
  },
  "williams": {
    "zh-CN": "威廉姆斯学院",
    "en-US": "Williams College"
  },
  "amherst": {
    "zh-CN": "阿默斯特学院",
    "en-US": "Amherst College"
  },
  "bowdoin": {
    "zh-CN": "鲍登学院",
    "en-US": "Bowdoin College"
  },
  "claremont-mckenna": {
    "zh-CN": "克莱蒙特麦肯纳学院",
    "en-US": "Claremont McKenna College"
  },
  "pomona": {
    "zh-CN": "波莫纳学院",
    "en-US": "Pomona College"
  },
  "swarthmore": {
    "zh-CN": "斯沃斯莫尔学院",
    "en-US": "Swarthmore College"
  },
  "wellesley": {
    "zh-CN": "韦尔斯利学院",
    "en-US": "Wellesley College"
  },
  "washington-lee": {
    "zh-CN": "华盛顿与李大学",
    "en-US": "Washington and Lee University"
  },
  "hamilton": {
    "zh-CN": "汉密尔顿学院",
    "en-US": "Hamilton College"
  },
  "davidson": {
    "zh-CN": "戴维森学院",
    "en-US": "Davidson College"
  },
  "grinnell": {
    "zh-CN": "格林内尔学院",
    "en-US": "Grinnell College"
  },
  "middlebury": {
    "zh-CN": "明德学院",
    "en-US": "Middlebury College"
  },
  "richmond": {
    "zh-CN": "里士满大学",
    "en-US": "University of Richmond"
  },
  "colby": {
    "zh-CN": "科尔比学院",
    "en-US": "Colby College"
  },
  "colgate": {
    "zh-CN": "科尔盖特大学",
    "en-US": "Colgate University"
  },
  "holy-cross": {
    "zh-CN": "圣十字学院",
    "en-US": "College of the Holy Cross"
  },
  "bates": {
    "zh-CN": "贝茨学院",
    "en-US": "Bates College"
  },
  "haverford": {
    "zh-CN": "哈弗福德学院",
    "en-US": "Haverford College"
  },
  "bryn-mawr": {
    "zh-CN": "布林莫尔学院",
    "en-US": "Bryn Mawr College"
  },
  "denison": {
    "zh-CN": "丹尼森大学",
    "en-US": "Denison University"
  },
  "trinity-college": {
    "zh-CN": "三一学院",
    "en-US": "Trinity College"
  },
  "hku": {
    "zh-CN": "香港大学",
    "en-US": "The University of Hong Kong",
    "abbreviation": "HKU"
  },
  "cuhk": {
    "zh-CN": "香港中文大学",
    "en-US": "The Chinese University of Hong Kong",
    "abbreviation": "CUHK"
  },
  "hkust": {
    "zh-CN": "香港科技大学",
    "en-US": "The Hong Kong University of Science and Technology",
    "abbreviation": "HKUST"
  },
  "polyu": {
    "zh-CN": "香港理工大学",
    "en-US": "The Hong Kong Polytechnic University",
    "abbreviation": "PolyU"
  },
  "cityuhk": {
    "zh-CN": "香港城市大学",
    "en-US": "City University of Hong Kong",
    "abbreviation": "CityUHK"
  },
  "hkbu": {
    "zh-CN": "香港浸会大学",
    "en-US": "Hong Kong Baptist University",
    "abbreviation": "HKBU"
  },
  "eduhk": {
    "zh-CN": "香港教育大学",
    "en-US": "The Education University of Hong Kong",
    "abbreviation": "EdUHK"
  },
  "lingnan": {
    "zh-CN": "岭南大学",
    "en-US": "Lingnan University"
  },
  "imperial": {
    "zh-CN": "伦敦帝国理工学院",
    "en-US": "Imperial College London",
    "abbreviation": "ICL"
  },
  "oxford": {
    "zh-CN": "牛津大学",
    "en-US": "University of Oxford"
  },
  "cambridge": {
    "zh-CN": "剑桥大学",
    "en-US": "University of Cambridge"
  },
  "ucl": {
    "zh-CN": "伦敦大学学院",
    "en-US": "University College London",
    "abbreviation": "UCL"
  },
  "edinburgh": {
    "zh-CN": "爱丁堡大学",
    "en-US": "University of Edinburgh"
  },
  "kcl": {
    "zh-CN": "伦敦国王学院",
    "en-US": "King's College London",
    "abbreviation": "KCL"
  },
  "manchester": {
    "zh-CN": "曼彻斯特大学",
    "en-US": "University of Manchester"
  },
  "bristol": {
    "zh-CN": "布里斯托大学",
    "en-US": "University of Bristol"
  },
  "lse": {
    "zh-CN": "伦敦政治经济学院",
    "en-US": "London School of Economics and Political Science",
    "abbreviation": "LSE"
  },
  "warwick": {
    "zh-CN": "华威大学",
    "en-US": "University of Warwick"
  },
  "birmingham": {
    "zh-CN": "伯明翰大学",
    "en-US": "University of Birmingham"
  },
  "leeds": {
    "zh-CN": "利兹大学",
    "en-US": "University of Leeds"
  },
  "glasgow": {
    "zh-CN": "格拉斯哥大学",
    "en-US": "University of Glasgow"
  },
  "sheffield": {
    "zh-CN": "谢菲尔德大学",
    "en-US": "University of Sheffield"
  },
  "durham": {
    "zh-CN": "杜伦大学",
    "en-US": "Durham University"
  },
  "nottingham": {
    "zh-CN": "诺丁汉大学",
    "en-US": "University of Nottingham"
  },
  "qmul": {
    "zh-CN": "伦敦玛丽女王大学",
    "en-US": "Queen Mary University of London"
  },
  "southampton": {
    "zh-CN": "南安普顿大学",
    "en-US": "University of Southampton"
  },
  "st-andrews": {
    "zh-CN": "圣安德鲁斯大学",
    "en-US": "University of St Andrews"
  },
  "bath": {
    "zh-CN": "巴斯大学",
    "en-US": "University of Bath"
  },
  "exeter": {
    "zh-CN": "埃克塞特大学",
    "en-US": "University of Exeter"
  },
  "liverpool": {
    "zh-CN": "利物浦大学",
    "en-US": "University of Liverpool"
  },
  "newcastle": {
    "zh-CN": "纽卡斯尔大学",
    "en-US": "Newcastle University"
  },
  "york": {
    "zh-CN": "约克大学",
    "en-US": "University of York"
  },
  "lancaster": {
    "zh-CN": "兰卡斯特大学",
    "en-US": "Lancaster University"
  },
  "qub": {
    "zh-CN": "贝尔法斯特女王大学",
    "en-US": "Queen's University Belfast"
  },
  "cardiff": {
    "zh-CN": "卡迪夫大学",
    "en-US": "Cardiff University"
  },
  "reading": {
    "zh-CN": "雷丁大学",
    "en-US": "University of Reading"
  },
  "loughborough": {
    "zh-CN": "拉夫堡大学",
    "en-US": "Loughborough University"
  },
  "strathclyde": {
    "zh-CN": "斯特拉斯克莱德大学",
    "en-US": "University of Strathclyde"
  },
  "surrey": {
    "zh-CN": "萨里大学",
    "en-US": "University of Surrey"
  },
  "sussex": {
    "zh-CN": "萨塞克斯大学",
    "en-US": "University of Sussex"
  },
  "aberdeen": {
    "zh-CN": "阿伯丁大学",
    "en-US": "University of Aberdeen"
  },
  "leicester": {
    "zh-CN": "莱斯特大学",
    "en-US": "University of Leicester"
  },
  "swansea": {
    "zh-CN": "斯旺西大学",
    "en-US": "Swansea University"
  },
  "heriot-watt": {
    "zh-CN": "赫瑞瓦特大学",
    "en-US": "Heriot-Watt University"
  },
  "brunel": {
    "zh-CN": "布鲁内尔大学",
    "en-US": "Brunel University of London"
  },
  "birkbeck": {
    "zh-CN": "伦敦大学伯贝克学院",
    "en-US": "Birkbeck, University of London"
  },
  "city-st-georges": {
    "zh-CN": "伦敦大学城市圣乔治学院",
    "en-US": "City St George's, University of London"
  },
  "uea": {
    "zh-CN": "东安格利亚大学",
    "en-US": "University of East Anglia",
    "abbreviation": "UEA"
  },
  "oxford-brookes": {
    "zh-CN": "牛津布鲁克斯大学",
    "en-US": "Oxford Brookes University"
  },
  "kent": {
    "zh-CN": "肯特大学",
    "en-US": "University of Kent"
  },
  "aston": {
    "zh-CN": "阿斯顿大学",
    "en-US": "Aston University"
  },
  "essex": {
    "zh-CN": "埃塞克斯大学",
    "en-US": "University of Essex"
  },
  "dundee": {
    "zh-CN": "邓迪大学",
    "en-US": "University of Dundee"
  },
  "soas": {
    "zh-CN": "伦敦大学亚非学院",
    "en-US": "SOAS University of London",
    "abbreviation": "SOAS"
  },
  "rhul": {
    "zh-CN": "伦敦大学皇家霍洛威学院",
    "en-US": "Royal Holloway, University of London"
  },
  "bradford": {
    "zh-CN": "布拉德福德大学",
    "en-US": "University of Bradford"
  },
  "huddersfield": {
    "zh-CN": "哈德斯菲尔德大学",
    "en-US": "University of Huddersfield"
  },
  "northumbria": {
    "zh-CN": "诺森比亚大学",
    "en-US": "Northumbria University"
  },
  "anu": {
    "zh-CN": "澳大利亚国立大学",
    "en-US": "Australian National University",
    "abbreviation": "ANU"
  },
  "melbourne": {
    "zh-CN": "墨尔本大学",
    "en-US": "The University of Melbourne"
  },
  "usyd": {
    "zh-CN": "悉尼大学",
    "en-US": "The University of Sydney"
  },
  "unsw": {
    "zh-CN": "新南威尔士大学",
    "en-US": "UNSW Sydney",
    "abbreviation": "UNSW"
  },
  "uq": {
    "zh-CN": "昆士兰大学",
    "en-US": "The University of Queensland",
    "abbreviation": "UQ"
  },
  "monash": {
    "zh-CN": "莫纳什大学",
    "en-US": "Monash University"
  },
  "uwa": {
    "zh-CN": "西澳大学",
    "en-US": "The University of Western Australia",
    "abbreviation": "UWA"
  },
  "adelaide-university": {
    "zh-CN": "阿德莱德大学",
    "en-US": "Adelaide University"
  },
  "uts": {
    "zh-CN": "悉尼科技大学",
    "en-US": "University of Technology Sydney",
    "abbreviation": "UTS"
  },
  "macquarie": {
    "zh-CN": "麦考瑞大学",
    "en-US": "Macquarie University"
  },
  "auckland": {
    "zh-CN": "奥克兰大学",
    "en-US": "The University of Auckland"
  },
  "otago": {
    "zh-CN": "奥塔哥大学",
    "en-US": "University of Otago"
  },
  "wellington": {
    "zh-CN": "惠灵顿维多利亚大学",
    "en-US": "Victoria University of Wellington"
  },
  "canterbury": {
    "zh-CN": "坎特伯雷大学",
    "en-US": "University of Canterbury"
  },
  "lincoln-nz": {
    "zh-CN": "林肯大学",
    "en-US": "Lincoln University"
  },
  "nus": {
    "zh-CN": "新加坡国立大学",
    "en-US": "National University of Singapore",
    "abbreviation": "NUS"
  },
  "ntu-sg": {
    "zh-CN": "南洋理工大学",
    "en-US": "Nanyang Technological University",
    "abbreviation": "NTU"
  },
  "smu": {
    "zh-CN": "新加坡管理大学",
    "en-US": "Singapore Management University",
    "abbreviation": "SMU"
  },
  "sutd": {
    "zh-CN": "新加坡科技设计大学",
    "en-US": "Singapore University of Technology and Design",
    "abbreviation": "SUTD"
  },
  "suss": {
    "zh-CN": "新加坡社会科学大学",
    "en-US": "Singapore University of Social Sciences",
    "abbreviation": "SUSS"
  },
  "sit": {
    "zh-CN": "新加坡理工大学",
    "en-US": "Singapore Institute of Technology",
    "abbreviation": "SIT"
  },
  "utokyo": {
    "zh-CN": "东京大学",
    "en-US": "The University of Tokyo"
  },
  "kyoto": {
    "zh-CN": "京都大学",
    "en-US": "Kyoto University"
  },
  "osaka": {
    "zh-CN": "大阪大学",
    "en-US": "The University of Osaka"
  },
  "tohoku": {
    "zh-CN": "东北大学",
    "en-US": "Tohoku University"
  },
  "nagoya": {
    "zh-CN": "名古屋大学",
    "en-US": "Nagoya University"
  },
  "kyushu": {
    "zh-CN": "九州大学",
    "en-US": "Kyushu University"
  },
  "hokkaido": {
    "zh-CN": "北海道大学",
    "en-US": "Hokkaido University"
  },
  "waseda": {
    "zh-CN": "早稻田大学",
    "en-US": "Waseda University"
  },
  "keio": {
    "zh-CN": "庆应义塾大学",
    "en-US": "Keio University"
  },
  "sophia": {
    "zh-CN": "上智大学",
    "en-US": "Sophia University"
  },
  "snu": {
    "zh-CN": "首尔国立大学",
    "en-US": "Seoul National University"
  },
  "yonsei": {
    "zh-CN": "延世大学",
    "en-US": "Yonsei University"
  },
  "korea-university": {
    "zh-CN": "高丽大学",
    "en-US": "Korea University"
  },
  "skku": {
    "zh-CN": "成均馆大学",
    "en-US": "Sungkyunkwan University"
  },
  "hanyang": {
    "zh-CN": "汉阳大学",
    "en-US": "Hanyang University"
  },
  "kaist": {
    "zh-CN": "韩国科学技术院",
    "en-US": "KAIST",
    "abbreviation": "KAIST"
  },
  "utoronto": {
    "zh-CN": "多伦多大学",
    "en-US": "University of Toronto"
  },
  "ubc": {
    "zh-CN": "不列颠哥伦比亚大学",
    "en-US": "The University of British Columbia",
    "abbreviation": "UBC"
  },
  "mcgill": {
    "zh-CN": "麦吉尔大学",
    "en-US": "McGill University"
  },
  "mcmaster": {
    "zh-CN": "麦克马斯特大学",
    "en-US": "McMaster University"
  },
  "waterloo": {
    "zh-CN": "滑铁卢大学",
    "en-US": "University of Waterloo"
  },
  "alberta": {
    "zh-CN": "阿尔伯塔大学",
    "en-US": "University of Alberta"
  },
  "queens-ca": {
    "zh-CN": "女王大学",
    "en-US": "Queen’s University at Kingston"
  },
  "western": {
    "zh-CN": "西安大略大学",
    "en-US": "Western University"
  },
  "sfu": {
    "zh-CN": "西蒙菲莎大学",
    "en-US": "Simon Fraser University",
    "abbreviation": "SFU"
  },
  "tu-delft": {
    "zh-CN": "代尔夫特理工大学",
    "en-US": "Delft University of Technology"
  },
  "leiden": {
    "zh-CN": "莱顿大学",
    "en-US": "Leiden University"
  },
  "groningen": {
    "zh-CN": "格罗宁根大学",
    "en-US": "University of Groningen"
  },
  "amsterdam": {
    "zh-CN": "阿姆斯特丹大学",
    "en-US": "University of Amsterdam"
  },
  "kth": {
    "zh-CN": "皇家理工学院",
    "en-US": "KTH Royal Institute of Technology",
    "abbreviation": "KTH"
  },
  "lund": {
    "zh-CN": "隆德大学",
    "en-US": "Lund University"
  },
  "aalto": {
    "zh-CN": "阿尔托大学",
    "en-US": "Aalto University",
    "abbreviation": "Aalto"
  },
  "tum": {
    "zh-CN": "慕尼黑工业大学",
    "en-US": "Technical University of Munich",
    "abbreviation": "TUM"
  },
  "rwth": {
    "zh-CN": "亚琛工业大学",
    "en-US": "RWTH Aachen University"
  },
  "heidelberg": {
    "zh-CN": "海德堡大学",
    "en-US": "Heidelberg University"
  },
  "sorbonne": {
    "zh-CN": "索邦大学",
    "en-US": "Sorbonne University"
  },
  "psl": {
    "zh-CN": "巴黎文理研究大学",
    "en-US": "Université PSL",
    "abbreviation": "PSL"
  },
  "eth": {
    "zh-CN": "苏黎世联邦理工学院",
    "en-US": "ETH Zurich",
    "abbreviation": "ETH"
  },
  "epfl": {
    "zh-CN": "洛桑联邦理工学院",
    "en-US": "EPFL",
    "abbreviation": "EPFL"
  },
  "mbzuai": {
    "zh-CN": "穆罕默德·本·扎耶德人工智能大学",
    "en-US": "Mohamed bin Zayed University of Artificial Intelligence",
    "abbreviation": "MBZUAI"
  },
  "khalifa": {
    "zh-CN": "哈利法大学",
    "en-US": "Khalifa University"
  },
  "kaust": {
    "zh-CN": "阿卜杜拉国王科技大学",
    "en-US": "King Abdullah University of Science and Technology",
    "abbreviation": "KAUST"
  },
  "technion": {
    "zh-CN": "以色列理工学院",
    "en-US": "Technion – Israel Institute of Technology"
  },
  "tel-aviv": {
    "zh-CN": "特拉维夫大学",
    "en-US": "Tel Aviv University"
  },
  "hebrew-university": {
    "zh-CN": "希伯来大学",
    "en-US": "The Hebrew University of Jerusalem"
  },
  "hbku": {
    "zh-CN": "哈马德·本·哈利法大学",
    "en-US": "Hamad Bin Khalifa University",
    "abbreviation": "HBKU"
  },
  "stony-brook": {
    "zh-CN": "纽约州立大学石溪分校",
    "en-US": "Stony Brook University"
  },
  "sewanee": {
    "zh-CN": "南方大学（塞沃尼）",
    "en-US": "Sewanee: The University of the South"
  },
  "texas-tech": {
    "zh-CN": "得克萨斯理工大学",
    "en-US": "Texas Tech University"
  },
  "berklee": {
    "zh-CN": "伯克利音乐学院",
    "en-US": "Berklee College of Music"
  },
  "parsons": {
    "zh-CN": "帕森斯设计学院（新学院）",
    "en-US": "Parsons School of Design at The New School"
  }
};

Object.assign(admitSyncLanguages["zh-CN"], {
  "homeDescription": "AdmitSync 留学申请看板，集中查看全球本科与美国夏校时间线、院校位置和申请计划。",
  "homeEyebrow": "为你的下一站，理清方向",
  "homeHeroTitle": "把世界放眼前，\n把申请排清楚。",
  "homeHeroCopy": "从选校到递交，让院校、日期与个人计划在同一处相遇。",
  "homeExplore": "开始了解申请",
  "homeOpenMap": "探索院校地图",
  "homeUsTitle": "美国本科申请",
  "homeUsCopy": "看清提前与常规轮次，在一条时间线上比较截止、放榜与入学确认。结合专业排名和毕业去向，找到适合自己的选择。",
  "homeUsNote": "提前行动 · 提前决定 · 常规申请",
  "homeHkTitle": "香港本科申请",
  "homeHkCopy": "从国际学历直申出发，对照八所资助大学的申请轮次、平台与主要校区。不同学历及身份的要求，可沿官方出处继续核对。",
  "homeHkNote": "国际学历直申 · 优先批 · 常规批",
  "homeUkTitle": "英国本科申请",
  "homeUkCopy": "沿 UCAS 的申请节奏规划课程选择，关注十月批、平等审理和录取答复。专业测试、作品集与面试同样值得提前安排。",
  "homeUkNote": "UCAS · 平等审理 · 录取答复",
  "homeOtherTitle": "把选择，延伸到更多地方",
  "homeOtherCopy": "探索东亚、加拿大、中东、新加坡、欧洲和大洋洲的本科路径。按地区筛选，再对照各校入学季、语言要求与申请平台。",
  "homeOtherNote": "68 所院校 · 按地区探索",
  "homeTimelineCta": "查看申请时间线",
  "homeSchoolTimeline": "查看该校时间线",
  "homeViewOnMap": "在院校地图中查看",
  "homeRepresentative": "代表院校",
  "homeMapPreview": "代表院校位置预览",
  "homeMapUnavailable": "地图暂时无法加载，可通过院校卡片查看申请时间线。",
  "homeMapTiles": "底图暂时无法加载，院校位置与时间线入口仍可使用。",
  "homeSummerTitle": "为一个有方向的夏天",
  "homeSummerCopy": "从学术探索到创作与科研，按学科、项目形式和申请身份挑选夏校。在出发之前，把申请、放榜和活动日期一并排好。",
  "homeSummerCta": "探索美国夏校",
  "homeSummerAcademic": "学术探索",
  "homeSummerResearch": "科研体验",
  "homeSummerCreative": "艺术与创作",
  "homeSummerVisual": "先看见兴趣，再安排夏天。",
  "homeFlagTitle": "心动的选择，放在一起看",
  "homeFlagCopy": "在院校或夏校旁点亮旗标，再集中比较你关心的申请。查看轮次之间的衔接，把选择逐步整理成自己的计划。",
  "homeFlagCta": "打开我的标记",
  "homeFlagNote": "标记与固定倒计时保存在当前浏览器。",
  "homeFlagExample": "申请计划预览",
  "homeFlagApply": "申请",
  "homeFlagDecisions": "录取结果",
  "homeFlagReply": "确认入学",
  "homeMapTitle": "从一所大学，看见一座城市",
  "homeMapCopy": "拖动、缩放或搜索地图，了解院校所在的位置。查看周边主要城市与国际机场，再从院校卡片进入申请时间线。",
  "homeMapNote": "机场同时保留 IATA 与 ICAO 代码。",
  "homeAboutTitle": "关于这个项目",
  "homeAboutCopy": "让信息有据可查，也让每一次改进有迹可循。",
  "homeProjectCopy": "AdmitSync 通过 GitHub Pages 发布，欢迎在项目仓库提交更正、建议与贡献。",
  "homeBackTop": "回到顶部",
  "homeMapZoomIn": "放大",
  "homeMapZoomOut": "缩小"
});

Object.assign(admitSyncLanguages["en-US"], {
  "homeDescription": "AdmitSync brings undergraduate and summer applications, university locations and your shortlist into one view.",
  "homeEyebrow": "A clearer view of your next chapter",
  "homeHeroTitle": "A world of possibilities.\nA plan you can follow.",
  "homeHeroCopy": "Connect your university choices, application dates and personal plans in one place.",
  "homeExplore": "Explore applications",
  "homeOpenMap": "Explore the school map",
  "homeUsTitle": "Undergraduate study in the U.S.",
  "homeUsCopy": "Compare early and regular rounds, decisions and enrolment dates on one timeline. Explore subject rankings and graduate outcomes as you build your shortlist.",
  "homeUsNote": "Early Action · Early Decision · Regular Decision",
  "homeHkTitle": "Undergraduate study in Hong Kong",
  "homeHkCopy": "Explore direct applications with international qualifications across eight publicly funded universities. Compare rounds, portals and campuses, then check official guidance for your qualifications.",
  "homeHkNote": "International qualifications · Priority rounds · Main rounds",
  "homeUkTitle": "Undergraduate study in the UK",
  "homeUkCopy": "Plan around the UCAS cycle, from October deadlines to equal consideration and offer replies. Allow time for course tests, portfolios and interviews.",
  "homeUkNote": "UCAS · Equal consideration · Offer replies",
  "homeOtherTitle": "More places to make your own",
  "homeOtherCopy": "Explore undergraduate routes across East Asia, Canada, the Middle East, Singapore, Europe and Oceania. Filter by region, then compare intakes, teaching languages and application portals.",
  "homeOtherNote": "68 institutions · Explore by region",
  "homeTimelineCta": "View application timelines",
  "homeSchoolTimeline": "View this university’s timeline",
  "homeViewOnMap": "Open on the school map",
  "homeRepresentative": "Featured universities",
  "homeMapPreview": "Featured university locations",
  "homeMapUnavailable": "The map is unavailable. You can still open application timelines from the university cards.",
  "homeMapTiles": "The basemap is unavailable. University locations and timeline links remain available.",
  "homeSummerTitle": "Make room for a meaningful summer",
  "homeSummerCopy": "Explore academic, creative and research programmes by subject, format and eligibility. Plan application, decision and programme dates before your summer begins.",
  "homeSummerCta": "Explore U.S. summer programmes",
  "homeSummerAcademic": "Academic exploration",
  "homeSummerResearch": "Research experience",
  "homeSummerCreative": "Arts and creative practice",
  "homeSummerVisual": "Follow your curiosity. Plan your summer.",
  "homeFlagTitle": "Your shortlist, on one timeline",
  "homeFlagCopy": "Flag a university or summer programme, then compare the dates that matter to you. See how rounds fit together and turn your shortlist into a plan.",
  "homeFlagCta": "Open my shortlist",
  "homeFlagNote": "Flags and pinned countdowns are saved in this browser.",
  "homeFlagExample": "Application plan preview",
  "homeFlagApply": "Apply",
  "homeFlagDecisions": "Decisions",
  "homeFlagReply": "Accept an offer",
  "homeMapTitle": "A university. A city. A new beginning.",
  "homeMapCopy": "Pan, zoom or search to explore university locations. Find nearby cities and international airports, then open a university’s application timeline.",
  "homeMapNote": "Airports include both IATA and ICAO codes.",
  "homeAboutTitle": "Behind AdmitSync",
  "homeAboutCopy": "Traceable information. A project you can help improve.",
  "homeProjectCopy": "AdmitSync is published on GitHub Pages. Corrections, suggestions and contributions are welcome in the repository.",
  "homeBackTop": "Back to top",
  "homeMapZoomIn": "Zoom in",
  "homeMapZoomOut": "Zoom out"
});

Object.assign(admitSyncLanguages["zh-CN"], {
  catalogToggleSubcategoriesFor: (value0) => `展开或折叠 ${value0}`,
  catalogInterdisciplinary: "跨学科",
  catalogFilterInstitutionsByRegion: "院校地区筛选",
  catalogFilterByFlagStatus: "Flag 状态筛选",
  catalogFlag: (value0) => `标记 ${value0}`,
  catalogTo: " 至 ",
  catalog: (value0, value1, value2) => `${value0}年${value1}`,
  catalogApplicantLocalTime: (value0) => `申请者当地时间 ${value0}`,
  catalogEventLocalTime: (value0) => `项目本地时间 ${value0}`,
  catalogApproximateUsingTheChartDateAtMidnight: "（约略时间，按图示日期零时计算）",
  catalogMonthOnlyUsingTheChartDateAt: "（仅公布月份，按图示日期零时计算）",
  catalogDateOnlyUsingLocalMidnight: "（仅公布日期，按当地零时计算）",
  catalogElapsed: "已过去",
  catalogRemaining: "还有",
  catalogUnpinFromHome: "取消固定",
  catalogPinToHome: "固定到主页",
  catalogYourLocalTime: "申请者当地时间",
  catalogBasedOnTheListedMilestones: "按节点日期连接",
  catalogInferred: "推断",
  catalogStatedByTheOrganizer: "直接写明",
  catalogSources: "来源：",
  catalogLabel: "、",
  catalogLabelLabel: "，",
  catalogLabelLabelLabel: (value0, value1) => `${value0}（${value1}）`,
  catalogSupplements: (value0) => `${value0} 补充事项`,
  catalogSharedAcrossRounds: "跨轮次事项",
  catalogRollingReviewIndividualDecisions: "滚动审理，无统一放榜日",
  catalogOfficialTextFrom: "中文译自 ",
  catalogLabelLabelLabelLabel: "、",
  catalogLabelLabelLabelLabelLabel: "。",
  catalogProgramOverviewFrom: "项目介绍参考 ",
  catalogLabelLabelLabelLabelLabelLabel: "。",
  catalogSchoolAndApplicationSources: "校介与申请资料见 ",
  catalogApplicationDetailsFrom: "申请资料见 ",
  catalogLabelLabelLabelLabelLabelLabelLabel: "、",
  catalogLabelLabelLabelLabelLabelLabelLabelLabel: "、",
  catalogAssociatedInstitution: (value0) => `相关院校 · ${value0}`,
  catalogNationalLiberalArtsColleges: "文理学院",
  catalogNationalUniversities: "综合性大学",
  catalogRankUnavailable: "未列榜",
  catalogAdmissionsDetails: (value0) => `${value0} 申请详情`,
  catalogProgramDetails: (value0) => `${value0} 项目介绍`,
  catalogApplicationPortalOpensInANewTab: (value0) => `${value0} 申请入口（新标签页）`,
  catalogNoInstitutionsMatchThisSubjectAndThe: "当前学科和筛选条件没有匹配的院校。",
  outcomesMonth: "／月",
  outcomesYear: "／年",
  outcomesUnranked: "暂无排名",
  outcomesSubjectStrengthsAndRankings: "优势学科与专业排名",
  outcomesMoreRankedSubjects: (value0) => `其余 ${value0} 个上榜学科`,
  outcomesQSSubjectRankingsSpanDegreeLevelsSee: "QS 学科排名覆盖不同学位层次，具体本科专业以学校招生目录为准。",
  outcomesNoSubjectRankIsAvailableInThis: "该校在本版 QS 学科榜中没有可显示的排名。",
  outcomes: "、",
  outcomesSelectedUndergraduateFieldsInclude: (value0) => `代表性本科专业方向包括 ${value0}。`,
  outcomesCareerPathsAndOutlook: "就业去向与前景",
  outcomesExampleCareerPaths: "常见职业方向示例",
  outcomesVerifiedInstitutionWideCareerOutcomesAreUnavailable: "暂无已核实的全校就业去向数据。",
  outcomesForLocalJobDemandAndOutlookSee: "当地职业需求与前景可查阅 ",
  outcomesInstitutionGraduateEarnings: "院校毕业收入",
  outcomesMeanGrossMonthlySalaryIs: (value0) => `平均税前月薪为 ${value0}。`,
  outcomesComparableInstitutionWideEarningsCouldNotBe: "未找到可核实的全校同口径薪资。地区榜仅列有可比数据的院校。",
  outcomesComparableInstitutionEarningsDataAreUnavailableFor: "该地区暂无可按同一口径排名的院校收入数据。",
  outcomesPlace: "名次",
  outcomesInstitution: "院校",
  outcomesLabel: (value0, value1, value2, value3) => `匹配 ${value0} 个学科 · ${value1} 所院校`,
  outcomesSubjectRankings: "专业排名",
  outcomesEGComputerScienceEconomics: "例如：计算机、经济学",
  outcomesRegionalEarningsRankings: "地区薪资排名",
  outcomesEarningsRegion: "收入地区",
  outcomesStatisticalMeasure: "统计口径",
  simulationClosedBeforeReleasedItsDecisionTheRestrictions: (value0, value1) => `${value0} 已在 ${value1} 放榜前截止。当时的提前申请限制仍然适用。`,
  simulationSelected: (value0) => `已选 ${value0}`,
  simulationRemoved: (value0) => `已取消 ${value0}`,
  simulationSimulatedOutcome: "模拟结果",
  simulationPending: "待放榜",
  simulationBindingAdmissionConfirmed: "已确认绑定录取",
  simulationAdmitted: "已录取",
  simulationDeferredToANonbindingRound: "已延期至非绑定轮次",
  simulationDenied: "已拒绝",
  simulationExplicitlyReleasedByTheCollege: "校方已明确解除限制",
  simulationDeselectTheConflictingRoundBeforeChangingThis: "先取消与该结果冲突的已选轮次。",
  simulationUpdatedTheSimulatedOutcomeFor: (value0) => `已更新 ${value0} 的模拟结果`,
  simulationConfirmEligibilityAndSelect: "确认符合条件并选择",
  simulationSimulateChoices: "模拟选择",
  simulationAdmissionRulesCouldNotLoadSelectSimulate: "申请规则载入失败。点按「模拟选择」重试。",
  simulationChooseOneInitialApplicationPerSchoolSelect: "每校选择一个首次递交轮次。点按整条轨道选择，再点可取消。✓ 实色为已选，浅色为可选，灰色交叉线为受限。点按受限轨道可查原因和校方规则，作品集及补件节点仍可查看来源。",
  simulationSelectedRound: (value0, value1) => `已选 ${value0} 个轮次`,
  simulationWithdrawIfStillActive: "仍有效的申请须撤回",
  simulationRemove: "取消选择",
  simulationWithdraw: "须撤回",
  simulationSelectedLabel: "已选",
  simulationRestricted: "受限",
  simulationCheckEligibility: "需确认条件",
  simulationAvailable: "可选"
});

Object.assign(admitSyncLanguages["en-US"], {
  catalogToggleSubcategoriesFor: (value0) => `Toggle subcategories for ${value0}`,
  catalogInterdisciplinary: "Interdisciplinary",
  catalogFilterInstitutionsByRegion: "Filter institutions by region",
  catalogFilterByFlagStatus: "Filter by flag status",
  catalogFlag: (value0) => `Flag ${value0}`,
  catalogTo: " to ",
  catalog: (value0, value1, value2) => `${value1} ’${value2}`,
  catalogApplicantLocalTime: (value0) => `Applicant local time ${value0}`,
  catalogEventLocalTime: (value0) => `Event local time ${value0}`,
  catalogApproximateUsingTheChartDateAtMidnight: " (approximate, using the chart date at midnight)",
  catalogMonthOnlyUsingTheChartDateAt: " (month only, using the chart date at midnight)",
  catalogDateOnlyUsingLocalMidnight: " (date only, using local midnight)",
  catalogElapsed: "Elapsed",
  catalogRemaining: "Remaining",
  catalogUnpinFromHome: "Unpin from home",
  catalogPinToHome: "Pin to home",
  catalogYourLocalTime: "Your local time",
  catalogBasedOnTheListedMilestones: "Based on the listed milestones",
  catalogInferred: "Inferred",
  catalogStatedByTheOrganizer: "Stated by the organizer",
  catalogSources: "Sources: ",
  catalogLabel: ", ",
  catalogLabelLabel: ", ",
  catalogLabelLabelLabel: (value0, value1) => `${value0} (${value1})`,
  catalogSupplements: (value0) => `${value0} supplements`,
  catalogSharedAcrossRounds: "Shared across rounds",
  catalogRollingReviewIndividualDecisions: "Rolling review · individual decisions",
  catalogOfficialTextFrom: "Official text from ",
  catalogLabelLabelLabelLabel: ", ",
  catalogLabelLabelLabelLabelLabel: ". ",
  catalogProgramOverviewFrom: "Program overview from ",
  catalogLabelLabelLabelLabelLabelLabel: ". ",
  catalogSchoolAndApplicationSources: "School and application sources ",
  catalogApplicationDetailsFrom: "Application details from ",
  catalogLabelLabelLabelLabelLabelLabelLabel: ", ",
  catalogLabelLabelLabelLabelLabelLabelLabelLabel: ", ",
  catalogAssociatedInstitution: (value0) => `Associated institution · ${value0}`,
  catalogNationalLiberalArtsColleges: "National Liberal Arts Colleges",
  catalogNationalUniversities: "National Universities",
  catalogRankUnavailable: "Rank unavailable",
  catalogAdmissionsDetails: (value0) => `${value0} admissions details`,
  catalogProgramDetails: (value0) => `${value0} program details`,
  catalogApplicationPortalOpensInANewTab: (value0) => `${value0} application portal (opens in a new tab)`,
  catalogNoInstitutionsMatchThisSubjectAndThe: "No institutions match this subject and the current filters.",
  outcomesMonth: "/ month",
  outcomesYear: "/ year",
  outcomesUnranked: "Unranked",
  outcomesSubjectStrengthsAndRankings: "Subject strengths and rankings",
  outcomesMoreRankedSubjects: (value0) => `${value0} more ranked subjects`,
  outcomesQSSubjectRankingsSpanDegreeLevelsSee: "QS subject rankings span degree levels. See the university’s catalogue for available undergraduate majors.",
  outcomesNoSubjectRankIsAvailableInThis: "No subject rank is available in this QS edition.",
  outcomes: ", ",
  outcomesSelectedUndergraduateFieldsInclude: (value0) => `Selected undergraduate fields include ${value0}.`,
  outcomesCareerPathsAndOutlook: "Career paths and outlook",
  outcomesExampleCareerPaths: "Example career paths",
  outcomesVerifiedInstitutionWideCareerOutcomesAreUnavailable: "Verified institution-wide career outcomes are unavailable.",
  outcomesForLocalJobDemandAndOutlookSee: "For local job demand and outlook, see ",
  outcomesInstitutionGraduateEarnings: "Institution graduate earnings",
  outcomesMeanGrossMonthlySalaryIs: (value0) => `Mean gross monthly salary is ${value0}.`,
  outcomesComparableInstitutionWideEarningsCouldNotBe: "Comparable institution-wide earnings could not be verified. Regional tables list schools with comparable data.",
  outcomesComparableInstitutionEarningsDataAreUnavailableFor: "Comparable institution earnings data are unavailable for this region.",
  outcomesPlace: "Place",
  outcomesInstitution: "Institution",
  outcomesLabel: (value0, value1, value2, value3) => `${value0} ${value2} · ${value1} ${value3}`,
  outcomesSubjectRankings: "Subject rankings",
  outcomesEGComputerScienceEconomics: "e.g. Computer Science, Economics",
  outcomesRegionalEarningsRankings: "Regional earnings rankings",
  outcomesEarningsRegion: "Earnings region",
  outcomesStatisticalMeasure: "Statistical measure",
  simulationClosedBeforeReleasedItsDecisionTheRestrictions: (value0, value1) => `${value0} closed before ${value1} released its decision. The restrictions at the time of filing still apply.`,
  simulationSelected: (value0) => `Selected ${value0}`,
  simulationRemoved: (value0) => `Removed ${value0}`,
  simulationSimulatedOutcome: "Simulated outcome",
  simulationPending: "Pending",
  simulationBindingAdmissionConfirmed: "Binding admission confirmed",
  simulationAdmitted: "Admitted",
  simulationDeferredToANonbindingRound: "Deferred to a nonbinding round",
  simulationDenied: "Denied",
  simulationExplicitlyReleasedByTheCollege: "Explicitly released by the college",
  simulationDeselectTheConflictingRoundBeforeChangingThis: "Deselect the conflicting round before changing this result.",
  simulationUpdatedTheSimulatedOutcomeFor: (value0) => `Updated the simulated outcome for ${value0}`,
  simulationConfirmEligibilityAndSelect: "Confirm eligibility and select",
  simulationSimulateChoices: "Simulate choices",
  simulationAdmissionRulesCouldNotLoadSelectSimulate: "Admission rules could not load. Select “Simulate choices” to retry.",
  simulationChooseOneInitialApplicationPerSchoolSelect: "Choose one initial application per school. Select a track anywhere to add or remove it. Solid ✓ tracks are selected, lighter tracks are available, and hatched tracks show a restriction. Select a restricted track for the rule or a supplemental deadline for its source.",
  simulationSelectedRound: (value0, value1) => `${value0} selected round${value1}`,
  simulationWithdrawIfStillActive: "Withdraw if still active",
  simulationRemove: "Remove",
  simulationWithdraw: "Withdraw",
  simulationSelectedLabel: "Selected",
  simulationRestricted: "Restricted",
  simulationCheckEligibility: "Check eligibility",
  simulationAvailable: "Available"
});

Object.assign(admitSyncLanguages["zh-CN"], {
  catalogFilterAndSortBy: (value0) => `${value0}筛选和排序`,
  catalogYouCanPinUpToCountdownsUnpin: (value0) => `最多可固定 ${value0} 个倒计时。取消一个后可继续添加。`,
  outcomesInstitutionsInThisRegionHaveVerifiedEarnings: (value0, value1) => `该地区收录 ${value0} 所院校，其中 ${value1} 所已收录可核实的收入数据。`,
  outcomesVerifiedEarningsAreUnavailableFor: (value0, value1) => `暂无可核实收入数据的院校包括 ${value0}。`
});

Object.assign(admitSyncLanguages["en-US"], {
  catalogFilterAndSortBy: (value0) => `Filter and sort by ${value0}`,
  catalogYouCanPinUpToCountdownsUnpin: (value0) => `You can pin up to ${value0} countdowns. Unpin one to add another.`,
  outcomesInstitutionsInThisRegionHaveVerifiedEarnings: (value0, value1) => `${value0} institutions in this region; ${value1} have verified earnings data.`,
  outcomesVerifiedEarningsAreUnavailableFor: (value0, value1) => `Verified earnings are unavailable for ${value1}.`
});

Object.assign(admitSyncLanguages["zh-CN"], {"flagLabel": "标记", "countdownHeading": "固定倒计时", "countdownElapsed": "已过去", "countdownRemaining": "还有", "countdownChart": "按图示日期零时估算", "countdownLocal": "按当地日期零时估算", "homePhotoCredit": "罗德岛设计学院 · 图片来源"});

Object.assign(admitSyncLanguages["en-US"], {"flagLabel": "Flag", "countdownHeading": "Pinned countdowns", "countdownElapsed": "Elapsed", "countdownRemaining": "Remaining", "countdownChart": "Estimated at midnight on the chart date", "countdownLocal": "Estimated at midnight on the local date", "homePhotoCredit": "Rhode Island School of Design · Photo credit"});

admitSyncLanguages["zh-CN"].countdownUnpin = (name) => `取消固定 ${name}`;
admitSyncLanguages["en-US"].countdownUnpin = (name) => `Unpin ${name}`;

const admitSyncLanguageFields = {};
admitSyncLanguageFields.flagLabels = {
    flagged: { "zh-CN": "已标记", "en-US": "Flagged" },
    unflagged: { "zh-CN": "未标记", "en-US": "Unflagged" },
  };
admitSyncLanguageFields.applicantLabels = {
    both: { "zh-CN": "均可申请", "en-US": "Both" },
    us: { "zh-CN": "限美国身份", "en-US": "U.S. only" },
    international: { "zh-CN": "限国际申请", "en-US": "International only" },
    check: { "zh-CN": "待核对", "en-US": "Verify" },
  };
admitSyncLanguageFields.applicantDescriptions = {
      both: {
        "zh-CN": "美国公民、永久居民和国际申请者均可申请。签证、就读地和其他要求以主办方为准。",
        "en-US": "U.S. citizens, permanent residents, and international applicants can apply. Check the organizer’s visa, school location, and other requirements.",
      },
      us: {
        "zh-CN": "主办方要求具有美国公民或永久居民身份。其他要求见官方申请说明。",
        "en-US": "The organizer requires U.S. citizenship or permanent residency. See the official application information for other requirements.",
      },
      international: {
        "zh-CN": "此条目对应国际申请通道。以主办方公布的身份要求为准。",
        "en-US": "This entry covers the international application route. Check the organizer’s eligibility rules.",
      },
      check: {
        "zh-CN": "国际申请资格尚待核对，请向主办方确认。此项目仅在「全部」中显示。",
        "en-US": "International eligibility still needs verification with the organizer. This program is shown under All.",
      },
    };

Object.assign(admitSyncLanguages["zh-CN"], {
  simulationIssuesameSchool: (owner) => `已选 ${owner}。每所学校只递交一份新生申请。要更换首次递交的轮次，请先取消原选择。`,
  simulationIssuecommitted: (owner) => `${owner} 已确认绑定入学。按 ED 协议须撤回其他申请，并停止提交新申请。`,
  simulationIssueoneEd: (owner) => `${owner} 与另一份绑定 ED 不能同时待审。前一份解除绑定后，可提交届时仍在收件的轮次。`,
  simulationIssueprivateEarly: (owner) => `${owner} 限制同时申请其他美国私立院校的提前轮次。`,
  simulationIssuerestrictsEd: (owner) => `${owner} 限制同期向其他院校提交绑定 ED，公立院校的 ED 也在限制内。`,
  simulationIssueed2: (owner) => `与 ${owner} 的 ED II 限制冲突。`,
  simulationIssueprivateRolling: (owner) => `${owner} 要求在收到通知后再向美国私立院校提交滚动申请。`,
  simulationIssuerequiredProgram: (owner) => `只有提前申请是目标奖学金或项目的必要条件时，${owner} 才允许这项例外。`,
  simulationIssueverifyTiming: (owner) => `需核实个人时间。请确认 ${owner} 的限制已在另一轮截止前解除，并且两份申请实际按这个顺序递交。`,
  simulationIssuepriorityCheck: (owner) => `该私校优先轮会提前通知。请向 ${owner} 的招生办确认你的申请符合其规则。`,
  simulationIssueeligibility: (owner) => `请确认符合 ${owner} 的申请条件。`
});

Object.assign(admitSyncLanguages["en-US"], {
  simulationIssuesameSchool: (owner) => `${owner} is selected. Choose one initial application plan per school. Deselect it to switch rounds.`,
  simulationIssuecommitted: (owner) => `${owner} is a confirmed binding offer. The ED agreement requires withdrawal of other applications and no new submissions.`,
  simulationIssueoneEd: (owner) => `Only one binding ED application may be pending. A later round must still be open when the earlier commitment ends (${owner}).`,
  simulationIssueprivateEarly: (owner) => `${owner} restricts concurrent early applications to other private U.S. colleges.`,
  simulationIssuerestrictsEd: (owner) => `${owner} restricts concurrent binding ED applications, including ED at public universities.`,
  simulationIssueed2: (owner) => `The ED II restriction for ${owner} applies.`,
  simulationIssueprivateRolling: (owner) => `${owner} requires waiting for notification before applying rolling to a private U.S. college.`,
  simulationIssuerequiredProgram: (owner) => `${owner} permits this exception when early filing is required for the scholarship or program you seek.`,
  simulationIssueverifyTiming: (owner) => `Confirm that the restriction on ${owner} ended before the other filing deadline and that the applications were actually submitted in that order.`,
  simulationIssuepriorityCheck: (owner) => `This private priority plan offers early notification. Confirm with ${owner} that your application qualifies.`,
  simulationIssueeligibility: (owner) => `Confirm your eligibility for ${owner}.`
});
