"use strict";

const admitSync = (() => {
  const umamiWebsiteId = "19d031b3-4f67-4fec-a6a4-0bfa95752f71";
  const analyticsEnabled = Boolean(umamiWebsiteId)
    && location.origin === "https://cyx728.github.io"
    && location.pathname.startsWith("/AdmitSync/")
    && navigator.doNotTrack !== "1"
    && navigator.globalPrivacyControl !== true;

  const mast = document.querySelector(".mast");
  const menu = mast.querySelector(".menu");
  const navigation = mast.querySelector("#main-nav");
  const compact = matchMedia("(max-width: 1120px)");

  // An older homepage can be restored alongside the current scripts. Repair
  // its menu before translations, search and account controls read the links.
  if (document.body.classList.contains("home-page") && !navigation.querySelector('[data-i18n="community"]')) {
    const community = document.createElement("a");
    community.href = "pages/community.html";
    community.dataset.siteLink = "";
    community.dataset.i18n = "community";
    navigation.insertBefore(community, navigation.querySelector('[data-i18n="about"]'));
  }

  function setMenu(open) {
    mast.toggleAttribute("data-compact", compact.matches);
    menu.setAttribute("aria-expanded", String(open));
    navigation.inert = compact.matches && !open;
  }

  function resetMenu() {
    const focused = document.activeElement;
    setMenu(false);
    if (compact.matches && navigation.contains(focused)) {
      menu.focus({ preventScroll: true });
    } else if (!compact.matches && focused === menu) {
      navigation.querySelector("a").focus({ preventScroll: true });
    }
  }

  setMenu(false);
  menu.addEventListener("click", () => {
    const open = menu.getAttribute("aria-expanded") !== "true";
    setMenu(open);
    if (open) navigation.querySelector("a").focus({ preventScroll: true });
  });
  document.addEventListener("click", (event) => {
    if (!mast.contains(event.target) || event.target.closest("a")) setMenu(false);
  });
  mast.addEventListener("focusout", (event) => {
    if (event.relatedTarget && !mast.contains(event.relatedTarget)) setMenu(false);
  });
  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
      setMenu(false);
      menu.focus({ preventScroll: true });
    }
  });
  compact.addEventListener("change", resetMenu);
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) resetMenu();
  });

  const translations = {
    "zh-CN": {
      navigation: "主导航",
      menu: "导航菜单",
      navUs: "美国本科",
      navHk: "香港本科",
      navUk: "英国本科",
      navOther: "其他海外本科",
      navSummer: "美国夏校",
      navCourses: "大学课程",
      navFlags: "标记对比",
      navCases: "录取案例",
      casesTitle: "真实录取案例 | Flyn 飞临",
      language: "语言",
      home: "主页",
      campusMap: "院校地图",
      campusMapTitle: "院校地图 | Flyn 飞临",
      campusTimelineTitle: "院校申请时间线 | Flyn 飞临",
      undergraduate: "美国本科",
      undergraduateTitle: "美国本科 | Flyn 飞临",
      undergraduateIntro: "对照 2027 年秋季本科新生申请。表内收录 2027 QS 世界大学排名中位次最高的 50 所美国院校，以及 2027 U.S. News 文理学院榜单中排名最高的 30 所非军事院校。",
      roundEA: "提前行动。提前提交、提前获知结果，录取后可继续比较其他学校的录取与资助。",
      roundREA: "限制性提前行动。录取后可自由选择入学，但同期申请其他学校的提前轮次可能受限，例外由各校规定。",
      roundED: "提前决定。ED I 和 ED II 是不同批次，录取后须按协议入学并撤回其他申请。",
      roundRD: "常规申请。按学校的常规截止时间提交，多在次年春季放榜。MIT 将常规轮次称为 RA。",
      roundRolling: "滚动录取。材料齐全后陆续审核和通知，每位申请者的放榜日可能不同。",
      roundPriority: "优先日期。按时提交可获得优先审核、奖学金考虑或明确的放榜时限，具体权益和最终截止日以各校为准。",
      roundUC: "加州大学统一申请。各校区共用 UC Application 和提交窗口，由各校区分别审理并公布结果。",
      universityControls: "点按 ▸ 查看各轮截止、放榜及适用条件。点按校名访问学校主页，点按「去申请」打开申请页。表头可筛选和排序。",
      fallAdmissionsTimeline: "秋季入学申请时间线",
      university: "学校名称",
      schoolType: "学校类型",
      rounds: "申请轮次",
      platform: "申请平台",
      region: "州／特区",
      collegeRank: "排名",
      enrollment: "确认入学",
      universityTimelineHelp: "QS 为 2027 世界大学综合排名。U.S. News 采用 2027 美国最佳大学榜，综合性大学与文理学院分别排名。= 表示并列。约略日期和「最迟」日期沿用官网口径，滚动放榜见展开说明。点按时间节点可查来源及时间差。标记自动保存在本机，登录后跨设备同步。",
      universityScope: "表内日期适用于所列校区的本科新生。专业补件、作品集、奖助学金和其他特殊申请路径可另设截止日，以招生办和申请门户公告为准。",
      universityFilterEmpty: "没有符合筛选条件的学校。可调整表头筛选。",
      universityNoScript: "请启用 JavaScript 查看学校和时间线。",
      universityCatalogLoading: "正在读取本科数据…",
      universityCatalogError: "本科数据读取失败，请刷新页面重试。",
      universityCatalogFileError: "请从网站或本地静态服务器打开此页面，以读取本科数据。",
      hkUndergraduate: "香港本科",
      hkUndergraduateTitle: "香港本科 | Flyn 飞临",
      hkIntro: "对照香港八所教资会资助大学的 2027 年秋季本科新生申请。时间线采用国际学历直申日程。",
      hkDirect: "持国际学历的申请者通常通过各校系统直接提交。优先批或提前批先审，常规批及延长批按学校公布的轮次办理。",
      hkRolling: "滚动审核。部分学校从某月起陆续发出录取，答复期限按个人录取通知计算。",
      hkLocal: "香港中学文凭考试申请者按联招（JUPAS）的资格和日程办理。符合香港本地身份且使用其他学历的申请者查阅各校的非联招路径。",
      hkGaokao: "内地高考路径按各校规定办理。申请系统和日程可与国际学历直申不同。",
      hkCampus: "主要校区",
      hkFunding: "资助类别",
      hkScope: "国际学历直申日期适用于表中所列的申请身份。面试、作品集、奖学金及个别专业的要求见各校公告。",
      ukUndergraduate: "英国本科",
      ukUndergraduateTitle: "英国本科 | Flyn 飞临",
      ukIntro: "对照 2027 年秋季本科新生申请。表内收录 2027 QS 世界大学排名中位次最高的 50 所英国院校。",
      ukEarly: "10 月截止。牛津、剑桥，以及多数医学、牙医和兽医学课程适用较早的 UCAS 期限。",
      ukEqual: "平等审理截止。大多数课程在 1 月接受按时递交的申请，并给予平等审理。此后是否继续收件取决于课程余额。",
      ukDecision: "放榜与答复。学校可提前发出结果。UCAS 的最迟审理日期和答复期限取决于递交时间以及收到全部结果的日期。",
      ukClearing: "补录（Clearing）。仍在招生的课程会公布空位，申请者可通过 UCAS 查询并按课程要求申请。",
      overseasUndergraduate: "其他海外本科",
      overseasUndergraduateTitle: "其他海外本科 | Flyn 飞临",
      overseasIntro: "对照 2027 年其他海外院校的本科申请，按国家与地区筛选院校及官方申请日程。",
      overseasScope: "所列日期适用于各校标明的入学季、学历或专业。招生轮次、授课语言、奖助资格与答复期限以对应路径的官网为准。",
      overseasCountry: "国家／地区",
      overseasAdmissionsTimeline: "本科入学申请时间线",
      overseasOtherMilestones: "答复／入学",
      ukRegion: "地区",
      ukReply: "答复录取",
      ukScope: "各校中标有 10 月特殊专业期限的行，具体适用课程以 UCAS 和学校招生页为准。校内测试、作品集与面试可有独立日程。",
      regionalTimelineHelp: "QS 为 2027 世界大学综合排名，= 表示并列。点按时间节点可查日期依据、当地时间与时间差。标记自动保存在本机，登录后跨设备同步。",
      flagComparison: "Flag 对比",
      flagComparisonTitle: "Flag 对比 | Flyn 飞临",
      flagHeading: "已标记项目对比",
      flagIntro: "同一条时间轴显示你在各申请表标记的本科院校和夏校项目。点按实心旗标可以取消标记。",
      flagTimeline: "已标记项目时间线",
      flagProgram: "院校／项目",
      flagCatalog: "来源表",
      flagType: "类型",
      flagSession: "答复／活动",
      flagHelp: "时间节点保留原表的日期精度、当地时间和来源。标记自动保存在本机，登录后跨设备同步。",
      flagNoScript: "请启用 JavaScript 查看已标记的项目。",
      flagEmpty: "还没有已标记的院校或项目。请在任一申请表中点按空心旗标。",
      flagFilterEmpty: "当前筛选下没有符合条件的已标记项目。",
      flagCatalogLoading: "正在读取各申请表和已标记项目…",
      flagCatalogError: "未能读取申请表。请刷新页面重试。",
      flagCatalogFileError: "请从网站或本地静态服务器打开此页面，以读取各表的已标记项目。",
      flagCatalogPartial: "部分申请表未能载入。页面显示已载入的标记，刷新可重试。",
      summer: "美国夏校",
      summerTitle: "美国夏校 | Flyn 飞临",
      summerIntro: "申请难度分为中低、中、中高、高、极高五档，按申请材料、先修要求和选拔方式估计，不代表录取率。点按难度或申请身份可查看依据。",
      summerDomestic: "美国本土申请者",
      summerUnverified: "身份待核对",
      community: "社区",
      communityTitle: "社区 | Flyn 飞临",
      communityContact: "联系我们",
      communityFeedback: "发现信息有误，或有想加入 Flyn 的功能？欢迎给我们写信。",
      communitySupport: "支持我们",
      communityTeam: "我们是北京公立高中国际部的两名学生，也是 Flyn 在 GitHub 上的两位贡献者。我们一起创办了 Flyn，自主开发并共同负责日常运营。",
      communityPay: "查看微信收款码",
      communityArticles: "公众号文章",
      communityCodeTitle: "微信支持",
      communityPayHelp: "任选一位，用微信扫码。付款前请核对收款人。",
      communityZoom: "点按收款码放大，再次点按还原。",
      communityClose: "关闭收款码",
      communityPost1: "认识 Flyn｜把本科和夏校申请放在同一天线上",
      communityPost2: "第一次使用 Flyn，如何注册和查询学校？",
      communityPost3: "用 Flyn 选夏校，别把两个截止日记成一个",
      communityPost4: "用 Flyn 查一所大学，从算法课到地铁站",
      about: "关于",
      aboutTitle: "关于 | Flyn 飞临",
      aboutPurpose: "Flyn 飞临 面向国际申请者整理本科和夏校信息，把各项目的关键日期放在同一条时间线上，方便比较日程、发现时间冲突并核对申请要求。",
      aboutTimelineHeading: "申请时间线",
      aboutTimeline: "本科表覆盖美国、香港和英国的 2027 年秋季入学申请。美国夏校表可对照申请、放榜和活动日期。展开条目可查看双语说明，点按名称访问官网，点按「去申请」打开申请页。",
      aboutComparison: "点按时间节点可查看当地时间及时间差。用 Flag 标记感兴趣的院校或项目，再打开 Flag 对比页在同一条时间轴上查看。标记自动保存在本机，登录后跨设备同步。",
      aboutSourcesHeading: "数据与出处",
      aboutSources: "日期和项目说明来自主办方公布的材料。时间线保留原始日期精度，并在浮窗里提供出处。基于资料整理得出的项目分类或申请难度会标注为推断。",
      aboutProject: "Flyn 飞临 是可直接托管在 GitHub Pages 的静态站点。项目数据以 JSON 保存，与页面和应用脚本一起维护。",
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
      loginTitle: "登录 | Flyn 飞临",
      loginStatus: "Flyn 飞临 当前开放浏览，标记保存在此浏览器中。",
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
      timelineControls: "点按 ▸ 展开项目介绍，点按项目名称访问院校或主办方主页，点按「去申请」打开申请页。表头的筛选键可筛选和排序。",
      timelineHelp: "悬停或点按可查看出处，时间节点同时显示时间差。标记自动保存在本机，登录后跨设备同步。",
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
      menu: "Navigation menu",
      navUs: "U.S. Colleges",
      navHk: "Hong Kong",
      navUk: "UK",
      navOther: "Other regions",
      navSummer: "U.S. Summer",
      navCourses: "Courses",
      navFlags: "Flagged",
      navCases: "Admits",
      casesTitle: "Admission Profiles | Flyn 飞临",
      language: "Language",
      home: "Home",
      campusMap: "School Map",
      campusMapTitle: "School Map | Flyn 飞临",
      campusTimelineTitle: "School Admissions Timeline | Flyn 飞临",
      undergraduate: "U.S. Undergraduate",
      undergraduateTitle: "U.S. Undergraduate | Flyn 飞临",
      undergraduateIntro: "Compare first-year admission for fall 2027 at the 50 highest-ranked U.S. institutions in the 2027 QS World University Rankings and the 30 highest-ranked civilian institutions on the 2027 U.S. News National Liberal Arts Colleges list.",
      roundEA: "Early Action applicants apply and hear back early. Admitted students can compare other offers and financial aid.",
      roundREA: "Restrictive Early Action or Single-Choice Early Action is nonbinding and limits which other early applications you can submit. Each college publishes its own exceptions.",
      roundED: "Early Decision is binding. ED I and ED II are separate rounds. If admitted, you agree to enroll and withdraw your other applications under the terms of the agreement.",
      roundRD: "Regular Decision is the standard round, with decisions generally released in spring. MIT calls this round Regular Action (RA).",
      roundRolling: "Rolling admission decisions are released as completed applications are reviewed. Notification dates vary by applicant.",
      roundPriority: "Applying by a priority date may affect review, scholarship consideration, or notification. Check each school's terms and final deadline.",
      roundUC: "University of California campuses share the UC Application and filing period. Each campus reviews applications and releases decisions separately.",
      universityControls: "Select ▸ to see deadlines, decisions, and eligibility by round. Select a school name for its homepage or Apply for its application page. Use the column filters to filter and sort.",
      fallAdmissionsTimeline: "fall admission timeline",
      university: "Institution",
      schoolType: "School type",
      rounds: "Rounds",
      platform: "Application",
      region: "State/D.C.",
      collegeRank: "Rank",
      enrollment: "Reply",
      universityTimelineHelp: "QS shows 2027 overall world ranks. U.S. News shows 2027 ranks for National Universities or National Liberal Arts Colleges, according to each school’s category. = marks a tie. Approximate dates and “by” dates follow the official wording. See expanded rows for rolling decisions. Select timeline points for sources and time differences. Flags are saved locally and sync across devices when signed in.",
      universityScope: "Dates apply to first-year applicants at the listed campuses. Check the admissions office and applicant portal for deadlines for program supplements, portfolios, aid, and special admission pathways.",
      universityFilterEmpty: "No institutions match. Adjust the column filters to see more schools.",
      universityNoScript: "Enable JavaScript to see the institutions and timeline.",
      universityCatalogLoading: "Loading undergraduate admissions data…",
      universityCatalogError: "The undergraduate data could not be loaded. Reload the page to try again.",
      universityCatalogFileError: "Open this page on the website or through a local static server to load the undergraduate data.",
      hkUndergraduate: "Hong Kong Undergraduate",
      hkUndergraduateTitle: "Hong Kong Undergraduate | Flyn 飞临",
      hkIntro: "Compare fall 2027 first-year admission at Hong Kong’s eight UGC-funded universities. The timeline follows the direct application route for international qualifications.",
      hkDirect: "International qualification holders generally apply through the university’s own portal. Universities assess priority or early rounds first and publish dates for their main and extended rounds.",
      hkRolling: "Some universities release offers on a rolling basis. Each offer letter specifies when to reply.",
      hkLocal: "HKDSE applicants should check eligibility and dates through JUPAS. Hong Kong local applicants with other qualifications should check the university’s local non-JUPAS route.",
      hkGaokao: "Universities publish separate requirements for mainland Gaokao applicants. Their application portals and dates may differ from the international qualifications route.",
      hkCampus: "Main campus",
      hkFunding: "Funding",
      hkScope: "The direct application dates apply to the international qualifications route shown. Check with each university for interviews, portfolios, scholarships, and course requirements.",
      ukUndergraduate: "UK Undergraduate",
      ukUndergraduateTitle: "UK Undergraduate | Flyn 飞临",
      ukIntro: "Compare fall 2027 first-year admission at the 50 highest-ranked UK institutions in the 2027 QS World University Rankings.",
      ukEarly: "The October UCAS deadline applies to Oxford, Cambridge, and most courses in medicine, dentistry, and veterinary medicine or science.",
      ukEqual: "Most courses offer equal consideration for applications received by the January deadline. Later applications depend on whether the course still has places.",
      ukDecision: "Universities can issue decisions early. UCAS decision and reply deadlines depend on when you applied and when you received all your decisions.",
      ukClearing: "Clearing lists courses with places available. Check UCAS and follow the course provider’s application instructions.",
      overseasUndergraduate: "Other Overseas Undergraduate",
      overseasUndergraduateTitle: "Other Overseas Undergraduate | Flyn 飞临",
      overseasIntro: "Compare 2027 first-year admission at overseas universities by country or region and track their published application dates.",
      overseasScope: "Dates apply to the listed intake, qualification or programme. Check the corresponding admissions site for rounds, teaching language, financial aid and reply deadlines.",
      overseasCountry: "Country or region",
      overseasAdmissionsTimeline: "Undergraduate admissions timeline",
      overseasOtherMilestones: "Reply or entry",
      ukRegion: "Nation",
      ukReply: "Reply to offers",
      ukScope: "Check UCAS and the university to see which courses use the October deadline. Tests, portfolios, and interviews may have their own dates.",
      regionalTimelineHelp: "QS gives the 2027 overall world rank. = marks a tie. Select timeline points for their source, local time, and time difference. Flags are saved locally and sync across devices when signed in.",
      flagComparison: "Flagged",
      flagComparisonTitle: "Flagged comparison | Flyn 飞临",
      flagHeading: "Compare flagged programmes",
      flagIntro: "See the undergraduate institutions and summer programmes you flagged on one timeline. Select a filled flag to unflag an entry.",
      flagTimeline: "Flagged programme timeline",
      flagProgram: "Institution or programme",
      flagCatalog: "Catalogue",
      flagType: "Type",
      flagSession: "Reply or session",
      flagHelp: "Timeline points retain their source, local time, and date precision. Flags are saved locally and sync across devices when signed in.",
      flagNoScript: "Enable JavaScript to view flagged programmes.",
      flagEmpty: "You have no flagged institutions or programmes yet. Select the outline flag in any application table.",
      flagFilterEmpty: "No flagged entries match the current filters.",
      flagCatalogLoading: "Loading application tables and flagged entries…",
      flagCatalogError: "The application tables could not be loaded. Reload the page to try again.",
      flagCatalogFileError: "Open this page on the website or through a local static server to load your flagged entries.",
      flagCatalogPartial: "Some application tables could not be loaded. Flags from available tables appear here. Reload the page to try again.",
      summer: "U.S. Summer Programs",
      summerTitle: "U.S. Summer Programs | Flyn 飞临",
      summerIntro: "Difficulty is estimated on five levels from low–moderate to very high based on application materials, prerequisites and selection. It does not predict admission odds. Select a rating or eligibility label for details.",
      summerDomestic: "Domestic applicants",
      summerUnverified: "Eligibility unconfirmed",
      community: "Community",
      communityTitle: "Community | Flyn 飞临",
      communityContact: "Contact us",
      communityFeedback: "Spotted an error or have a feature in mind? Send us an email.",
      communitySupport: "Support us",
      communityTeam: "We’re two students in international programs at Beijing public high schools and the two GitHub contributors behind Flyn. We founded Flyn together, write the code and run the site ourselves.",
      communityPay: "Show WeChat Pay codes",
      communityArticles: "WeChat articles",
      communityCodeTitle: "Support via WeChat",
      communityPayHelp: "Choose either founder and scan with WeChat. Check the recipient before paying.",
      communityZoom: "Tap a code to enlarge it. Tap again to see both.",
      communityClose: "Close payment codes",
      communityPost1: "Meet Flyn: College and summer applications on one timeline",
      communityPost2: "Getting started: Create an account and find a university",
      communityPost3: "Choosing a summer program: Two deadlines to track",
      communityPost4: "Exploring a university, from algorithms to subway stops",
      about: "About",
      aboutTitle: "About | Flyn 飞临",
      aboutPurpose: "Flyn 飞临 organizes undergraduate and summer program information for international applicants. Its timelines make it easier to compare schedules, spot conflicts, and check requirements with organizers.",
      aboutTimelineHeading: "Application timelines",
      aboutTimeline: "The undergraduate tables cover fall 2027 applications in the U.S., Hong Kong, and the UK. The U.S. summer table compares application, decision, and session dates. Expand an entry for bilingual details. Select a name for the homepage or Apply for the application page.",
      aboutComparison: "Timeline points show local times and how far away each event is. Flag institutions or programs of interest and open the Flagged page to see them on one timeline. Flags are saved locally and sync across devices when signed in.",
      aboutSourcesHeading: "Data and sources",
      aboutSources: "Dates and program descriptions come from materials published by the organizers. Timeline points preserve the precision of the published date and link to their sources. Program categories and selectivity ratings inferred from those materials are marked as such.",
      aboutProject: "Flyn 飞临 is a static site that can be hosted directly on GitHub Pages. Program data lives in JSON alongside the pages and scripts.",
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
      loginTitle: "Log in | Flyn 飞临",
      loginStatus: "Flyn 飞临 is open to browse. Flags are saved locally and sync across devices when signed in.",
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
      timelineControls: "Select ▸ to expand program details. Select a program name for its host’s homepage or Apply for its application page. Use the column filters to filter and sort programs.",
      timelineHelp: "Hover or tap to see the source. Timeline points also show the time difference. Flags are saved locally and sync across devices when signed in.",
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

  const languageKey = "admitsync:language";
  const defaultLanguage = "zh-CN";
  const siteLinks = Array.from(document.querySelectorAll("[data-site-link]"), (link) => ({
    link,
    href: link.getAttribute("href"),
  }));

  function loadAnalytics() {
    const script = document.createElement("script");
    script.async = true;
    script.src = "https://cloud.umami.is/script.js";
    script.dataset.websiteId = umamiWebsiteId;
    script.dataset.excludeSearch = "true";
    script.dataset.excludeHash = "true";
    document.head.append(script);
  }

  async function track(name, data) {
    if (!analyticsEnabled) return;
    try {
      await window.umami?.track(name, data);
    } catch {
      // Analytics failures must not affect site interactions.
    }
  }

  function trackLink(link, name, data) {
    if (!analyticsEnabled) return;
    link.addEventListener("click", () => track(name, data));
    link.addEventListener("auxclick", (event) => {
      if (event.button === 1) track(name, data);
    });
  }

  function readPreference(key) {
    try {
      if (window.flynSync) return window.flynSync.read(key);
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  function writePreference(key, value) {
    try {
      if (window.flynSync) return window.flynSync.write(key, value);
      localStorage.setItem(key, value);
    } catch {
      // The page can still be used when the browser blocks storage.
    }
  }

  function supportedLanguage(language) {
    return language && Object.hasOwn(translations, language) ? language : null;
  }

  function translate(key, language = document.documentElement.lang) {
    return translations[language][key];
  }

  function applyLanguage(language) {
    const labels = translations[language];
    document.documentElement.lang = language;
    document.querySelectorAll("[data-i18n]").forEach((node) => {
      node.textContent = labels[node.dataset.i18n];
    });
    document.querySelectorAll("[data-i18n-label]").forEach((node) => {
      node.setAttribute("aria-label", labels[node.dataset.i18nLabel]);
    });
    document.querySelectorAll("[data-language]").forEach((button) => {
      button.setAttribute("aria-pressed", String(button.dataset.language === language));
    });

    // Separate local HTML files can have separate storage in some browsers.
    for (const { link, href } of siteLinks) {
      link.setAttribute("href", location.protocol === "file:" ? `${href}?lang=${language}` : href);
    }
    window.dispatchEvent(new CustomEvent("admitsync:language", { detail: language }));
  }

  document.querySelectorAll("[data-language]").forEach((button) => {
    button.addEventListener("click", () => {
      const language = button.dataset.language;
      const changed = document.documentElement.lang !== language;
      writePreference(languageKey, language);
      if (location.protocol === "file:") {
        const url = new URL(location.href);
        url.searchParams.set("lang", language);
        // Some browsers restrict history changes on file URLs.
        try {
          history.replaceState(null, "", url);
        } catch {
          // The link parameters still carry the choice between pages.
        }
      }
      applyLanguage(language);
      if (changed) track("language-change", { language });
    });
  });

  const linkLanguage = new URLSearchParams(location.search).get("lang");
  applyLanguage(supportedLanguage(linkLanguage) || supportedLanguage(readPreference(languageKey)) || defaultLanguage);
  window.addEventListener("storage", event => {
    if (event.key !== languageKey && event.key !== null) return;
    const language = supportedLanguage(readPreference(languageKey)) || defaultLanguage;
    if (language !== document.documentElement.lang) applyLanguage(language);
  });

  if (analyticsEnabled) {
    loadAnalytics();
    for (const { link, href } of siteLinks) {
      trackLink(link, "site-navigation-click", {
        destination: new URL(href, location.href).pathname,
        entry: link.classList.contains("tool-entry") ? "home-card" : "header",
      });
    }
  }

  function summerName(name, shortName = name) {
    return { ...name, "zh-CN": `${name["zh-CN"]} (${shortName["en-US"]})` };
  }

  function styleSummerName(title, name) {
    if (document.documentElement.lang !== "zh-CN") return;
    const suffix = ` (${name["en-US"]})`;
    if (!title.textContent.endsWith(suffix)) return;
    const abbreviation = document.createElement("span");
    abbreviation.className = "summer-abbreviation";
    abbreviation.lang = "en";
    abbreviation.textContent = suffix;
    title.replaceChildren(title.textContent.slice(0, -suffix.length), abbreviation);
  }

  return { readPreference, writePreference, translate, track, trackLink, summerName, styleSummerName };
})();
