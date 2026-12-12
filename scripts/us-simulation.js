"use strict";

const usSimulation = (() => {
  const bindingRounds = new Set(["ed0", "ed", "ed-i", "ed-ii"]);
  const actionRounds = new Set(["ea", "ea-1", "ea-2", "ea-i", "ea-ii", "rea", "scea"]);
  const localeText = (zh, en) => ({ "zh-CN": zh, "en-US": en });
  const roundNames = {
    priority: localeText("优先", "Priority"), rolling: localeText("滚动", "Rolling"),
    ed0: localeText("ED0 · 限指定项目", "ED0 · eligible programs"),
  };

  function eventRound(event, periods) {
    if (event.supplementFor) return;
    if (event.round) return event.round;
    // Only endpoints establish ownership. A supplement can fall inside any primary round.
    for (const point of [event.start, event.end]) {
      for (const key of point?.periods ?? []) {
        if (periods[key]?.round) return periods[key].round;
      }
    }
  }

  function supplementRound(event, periods) {
    if (event.supplementFor) return event.supplementFor;
    const parents = new Set();
    for (const point of [event.start, event.end]) {
      for (const key of point?.periods ?? []) {
        const parent = periods[key]?.supplementFor;
        if (parent) parents.add(parent);
      }
      for (const key of point?.withinPeriods ?? []) {
        const parent = periods[key]?.supplementFor ?? periods[key]?.round;
        if (parent) parents.add(parent);
      }
    }
    if (parents.size === 1) return parents.values().next().value;
  }

  function dateRange(point) {
    const date = point.date;
    if (date.length > 7) return { first: date, last: date };
    const [year, month] = date.split("-").map(Number);
    const last = new Date(Date.UTC(year, month, 0)).toISOString().slice(0, 10);
    return { first: date + "-01", last };
  }

  function buildPlans(catalog) {
    const bySchool = new Map();
    for (const program of catalog.programs) {
      const plans = new Map();
      function planFor(round) {
        if (!plans.has(round)) plans.set(round, {
          program, round, key: program.id + "/" + round, binding: bindingRounds.has(round),
          label: program.roundLabels?.[round] ?? roundNames[round] ?? round.replaceAll("-", " ").toUpperCase(),
          publicSchool: program.fields.schoolType.summary["en-US"] === "Public",
          source: catalog.sources[program.intro.applicationSource].url,
        });
        return plans.get(round);
      }
      for (const event of program.timeline) {
        const round = eventRound(event, catalog.periods);
        if (!round) continue;
        const plan = planFor(round);
        if (event.kind === "application") {
          const filing = dateRange(event.end ?? event.start);
          if (!plan.filing || filing.last > plan.filing.last) plan.filing = filing;
        }
        if (event.kind === "decision") {
          const notice = dateRange(event.start);
          if (!plan.notice || notice.first < plan.notice.first) plan.notice = notice;
          // A published late-January release is after Jan 1 even if it has no exact day.
          if (event.start.notificationAfter) plan.notificationAfter = event.start.notificationAfter;
        }
        if (event.noticeBy) plan.notice = { first: event.start.date, last: event.noticeBy };
        if (event.simulationEligibility) {
          plan.eligibility = event.simulationEligibility;
          plan.eligibilitySources = event.sources.map(id => catalog.sources[id].url);
        }
      }
      for (const round of program.undatedRounds ?? []) planFor(round);
      // Sort by filing deadline, then notification. Stable ties retain the catalog order.
      // An undated rolling round follows the rounds with published filing deadlines.
      const ordered = [...plans.values()].sort((a, b) => compareDate(a.filing?.last, b.filing?.last) ||
        compareDate(a.notice?.first, b.notice?.first));
      bySchool.set(program.id, new Map(ordered.map(plan => [plan.round, plan])));
    }
    return bySchool;
  }

  function compareDate(a, b) {
    if (a === b) return 0;
    if (!a) return 1;
    if (!b) return -1;
    return a < b ? -1 : 1;
  }

  function roundTracks(plans, periods, items) {
    const track = () => ({ items: [], marks: new Set() });
    const rounds = new Map(Array.from(plans, ([key, plan]) => [key, { plan, main: track(), supplements: track() }]));
    const shared = track();
    const placed = new Set();
    const crossTrackMarks = new Map();
    function trackFor(event) {
      const round = rounds.get(eventRound(event, periods));
      if (round) return round.main;
      const parent = supplementRound(event, periods);
      return rounds.get(parent)?.supplements ?? shared;
    }
    for (const item of items) {
      const group = trackFor(item.event);
      group.items.push(item);
      for (const mark of item.marks) {
        const owner = trackFor(mark.event);
        owner.marks.add(mark);
        if (group === owner) placed.add(mark);
        else crossTrackMarks.set(mark, owner);
      }
    }
    // Give an interior-only milestone its own row if its connecting bar belongs to another track.
    for (const [mark, owner] of crossTrackMarks) {
      if (!placed.has(mark)) owner.items.push({ event: mark.event, marks: [mark] });
    }
    return { rounds: [...rounds.values()], shared };
  }

  const issue = (code, owner, sources = [], condition) => ({ code, owner, sources, condition });

  function chronology(earlier, later) {
    if (earlier.notice && later.filing) {
      if (earlier.notice.last < later.filing.first) return "after";
      if (earlier.notice.first > later.filing.last) return "before";
    }
    return "uncertain";
  }

  function policyFor(policies, plan) {
    const rule = policies.schools[plan.program.id];
    return rule?.round === plan.round ? rule : undefined;
  }

  function ended(entry) {
    return entry.outcome === "denied" || entry.outcome === "released" ||
      (entry.plan.binding && entry.outcome === "deferred");
  }

  function restrictiveIssue(policies, owner, target) {
    const rule = policyFor(policies, owner.plan);
    if (!rule) return;
    const plan = target.plan;
    const binding = plan.binding;
    const privateEarly = !plan.publicSchool && actionRounds.has(plan.round);
    const privateRolling = rule.privateRollingAfterNotification && !plan.publicSchool && plan.round === "rolling";
    const pair = [owner.plan.key, plan.key].sort().join("|");
    const restriction = (code, sources = rule.sources, condition) => issue(code, owner.plan, sources, condition);
    if (rule.laterNotificationAfter && (binding || actionRounds.has(plan.round)) &&
        (plan.notice?.first > rule.laterNotificationAfter || plan.notificationAfter >= rule.laterNotificationAfter)) return;
    const priority = policies.priorityNotifications[plan.program.id];
    if (priority?.round === plan.round) {
      const id = owner.plan.program.id;
      if (priority.restrictedBy.includes(id) || priority.confirmWith.includes(id)) {
        const conditional = priority.confirmWith.includes(id);
        return { ...restriction(conditional ? "priorityCheck" : "privateEarly",
          [...rule.sources, ...priority.sources], conditional ? pair : undefined), note: priority.note };
      }
    }
    if (!binding && !privateRolling && !(privateEarly && rule.blocksPrivateEarly)) return;
    const time = chronology(owner.plan, plan);
    if (owner.outcome !== "pending" && rule.ed2 === "afterNotification" && time === "after") return;
    if (plan.round === "ed-ii") {
      const released = rule.ed2 === "afterNotification" ? owner.outcome !== "pending"
        : ["afterDeferralOrDenial", "afterDeferral"].includes(rule.ed2) && owner.outcome === "deferred";
      if (released && time === "after") return;
      if (released && time === "uncertain") return restriction("verifyTiming", rule.sources, pair);
      return restriction("ed2");
    }
    const exception = !binding && rule.allowsRequiredProgram && policies.exceptions.find(
      option => option.school === plan.program.id && option.round === plan.round);
    if (exception) return { ...restriction("requiredProgram", [...rule.sources, ...exception.sources], pair), note: exception.note };
    const scholarship = policies.scholarshipDeadlines[plan.program.id];
    if (privateEarly && scholarship && !scholarship.requiresEA) {
      return { ...restriction("privateEarly", [...rule.sources, ...scholarship.sources]), note: scholarship.note };
    }
    return restriction(privateRolling ? "privateRolling" : binding ? "restrictsEd" : "privateEarly");
  }

  function pairIssues(policies, a, b) {
    if (a.plan.program.id === b.plan.program.id) return [issue("sameSchool", a.plan, [a.plan.source])];
    const committed = [a, b].find(entry => entry.plan.binding && entry.outcome === "admitted");
    if (committed) return [issue("committed", committed.plan, [...policies.general.sources, committed.plan.source])];
    let conflicts = a.plan.binding && b.plan.binding
      ? [issue("oneEd", a.plan, policies.general.sources)]
      : [restrictiveIssue(policies, a, b), restrictiveIssue(policies, b, a)].filter(Boolean);
    if (!conflicts.length) return conflicts;
    // A finished application can precede a later one. A December result cannot reopen November filing.
    for (const [first, second] of [[a, b], [b, a]]) {
      if (first.outcome === "pending") continue;
      const time = chronology(first.plan, second.plan);
      if (ended(first) && time === "after") return [];
      if (ended(first) && (time === "uncertain" || first.outcome === "released")) {
        const key = [a.plan.key, b.plan.key].sort().join("|") + "|timing";
        conflicts = [issue("verifyTiming", first.plan, [first.plan.source, second.plan.source], key)];
      } else if (time === "before" && conflicts.some(problem => !problem.condition)) {
        conflicts = [{ ...issue("pastDeadline", first.plan, [...conflicts.flatMap(problem => problem.sources), second.plan.source]), other: second.plan }];
      }
    }
    return conflicts;
  }

  function create({ catalog, comparison, element, externalLink, local, message, renderProgramRows }) {
    const toggle = comparison.querySelector("[data-simulation-toggle]");
    const panel = comparison.querySelector("#simulation-panel");
    const choices = panel.querySelector("details");
    const announcement = comparison.querySelector("[data-simulation-announcement]");
    const sourceLabels = new Map(Object.values(catalog.sources).map(source => [source.url, source.label]));
    const selected = new Map(), confirmed = new Set(), visible = new Map();
    let policies, loading = false, active = false, loadError = false, detailKey, outcomeError;
    const roundLabel = plan => local(plan.label);
    const name = plan => local(plan.program.name) + " " + roundLabel(plan);
    const pending = plan => ({ plan, outcome: "pending" });
    const isCommitted = entry => entry.plan.binding && entry.outcome === "admitted";
    const commitment = () => [...selected.values()].find(isCommitted);
    const hasOutcome = plan => plan.binding || Boolean(policyFor(policies, plan));

    function problems(entry, checkingOutcome = false) {
      const found = [];
      if (entry.plan.eligibility && !checkingOutcome) {
        found.push({ ...issue("eligibility", entry.plan, entry.plan.eligibilitySources, entry.plan.key), note: entry.plan.eligibility });
      }
      for (const other of selected.values()) {
        if (other.plan.key === entry.plan.key) continue;
        found.push(...pairIssues(policies, other, entry));
      }
      return found.filter(problem => !problem.condition || !confirmed.has(problem.condition));
    }

    function explanation(problem) {
      const owner = name(problem.owner);
      const messages = {
        sameSchool: [`已选 ${owner}。每所学校只递交一份新生申请。要更换首次递交的轮次，请先取消原选择。`, `${owner} is selected. Choose one initial application plan per school. Deselect it to switch rounds.`],
        committed: [`${owner} 已确认绑定入学。按 ED 协议须撤回其他申请，并停止提交新申请。`, `${owner} is a confirmed binding offer. The ED agreement requires withdrawal of other applications and no new submissions.`],
        oneEd: [`${owner} 与另一份绑定 ED 不能同时待审。前一份解除绑定后，可提交届时仍在收件的轮次。`, `Only one binding ED application may be pending. A later round must still be open when the earlier commitment ends (${owner}).`],
        privateEarly: [`${owner} 限制同时申请其他美国私立院校的提前轮次。`, `${owner} restricts concurrent early applications to other private U.S. colleges.`],
        restrictsEd: [`${owner} 限制同期向其他院校提交绑定 ED，公立院校的 ED 也在限制内。`, `${owner} restricts concurrent binding ED applications, including ED at public universities.`],
        ed2: [`与 ${owner} 的 ED II 限制冲突。`, `The ED II restriction for ${owner} applies.`],
        privateRolling: [`${owner} 要求在收到通知后再向美国私立院校提交滚动申请。`, `${owner} requires waiting for notification before applying rolling to a private U.S. college.`],
        requiredProgram: [`只有提前申请是目标奖学金或项目的必要条件时，${owner} 才允许这项例外。`, `${owner} permits this exception when early filing is required for the scholarship or program you seek.`],
        verifyTiming: [`需核实个人时间。请确认 ${owner} 的限制已在另一轮截止前解除，并且两份申请实际按这个顺序递交。`, `Confirm that the restriction on ${owner} ended before the other filing deadline and that the applications were actually submitted in that order.`],
        priorityCheck: [`该私校优先轮会提前通知。请向 ${owner} 的招生办确认你的申请符合其规则。`, `This private priority plan offers early notification. Confirm with ${owner} that your application qualifies.`],
        eligibility: [`请确认符合 ${owner} 的申请条件。`, `Confirm your eligibility for ${owner}.`],
      };
      if (problem.code === "pastDeadline") {
        const other = name(problem.other);
        return message(`${other} 已在 ${owner} 放榜前截止。当时的提前申请限制仍然适用。`,
          `${other} closed before ${owner} released its decision. The restrictions at the time of filing still apply.`);
      }
      const ruleNote = problem.code === "ed2" ? policyFor(policies, problem.owner)?.note : undefined;
      return [message(...messages[problem.code]), ...(problem.note || ruleNote ? [local(problem.note ?? ruleNote)] : [])].join(" ");
    }

    function enableTrack(plan, lane, art, badge) {
      lane.classList.add("simulation-track");
      art.inert = true;
      art.setAttribute("aria-hidden", "true");
      const button = element("button", "simulation-hit");
      button.type = "button";
      button.append(badge);
      lane.append(button);
      const detail = element("div", "simulation-detail");
      detail.hidden = true;
      detail.id = "simulation-detail-" + plan.program.id + "-" + plan.round;
      button.setAttribute("aria-controls", detail.id);
      visible.set(plan.key, { plan, lane, button, badge, detail });
      button.addEventListener("click", () => choose(plan));
      return detail;
    }

    function select(plan) {
      selected.set(plan.key, pending(plan));
      detailKey = plan.key;
      announcement.textContent = message(`已选 ${name(plan)}`, `Selected ${name(plan)}`);
    }

    function remove(plan) {
      selected.delete(plan.key);
      for (const condition of confirmed) {
        if (condition.split("|").includes(plan.key)) confirmed.delete(condition);
      }
      detailKey = undefined;
      outcomeError = undefined;
      announcement.textContent = message(`已取消 ${name(plan)}`, `Removed ${name(plan)}`);
      refresh();
    }

    function choose(plan) {
      outcomeError = undefined;
      if (selected.has(plan.key)) return remove(plan);
      const issues = problems(pending(plan));
      if (issues.length) {
        detailKey = plan.key;
        announcement.textContent = explanation(issues[0]);
      } else select(plan);
      refresh();
    }

    function links(urls) {
      const container = element("span", "simulation-sources");
      for (const url of new Set(urls)) {
        const label = sourceLabels.has(url) ? local(sourceLabels.get(url)) : new URL(url).hostname.replace(/^www\./, "");
        const link = externalLink(url, label + " ↗");
        link.title = url;
        container.append(link);
      }
      return container;
    }

    function outcomeControl(entry) {
      const label = element("label", "simulation-outcome", message("模拟结果", "Simulated outcome"));
      const select = element("select");
      select.setAttribute("aria-label", name(entry.plan) + " · " + label.textContent);
      const options = {
        pending: message("待放榜", "Pending"),
        admitted: entry.plan.binding ? message("已确认绑定录取", "Binding admission confirmed") : message("已录取", "Admitted"),
        deferred: message("已延期至非绑定轮次", "Deferred to a nonbinding round"),
        denied: message("已拒绝", "Denied"),
        released: message("校方已明确解除限制", "Explicitly released by the college"),
      };
      if (entry.plan.program.id === "georgetown") delete options.denied;
      for (const [value, caption] of Object.entries(options)) {
        const option = element("option", "", caption);
        option.value = value;
        select.append(option);
      }
      select.value = entry.outcome;
      select.addEventListener("change", () => {
        const next = { ...entry, outcome: select.value };
        const otherEd = [...selected.values()].find(other => other !== entry && other.plan.binding &&
          ["pending", "admitted"].includes(other.outcome));
        const conflicts = isCommitted(next)
          ? (otherEd ? [issue("oneEd", otherEd.plan, policies.general.sources)] : [])
          : problems(next, true);
        if (conflicts.length) {
          select.value = entry.outcome;
          outcomeError = { key: entry.plan.key, text: message("先取消与该结果冲突的已选轮次。", "Deselect the conflicting round before changing this result.") + " " + explanation(conflicts[0]) };
        } else {
          entry.outcome = next.outcome;
          outcomeError = undefined;
        }
        detailKey = entry.plan.key;
        announcement.textContent = outcomeError?.text ?? message(`已更新 ${name(entry.plan)} 的模拟结果`, `Updated the simulated outcome for ${name(entry.plan)}`);
        const inChoices = choices.contains(select);
        refresh();
        const parent = inChoices ? choices : visible.get(entry.plan.key)?.detail;
        parent?.querySelector(`[data-outcome="${entry.plan.key}"]`)?.focus({ preventScroll: true });
      });
      select.dataset.outcome = entry.plan.key;
      label.append(select);
      return label;
    }

    function updateDetail(view, issues) {
      const { plan, detail } = view;
      detail.hidden = detailKey !== plan.key;
      if (detail.hidden) {
        if (detail.childElementCount) detail.replaceChildren();
        return;
      }
      const contents = [];
      if (selected.has(plan.key)) {
        const entry = selected.get(plan.key);
        const policy = policyFor(policies, plan);
        if (hasOutcome(plan)) contents.push(outcomeControl(entry));
        if (policy) contents.push(element("p", "", local(policy.note)), links(policy.sources));
        else if (plan.binding) {
          contents.push(element("p", "", local(policies.general.note)), links([...policies.general.sources, plan.source]));
          const offer = policies.bindingOffers?.[plan.program.id];
          if (offer?.round === plan.round) contents.push(element("p", "", local(offer.note)), links(offer.sources));
        }
        if (outcomeError?.key === plan.key) contents.push(element("p", "", outcomeError.text));
      } else {
        const urls = [];
        for (const problem of issues) {
          contents.push(element("p", "", explanation(problem)));
          urls.push(...problem.sources);
        }
        if (urls.length) contents.push(links(urls));
        if (issues.length && issues.every(problem => problem.condition)) {
          const confirm = element("button", "filter-reset", message("确认符合条件并选择", "Confirm eligibility and select"));
          confirm.type = "button";
          confirm.addEventListener("click", () => {
            for (const problem of issues) confirmed.add(problem.condition);
            choose(plan);
            view.button.focus({ preventScroll: true });
          });
          contents.push(confirm);
        }
      }
      detail.hidden = !contents.length;
      detail.replaceChildren(...contents);
    }

    function refresh() {
      toggle.textContent = message("模拟选择", "Simulate choices");
      toggle.setAttribute("aria-pressed", String(active));
      panel.hidden = !active && !loadError;
      const help = panel.querySelector("[data-simulation-help]");
      help.textContent = loadError
        ? message("申请规则载入失败。点按「模拟选择」重试。", "Admission rules could not load. Select “Simulate choices” to retry.")
        : message("每校选择一个首次递交轮次。点按整条轨道选择，再点可取消。✓ 实色为已选，浅色为可选，灰色交叉线为受限。点按受限轨道可查原因和校方规则，作品集及补件节点仍可查看来源。", "Choose one initial application per school. Select a track anywhere to add or remove it. Solid ✓ tracks are selected, lighter tracks are available, and hatched tracks show a restriction. Select a restricted track for the rule or a supplemental deadline for its source.");
      choices.hidden = !active || !selected.size;
      if (!active) { visible.clear(); return; }
      const committed = commitment();
      choices.querySelector("summary").textContent = message(`已选 ${selected.size} 个轮次`, `${selected.size} selected round${selected.size === 1 ? "" : "s"}`);
      const mustWithdraw = entry => committed && entry !== committed && entry.outcome !== "denied";
      choices.querySelector("ul").replaceChildren(...[...selected.values()].map(entry => {
        const item = element("li");
        item.append(element("strong", "", name(entry.plan)));
        if (mustWithdraw(entry)) item.append(element("span", "", message("仍有效的申请须撤回", "Withdraw if still active")));
        else if (hasOutcome(entry.plan)) item.append(outcomeControl(entry));
        const removeButton = element("button", "filter-reset", message("取消选择", "Remove"));
        removeButton.type = "button";
        removeButton.setAttribute("aria-label", removeButton.textContent + " " + name(entry.plan));
        removeButton.addEventListener("click", () => { remove(entry.plan); (choices.hidden ? toggle : choices.querySelector("summary")).focus(); });
        item.append(removeButton);
        if (outcomeError?.key === entry.plan.key) item.append(element("span", "", outcomeError.text));
        return item;
      }));
      for (const [key, view] of visible) {
        if (!view.lane.isConnected) { visible.delete(key); continue; }
        const entry = selected.get(key);
        const issues = entry ? [] : problems(pending(view.plan));
        const blocked = issues.some(problem => !problem.condition);
        const restricted = issues.some(problem => problem.code !== "eligibility");
        const state = entry ? "selected" : restricted ? "blocked" : "available";
        view.lane.dataset.state = state;
        const status = entry ? (mustWithdraw(entry) ? message("须撤回", "Withdraw") : message("已选", "Selected"))
          : blocked ? message("受限", "Restricted") : issues.length ? message("需确认条件", "Check eligibility") : message("可选", "Available");
        view.badge.textContent = (entry ? "✓ " : blocked ? "× " : issues.length ? "? " : "") + roundLabel(view.plan)
          + (entry && mustWithdraw(entry) ? " · " + status : "");
        view.button.setAttribute("aria-label", name(view.plan) + " · " + status);
        view.button.setAttribute("aria-pressed", String(Boolean(entry)));
        view.button.title = issues.length ? explanation(issues[0]) : status;
        updateDetail(view, issues);
        view.button.setAttribute("aria-expanded", String(!view.detail.hidden));
      }
    }

    toggle.addEventListener("click", async () => {
      if (loading) return;
      if (!policies) {
        loading = true;
        toggle.setAttribute("aria-busy", "true");
        try {
          const response = await fetch("../data/us-early-policies.json", { cache: "no-cache" });
          if (!response.ok) throw Error("Policy request failed");
          const data = await response.json();
          if (data.entryYear !== catalog.year || !data.general?.sources || !data.schools ||
              !Array.isArray(data.exceptions) || !data.priorityNotifications || !data.scholarshipDeadlines) throw Error("Policy catalog mismatch");
          policies = data;
          loadError = false;
        } catch {
          loadError = true;
          refresh();
          announcement.textContent = panel.querySelector("p").textContent;
          return;
        } finally {
          loading = false;
          toggle.removeAttribute("aria-busy");
        }
      }
      active = !active;
      detailKey = undefined;
      outcomeError = undefined;
      renderProgramRows();
    });
    return { get active() { return active; }, enableTrack, refresh };
  }

  return { create, buildPlans, roundTracks, pairIssues };
})();

if (typeof module === "object" && module.exports) module.exports = usSimulation;
