"use strict";

(() => {
  const $ = selector => document.querySelector(selector);
  const form = $("#account-form");
  const fields = form.elements;
  const heading = $("#account-heading");
  const feedback = $("#feedback");
  const retry = $("#retry-connection");
  const submit = $(".account-primary");
  const file = $("#avatar-file");
  const preview = $("#avatar-preview");
  const cooldowns = new Map();
  const contacts = [$("#primary"), $("#secondary")];
  let page, method = "password", channel = "email", extra = false, busy = false, notice, previewUrl;
  const copy = {
    home: ["返回首页", "Back to home"], journey: ["你的申请旅程，从这里起飞。", "Your application journey starts here."],
    test: ["测试环境", "Test mode"], testHint: ["测试验证码仅显示在后端控制台。", "Look for your test code in the server console."],
    connecting: ["正在连接 Flyn…", "Connecting to Flyn…"],
    retry: ["重新连接", "Reconnect"],
    offline: ["账号服务暂不可用，仍可浏览全部申请信息。", "Accounts are unavailable. You can still explore all programs."],
    login: ["欢迎回来", "Welcome back"], register: ["创建账号", "Create account"],
    reset: ["重置密码", "Reset password"],
    signIn: ["登录", "Log in"], logout: ["退出登录", "Log out"], back: ["返回登录", "Back to login"],
    byPassword: ["密码登录", "Password"], byCode: ["验证码登录", "One-time code"],
    identifier: ["邮箱、手机号或用户名", "Email, phone or username"],
    email: ["邮箱", "Email"], phone: ["手机号", "Phone"], username: ["用户名", "Username"],
    phoneHint: ["中国大陆可省略 +86，其他地区请加区号", "Include country code outside mainland China"],
    nameHint: ["2–32 位，含汉字或字母", "2–32 characters, include a letter"],
    useEmail: ["用邮箱验证", "Use email"], usePhone: ["用手机验证", "Use phone"],
    addEmail: ["＋ 添加邮箱（选填）", "+ Add email (optional)"], addPhone: ["＋ 添加手机号（选填）", "+ Add phone (optional)"],
    remove: ["移除第二种联系方式", "Remove second contact"],
    primary: ["主要联系方式", "Primary contact"], verified: ["已验证", "Verified"],
    code: ["6 位验证码", "6-digit code"], send: ["获取验证码", "Send code"], sending: ["发送中…", "Sending…"],
    sent: ["如该联系方式可用，验证码将在 5 分钟内有效。", "If eligible, your code is valid for 5 minutes."],
    sentEmail: ["请查看邮箱和垃圾邮件文件夹，验证码 5 分钟内有效。", "Check your inbox and spam folder. The code expires in 5 minutes."],
    emailLimits: ["每台设备每分钟可申请 1 封，30 分钟内最多 5 封。验证码 5 分钟有效，重新获取后旧码失效。", "Each device can request 1 email per minute and up to 5 in 30 minutes. Codes last 5 minutes. A new code replaces the previous one."],
    uniqueEmail: ["每个邮箱只能注册一个账号。", "Each email can be used for one account."],
    phone_registration_disabled: ["暂时仅支持邮箱注册。", "Please register with email for now."],
    registration_closed: ["目前暂停新账号注册，已有账号可正常登录。", "Registration is paused. Existing accounts can still sign in."],
    sms_unavailable: ["短信验证暂不可用，请使用邮箱。", "SMS is unavailable. Please use email."],
    sentTest: ["请查看后端控制台，验证码 5 分钟内有效。若没有新验证码，请核对账号和操作。", "Check the server console. Codes last 5 minutes. If no code appears, check the account and action."],
    password: ["密码", "Password"], newPassword: ["新密码", "New password"], confirm: ["确认密码", "Confirm password"],
    passwordHint: ["至少 8 位", "At least 8 characters"], forgot: ["忘记密码？", "Forgot password?"],
    upload: ["上传头像", "Add photo"], clear: ["移除头像", "Remove"], avatarHint: ["未上传时，将自动生成专属像素头像。", "Skip the upload for a unique pixel avatar."],
    newHere: ["还没有账号？", "New to Flyn?"], joined: ["已有账号？", "Already registered?"],
    signUp: ["立即注册", "Sign up"], submitting: ["请稍候…", "Please wait…"],
    changed: ["密码已更新，请用新密码登录。", "Password updated. Log in with your new password."],
    invalid_email: ["请输入有效的邮箱地址。", "Enter a valid email address."],
    invalid_phone: ["请输入有效的手机号，海外号码请包含国家区号。", "Enter a valid phone number including the country code."],
    invalid_username: ["用户名需为 2–32 位，包含文字，可用数字、点、下划线和短横线。", "Use 2–32 letters, numbers, dots, underscores or hyphens, including at least one letter."],
    invalid_code: ["验证码有误或已过期，请核对联系方式和验证码。", "Incorrect or expired code. Check the contact and code."],
    invalid_login: ["输入有误", "Invalid input"],
    invalid_password: ["密码需为 8–128 位，首尾空格不计入最短长度。", "Use 8–128 characters, with at least 8 excluding outer spaces."],
    password_mismatch: ["两次输入的密码不一致。", "Passwords do not match."],
    invalid_avatar: ["请使用 2 MB 以内的 JPG、PNG 或 WebP 静态图片。", "Use a still JPG, PNG or WebP up to 2 MB."],
    account_conflict: ["用户名或联系方式已使用，请更换或直接登录。", "That username or contact is taken. Try another or log in."],
    rate_limited: ["请求过于频繁，请稍后重试。", "Too many attempts. Please try again later."],
    delivery_failed: ["验证码发送失败，请稍后重试。", "Code delivery failed. Try again later."],
    unavailable: ["连接中断，请检查账号服务后重试。", "Connection lost. Check the account service and try again."],
    error: ["操作未完成，请稍后重试。", "Could not complete the request. Please try again."],
  };
  const text = key => (copy[key] || copy.error)[document.documentElement.lang.startsWith("en") ? 1 : 0];
  const purpose = () => page === "register" ? "register" : page === "reset" ? "reset" : "login";
  const opposite = () => channel === "email" ? "phone" : "email";

  function message(key, error = false) {
    notice = { key, error };
    feedback.hidden = !key;
    feedback.textContent = key ? text(key) : "";
    feedback.classList.toggle("problem", error);
  }

  function show(group, visible) {
    group.hidden = !visible;
    for (const field of group.querySelectorAll("input")) field.disabled = !visible;
  }

  function payload(group) {
    return {
      channel: group.dataset.channel,
      value: group.querySelector(".contact-value").value.trim(),
      code: group.querySelector(".contact-code").value.trim(),
    };
  }

  function cooldownKey(group) {
    const { channel, value } = payload(group);
    return [purpose(), channel, value.toLowerCase()].join("/");
  }

  function refreshButtons() {
    for (const group of contacts) {
      const button = group.querySelector("button");
      const until = Math.max(cooldowns.get(cooldownKey(group)) || 0, group.dataset.channel === "email" ? flynAuth.emailUntil : 0);
      const remaining = Math.ceil((until - Date.now()) / 1000);
      button.disabled = busy || remaining > 0;
      const label = remaining >= 60 ? Math.floor(remaining / 60) + ":" + String(remaining % 60).padStart(2, "0") : remaining + " s";
      const next = button.dataset.wait ? text("sending") : remaining > 0 ? label : text("send");
      if (button.textContent !== next) button.textContent = next;
    }
    submit.disabled = busy;
    submit.textContent = busy ? text("submitting") : text(page === "login" ? "signIn" : page);
  }

  function setContact(group, kind) {
    group.dataset.channel = kind;
    const input = group.querySelector(".contact-value");
    const code = group.querySelector(".contact-code");
    const label = group.querySelector(".contact-name");
    label.textContent = text(kind);
    label.hidden = group === contacts[0];
    input.type = input.autocomplete = kind === "email" ? "email" : "tel";
    input.name = group.id + "-" + kind;
    input.placeholder = kind === "email" ? "name@example.com" : text("phoneHint");
    input.setAttribute("aria-label", text(kind));
    code.name = input.name + "-code";
    code.placeholder = text("code");
    code.setAttribute("aria-label", text(kind) + " · " + text("code"));
    group.querySelector("button").setAttribute("aria-label", text(kind) + " · " + text("send"));
  }

  function render() {
    document.querySelectorAll("[data-copy]").forEach(node => node.textContent = text(node.dataset.copy));
    $(".connection").hidden = flynAuth.available();
    $(".account-panel").hidden = !flynAuth.available();
    retry.hidden = !flynAuth.showEntry() || flynAuth.environment !== "offline";
    $("#connection-text").textContent = text(flynAuth.environment === "pending" ? "connecting" : "offline");
    document.title = flynAuth.available() ? text(page) + " | Flyn 飞临" : "Flyn 飞临";
    if (!flynAuth.available()) return;
    const register = page === "register", login = page === "login";
    const byPassword = login && method === "password";
    const testing = flynAuth.environment === "test";
    heading.textContent = text(page);
    const allowPhone = register ? flynAuth.phoneRegistration : flynAuth.phoneOtp;
    if (!allowPhone) {
      if (channel === "phone") contacts[0].querySelectorAll("input").forEach(input => input.value = "");
      channel = "email";
      extra = false;
    }
    $(".test-label").hidden = !testing;
    $("#test-hint").hidden = !flynAuth.consoleCode(channel) && !(register && extra && flynAuth.consoleCode(opposite()));
    $("#email-limits").hidden = channel !== "email" && !(register && extra);
    $("#unique-email").hidden = !register;
    $("#switch-channel").hidden = !allowPhone;
    form.hidden = false;
    $("#methods").hidden = !login;
    $("#methods").setAttribute("aria-label", text("signIn"));
    form.querySelectorAll("[data-method]").forEach(button => button.setAttribute("aria-pressed", String(button.dataset.method === method)));
    show($("#identifier-field"), byPassword);
    show($("#contacts"), !byPassword);
    show(contacts[1], register && extra);
    $("#contact-title").textContent = text(channel);
    $("#switch-channel").textContent = text(channel === "email" ? "usePhone" : "useEmail");
    $("#add-contact").hidden = !register || !allowPhone;
    $("#add-contact").textContent = text(extra ? "remove" : channel === "email" ? "addPhone" : "addEmail");
    $("#add-contact").setAttribute("aria-expanded", String(extra));
    setContact(contacts[0], channel);
    setContact(contacts[1], opposite());
    show($("#registration"), register);
    fields.username.placeholder = text("nameHint");
    $("#choose-avatar").setAttribute("aria-label", text("upload"));
    $("#avatar-action").textContent = text(previewUrl ? "clear" : "upload");
    show($("#passwords"), !login || byPassword);
    show($("#confirm-field"), !login);
    $("#password-label").textContent = text(page === "reset" ? "newPassword" : "password");
    fields.password.placeholder = login ? "" : text("passwordHint");
    fields.password.autocomplete = login ? "current-password" : "new-password";
    $("#forgot").hidden = !login;
    $("#alternative-copy").textContent = login ? text("newHere") : register ? text("joined") : "";
    $("#alternative-link").href = login ? "#register" : "#login";
    $("#alternative-link").textContent = text(login ? "signUp" : "back");
    if (notice) message(notice.key, notice.error);
    refreshButtons();
  }

  function clearAvatar() {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = null;
    file.value = "";
    preview.removeAttribute("src");
    preview.hidden = true;
    $("#avatar-action").textContent = text("upload");
  }

  function navigate() {
    if (flynAuth.user) {
      location.replace("flags.html");
      return;
    }
    const next = ({ "#register": "register", "#reset": "reset" })[location.hash] || "login";
    if (next !== page || !flynAuth.available()) {
      form.reset();
      clearAvatar();
      method = "password";
      channel = "email";
      extra = false;
      message();
    }
    page = next;
    render();
  }

  for (const group of contacts) {
    group.append($("#contact-template").content.cloneNode(true));
    const input = group.querySelector(".contact-value");
    const send = group.querySelector("button");
    input.addEventListener("input", () => {
      group.querySelector(".contact-code").value = "";
      refreshButtons();
    });
    send.addEventListener("click", async () => {
      if (busy || !input.reportValidity()) return;
      const { channel, value } = payload(group);
      const key = cooldownKey(group);
      busy = true;
      send.dataset.wait = "true";
      message();
      refreshButtons();
      try {
        const result = await flynAuth.submit("code", { channel, value, purpose: purpose() });
        cooldowns.set(key, Date.now() + result.retryAfter * 1000);
        if (key !== cooldownKey(group)) return;
        message(flynAuth.consoleCode(channel) ? "sentTest" : channel === "email" ? "sentEmail" : "sent");
        group.querySelector(".contact-code").focus();
      } catch (error) {
        if (error.retryAfter) cooldowns.set(key, Date.now() + error.retryAfter * 1000);
        message(error.message, true);
      } finally {
        busy = false;
        delete send.dataset.wait;
        refreshButtons();
      }
    });
  }

  form.querySelectorAll("[data-method]").forEach(button => button.addEventListener("click", () => {
    method = button.dataset.method;
    message();
    render();
  }));
  $("#switch-channel").addEventListener("click", () => {
    channel = opposite();
    for (const selector of [".contact-value", ".contact-code"]) {
      const [a, b] = contacts.map(group => group.querySelector(selector));
      [a.value, b.value] = [b.value, a.value];
    }
    message();
    render();
  });
  $("#add-contact").addEventListener("click", () => {
    extra = !extra;
    if (!extra) contacts[1].querySelectorAll("input").forEach(input => input.value = "");
    render();
  });
  $("#choose-avatar").onclick = () => file.click();
  $("#avatar-action").onclick = () => previewUrl ? clearAvatar() : file.click();
  file.onchange = () => {
    const image = file.files[0];
    if (!image) return clearAvatar();
    if (!["image/png", "image/jpeg", "image/webp"].includes(image.type) || image.size > 2097152) {
      clearAvatar();
      return message("invalid_avatar", true);
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = preview.src = URL.createObjectURL(image);
    preview.hidden = false;
    $("#avatar-action").textContent = text("clear");
    message();
  };
  function encodeAvatar(image) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error("invalid_avatar"));
      reader.readAsDataURL(image);
    });
  }

  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (busy) return;
    busy = true;
    message();
    refreshButtons();
    const action = page;
    try {
      const password = fields.password.value;
      const confirmPassword = fields.confirmPassword.value;
      if (action !== "login" && password !== confirmPassword) throw new Error("password_mismatch");
      const primary = payload(contacts[0]);
      if (action === "register") {
        await flynAuth.submit("register", {
          username: fields.username.value, password, confirmPassword, primary,
          secondary: extra ? payload(contacts[1]) : undefined,
          avatar: file.files[0] ? await encodeAvatar(file.files[0]) : undefined,
        });
      } else if (action === "reset") {
        await flynAuth.submit("reset-password", { ...primary, password, confirmPassword });
      } else {
        await flynAuth.submit("login", method === "password"
          ? { method, identifier: fields.identifier.value, password } : { method, ...primary });
      }
      if (flynAuth.user) return;
      history.replaceState(null, "", location.pathname + location.search);
      navigate();
      if (action === "reset") message("changed");
      heading.focus();
    } catch (error) {
      const invalid = action === "login" && /^invalid_/.test(error.message) ||
        action === "reset" && error.message === "invalid_code";
      message(invalid ? "invalid_login" : error.message, true);
    } finally {
      busy = false;
      refreshButtons();
    }
  });
  retry.addEventListener("click", async () => {
    retry.disabled = true;
    $("#connection-text").textContent = text("connecting");
    try { await flynAuth.probe(); }
    finally { retry.disabled = false; render(); }
  });
  window.addEventListener("hashchange", () => { navigate(); heading.focus(); });
  window.addEventListener("flyn:auth", navigate);
  window.addEventListener("admitsync:language", render);
  setInterval(() => {
    if (!flynAuth.available() || form.hidden || document.hidden || $("#contacts").hidden) return;
    for (const [key, until] of cooldowns) if (until <= Date.now()) cooldowns.delete(key);
    refreshButtons();
  }, 1000);
  navigate();
})();
