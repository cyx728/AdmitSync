"use strict";

(() => {
  const $ = selector => document.querySelector(selector);
  const dashboard = $("#my-applications");
  const profile = $(".account-profile");
  const totals = $("#stored-totals");
  const status = $("#sync-status");
  const timeline = $("#pin-timeline");
  const dates = timeline.querySelector("ol");
  const earlier = $("#earlier-pin"), later = $("#later-pin");
  const details = ["countdowns", "preferences", "filters"];
  let selected = "total", opened;
  const cooldowns = new Map();
  const labels = {
    admin: ["网站管理", "Site admin"],
    applications: ["我的申请", "My applications"], edit: ["编辑个人资料", "Edit profile"], logout: ["退出登录", "Log out"],
    settings: ["账号设置", "Account settings"], profile: ["个人资料", "Profile"],
    editHint: ["头像、封面与简介", "Photo, cover and bio"],
    sharingShort: ["好友可见范围", "Sharing"], sharingHint: ["管理分享内容", "What friends see"],
    editShort: ["编辑资料", "Edit profile"], bio: ["个人介绍（选填）", "Bio (optional)"],
    bioHint: ["介绍一下自己和感兴趣的方向吧", "Share a little about yourself and your interests"],
    addBio: ["添加个人介绍", "Add a bio"], cover: ["更换背景图", "Change background"],
    uploadCover: ["上传背景图", "Upload background"], defaultCover: ["恢复默认背景", "Reset background"],
    friends: ["好友", "Friends"], incoming: ["收到的申请", "Incoming requests"], outgoing: ["已发送", "Sent requests"],
    invite: ["发送申请", "Send request"], inviteHint: ["对方的完整用户名", "Exact username"],
    sharing: ["好友可见范围", "What friends can see"],
    privacy: ["默认只显示用户名。开启后，所有已确认的好友都能看到该项的最新内容。联系方式始终保密。", "Only your username is visible by default. All confirmed friends can see the latest items you enable. Contacts stay private."],
    pinPrivacy: ["倒计时的标题和日期可能透露院校或项目名称。", "Countdown titles and dates may reveal schools or programs."],
    shareUniversities: ["已标记的本科院校", "Flagged universities"], shareSummer: ["已标记的夏校", "Flagged summer programs"],
    shareBio: ["个人介绍", "Bio"], shareAvatar: ["头像", "Avatar"], shareCover: ["背景图", "Background"],
    view: ["查看资料", "View profile"], back: ["返回好友列表", "Back to friends"],
    private: ["对方暂未分享其他资料。", "No other details shared."],
    sharedSaved: ["可见范围已更新。", "Sharing updated."],
    accept: ["同意", "Accept"], decline: ["拒绝", "Decline"], cancel: ["撤回", "Withdraw"],
    unfriend: ["删除好友", "Remove"], confirmRemove: ["确认删除", "Confirm removal"], keep: ["取消", "Cancel"],
    noFriends: ["还没有好友，输入用户名发送第一条申请吧。", "No friends yet. Enter a username to send a request."],
    loading: ["正在加载…", "Loading…"], retry: ["刷新", "Refresh"], requested: ["好友申请已发送。", "Request sent."],
    unknown_username: ["输入有误", "Invalid input"],
    self_request: ["不能添加自己为好友。", "You can’t add yourself."],
    already_connected: ["已是好友或已有待处理的申请。", "Already friends or a request is pending."],
    friend_changed: ["好友状态已变化，请刷新列表。", "Friend status changed. Refresh the list."],
    account_changed: ["账号已切换，请刷新页面。", "Account changed. Reload this page."],
    invalid_cover: ["请选择 5 MB 以内的 JPG、PNG 或 WebP 静态图片。", "Use a still JPG, PNG or WebP up to 5 MB."],
    invalid_bio: ["个人介绍最多 150 字。", "Keep your bio within 150 characters."],
    passwordHint: ["验证当前密码", "Verify current password"],
    logoutConfirm: ["退出后显示本机的访客数据。未同步的修改会保留，重新登录此账号后继续同步。", "This browser will return to the guest view. Pending changes stay on this device until you sign back in."],
    setPrimary: ["设为主要联系方式", "Use as primary contact"], unbound: ["尚未绑定", "Not linked"],
    addOther: ["请先添加另一种联系方式，再切换主要联系方式。", "Link a second contact before switching your primary contact."],
    newEmail: ["新邮箱", "New email"], newPhone: ["新手机号", "New phone number"],
    total: ["全部存储", "All saved"], universities: ["院校标记", "Universities"], summer: ["夏校项目", "Summer programs"],
    countdowns: ["固定倒计时", "Countdowns"], preferences: ["个人偏好", "Preferences"], filters: ["筛选与排序", "Saved filters"],
    pinned: ["固定时间线", "Pinned dates"], manage: ["管理倒计时", "Manage countdowns"],
    earlier: ["查看更早日期", "Show earlier dates"], later: ["查看更晚日期", "Show later dates"],
    sync: ["立即同步", "Sync now"], pending: ["仅本机保存，等待重试", "Saved locally · retry pending"],
    syncing: ["正在同步", "Syncing"], synced: ["已同步", "Synced"], local: ["本地保存", "Saved locally"],
    storage: ["浏览器存储不可用，尚未同步", "Storage unavailable · sync paused"],
    empty: ["还没有保存内容。", "Nothing saved yet."], test: ["测试环境", "Test mode"],
    remove: ["取消固定", "Unpin"], language: ["语言", "Language"], daylight: ["手动时段", "Time of day"],
    day: ["白天", "Day"], sunset: ["夕阳", "Sunset"], night: ["黑夜", "Night"],
    "applicant-status": ["申请身份", "Applicant status"], all: ["全部", "All"], us: ["美国身份", "U.S. applicant"],
    international: ["国际申请者", "International"], ascending: ["升序", "Ascending"], descending: ["降序", "Descending"],
    undergraduate: ["美国本科", "U.S. colleges"], "hk-undergraduate": ["香港本科", "Hong Kong"],
    "uk-undergraduate": ["英国本科", "UK"], "overseas-undergraduate": ["其他海外本科", "Other regions"],
    flags: ["标记对比", "Comparison"], catalog: ["来源表", "Catalog"], country: ["国家或地区", "Country or region"],
    difficulty: ["难度", "Difficulty"], flag: ["标记", "Flag"], format: ["类型", "Format"], organizer: ["主办方", "Organizer"],
    platform: ["申请平台", "Platform"], program: ["名称", "Name"], region: ["地区", "Region"], rounds: ["轮次", "Rounds"],
    schoolType: ["院校类型", "School type"], subject: ["学科", "Subject"], none: ["未选任何项", "None selected"],
    email: ["邮箱", "Email"], phone: ["手机号", "Phone"], primary: ["主要联系方式", "Primary contact"],
    username: ["用户名", "Username"], avatar: ["更换头像", "Upload photo"], auto: ["使用像素头像", "Use pixel avatar"],
    contact: ["添加或更换联系方式", "Add or replace a contact"], code: ["6 位验证码", "6-digit code"],
    send: ["获取验证码", "Send code"], sent: ["请查看新联系方式收到的验证码。", "Check your new contact for the code."],
    testHint: ["请在后端控制台查看验证码。", "Check the server console for your code."],
    delivery_failed: ["验证码发送失败，请稍后重试。", "Code delivery failed. Try again later."],
    newPassword: ["新密码", "New password"], confirm: ["确认新密码", "Confirm new password"],
    changePassword: ["修改密码", "Change password"], current: ["当前密码", "Current password"],
    revoke: ["保存后，其他设备需要重新登录。", "Saving signs you out on other devices."],
    save: ["保存更改", "Save changes"], saved: ["账号信息已更新。", "Account updated."], close: ["关闭", "Close"],
    invalid_username: ["用户名需为 2–32 位，至少含一个汉字或字母。", "Use 2–32 characters including a letter."],
    invalid_login: ["输入有误", "Invalid input"],
    invalid_code: ["新联系方式的验证码错误或已过期。", "Invalid or expired code."],
    invalid_password: ["密码需为 8–128 位。", "Use 8–128 characters."],
    password_mismatch: ["两次输入的密码不一致。", "Passwords do not match."],
    invalid_email: ["请检查邮箱地址。", "Check your email address."], invalid_phone: ["请检查手机号和区号。", "Check the phone and country code."],
    invalid_avatar: ["请使用 2 MB 以内的 JPG、PNG 或 WebP 图片。", "Use a JPG, PNG or WebP up to 2 MB."],
    account_conflict: ["用户名或联系方式已被占用，或资料已变更，请重新检查。", "Details changed or already in use. Check and retry."],
    profile_conflict: ["另一台设备刚更新了账号，请重新打开此窗口核对最新资料。", "Another device updated your account. Reopen this dialog to review the changes."],
    review: ["另一台设备也修改了下列内容。你的草稿已保留，请选择要保存的版本。", "Another device edited the same fields. Your draft is still here. Choose which version to keep."],
    latest: ["加载最新资料，放弃本次草稿", "Load latest profile and discard this draft"],
    keepDraft: ["用我的修改覆盖冲突项", "Keep my edits for conflicting fields"],
    rate_limited: ["操作过于频繁，请稍后重试。", "Please wait before trying again."],
    error: ["操作未完成，请重试。", "Could not complete the request. Please retry."],
  };
  const en = () => document.documentElement.lang.startsWith("en");
  const text = key => (labels[key] || labels.error)[en() ? 1 : 0];
  const node = (tag, value) => {
    const item = document.createElement(tag);
    item.textContent = value;
    return item;
  };
  const buttons = ["total", "universities", "summer", "countdowns", "preferences", "filters"];
  const regionNames = {
    "east-asia": ["东亚", "East Asia"], canada: ["加拿大", "Canada"], "middle-east": ["中东", "Middle East"],
    singapore: ["新加坡", "Singapore"], eu: ["欧盟", "EU"], australia: ["澳大利亚", "Australia"],
    "new-zealand": ["新西兰", "New Zealand"], switzerland: ["瑞士", "Switzerland"],
  };

  function label(key) {
    try {
      const value = JSON.parse(key)[en() ? 1 : 0];
      return Array.isArray(value) ? value.join(" / ") : value || key;
    } catch { return key; }
  }

  function filterSummary(settings) {
    const values = Object.entries(settings.selections).map(([field, choices]) =>
      text(field) + " · " + (choices.length ? choices.map(label).join(en() ? ", " : "、") : text("none")));
    const region = settings.geographicRegion;
    if (region) values.push(regionNames[region]?.[en() ? 1 : 0] ?? region);
    if (settings.ranking) {
      values.push(settings.ranking.mode === "qs" ? (en() ? "QS ranking" : "QS 排名") :
        text("subject") + " · " + settings.ranking.subjects.join(", "));
    }
    if (settings.sorting) values.push(text(settings.sorting.field) + " · " + text(settings.sorting.order));
    return values.join("  /  ");
  }

  function updateArrows() {
    const end = dates.scrollWidth - dates.clientWidth;
    earlier.hidden = later.hidden = end <= 1;
    earlier.disabled = dates.scrollLeft <= 1;
    later.disabled = dates.scrollLeft >= end - 1;
  }
  for (const button of [earlier, later]) {
    button.onclick = () => {
      const step = dates.firstElementChild.offsetWidth;
      dates.scrollBy({ left: button === earlier ? -step : step,
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
    };
  }
  new ResizeObserver(updateArrows).observe(dates);
  dates.addEventListener("scroll", updateArrows);

  let lastPins, lastLocale;
  function renderPins(data) {
    const pins = data[flynModel.pins] ?? [];
    const locale = document.documentElement.lang;
    timeline.hidden = !pins.length;
    if (lastLocale === locale && flynModel.same(lastPins, pins)) return;
    lastLocale = locale;
    lastPins = pins;
    earlier.setAttribute("aria-label", text("earlier"));
    later.setAttribute("aria-label", text("later"));
    const format = new Intl.DateTimeFormat(locale, { month: "short", day: "numeric", year: "numeric" });
    dates.replaceChildren(...[...pins].sort((a, b) => a.timestamp - b.timestamp).map(pin => {
      const item = document.createElement("li");
      const date = node("time", (pin.precision === "exact" ? "" : "≈ ") + format.format(pin.timestamp));
      date.dateTime = new Date(pin.timestamp).toISOString();
      const title = node("strong", pin.title[locale]);
      title.title = title.textContent;
      item.append(date, title, node("span", ""));
      return item;
    }));
    tickPins();
    updateArrows();
  }

  function tickPins() {
    if (timeline.hidden || document.hidden) return;
    const now = Date.now();
    const relative = new Intl.RelativeTimeFormat(document.documentElement.lang, { style: "short" });
    let upcoming = false;
    for (const item of timeline.querySelectorAll("li")) {
      const delta = Date.parse(item.firstElementChild.dateTime) - now;
      const [unit, divisor] = Math.abs(delta) >= 86400000 ? ["day", 86400000] :
        Math.abs(delta) >= 3600000 ? ["hour", 3600000] : ["minute", 60000];
      item.lastElementChild.textContent = Math.abs(delta) < 60000 ? (en() ? "Now" : "现在") :
        relative.format(Math.trunc(delta / divisor), unit);
      item.toggleAttribute("data-past", delta < 0);
      item.toggleAttribute("data-next", !upcoming && delta >= 0);
      if (delta >= 0) upcoming = true;
    }
  }
  setInterval(tickPins, 60000);
  document.addEventListener("visibilitychange", tickPins);

  function showContents(data) {
    if (!opened || !details.includes(opened.key)) return;
    const { key, panel } = opened;
    const signature = JSON.stringify([document.documentElement.lang, data, flynModel.counts(data).preferences]);
    if (signature === opened.signature) return;
    opened.signature = signature;
    const list = panel.querySelector("ul");
    list.replaceChildren();
    function row(title, value) {
      const li = document.createElement("li");
      const detail = document.createElement("div");
      detail.append(node("strong", title), node("span", value));
      li.append(detail);
      list.append(li);
      return li;
    }
    if (key === "countdowns") {
      for (const pin of [...(data[flynModel.pins] ?? [])].sort((a, b) => a.timestamp - b.timestamp)) {
        const title = pin.title[document.documentElement.lang];
        const date = new Date(pin.timestamp).toLocaleString(document.documentElement.lang, { dateStyle: "medium", timeStyle: "short" });
        const item = row(title, pin.precision === "exact" ? date : "≈ " + date);
        const remove = node("button", text("remove"));
        remove.type = "button";
        remove.setAttribute("aria-label", text("remove") + " " + title);
        remove.onclick = () => admitCountdowns.remove(pin.id);
        item.append(remove);
      }
    } else if (key === "preferences") {
      if (data.language) row(text("language"), data.language === "en-US" ? "English" : "简体中文");
      if (data["applicant-status"]) row(text("applicant-status"), text(data["applicant-status"]));
      if (data.daylight?.until > Date.now()) row(text("daylight"), text(data.daylight.period));
    } else {
      for (const key of flynModel.filterKeys) {
        if (data[key]) row(text(key.slice(0, -8)), filterSummary(data[key]));
      }
    }
    if (!list.children.length) list.append(node("li", text("empty")));
  }

  function select(key) {
    selected = key;
    window.dispatchEvent(new CustomEvent("flyn:flag-group", { detail: key }));
    updateData();
  }

  for (const key of buttons) {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.group = key;
    button.append(document.createElement("span"), document.createElement("strong"));
    if (details.includes(key)) button.setAttribute("aria-haspopup", "dialog");
    button.onclick = () => details.includes(key) ? openPanel(key) : select(selected === key ? "total" : key);
    totals.append(button);
  }

  function updateData() {
    if (dashboard.hidden) return;
    const data = flynSync.data;
    const counts = flynModel.counts(data);
    renderPins(data);
    for (const item of totals.children) {
      const key = item.dataset.group;
      if (!details.includes(key)) item.setAttribute("aria-pressed", String(key === selected));
      item.firstElementChild.textContent = text(key);
      item.lastElementChild.textContent = counts[key];
    }
    showContents(data);
    const time = flynSync.lastSync && new Date(flynSync.lastSync).toLocaleTimeString(document.documentElement.lang);
    const parts = [flynAuth.environment === "test" ? text("test") : "", text(flynSync.status), flynSync.status === "synced" ? time : ""];
    status.textContent = parts.filter(Boolean).join(" · ");
    status.dataset.state = flynSync.status;
    $("#sync-now").disabled = flynSync.status === "syncing";
  }

  function setCover(image, url) {
    image.hidden = !url;
    if (!url) image.removeAttribute("src");
    else if (image.src !== url) image.src = url;
    image.onerror = () => { image.hidden = true; };
  }

  const segmenter = typeof Intl.Segmenter === "function" && new Intl.Segmenter("zh", { granularity: "grapheme" });
  const characters = value => segmenter ? Array.from(segmenter.segment(value), part => part.segment) : Array.from(value);
  const bioLimit = 150;

  function invitationCount(count) {
    const badge = $("#invite-count");
    badge.hidden = !count;
    badge.textContent = count ? String(count) : "";
  }

  function render() {
    const user = flynAuth.user;
    $("#open-admin").hidden = !flynAuth.adminUrl;
    dashboard.hidden = $("#account-settings").hidden = !user;
    $("#guest-intro").hidden = !!user;
    document.title = user ? text("applications") + " | Flyn 飞临" : admitSync.translate("flagComparisonTitle");
    if (opened && opened.userId !== user?.id) opened.panel.close();
    setCover($(".profile-cover img"), flynAuth.coverUrl);
    $("#applications-heading").textContent = user?.username ?? "";
    $(".profile-bio").textContent = characters(user?.bio ?? "").slice(0, bioLimit).join("");
    $(".profile-bio").hidden = !user?.bio;
    invitationCount(user?.invitations);
    for (const key of ["email", "phone"]) {
      const info = $("#edit-" + key + " small");
      info.textContent = info.title = user ? user[key] || text("unbound") : "";
    }
    $("#edit-primary small").textContent = user ? text(user.primaryChannel) : "";
    $("#edit-email").disabled = Boolean(user?.permanentAdmin);
    if (user?.permanentAdmin) $("#edit-email small").textContent +=
      document.documentElement.lang.startsWith("en") ? " · Permanent admin" : " · 永久管理员";
    const showPhone = flynAuth.phoneOtp || Boolean(user?.phone);
    $("#edit-phone").hidden = $("#edit-primary").hidden = !showPhone;
    $("#profile-shortcut").hidden = $("#privacy-shortcut").hidden = showPhone;
    $("#edit-phone").disabled = !flynAuth.phoneOtp;
    if (!user) {
      $("#account-feedback").hidden = true;
      renderPins({});
      profile.querySelector("img").removeAttribute("src");
      if (selected !== "total") select("total");
      return;
    }
    translate(dashboard);
    $('.profile-actions [data-app="editShort"]').textContent = text(user.bio ? "editShort" : "addBio");
    translate(timeline);
    translate($("#account-settings"));
    profile.querySelector("img").src = user.avatar;
    totals.setAttribute("aria-label", text("total"));
    updateData();
  }

  function translate(root) {
    root.querySelectorAll("[data-app]").forEach(item => item.textContent = text(item.dataset.app));
  }

  const template = name => $("#" + name + "-template").content.cloneNode(true);
  function openPanel(key) {
    const user = flynAuth.user;
    if (!user || opened) return;
    const panel = template("panel").querySelector("dialog");
    panel.id = key + "-dialog";
    const heading = panel.querySelector("h2");
    heading.id = key + "-title";
    heading.textContent = text(key);
    panel.setAttribute("aria-labelledby", heading.id);
    const close = panel.querySelector(".close-panel");
    close.setAttribute("aria-label", text("close"));
    close.onclick = () => panel.close();
    const body = panel.querySelector(".dialog-body");
    opened = { key, panel, userId: user.id };
    panel.addEventListener("close", () => {
      panel.remove();
      opened = null;
    });
    $("#account-feedback").hidden = true;
    if (key === "friends") {
      friendsPanel(body, user);
    } else if (details.includes(key)) {
      body.id = "stored-content";
      body.append(document.createElement("ul"));
      showContents(flynSync.data);
    } else if (key === "primary" && (!user.email || !user.phone)) {
      body.append(node("p", text("addOther")));
    } else {
      buildForm(panel, body, key, user);
    }
    document.body.append(panel);
    panel.showModal();
    return panel;
  }

  function friendsPanel(body, user) {
    body.append(template("friends"));
    translate(body);
    const form = body.querySelector("form");
    const input = form.elements.username;
    input.placeholder = text("inviteHint");
    input.setAttribute("aria-label", input.placeholder);
    const message = body.querySelector(".friends-status");
    const list = body.querySelector(".friends-list");
    const sharing = body.querySelector("#sharing-options");
    const fields = { universities: "shareUniversities", summer: "shareSummer", countdowns: "countdowns",
      bio: "shareBio", avatar: "shareAvatar", cover: "shareCover" };
    const toggles = new Map();
    for (const [field, key] of Object.entries(fields)) {
      const label = document.createElement("label");
      const toggle = document.createElement("input");
      toggle.type = "checkbox";
      toggle.name = field;
      toggle.disabled = true;
      toggle.onchange = () => load({ action: "share", field, enabled: toggle.checked });
      label.append(node("span", text(key)), toggle);
      sharing.querySelector(".sharing-fields").append(label);
      toggles.set(field, toggle);
    }
    let savedFields;
    const refresh = node("button", text("retry"));
    refresh.className = "refresh-friends";
    refresh.onclick = () => load();
    body.append(refresh);
    let busy = false;
    opened.refreshFriends = () => { if (!busy && !list.hidden) load(); };

    function options(row, item, confirm = false) {
      const actions = item.state === "incoming" ? ["accept", "decline"] :
        item.state === "outgoing" ? ["cancel"] : confirm ? ["confirmRemove", "keep"] : ["view", "remove"];
      row.replaceChildren();
      for (const action of actions) {
        const button = node("button", text(action === "remove" ? "unfriend" : action));
        button.dataset.friend = action;
        button.onclick = () => {
          if (action === "remove" || action === "keep") return options(row, item, action === "remove");
          load({ action: action === "confirmRemove" ? "remove" : action, requestId: item.id });
        };
        row.append(button);
      }
    }

    function draw(items) {
      list.replaceChildren();
      if (!items.length) {
        const empty = node("p", text("noFriends"));
        empty.className = "friends-empty";
        list.append(empty);
      }
      for (const state of ["incoming", "friends", "outgoing"]) {
        const group = items.filter(item => item.state === state);
        if (!group.length) continue;
        const ul = document.createElement("ul");
        list.append(node("h3", text(state) + " · " + group.length), ul);
        for (const item of group) {
          const row = document.createElement("li");
          const initial = node("span", characters(item.username)[0].toUpperCase());
          initial.setAttribute("aria-hidden", "true");
          const controls = document.createElement("div");
          options(controls, item);
          row.append(initial, node("strong", item.username), controls);
          ul.append(row);
        }
      }
    }

    async function showFriend(shared) {
      const detail = document.createElement("section");
      detail.className = "friend-detail";
      const back = node("button", "‹ " + text("back"));
      back.onclick = () => {
        detail.remove();
        form.hidden = sharing.hidden = list.hidden = refresh.hidden = false;
        load();
      };
      const name = node("h3", shared.username);
      const photo = (src, className) => {
        const img = document.createElement("img");
        img.className = className;
        img.alt = "";
        img.src = src;
        return img;
      };
      detail.append(back);
      if (shared.cover) detail.append(photo(shared.cover, "shared-cover"));
      if (shared.avatar) name.prepend(photo(shared.avatar, "shared-avatar"));
      detail.append(name);
      if (shared.bio) {
        const bio = node("p", characters(shared.bio).slice(0, bioLimit).join(""));
        bio.className = "profile-bio";
        detail.append(bio);
      }
      const locale = document.documentElement.lang;
      for (const field of ["universities", "summer", "countdowns"]) {
        const value = shared[field];
        if (!value) continue;
        const rows = field === "countdowns"
          ? value.sort((a, b) => a.timestamp - b.timestamp).map(pin =>
            (pin.precision === "exact" ? "" : "≈ ") + new Date(pin.timestamp).toLocaleDateString(locale) + " · " + pin.title[locale])
          : await window.flynProgramNames(field === "summer" ? { summer: value } : value);
        const section = document.createElement("section");
        section.dataset.shared = field;
        section.append(node("h4", text(fields[field]) + " · " + rows.length));
        const ul = document.createElement("ul");
        for (const row of rows) ul.append(node("li", row));
        section.append(ul);
        detail.append(section);
      }
      if (detail.children.length === 2 && !shared.avatar) {
        const note = node("p", text("private"));
        note.className = "friend-private";
        detail.append(note);
      }
      form.hidden = sharing.hidden = list.hidden = refresh.hidden = true;
      body.append(detail);
      body.closest("dialog")?.scrollTo(0, 0);
      back.focus();
    }

    async function load(change) {
      if (busy || flynAuth.user?.id !== user.id) return;
      busy = true;
      message.classList.remove("panel-error");
      message.textContent = text("loading");
      body.querySelectorAll("button").forEach(button => button.disabled = true);
      toggles.forEach(toggle => toggle.disabled = true);
      try {
        const result = await flynAuth.friends(change && { ...change, userId: user.id });
        if (result.userId !== user.id || flynAuth.user?.id !== user.id) throw new Error("account_changed");
        if (change?.action === "view") {
          await showFriend(result.shared);
          message.textContent = "";
          return;
        }
        savedFields = result.sharing;
        sharing.querySelector(".sharing-count").textContent = savedFields.length + " / " + toggles.size;
        invitationCount(result.items.filter(item => item.state === "incoming").length);
        draw(result.items);
        if (change?.action === "request") form.reset();
        message.textContent = change?.action === "request" ? text("requested") :
          change?.action === "share" ? text("sharedSaved") : "";
        if (change && change.action !== "share") flynAuth.probe();
      } catch (error) {
        message.classList.add("panel-error");
        message.textContent = text(error.message);
      } finally {
        for (const [field, toggle] of toggles) {
          toggle.checked = savedFields?.includes(field) ?? false;
          toggle.disabled = !savedFields;
        }
        body.querySelectorAll("button").forEach(button => button.disabled = false);
        busy = false;
      }
    }
    form.onsubmit = event => {
      event.preventDefault();
      load({ action: "request", username: input.value.trim() });
    };
    load();
  }

  function editor(form, user, error) {
    const fields = form.elements;
    const draft = {};
    const submit = form.querySelector('button[type="submit"]');
    const reading = new Set();
    fields.username.value = user.username;
    fields.bio.value = user.bio || "";
    fields.bio.placeholder = text("bioHint");
    function updateBio(event) {
      if (event?.isComposing) return;
      let parts = characters(fields.bio.value);
      // Preserve a legacy bio until the owner edits it.
      if (event && parts.length > bioLimit) {
        parts = parts.slice(0, bioLimit);
        fields.bio.value = parts.join("");
      }
      form.querySelector(".bio-length").textContent = parts.length + " / " + bioLimit;
    }
    fields.bio.oninput = fields.bio.oncompositionend = updateBio;
    updateBio();
    const previews = { avatar: form.querySelector(".edit-avatar"), cover: form.querySelector(".edit-cover img") };
    previews.avatar.src = user.avatar;
    setCover(previews.cover, flynAuth.coverUrl);
    for (const kind of ["cover", "avatar"]) {
      const file = fields[kind];
      form.querySelector('[data-image="' + kind + '"]').onclick = () => file.click();
      form.querySelector('[data-clear="' + kind + '"]').onclick = () => {
        file.value = "";
        draft[kind] = null;
        if (kind === "avatar") previews.avatar.src = "../assets/images/flyn-en.svg";
        else setCover(previews.cover, null);
        error();
      };
      file.onchange = () => {
        const image = file.files[0];
        if (!image) return;
        const limit = kind === "cover" ? 5 : 2;
        if (!["image/jpeg", "image/png", "image/webp"].includes(image.type) || image.size > limit * 1048576) {
          file.value = "";
          return error("invalid_" + kind);
        }
        const reader = new FileReader();
        reading.add(reader);
        submit.disabled = true;
        reader.onloadend = () => {
          reading.delete(reader);
          submit.disabled = reading.size > 0;
        };
        reader.onload = () => {
          if (image !== file.files[0]) return;
          draft[kind] = reader.result;
          setCover(previews[kind], reader.result);
          error();
        };
        reader.onerror = () => error("invalid_" + kind);
        reader.readAsDataURL(image);
      };
    }
    return () => ({
      ...draft,
      ...(fields.username.value !== user.username && { username: fields.username.value }),
      ...(fields.bio.value !== user.bio && { bio: fields.bio.value }),
    });
  }

  function contactEditor(panel, form, user, channel, error) {
    const fields = form.elements;
    const send = form.querySelector(".send-bind");
    const hint = form.querySelector(".bind-hint");
    form.querySelector(".bound-contact").textContent = user[channel] || text("unbound");
    form.querySelector(".new-contact").textContent = text(channel === "email" ? "newEmail" : "newPhone");
    fields.value.type = channel === "email" ? "email" : "tel";
    fields.code.placeholder = text("code");
    fields.code.setAttribute("aria-label", text("code"));
    fields.isPrimary.checked = fields.isPrimary.disabled = user.primaryChannel === channel;
    let waiting = false;
    const address = () => channel + ":" + fields.value.value.trim().toLowerCase();
    function update() {
      const until = Math.max(cooldowns.get(address()) || 0, channel === "email" ? flynAuth.emailUntil : 0);
      const seconds = Math.ceil((until - Date.now()) / 1000);
      send.disabled = waiting || seconds > 0;
      send.textContent = seconds >= 60 ? Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0")
        : seconds > 0 ? seconds + " s" : text("send");
    }
    update();
    const timer = setInterval(update, 1000);
    panel.addEventListener("close", () => clearInterval(timer));
    fields.value.oninput = () => { fields.code.value = ""; hint.textContent = ""; update(); };
    send.onclick = async () => {
      if (!fields.value.reportValidity()) return;
      const key = address();
      waiting = true;
      error();
      update();
      try {
        const result = await flynAuth.submit("code", { channel, value: fields.value.value, purpose: "bind" });
        cooldowns.set(key, Date.now() + result.retryAfter * 1000);
        if (key !== address()) return;
        hint.textContent = text(flynAuth.consoleCode(channel) ? "testHint" : "sent");
        fields.code.focus();
      } catch (reason) {
        if (reason.retryAfter) cooldowns.set(key, Date.now() + reason.retryAfter * 1000);
        error(reason.message);
      } finally {
        waiting = false;
        update();
      }
    };
    return () => ({
      contact: { channel, value: fields.value.value, code: fields.code.value },
      ...(fields.isPrimary.checked && { primaryChannel: channel }),
    });
  }

  let feedbackTimer;
  function buildForm(panel, body, key, user) {
    const form = document.createElement("form");
    form.method = "post";
    form.id = key + "-form";
    const contact = ["email", "phone"].includes(key);
    form.append(template(contact ? "contact" : key));
    if (!["edit", "logout"].includes(key)) form.append(template("verify"));
    const alert = node("p", "");
    alert.hidden = true;
    alert.className = "panel-error";
    alert.setAttribute("role", "alert");
    const error = code => {
      alert.hidden = !code;
      alert.textContent = code ? text(code) : "";
    };
    const submit = node("button", text(key === "logout" ? "logout" : "save"));
    submit.type = "submit";
    form.append(alert, submit);
    body.append(form);
    translate(form);
    const fields = form.elements;
    let values;
    if (key === "edit") values = editor(form, user, error);
    if (contact) values = contactEditor(panel, form, user, key, error);
    if (key === "primary") {
      fields.primaryChannel.replaceChildren(...["email", "phone"].map(kind => new Option(text(kind), kind)));
      fields.primaryChannel.value = user.primaryChannel;
      values = () => ({ primaryChannel: fields.primaryChannel.value });
    }
    if (key === "changePassword") {
      values = () => ({ password: fields.password.value, confirmPassword: fields.confirmPassword.value });
    }
    let base = user;
    async function save(changes) {
      const send = () => flynAuth.submit("profile", {
        userId: user.id, profileRevision: base.profileRevision, ...changes, currentPassword: fields.currentPassword?.value,
      });
      try {
        return await send();
      } catch (reason) {
        if (reason.message !== "profile_conflict") throw reason;
        await flynAuth.probe();
        const latest = flynAuth.user;
        if (key !== "edit" || latest?.id !== user.id || latest.profileRevision === base.profileRevision) throw reason;
        // Only rebase fields that still have their original remote values.
        const conflicts = Object.keys(changes).filter(field => {
          const prop = field === "cover" ? "coverVersion" : field;
          return base[prop] !== latest[prop];
        });
        base = latest;
        if (!conflicts.length) return send();
        error("review");
        for (const field of conflicts) {
          const value = ["username", "bio"].includes(field) ? " · " + (latest[field] || "—") : "";
          alert.append(node("span", text(field) + value));
        }
        if (!form.querySelector(".load-latest")) {
          const reload = node("button", text("latest"));
          reload.type = "button";
          reload.className = "load-latest";
          reload.onclick = () => {
            form.remove();
            buildForm(panel, body, key, flynAuth.user);
          };
          form.insertBefore(reload, submit);
        }
        submit.textContent = text("keepDraft");
        alert.scrollIntoView({ block: "nearest" });
        return null;
      }
    }
    form.onsubmit = async event => {
      event.preventDefault();
      if (submit.disabled || flynAuth.user?.id !== user.id) return;
      submit.disabled = true;
      error();
      try {
        if (key === "logout") {
          if (["syncing", "pending"].includes(flynSync.status)) await flynSync.sync();
          await flynAuth.submit("logout", {});
          location.replace("verification.html");
          return;
        }
        if (!await save(values())) return;
        panel.close();
        $("#account-feedback").textContent = text("saved");
        $("#account-feedback").hidden = false;
        clearTimeout(feedbackTimer);
        feedbackTimer = setTimeout(() => { $("#account-feedback").hidden = true; }, 3500);
      } catch (reason) {
        error(reason.message);
      } finally {
        submit.disabled = false;
      }
    };
  }

  for (const button of document.querySelectorAll("[data-action]")) {
    button.setAttribute("aria-haspopup", "dialog");
    button.onclick = () => {
      const panel = openPanel(button.dataset.action);
      if (button.id === "privacy-shortcut" && panel) {
        const sharing = panel.querySelector("#sharing-options");
        sharing.open = true;
        sharing.querySelector("summary").focus();
      } else if (button.id === "edit-background") panel?.querySelector('[name="cover"]').click();
      else if (button.closest(".profile-actions") && button.dataset.action === "edit") panel?.querySelector("textarea").focus();
    };
  }
  $("#sync-now").onclick = () => flynSync.sync();
  $("#open-admin").onclick = () => { if (flynAuth.adminUrl) location.assign(flynAuth.adminUrl); };
  window.addEventListener("flyn:auth", render);
  window.addEventListener("flyn:change", event => {
    if (event.detail === "friends" || event.detail === "ready") opened?.refreshFriends?.();
  });
  window.addEventListener("admitsync:language", render);
  window.addEventListener("flyn:sync", updateData);
  render();
})();
