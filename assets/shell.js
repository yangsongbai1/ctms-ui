/* ==========================================================================
   CTMS mockup shell · renders header + sidebar + AI dock around #content.
   Each page sets window.PAGE before loading this file:
     PAGE = { ctx:'outer'|'project', top:'project', active:'expense',
              crumbs:[['我的项目','04-project-list.html'],['费用申请']],
              ai:{open:false, mode:'overlay'} , shell:true }
   Design-only. No product logic.
   ========================================================================== */
(function () {
  "use strict";
  var P = window.PAGE || {};
  var BASE = P.base != null ? P.base : (/\/p\/[^/]+$/.test(location.pathname) ? "../" : "");
  var U = function (h) { return !h || /^(#|https?:|\.\.\/|\/)/.test(h) ? h : BASE + h; };
  var LS = {
    get: function (k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { window.localStorage.setItem(k, v); } catch (e) { /* ignore */ } }
  };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var I = function (n, s, cls) { return '<i data-i="' + n + '"' + (s ? ' data-s="' + s + '"' : "") + (cls ? ' class="' + cls + '"' : "") + "></i>"; };

  /* ---------------- Navigation model (labels from app/(g)/const.ts & menu-mapping.ts) ---------------- */
  var PROJECT = { code: "XG102-301", short: "XG", name: "XG-102 联合化疗治疗晚期非小细胞肺癌 III 期研究", phase: "III 期", status: "进行中" };
  /* Menu tree mirrors app/(g)/const.ts (outer) and app/(g)/menu-mapping.ts (in-project) exactly.
     Every leaf has its own mockup page under p/ (or a root page from batch 1–2). */
  var NAV = {
    outer: [
      /* 全局工作台（2026-12-09 新增，需求来自工程沟通原型 V2 Main.html）：只汇总需要本人行动的事项 */
      { key: "workbench", label: "工作台", side: [ { items: [
          { key: "wb_todo", label: "我的待办", icon: "list-todo", count: 12, href: "p/workbench.html" } ] },
        { title: "任务追踪", items: [
          { key: "wb_published", label: "我发布的任务", icon: "send", href: "p/workbench.html?v=published" },
          { key: "wb_apply", label: "我的申请", icon: "file-clock", href: "p/workbench.html?v=apply" } ] } ] },
      { key: "project", label: "项目", side: [ { items: [
          { key: "project_list", label: "项目列表", icon: "folder-kanban", href: "04-project-list.html" },
          { key: "project_progress", label: "项目进度", icon: "chart-gantt", href: "p/project-tracking.html" } ] } ] },
      { key: "personnel", label: "人员", side: [ { items: [
          { key: "personnel_list", label: "人员列表", icon: "users", href: "p/people.html?v=global" },
          { key: "role_list", label: "角色列表", icon: "shield-check", href: "p/roles.html?v=global" } ] } ] },
      { key: "center", label: "中心", side: [ { items: [
          { key: "center_list", label: "中心列表", icon: "hospital", open: true, children: [ { key: "enterprise_library", label: "企业中心库", href: "p/center-library.html" } ] } ] } ] },
      { key: "sponsor", label: "申办方", side: [ { items: [
          { key: "sponsor_list", label: "申办方列表", icon: "building-2", href: "p/orgs.html?v=sponsor" } ] } ] },
      { key: "supplier", label: "供应商", side: [ { items: [
          { key: "supplier_list", label: "供应商列表", icon: "package", href: "p/orgs.html?v=supplier" } ] } ] },
      { key: "config", label: "通用配置", side: [ { items: [
          { key: "milestone", label: "里程碑配置", icon: "target", open: true, children: [
            { key: "ms_project", label: "项目里程碑", href: "p/config-milestone.html?type=project" },
            { key: "ms_site", label: "中心里程碑", href: "p/config-milestone.html?type=site" } ] },
          { key: "phase", label: "研究分期字典", icon: "book-open", href: "p/config-phase.html" },
          { key: "rule", label: "报告填写审批规则配置", icon: "workflow", href: "p/report-rule.html?v=global" } ] } ] },
      { key: "audit", label: "审计设置", side: [ { items: [
          { key: "audit_design", label: "审计设置", icon: "shield-check", href: "p/audit.html?v=design" },
          { key: "audit_trail", label: "审计追踪", icon: "history", href: "p/audit.html?v=trail" } ] } ] },
      { key: "timesheet", label: "工时管理", side: [ { items: [
          { key: "ts_fill", label: "工时填报", icon: "clock-3", href: "09-timesheet.html" },
          { key: "ts_approval", label: "工时审批", icon: "list-checks", count: 6, href: "12-approval.html" } ] } ] }
    ],
    project: [
      { key: "project", label: "项目", side: [
        { items: [ { key: "setup", label: "立项配置", icon: "settings", href: "p/project-setup.html" } ] },
        { title: "项目追踪", items: [ { key: "overview", label: "项目看板", icon: "layout-dashboard", href: "05-project-overview.html" } ] },
        { title: "费用管理", items: [
          { key: "budget", label: "预算管理", icon: "wallet", href: "p/expense-budget.html" },
          { key: "contract", label: "合同管理", icon: "handshake", href: "p/expense-contract.html" },
          { key: "expense", label: "费用申请", icon: "receipt", href: "p/expense-application.html" },
          { key: "reimb", label: "费用报销", icon: "receipt-text", href: "p/expense-reimbursement.html" },
          { key: "advance", label: "垫付管理", icon: "banknote", href: "p/expense-advance.html" } ] },
        { title: "风险管理", items: [
          { key: "risk_reg", label: "风险登记表", icon: "shield-alert", href: "p/risk-register.html" },
          { key: "risk_rec", label: "风险发生记录", icon: "triangle-alert", href: "p/risk-record.html" },
          { key: "risk_appr", label: "风险审批", icon: "list-checks", count: 6, href: "p/risk-approval.html" } ] },
        { title: "物资设备管理", items: [
          { key: "eq_apply", label: "设备物资申请", icon: "package", href: "p/equipment-apply.html" },
          { key: "eq_align", label: "设备校准", icon: "gauge", href: "p/equipment-calibration.html?scope=project" },
          { key: "eq_store", label: "库存管理", icon: "boxes", href: "p/equipment-store.html" },
          { key: "eq_out", label: "出库管理", icon: "package-check", href: "p/equipment-remove.html" },
          { key: "eq_recycle", label: "回收处理", icon: "rotate-ccw", href: "p/equipment-recycle.html" } ] },
        { title: "文档管理", items: [ { key: "submission", label: "中心递交管理", icon: "send", href: "p/document-site-submission.html" } ] },
        { title: "报告撰写", items: [
          { key: "plan", label: "监查计划", icon: "calendar-days", href: "p/report-plan.html?scope=project" },
          { key: "mvr", label: "监查报告", icon: "file-text", href: "p/report-monitoring.html?scope=project" },
          { key: "comm", label: "沟通报告", icon: "message-square-text", href: "p/report-communication.html?scope=project" } ] },
        { title: "项目问题", items: [
          { key: "issue_list", label: "问题列表", icon: "circle-alert", count: 12, href: "p/issue-list.html?scope=project" },
          { key: "pd_list", label: "PD 列表", icon: "file-warning", count: 3, href: "p/pd-list.html?scope=project" } ] } ] },
      { key: "center", label: "中心", siteSwitch: true, side: [
        { title: "中心追踪", items: [
          { key: "site_overview", label: "中心看板", icon: "layout-dashboard", href: "p/center-overview.html" },
          { key: "site_basic", label: "基本信息", icon: "file-text", href: "07-form.html" },
          { key: "site_people", label: "人员分配", icon: "users", href: "p/center-personnel.html" },
          { key: "site_init", label: "中心启动", icon: "flask-conical", href: "p/center-initiation.html" } ] },
        { title: "报告撰写", items: [
          { key: "s_plan", label: "监查计划", icon: "calendar-days", href: "p/report-plan.html?scope=center" },
          { key: "s_mvr", label: "监查报告", icon: "file-text", href: "p/report-monitoring.html?scope=center" },
          { key: "s_doc", label: "文档报告", icon: "file-check", href: "p/report-document.html" },
          { key: "s_comm", label: "沟通报告", icon: "message-square-text", href: "p/report-communication.html?scope=center" } ] },
        { title: "中心问题", items: [
          { key: "s_issue", label: "问题列表", icon: "circle-alert", href: "p/issue-list.html?scope=center" },
          { key: "s_pd", label: "PD 列表", icon: "file-warning", href: "p/pd-list.html?scope=center" } ] },
        { title: "审查备案", items: [
          { key: "site_submission", label: "递交管理", icon: "send", href: "p/review.html?v=submission" },
          { key: "approval_doc", label: "中心批件", icon: "stamp", href: "p/review.html?v=approval" } ] },
        { title: "资源", items: [
          { key: "s_eq_apply", label: "设备物资申请", icon: "package", href: "p/equipment-apply.html?scope=center" },
          { key: "s_eq_align", label: "设备校准", icon: "gauge", href: "p/equipment-calibration.html?scope=center" },
          { key: "bio", label: "生物样本管理", icon: "tube", href: "p/center-biospecimen.html" },
          { key: "site_contact", label: "中心联系人", icon: "phone", href: "p/contacts.html?v=site" } ] } ] },
      { key: "file", label: "文件管理", side: [ { items: [ { key: "file_mgr", label: "文件管理", icon: "folder", href: "14-files.html" } ] } ] },
      { key: "timesheet", label: "工时管理", side: [ { items: [
        { key: "p_ts_fill", label: "工时填报", icon: "clock-3", href: "p/workhour.html?v=fill" },
        { key: "p_ts_appr", label: "工时审批", icon: "list-checks", href: "p/workhour.html?v=approval" },
        { key: "gantt", label: "甘特图", icon: "chart-gantt", href: "13-gantt.html" } ] } ] },
      { key: "contact", label: "项目联系人", side: [ { items: [
        { key: "c_vendor", label: "供应商联系人", icon: "package", href: "p/contacts.html?v=pvendor" },
        { key: "c_sponsor", label: "申办方联系人", icon: "building-2", href: "p/contacts.html?v=psponsor" } ] } ] },
      { key: "permission", label: "权限管理", side: [
        { title: "成员与角色", items: [
          { key: "member", label: "人员列表", icon: "users", href: "p/people.html?v=project" },
          { key: "role", label: "角色列表", icon: "shield-check", href: "p/roles.html?v=project" },
          { key: "approval_cfg", label: "审批配置", icon: "workflow", href: "15-settings.html" } ] },
        { title: "项目配置", items: [
          { key: "pd_code", label: "PD 编码", icon: "hash", href: "p/perm-pd-code.html" },
          { key: "fee_item", label: "费用项配置", icon: "receipt", href: "p/perm-expense-item.html" },
          { key: "tpl", label: "报告模板配置", icon: "file-text", href: "p/perm-report-template.html" },
          { key: "etmf", label: "eTMF 归档设置", icon: "archive", href: "p/perm-etmf.html" },
          { key: "field_desc", label: "填写说明配置", icon: "info", href: "p/report-rule.html?v=desc" },
          { key: "deadline", label: "报告撰写时限配置", icon: "timer", href: "p/perm-report-deadline.html" },
          { key: "sponsor_budget", label: "申办方预算设置", icon: "banknote", href: "p/perm-sponsor-budget.html" },
          { key: "p_rule", label: "报告填写审批规则配置", icon: "list-checks", href: "p/report-rule.html?v=project" } ] } ] },
      { key: "audit", label: "审计", side: [ { items: [ { key: "p_audit", label: "审计追踪", icon: "history", href: "p/audit.html?v=project" } ] } ] }
    ]
  };
  var PROJECTS = [
    { code: "XG102-301", name: "XG-102 联合化疗治疗晚期非小细胞肺癌 III 期研究", st: "success", stl: "进行中", short: "XG" },
    { code: "HY-2207", name: "HY-2207 片在中重度斑块状银屑病中的 II 期研究", st: "success", stl: "进行中", short: "HY" },
    { code: "RT-118", name: "RT-118 注射液治疗复发性多发性骨髓瘤 Ib/II 期研究", st: "info", stl: "筹备中", short: "RT" },
    { code: "LP-045", name: "LP-045 在 2 型糖尿病患者中的生物等效性研究", st: "neutral", stl: "已完成", short: "LP" },
    { code: "MZ-310", name: "MZ-310 胶囊治疗慢性心力衰竭的多中心 III 期研究", st: "warning", stl: "已终止", short: "MZ" }
  ];
  /* 项目中心（虚构示例数据）；当前中心记在 localStorage，切换时广播 site:change，中心级页面据此刷新 */
  var SITES = [
    { no: "01", name: "华东医科大学附属第一医院", pi: "王建国", dept: "肿瘤内科" },
    { no: "02", name: "北方肿瘤医院", pi: "王磊", dept: "胸部肿瘤内科" },
    { no: "03", name: "南江市人民医院", pi: "刘洋", dept: "呼吸与危重症医学科" },
    { no: "04", name: "西岭大学华西临床中心", pi: "黄志强", dept: "肺癌中心" },
    { no: "05", name: "东海省肿瘤医院", pi: "徐明", dept: "肿瘤内科" },
    { no: "06", name: "齐鲁医科大学附属医院", pi: "赵磊", dept: "胸部肿瘤内科" },
    { no: "07", name: "长白大学第一医院", pi: "孙涛", dept: "肿瘤科" },
    { no: "08", name: "湘江省肿瘤医院", pi: "邓华", dept: "胸部内一科" }
  ];
  var siteIdx = Math.min(SITES.length - 1, Math.max(0, +(LS.get("ctms-site") || 0) || 0));

  /* ---------------- Density / Canvas（已定稿：紧凑 32 + E 面板，不再提供切换） ---------------- */
  var density = "compact";
  document.documentElement.setAttribute("data-density", density);
  LS.set("ctms-density", "compact");
  LS.set("ctms-canvas-v3", "e");

  /* ---------------- Toast ---------------- */
  function toast(o) {
    o = o || {};
    var wrap = document.querySelector(".toasts");
    if (!wrap) { wrap = document.createElement("div"); wrap.className = "toasts"; document.body.appendChild(wrap); }
    var t = document.createElement("div");
    var ic = { success: "circle-check", danger: "circle-x", warning: "triangle-alert", info: "info", ai: "sparkles" }[o.type || "info"];
    t.className = "toast";
    t.setAttribute("role", "status");
    t.innerHTML = '<span class="t-ic ' + (o.type || "info") + '">' + I(ic, 18) + '</span><div class="t-main"><b>' + esc(o.title) + "</b>" +
      (o.desc ? "<p>" + esc(o.desc) + "</p>" : "") + (o.actions ? '<div class="t-acts">' + o.actions + "</div>" : "") +
      '</div><button class="t-close" aria-label="关闭">' + I("x", 14) + "</button>";
    wrap.appendChild(t);
    window.renderIcons(t);
    var close = function () { t.classList.add("out"); setTimeout(function () { t.remove(); }, 200); };
    t.querySelector(".t-close").onclick = close;
    setTimeout(close, o.duration || 4200);
    return t;
  }
  window.toast = toast;
  function tplToast(k, label) { toast({ type: "info", title: "设计稿示意", desc: "“" + label + "”在设计稿中仅作入口示意" }); }

  /* ---------------- Popover helper ---------------- */
  var openPop = null;
  function closePop() { if (openPop) { openPop.el.remove(); if (openPop.anchor) openPop.anchor.setAttribute("aria-expanded", "false"); openPop = null; } }
  function pop(anchor, html, opt) {
    opt = opt || {};
    if (openPop && openPop.anchor === anchor) { closePop(); return null; }
    closePop();
    var el = document.createElement("div");
    el.className = "pop";
    el.style.width = (opt.width || 240) + "px";
    el.innerHTML = html;
    document.body.appendChild(el);
    var r = anchor.getBoundingClientRect();
    var left = opt.align === "right" ? r.right - el.offsetWidth : r.left;
    left = Math.max(8, Math.min(left, window.innerWidth - el.offsetWidth - 8));
    el.style.left = left + "px";
    el.style.position = "fixed";
    window.renderIcons(el);
    /* 靠近视口底部时向上弹出，避免菜单超出屏幕 */
    var h = el.offsetHeight, top = r.bottom + 6, up = top + h > window.innerHeight - 8 && r.top - 6 - h >= 8;
    if (up) top = r.top - 6 - h; else top = Math.max(8, Math.min(top, window.innerHeight - h - 8));
    el.style.top = top + "px";
    el.style.transformOrigin = (up ? "bottom " : "top ") + (opt.align === "right" ? "right" : "left");
    anchor.setAttribute("aria-expanded", "true");
    openPop = { el: el, anchor: anchor };
    return el;
  }
  window.pop = pop;
  window.closePop = closePop;
  document.addEventListener("mousedown", function (e) {
    if (openPop && !openPop.el.contains(e.target) && !openPop.anchor.contains(e.target) && !e.target.closest(".pop")) closePop();  /* 嵌套在弹层里的下拉/日期面板挂在 body 上，点击它们不算外部点击 */
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") { closePop(); closePalette(); } });

  /* ---------------- Builders ---------------- */
  function findActivePath(sideGroups) {
    var path = [];
    sideGroups.forEach(function (g) {
      g.items.forEach(function (it) {
        if (it.key === P.active) path = [g, it];
        (it.children || []).forEach(function (c) { if (c.key === P.active) path = [g, it, c]; });
      });
    });
    return path;
  }
  function navItem(it, isChild) {
    var on = it.key === P.active;
    var hasKids = it.children && it.children.length;
    var kidOn = hasKids && it.children.some(function (c) { return c.key === P.active; });
    var href = U(it.href) || "#";
    var cnt = it.count ? '<span class="tag-count">' + it.count + "</span>" : "";
    if (hasKids) {
      var open = kidOn || it.open;
      return '<button class="nav-i' + (kidOn ? " parent-on" : "") + '" aria-expanded="' + (open ? "true" : "false") + '" data-tip="' + esc(it.label) + '" data-toggle>' +
        I(it.icon || "circle-dot", 16) + '<span class="lbl">' + esc(it.label) + "</span>" + I("chevron-right", 14, "chev") + "</button>" +
        '<div class="nav-sub"' + (open ? "" : " hidden") + ">" + it.children.map(function (c) { return navItem(c, true); }).join("") + "</div>";
    }
    return '<a class="nav-i' + (on ? " on" : "") + '" href="' + href + '"' + (on ? ' aria-current="page"' : "") + ' data-tip="' + esc(it.label) + '"' + (href === "#" ? ' data-todo data-k="' + it.key + '"' : "") + ">" +
      (isChild ? "" : I(it.icon || "circle-dot", 16)) + '<span class="lbl">' + esc(it.label) + "</span>" + cnt + "</a>";
  }
  function buildSidebar(top) {
    var groups = top.side || [];
    var html = '<aside class="sb" aria-label="侧边导航"><div class="sb-scroll">';
    if (top.siteSwitch) {
      var s = SITES[siteIdx];
      html += '<button class="sb-site hide-c" data-site-switch aria-haspopup="true"><span class="proj-avatar" style="background:var(--info-bg);color:var(--info-text)">' + s.no +
        '</span><span class="proj-meta"><small>当前中心</small><b>' + esc(s.name) + "</b></span>" + I("chevrons-up-down", 14) + "</button>";
    }
    groups.forEach(function (g) {
      html += '<div class="sb-group">' + (g.title ? '<div class="sb-title"><span>' + esc(g.title) + "</span></div>" : "") +
        g.items.map(function (it) { return navItem(it, false); }).join("") + "</div>";
    });
    html += '</div><div class="sb-foot"><button class="btn ghost icon sm sb-collapse" data-sb-toggle aria-label="收起侧边栏" title="收起侧边栏  ⌘B">' + I("panel-left-close", 16) + "</button></div></aside>";
    return html;
  }
  function buildHeader(navs) {
    var inProject = P.ctx === "project";
    var h = '<header class="hdr">';
    h += '<a class="brand" href="' + U("p/workbench.html") + '" aria-label="CTMS 首页（工作台）"><span class="brand-mark">' + I("activity", 15, "") + '</span><span class="brand-name">CTMS</span></a>';
    if (inProject) {
      h += '<span class="brand-sep"></span><button class="proj-switch" data-proj-switch aria-haspopup="true" aria-expanded="false"><span class="proj-avatar">' + PROJECT.short +
        '</span><span class="proj-meta"><b>' + PROJECT.code + "</b><small>" + PROJECT.phase + " · " + PROJECT.status + "</small></span>" + I("chevrons-up-down", 14) + "</button>";
    }
    h += '<nav class="topnav" aria-label="主导航">' + navs.map(function (n) {
      var first = n.side && n.side[0] && n.side[0].items[0];
      var fk = first ? (first.children ? first.children[0].key : first.key) : "";
      var fh = first ? (first.children ? first.children[0].href : first.href) : "";
      if (P.ctx === "project" && n.key === "project") fh = "05-project-overview.html";
      if (P.ctx === "project" && n.key === "center") fh = "p/center-overview.html";
      var href = U(n.href || fh) || "";
      return '<a href="' + (href || "#") + '" class="' + (n.key === P.top ? "on" : "") + '"' + (href ? "" : ' data-todo data-k="' + fk + '"') + ">" + esc(n.label) + "</a>";
    }).join("") + "</nav>";
    h += '<div class="hdr-tools">';
    h += '<button class="cmdk" data-cmdk aria-label="搜索与命令">' + I("search", 14) + "<span>搜索项目、页面、操作</span><kbd>⌘</kbd><kbd>K</kbd></button>";
    if (inProject) h += '<button class="btn ghost icon" title="同传 / 转写" aria-label="同传">' + I("audio-lines", 17) + "</button>";
    h += '<button class="btn ghost icon" style="position:relative" data-notice aria-label="通知" aria-haspopup="true">' + I("bell", 17) + '<span class="count-badge">3</span></button>';
    if (!P.noAI) h += '<button class="ai-trigger" data-ai-toggle aria-label="打开 AI 助手 (⌘J)" title="AI 助手  ⌘J">' + I("sparkles", 15) + "<span>AI 助手</span></button>";
    h += '<button class="btn ghost icon" data-user aria-label="账户菜单" aria-haspopup="true" style="margin-left:4px"><span class="avatar t1">李</span></button>';
    h += "</div></header>";
    return h;
  }
  function buildCrumbs() {
    /* 全局不再显示面包屑：左侧菜单 + 页面标题已经能说明位置，去掉后内容整体上移 */
    return "";
    if (!P.crumbs || !P.crumbs.length) return "";
    var parts = P.crumbs.map(function (c, i) {
      var last = i === P.crumbs.length - 1;
      return last ? '<span class="cur">' + esc(c[0]) + "</span>" : '<a href="' + (c[1] || "#") + '"' + (c[1] ? "" : " data-todo") + ">" + esc(c[0]) + "</a>";
    });
    return '<nav class="crumbs" aria-label="面包屑">' + parts.join(I("chevron-right", 12)) + "</nav>";
  }
  function buildAI() {
    var tpl = document.getElementById("ai-tpl");
    var body = tpl ? tpl.innerHTML : defaultAI();
    var last = P.crumbs && P.crumbs.length ? P.crumbs[P.crumbs.length - 1][0] : "当前页面";
    return '<aside class="ai-dock" aria-label="AI 助手"><div class="ai-resize" data-ai-resize title="拖动调整宽度"></div><span class="ai-width-tip"></span>' +
      '<div class="ai-hd"><span class="ai-logo">' + I("sparkles", 14) + "</span><b>CTMS 助手</b>" +
      '<span class="badge sq outline" style="margin-left:2px">Beta</span><div class="tools">' +
      '<div class="seg" style="height:26px" role="radiogroup" aria-label="面板模式"><button data-ai-mode="overlay" title="覆盖内容">' + I("panel-right-open", 14) + '</button><button data-ai-mode="push" title="推挤内容">' + I("columns-3", 14) + "</button></div>" +
      '<a class="btn ghost icon sm" href="' + U("16-ai-chat.html") + '" title="在完整页面打开">' + I("maximize-2", 15) + "</a>" + '<button class="btn ghost icon sm" title="历史会话">' + I("history", 15) + '</button><button class="btn ghost icon sm" title="新会话">' + I("square-pen", 15) + "</button>" +
      '<button class="btn ghost icon sm" data-ai-toggle title="关闭  ⌘J" aria-label="关闭 AI 助手">' + I("x", 16) + "</button></div></div>" +
      '<div class="ai-ctx">' + I("at-sign", 13) + '<span>上下文</span><span class="chip">' + I("file-text", 12) + esc(last) + "</span>" +
      (P.ctx === "project" ? '<span class="chip">' + I("folder-kanban", 12) + PROJECT.code + "</span>" : "") + '<button class="btn ghost sm" style="height:22px;padding:0 6px">' + I("plus", 12) + "</button></div>" +
      '<div class="ai-body">' + body + "</div>" +
      '<div class="composer"><textarea rows="1" placeholder="向助手提问，或输入 / 调用工具…" aria-label="输入消息"></textarea><div class="c-bar">' +
      '<button class="btn ghost icon sm" title="上传附件">' + I("paperclip", 15) + '</button><button class="btn ghost icon sm" title="引用数据">' + I("at-sign", 15) + "</button>" +
      '<button class="btn ghost icon sm" title="语音输入">' + I("mic", 15) + '</button><span class="subtle" style="font-size:11px;margin-left:4px">GPT · 自动</span>' +
      '<button class="send" aria-label="发送">' + I("arrow-up", 15) + "</button></div></div>" +
      '<div class="ai-foot-note">AI 生成内容仅供参考，提交前请人工复核</div></aside>';
  }
  function defaultAI() {
    return '<div class="msg bot"><div class="who"><span class="ai-logo">' + I("sparkles", 11) + "</span>CTMS 助手</div>" +
      '<div class="content"><p>你好，我可以帮你查询项目数据、起草报告、整理文件。试试：</p></div></div>' +
      '<div class="ai-suggest"><button>' + I("file-text", 15) + "生成本月 01 中心监查报告草稿</button>" +
      "<button>" + I("chart-column", 15) + "汇总各中心入组进度与偏离</button>" +
      "<button>" + I("archive", 15) + "检查 eTMF 缺失文件并生成清单</button>" +
      "<button>" + I("shield-alert", 15) + "列出本周新增的高风险项</button></div>";
  }

  /* ---------------- Command palette (⌘K) ---------------- */
  var palette = null;
  function allEntries() {
    var out = [];
    ["outer", "project"].forEach(function (ctx) {
      NAV[ctx].forEach(function (n) {
        (n.side || []).forEach(function (g) {
          g.items.forEach(function (it) {
            if (it.children) it.children.forEach(function (c) { out.push({ t: c.label, d: (ctx === "project" ? "项目内 · " : "") + n.label + " / " + it.label, i: "file-text", h: U(c.href), k: c.key }); });
            else out.push({ t: it.label, d: (ctx === "project" ? "项目内 · " : "") + n.label + (g.title ? " / " + g.title : ""), i: it.icon || "file-text", h: U(it.href), k: it.key });
          });
        });
      });
    });
    return out;
  }
  function openPalette() {
    if (palette) return;
    var entries = allEntries();
    var actions = [
      { t: "新建项目", d: "操作", i: "plus", h: U("04-project-list.html") },
      { t: "AI：生成监查报告草稿", d: "AI 操作", i: "sparkles", ai: true },
      { t: "导出当前列表", d: "操作", i: "download" },
      { t: "切换信息密度", d: "偏好设置", i: "sliders-horizontal" }
    ];
    var scrim = document.createElement("div");
    scrim.className = "scrim";
    var dlg = document.createElement("div");
    dlg.className = "dialog";
    dlg.style.top = "18%";
    dlg.style.transform = "translate(-50%,0)";
    dlg.style.animation = "popIn var(--dur-2) var(--ease-out)";
    dlg.setAttribute("role", "dialog");
    dlg.setAttribute("aria-label", "命令面板");
    dlg.innerHTML = '<div class="row" style="padding:12px 14px;border-bottom:1px solid var(--divider)">' + I("search", 16) +
      '<input style="flex:1;border:0;outline:0;font:inherit;font-size:14px;background:transparent;color:inherit" placeholder="搜索项目、页面或输入命令…" aria-label="搜索"><kbd>Esc</kbd></div>' +
      '<div class="pal-list" style="max-height:380px;overflow:auto;padding:6px"></div>' +
      '<div class="dlg-ft" style="justify-content:flex-start;gap:14px;font-size:11px;color:var(--subtle-foreground)"><span><kbd>↑</kbd> <kbd>↓</kbd> 选择</span><span><kbd>↵</kbd> 打开</span><span><kbd>⌘</kbd> <kbd>J</kbd> 问 AI</span></div>';
    document.body.appendChild(scrim);
    document.body.appendChild(dlg);
    palette = { scrim: scrim, dlg: dlg };
    var input = dlg.querySelector("input");
    var list = dlg.querySelector(".pal-list");
    var hl = 0, flat = [];
    function render(q) {
      q = (q || "").trim();
      var proj = PROJECTS.filter(function (p) { return !q || (p.code + p.name).indexOf(q) > -1; }).slice(0, 4).map(function (p) { return { t: p.code + " · " + p.name, d: p.stl, i: "folder-kanban", h: U("05-project-overview.html") }; });
      var pages = entries.filter(function (e) { return !q || (e.t + e.d).indexOf(q) > -1; }).slice(0, q ? 8 : 5);
      var acts = actions.filter(function (e) { return !q || e.t.indexOf(q) > -1; });
      var sec = [["项目", proj], ["页面", pages], ["操作", acts]];
      flat = [];
      var html = "";
      sec.forEach(function (s) {
        if (!s[1].length) return;
        html += '<div class="pop-hd">' + s[0] + "</div>";
        s[1].forEach(function (e) {
          var idx = flat.length;
          flat.push(e);
          html += '<button class="menu-i' + (idx === hl ? " hl" : "") + '" data-idx="' + idx + '" style="height:36px">' +
            (e.ai ? '<span class="ai-logo" style="width:20px;height:20px;border-radius:6px">' + I("sparkles", 12) + "</span>" : I(e.i, 16)) +
            '<span class="truncate" style="flex:1">' + esc(e.t) + '</span><span class="subtle" style="font-size:11px">' + esc(e.d) + "</span></button>";
        });
      });
      list.innerHTML = html || '<div class="empty" style="padding:28px"><p>没有找到“' + esc(q) + '”，按 <kbd>⌘</kbd><kbd>J</kbd> 让 AI 帮你找</p></div>';
      window.renderIcons(list);
    }
    function go(e) {
      if (!e) return;
      closePalette();
      if (e.ai) { setAI(true); return; }
      if (e.h) window.location.href = e.h; else tplToast(e.k, e.t);
    }
    input.addEventListener("input", function () { hl = 0; render(input.value); });
    input.addEventListener("keydown", function (ev) {
      if (ev.key === "ArrowDown") { hl = Math.min(flat.length - 1, hl + 1); render(input.value); ev.preventDefault(); }
      if (ev.key === "ArrowUp") { hl = Math.max(0, hl - 1); render(input.value); ev.preventDefault(); }
      if (ev.key === "Enter") go(flat[hl]);
    });
    list.addEventListener("click", function (ev) { var b = ev.target.closest("[data-idx]"); if (b) go(flat[+b.dataset.idx]); });
    scrim.addEventListener("click", closePalette);
    render("");
    window.renderIcons(dlg);
    input.focus();
  }
  function closePalette() { if (palette) { palette.scrim.remove(); palette.dlg.remove(); palette = null; } }
  window.openPalette = openPalette;

  /* ---------------- AI dock state ---------------- */
  var app;
  function setAI(open) {
    if (!app) return;
    open = typeof open === "boolean" ? open : app.getAttribute("data-ai") !== "open";
    app.setAttribute("data-ai", open ? "open" : "closed");
    document.querySelectorAll(".ai-trigger").forEach(function (b) { b.classList.toggle("on", open); });
    if (open) { var ta = app.querySelector(".composer textarea"); if (ta) setTimeout(function () { ta.focus({ preventScroll: true }); }, 380); }
  }
  function setMode(m) {
    app.setAttribute("data-ai-mode", m);
    app.querySelectorAll("[data-ai-mode]").forEach(function (b) { if (b.tagName === "BUTTON") b.classList.toggle("on", b.getAttribute("data-ai-mode") === m); });
    LS.set("ctms-ai-mode", m);
  }
  window.setAI = setAI;
  function setSB(collapsed) {
    collapsed = typeof collapsed === "boolean" ? collapsed : app.getAttribute("data-sb") !== "collapsed";
    app.setAttribute("data-sb", collapsed ? "collapsed" : "expanded");
    LS.set("ctms-sb", collapsed ? "1" : "0");
    var b = app.querySelector("[data-sb-toggle]");
    if (b) { b.innerHTML = I(collapsed ? "panel-left-open" : "panel-left-close", 16); b.title = collapsed ? "展开侧边栏  ⌘B" : "收起侧边栏  ⌘B"; window.renderIcons(b); }
  }
  window.setSB = setSB;

  /* ---------------- Rail tooltip when collapsed ---------------- */
  var tipEl = null;
  function showTip(el) {
    if (!app || app.getAttribute("data-sb") !== "collapsed") return;
    hideTip();
    tipEl = document.createElement("div");
    tipEl.className = "tip";
    tipEl.textContent = el.getAttribute("data-tip");
    document.body.appendChild(tipEl);
    var r = el.getBoundingClientRect();
    tipEl.style.position = "fixed";
    tipEl.style.left = r.right + 10 + "px";
    tipEl.style.top = r.top + r.height / 2 - tipEl.offsetHeight / 2 + "px";
  }
  function hideTip() { if (tipEl) { tipEl.remove(); tipEl = null; } }

  /* ---------------- Doc bar (mockup-only controls) ---------------- */
  function buildDocBar(withShell) {
    var bar = document.createElement("div");
    bar.className = "doc-bar";
    bar.setAttribute("aria-label", "设计稿控制条");
    var extra = "";
    if (withShell && (!P.noSidebar || !P.noAI)) {
      extra = '<span class="db-sep"></span><div class="seg">' +
        (P.noSidebar ? "" : '<button data-doc-sb title="⌘B">' + I("panel-left", 14) + " 侧栏</button>") +
        (P.noAI ? "" : '<button data-doc-ai title="⌘J">' + I("sparkles", 14) + " AI 面板</button>") + "</div>";
    }
    bar.innerHTML = '<a href="' + U("index.html") + '">' + I("layout-grid", 14) + ' 目录</a>' + extra;
    document.body.appendChild(bar);
    var sbBtn = bar.querySelector("[data-doc-sb]"); if (sbBtn) sbBtn.onclick = function () { setSB(); };
    var aiBtn = bar.querySelector("[data-doc-ai]"); if (aiBtn) aiBtn.onclick = function () { setAI(); };
  }
  if (!window.LUCIDE) { window.LUCIDE = {}; }
  if (!window.LUCIDE["panel-left"]) window.LUCIDE["panel-left"] = window.LUCIDE["panel-left-close"];

  /* ---------------- Mount ---------------- */
  function mount() {
    var content = document.getElementById("content");
    if (P.shell === false || !content) {
      document.documentElement.classList.add("doc-page");   /* 独立文档页（目录、设计基础等）不使用外框色 */
      if (content) content.style.display = "";
      window.renderIcons();
      if (P.docbar !== false) buildDocBar(false);
      window.renderIcons();
      document.dispatchEvent(new Event("shell:ready"));
      return;
    }
    var navs = NAV[P.ctx === "project" ? "project" : "outer"];
    var top = navs.filter(function (n) { return n.key === P.top; })[0] || navs[0];
    app = document.createElement("div");
    app.className = "app" + (P.noSidebar ? " no-sb" : "");
    app.setAttribute("data-ai", P.ai && P.ai.open ? "open" : "closed");
    app.setAttribute("data-ai-mode", (P.ai && P.ai.mode) || LS.get("ctms-ai-mode") || "overlay");
    app.setAttribute("data-sb", LS.get("ctms-sb") === "1" ? "collapsed" : "expanded");
    var savedW = parseInt(LS.get("ctms-ai-w"), 10);
    if (P.ai && P.ai.width) app.style.setProperty("--ai-panel-w", P.ai.width + "px");
    else if (savedW >= 360 && savedW <= 720) app.style.setProperty("--ai-panel-w", savedW + "px");
    app.innerHTML = buildHeader(navs) + '<div class="app-body">' + (P.noSidebar ? "" : buildSidebar(top)) +
      '<div class="main"><div class="main-scroll"></div></div>' + (P.noAI ? "" : buildAI()) + "</div>";
    document.body.insertBefore(app, document.body.firstChild);
    var scroll = app.querySelector(".main-scroll");
    var crumbs = buildCrumbs();
    if (crumbs) {
      var holder = content.querySelector("[data-crumbs]");
      if (holder) holder.outerHTML = crumbs;
    }
    scroll.appendChild(content);
    content.style.display = "";
    var tplAI = document.getElementById("ai-tpl"); if (tplAI) tplAI.remove();

    setMode(app.getAttribute("data-ai-mode"));
    if (P.ai && P.ai.open) document.querySelectorAll(".ai-trigger").forEach(function (b) { b.classList.add("on"); });

    /* events */
    app.addEventListener("click", function (e) {
      var t;
      if ((t = e.target.closest("[data-toggle]"))) {
        var exp = t.getAttribute("aria-expanded") === "true";
        if (app.getAttribute("data-sb") === "collapsed") { setSB(false); exp = false; }
        t.setAttribute("aria-expanded", exp ? "false" : "true");
        var sub = t.nextElementSibling; if (sub) sub.hidden = exp;
        return;
      }
      if ((t = e.target.closest("[data-todo]"))) { e.preventDefault(); tplToast(t.getAttribute("data-k"), t.textContent.trim()); return; }
      if (e.target.closest("[data-sb-toggle]")) { setSB(); return; }
      if (e.target.closest("[data-ai-toggle]")) { setAI(); return; }
      if ((t = e.target.closest("button[data-ai-mode]"))) { setMode(t.getAttribute("data-ai-mode")); return; }
      if (e.target.closest("[data-cmdk]")) { openPalette(); return; }
      if ((t = e.target.closest("[data-proj-switch]"))) {
        var pj = pop(t, '<div style="padding:6px"><div class="input sm">' + I("search", 14) + '<input data-pjq placeholder="搜索项目名称或编号"></div></div><div class="pop-hd">最近进入</div><div data-pjlist>' +
          PROJECTS.map(function (p, i) {
            return '<a class="menu-i' + (i === 0 ? " on" : "") + '" href="' + U("05-project-overview.html") + '" style="height:44px;text-decoration:none"><span class="proj-avatar">' + p.short + '</span><span class="proj-meta" style="flex:1"><b>' + p.code +
              '</b><small class="truncate" style="max-width:220px">' + esc(p.name) + '</small></span><span class="badge ' + p.st + '">' + p.stl + "</span></a>";
          }).join("") + '</div><div class="menu-sep"></div><a class="menu-i" href="' + U("04-project-list.html") + '" style="text-decoration:none">' + I("layout-list", 15) + "全部项目<span class=\"kbd\" style=\"margin-left:auto\">G P</span></a>", { width: 360 });
        /* 搜索框按编号 / 名称过滤；↑↓↵ 可直接进入 */
        if (pj) {
          var pjq = pj.querySelector("[data-pjq]"), pjlist = pj.querySelector("[data-pjlist]"), pjn = null, pjhit = [], pjk = -1;
          var pjgo = function () {
            var q = (pjq.value || "").trim().toLowerCase(), n = 0;
            pjhit = [];
            [].forEach.call(pjlist.querySelectorAll("a"), function (a) {
              var on = !q || a.textContent.toLowerCase().indexOf(q) > -1;
              a.style.display = on ? "" : "none";
              a.classList.remove("hl");
              if (on) { if (n === pjk) a.classList.add("hl"); pjhit.push(a); n++; }
            });
            if (!pjn) { pjn = document.createElement("div"); pjn.className = "subtle"; pjn.style.cssText = "padding:10px;font-size:12px"; pjn.textContent = "没有匹配的项目，试试编号或名称"; pjlist.appendChild(pjn); }
            pjn.style.display = pjhit.length ? "none" : "";
          };
          pjq.addEventListener("input", function () { pjk = -1; pjgo(); });
          pjq.addEventListener("keydown", function (ev) {
            if (ev.key === "ArrowDown" || ev.key === "ArrowUp") { ev.preventDefault(); if (!pjhit.length) return; pjk = ev.key === "ArrowDown" ? Math.min(pjhit.length - 1, pjk + 1) : Math.max(0, pjk - 1); pjgo(); return; }
            if (ev.key === "Enter" && pjhit.length) { window.location.href = pjhit[Math.max(0, pjk)].getAttribute("href"); }
          });
        }
        return;
      }
      if ((t = e.target.closest("[data-site-switch]"))) {
        var sp = pop(t, '<div style="padding:6px"><div class="input sm">' + I("search", 14) + '<input data-stq placeholder="搜索中心名称、编号或 PI"></div></div><div class="pop-hd">切换中心 · 共 ' + SITES.length + " 家</div>" + SITES.map(function (s, i) {
          return '<button class="menu-i' + (i === siteIdx ? " on" : "") + '" style="height:40px" data-site-i="' + i + '"><span class="proj-avatar" style="background:var(--info-bg);color:var(--info-text)">' + s.no + '</span><span class="proj-meta" style="flex:1"><b class="truncate">' + esc(s.name) + "</b><small>PI · " + s.pi + "</small></span>" + (i === siteIdx ? I("check", 14) : "") + "</button>";
        }).join(""), { width: 300 });
        if (sp) {
          var stq = sp.querySelector("[data-stq]");
          stq.addEventListener("input", function () {
            var q = stq.value.trim().toLowerCase();
            [].forEach.call(sp.querySelectorAll("[data-site-i]"), function (b) { b.style.display = !q || b.textContent.toLowerCase().indexOf(q) > -1 ? "" : "none"; });
          });
        }
        if (sp) sp.addEventListener("click", function (ev) {
          var b = ev.target.closest("[data-site-i]"); if (!b) return;
          var ni = +b.getAttribute("data-site-i"); closePop(); if (ni === siteIdx) return;
          siteIdx = ni; LS.set("ctms-site", String(ni));
          var cur = SITES[ni], btn = document.querySelector("[data-site-switch]");
          if (btn) { btn.querySelector(".proj-avatar").textContent = cur.no; btn.querySelector(".proj-meta b").textContent = cur.name; }
          toast({ type: "info", title: "已切换中心", desc: cur.no + " · " + cur.name });
          document.dispatchEvent(new CustomEvent("site:change", { detail: { index: ni, site: cur } }));
        });
        return;
      }
      if ((t = e.target.closest("[data-notice]"))) {
        var items = [
          ["file-check", "success", "监查报告已生成", "01 中心 · 第 3 次常规监查访视报告 (V1.2)", "2 分钟前", true],
          ["list-checks", "info", "待你审批：费用申请 FY-2026-0187", "张伟 提交 · 差旅费 ¥ 3,280.00", "18 分钟前", true],
          ["shield-alert", "warning", "新增高风险：中心 03 入组滞后", "风险等级 高 · 责任人 刘洋", "1 小时前", true],
          ["archive", "neutral", "eTMF 归档完成", "共 128 份文件已同步", "昨天 17:42", false]
        ];
        pop(t, '<div class="row between" style="padding:8px 10px 6px"><b style="font-weight:600">通知</b><button class="btn link sm">全部已读</button></div>' +
          '<div class="tabs" style="padding:0 10px;gap:16px"><button class="on">全部</button><button>待办 <span class="tag-count">2</span></button><button>@我</button></div>' +
          items.map(function (n) {
            return '<button class="menu-i" style="height:auto;align-items:flex-start;padding:10px;gap:10px;white-space:normal"><span class="dlg-icon" style="width:28px;height:28px;border-radius:8px;background:var(--' + (n[1] === "neutral" ? "muted" : n[1] + "-bg") + ");color:var(--" + (n[1] === "neutral" ? "muted-foreground" : n[1] + "-text") + ')">' + I(n[0], 14) +
              '</span><span style="flex:1;min-width:0"><span style="display:block;font-weight:' + (n[5] ? 500 : 400) + '">' + n[2] + '</span><span class="subtle" style="display:block;font-size:12px;margin-top:2px">' + n[3] + '</span><span class="subtle" style="display:block;font-size:11px;margin-top:4px">' + n[4] + "</span></span>" +
              (n[5] ? '<span style="width:7px;height:7px;border-radius:50%;background:var(--primary);margin-top:6px"></span>' : "") + "</button>";
          }).join("") + '<div class="menu-sep"></div><a class="menu-i" href="#" data-todo style="justify-content:center;color:var(--primary-text)">查看全部消息</a>', { width: 380, align: "right" });
        return;
      }
      if ((t = e.target.closest("[data-user]"))) {
        pop(t, '<div class="row" style="padding:10px"><span class="avatar lg t1">李</span><div style="min-width:0"><b style="font-weight:600;display:block">李娜</b><span class="subtle" style="font-size:12px">项目经理 · linna@example.com</span></div></div><div class="menu-sep"></div>' +
          '<button class="menu-i">' + I("user", 15) + '账号设置</button><button class="menu-i">' + I("link-2", 15) + "关联账号</button>" +
          '<button class="menu-i">' + I("languages", 15) + '语言<span class="subtle" style="margin-left:auto;font-size:12px">简体中文</span>' + I("chevron-right", 14) + "</button>" +
          '<button class="menu-i">' + I("keyboard", 15) + '快捷键<span class="kbd" style="margin-left:auto">?</span></button><div class="menu-sep"></div>' +
          '<button class="menu-i danger">' + I("log-out", 15) + "退出登录</button>", { width: 260, align: "right" });
        return;
      }
    });
    app.addEventListener("mouseover", function (e) { var t = e.target.closest(".sb [data-tip]"); if (t) showTip(t); });
    app.addEventListener("mouseout", function (e) { if (e.target.closest(".sb [data-tip]")) hideTip(); });

    /* resize AI dock */
    var handle = app.querySelector("[data-ai-resize]");
    var wtip = app.querySelector(".ai-width-tip");
    if (handle) handle.addEventListener("mousedown", function (e) {
      e.preventDefault();
      app.classList.add("resizing");
      var rect = app.querySelector(".app-body").getBoundingClientRect();
      var move = function (ev) {
        var w = Math.round(Math.max(360, Math.min(720, rect.right - ev.clientX)));
        app.style.setProperty("--ai-panel-w", w + "px");
        wtip.textContent = w + " px";
      };
      var up = function () {
        app.classList.remove("resizing");
        LS.set("ctms-ai-w", parseInt(getComputedStyle(app).getPropertyValue("--ai-panel-w"), 10));
        document.removeEventListener("mousemove", move);
        document.removeEventListener("mouseup", up);
      };
      document.addEventListener("mousemove", move);
      document.addEventListener("mouseup", up);
    });
    if (handle) handle.addEventListener("dblclick", function () { app.style.setProperty("--ai-panel-w", "420px"); LS.set("ctms-ai-w", 420); });

    document.addEventListener("keydown", function (e) {
      var mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === "k") { e.preventDefault(); palette ? closePalette() : openPalette(); }
      if (mod && e.key.toLowerCase() === "j") { e.preventDefault(); setAI(); }
      if (mod && e.key.toLowerCase() === "b") { e.preventDefault(); setSB(); }
    });

    window.renderIcons();
    if (P.docbar !== false) buildDocBar(true);
    window.renderIcons();
    setSB(app.getAttribute("data-sb") === "collapsed");
    document.dispatchEvent(new Event("shell:ready"));
  }
  window.CTMS = { PROJECT: PROJECT, PROJECTS: PROJECTS, SITES: SITES, site: function () { return SITES[siteIdx]; }, siteIndex: function () { return siteIdx; }, I: I, esc: esc, tplToast: tplToast, U: U, NAV: NAV };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount); else mount();
})();
