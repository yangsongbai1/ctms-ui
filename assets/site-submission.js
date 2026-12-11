/* ==========================================================================
   中心递交详情（文件维度）
   项目「中心视角」点开某个中心、以及中心模块「递交管理」共用这一份视图。
   用法：var api = SITE_SUBMISSION(host, opt); api.show(siteIndex);
   opt: { back: "#", backText: "中心视角", onBack: fn }
   ========================================================================== */
window.SITE_SUBMISSION = function (host, opt) {
  opt = opt || {};
  var C = window.CTMS, K = window.K, I = C.I, esc = C.esc;
  var M = window.SUB(), SITES = M.SITES;
  var si = null;

  var SFILTERS = [
    { key: "eth", label: "伦理递交", opts: [["", "全部"], ["done", "已递交"], ["res", "已出结果"], ["no", "未递交"]] },
    { key: "ins", label: "机构递交", opts: [["", "全部"], ["done", "已递交"], ["res", "已出结果"], ["no", "未递交"]] },
    { key: "pend", label: "递交状态", opts: [["", "全部"], ["wait", "待递交"], ["over", "逾期未递交"], ["sub", "已递交"], ["none", "不递交"]] }
  ];
  function newSF() { return { q: "", eth: "", ins: "", pend: "", sel: {} }; }
  var SF = newSF();

  function channelBadge(key) {
    var ch = M.CH[key] || M.CH.ethics;
    return '<span class="badge sq ' + ch.cls + '">' + I(ch.icon, 11) + ch.name + "</span>";
  }
  function chCell(r, k) {
    var s = r.subs[k];
    var cs = M.channelState(r, k);
    if (!s) { return '<span class="subtle">-</span>'; }
    return '<div class="ch-cell"><span class="st ' + cs.cls + '">' + esc(cs.label) + "</span>" +
      (s.as ? '<small class="ch-meta">' + s.as + (s.rd ? " · 审查 " + s.rd : "") + "</small>" : "") + "</div>";
  }
  function chHas(r, k, v) {
    var s = r.subs[k];
    var done = !!(s && s.as), res = !!(s && s.result);
    if (v === "done") { return done; }
    if (v === "res") { return res; }
    if (v === "no") { return r.st !== 0 && !done; }
    return true;
  }
  function rowState(r) {
    var t = M.taskById(r.taskId);
    if (r.st === 0) { return "none"; }
    if (r.st === 2) { return "sub"; }
    return M.taskState(t) === "overdue" ? "over" : "wait";
  }
  function siteRows(i) {
    return M.centerItems(i).filter(function (r) {
      var f = M.fileOf(r.fid), t = M.taskById(r.taskId);
      if (SF.q && (f.name + f.tag + t.name).indexOf(SF.q) < 0) { return false; }
      if (SF.eth && !chHas(r, "ethics", SF.eth)) { return false; }
      if (SF.ins && !chHas(r, "institution", SF.ins)) { return false; }
      if (SF.pend && rowState(r) !== SF.pend) { return false; }
      return true;
    }).sort(function (a, b) {
      var o = { over: 0, wait: 1, sub: 2, none: 3 };
      return (o[rowState(a)] - o[rowState(b)]) || (a.fid - b.fid) || (b.taskId - a.taskId);
    });
  }
  function fileRow(r) {
    var f = M.fileOf(r.fid), t = M.taskById(r.taskId), rs = rowState(r);
    var stl = { over: ["over", "逾期未递交"], wait: ["wait", "待递交"], sub: ["sub", "已递交"], none: ["none", "不递交"] }[rs];
    var who = r.st === 0
      ? '<span class="ch-meta" style="color:var(--danger-text);white-space:normal">' + esc(r.reason || "") + "</span>"
      : (r.user ? K.avatar(r.user) : '<span class="subtle">-</span>');
    return '<tr data-row="' + r.id + '"' + (SF.sel[r.id] ? ' class="sel"' : "") + ">" +
      '<td class="w-check"><label class="check"><input type="checkbox" data-pick="' + r.id + '"' + (SF.sel[r.id] ? " checked" : "") + '><span class="box">' + I("check", 12) + "</span></label></td>" +
      '<td><div class="row" style="gap:8px;min-width:0"><span class="file-ic pdf">' + esc(f.tag.slice(0, 2)) + '</span><div class="cell-2l" style="padding:0"><b style="font-weight:500">' + esc(f.name) + "</b>" +
        '<small>来自 ' + esc(t.name) + " · 截止 " + t.due.slice(5) + "</small></div></div></td>" +
      '<td><span class="st ' + stl[0] + '">' + stl[1] + "</span></td>" +
      "<td>" + chCell(r, "ethics") + "</td>" +
      "<td>" + chCell(r, "institution") + "</td>" +
      "<td>" + who + "</td>" +
      '<td class="r"><button type="button" class="btn ghost icon sm" data-edit="' + r.id + '" title="编辑" aria-label="编辑">' + I("pencil", 14) + "</button></td>" +
      "</tr>";
  }

  function floatbar() {
    document.querySelectorAll("body > .bulkfloat").forEach(function (x) { x.remove(); });
    var bf = host.querySelector(".bulkfloat");
    if (!bf) { return; }
    bf.addEventListener("click", function (e) {
      if (e.target.closest("[data-sel-clear]")) { SF.sel = {}; render(); return; }
      if (!e.target.closest("[data-bulk-edit]")) { return; }
      var ids = Object.keys(SF.sel).filter(function (k) { return SF.sel[k]; });
      var recs = ids.map(function (id) { return M.byId(+id); }).filter(Boolean);
      if (recs.length) { M.edit(recs, function () { SF.sel = {}; render(); }); }
    });
    document.body.appendChild(bf);
  }

  function render() {
    if (si == null) { return; }
    var s = SITES[si], all = M.centerItems(si), o = M.stat(all);
    var eth = M.channelCount(all, "ethics");
    var ins = M.channelCount(all, "institution");
    var rows = siteRows(si);
    Object.keys(SF.sel).forEach(function (k) { if (!all.some(function (r) { return String(r.id) === k; })) { delete SF.sel[k]; } });
    var nSel = Object.keys(SF.sel).filter(function (k) { return SF.sel[k]; }).length;
    var allOn = rows.length && rows.every(function (r) { return SF.sel[r.id]; });
    var someOn = rows.some(function (r) { return SF.sel[r.id]; });
    var nFlt = (SF.eth ? 1 : 0) + (SF.ins ? 1 : 0) + (SF.pend ? 1 : 0);
    var quick = [
      ["全部文件", { eth: "", ins: "", pend: "" }, all.length],
      ["待递交", { eth: "", ins: "", pend: "wait" }, all.filter(function (r) { return rowState(r) === "wait"; }).length],
      ["逾期未递交", { eth: "", ins: "", pend: "over" }, all.filter(function (r) { return rowState(r) === "over"; }).length],
      ["伦理未递交", { eth: "no", ins: "", pend: "" }, all.filter(function (r) { return chHas(r, "ethics", "no"); }).length],
      ["机构未递交", { eth: "", ins: "no", pend: "" }, all.filter(function (r) { return chHas(r, "institution", "no"); }).length]
    ];
    var quickOn = function (q) { return SF.eth === q[1].eth && SF.ins === q[1].ins && SF.pend === q[1].pend; };
    var hcfg = {
      title: s.no + " " + s.name,
      desc: "PI " + esc(s.pi) + " · " + esc(s.dept),
      actions: '<button type="button" class="btn primary" data-new-site>' + I("plus", 15) + "新增递交文件</button>"
    };
    if (opt.back) { hcfg.back = opt.back; hcfg.backText = opt.backText || "返回"; }

    host.innerHTML = K.header(hcfg) +
      '<div class="sum">' +
        '<div><div class="k">本中心总完成度</div><div class="pct">' + o.pct + "<span>%</span></div></div>" +
        '<div class="bar"><div class="progress"><i style="width:' + o.pct + '%"></i></div>' +
          '<div class="sub">' + o.ok + " / " + o.due + " 个应递交文件已递交 · 已出结果 " + o.acc + " 项</div>" +
          '<div class="ct-ch">' +
            "<span>" + channelBadge("ethics") + "<b>" + eth + "</b></span>" +
            "<span>" + channelBadge("institution") + "<b>" + ins + "</b></span>" +
          "</div></div>" +
        '<div class="ct-nums">' +
          '<div class="ok"><b>' + o.ok + "</b>已递交</div>" +
          '<div class="wait"><b>' + o.wait + "</b>待递交</div>" +
          '<div class="no"><b>' + o.no + "</b>不递交</div>" +
        "</div>" +
      "</div>" +
      '<div class="list-top">' +
        '<div class="seg sf-quick" role="group" aria-label="快捷筛选">' + quick.map(function (q, k) {
          return '<button type="button" class="' + (quickOn(q) ? "on" : "") + '" data-quick="' + k + '">' + q[0] + '<span class="n">' + q[2] + "</span></button>";
        }).join("") + "</div>" +
        '<button type="button" class="btn filter-btn' + (nFlt ? " soft" : "") + '" data-sflt aria-haspopup="true">' + I("list-filter", 15) + "更多筛选" + (nFlt ? '<span class="n">' + nFlt + "</span>" : "") + "</button>" +
        '<span class="sp"></span>' +
        '<div class="input search">' + I("search", 15) + '<input data-skw placeholder="搜索文件名称、任务..." value="' + esc(SF.q) + '"></div>' +
      "</div>" +
      (nFlt ? '<div class="active-filters">' + SFILTERS.filter(function (g) { return SF[g.key]; }).map(function (g) {
        var lab = g.opts.filter(function (x) { return x[0] === SF[g.key]; })[0][1];
        return '<span class="fchip">' + g.label + " <b>" + lab + '</b><span class="x" data-unsf="' + g.key + '">' + I("x", 12) + "</span></span>";
      }).join("") + '<button type="button" class="btn link sm" data-sfclear>清除全部</button></div>' : "") +
      '<section class="card flush">' +
        (nSel ? '<div class="bulkfloat"><span>已选 <b>' + nSel + "</b> 个文件</span>" +
          '<button type="button" class="btn sm primary" data-bulk-edit>' + I("pencil", 13) + "批量编辑</button>" +
          '<button type="button" class="btn sm" data-sel-clear>取消选择</button></div>' : "") +
        '<div class="tbl-wrap"><table class="tbl" aria-label="本中心递交文件"><thead><tr>' +
          '<th class="w-check"><label class="check"><input type="checkbox" data-pick-all' + (allOn ? " checked" : "") + '><span class="box' + (!allOn && someOn ? " ind" : "") + '">' + I("check", 12) + "</span></label></th>" +
          '<th style="min-width:280px">文件名称</th><th>递交状态</th><th>伦理递交</th><th>机构递交</th><th>递交人 / 原因</th><th class="r">操作</th>' +
        "</tr></thead><tbody>" +
        (rows.length ? rows.map(fileRow).join("") : '<tr><td colspan="7" style="height:auto;white-space:normal"><div class="empty"><span class="e-art">' + I("file-search", 24) + "</span><h4>没有符合条件的文件</h4><p>换个筛选条件，或清除筛选查看全部文件。</p></div></td></tr>") +
        "</tbody></table></div>" +
        '<div class="pager"><span>共 <b class="num">' + rows.length + "</b> 个文件" + (rows.length !== all.length ? "（全部 " + all.length + " 个）" : "") + '</span><span class="sp"></span><span class="subtle">勾选文件后可批量编辑</span></div>' +
      "</section>";
    K.R(host);
    floatbar();
  }

  /* ---------------- 更多筛选浮层 ---------------- */
  function siteFilterPop(anchor) {
    var draft = { eth: SF.eth, ins: SF.ins, pend: SF.pend };
    var html = '<div class="flt-pop">' + SFILTERS.map(function (g) {
      return '<div class="flt-g"><div class="ttl">' + g.label + '</div><div class="opt-group" data-single data-sfk="' + g.key + '">' + g.opts.map(function (o) {
        return '<button type="button" class="opt' + (draft[g.key] === o[0] ? " on" : "") + '" data-v="' + o[0] + '">' + o[1] + "</button>";
      }).join("") + "</div></div>";
    }).join("") + '<div class="ft"><button type="button" class="btn ghost sm" data-sfreset>' + I("x", 13) + '重置筛选</button><span style="flex:1"></span><button type="button" class="btn sm" data-sfcancel>取消</button><button type="button" class="btn primary sm" data-sfok>确定</button></div></div>';
    var p = window.pop(anchor, html, { width: 380, align: "right" });
    if (!p) { return; }
    p.addEventListener("click", function (e) {
      if (e.target.closest("[data-sfreset]")) { SF.eth = SF.ins = SF.pend = ""; window.closePop(); render(); return; }
      if (e.target.closest("[data-sfcancel]")) { window.closePop(); return; }
      if (e.target.closest("[data-sfok]")) {
        p.querySelectorAll("[data-sfk]").forEach(function (g) { var on = g.querySelector(".opt.on"); SF[g.getAttribute("data-sfk")] = on ? on.getAttribute("data-v") : ""; });
        window.closePop(); render();
      }
    });
  }

  /* ---------------- 新增递交文件（中心已定，只选文件） ---------------- */
  function newSiteDialog(i) {
    var s = SITES[i], sf = {}, qf = "";
    var pending = {};
    M.centerItems(i).forEach(function (r) { if (r.st === 1) { pending[r.fid] = 1; } });
    function nSel() { return Object.keys(sf).filter(function (k) { return sf[k]; }).length; }
    function body() {
      var list = M.FILES.filter(function (f) { return !qf || (f.name + f.tag).indexOf(qf) > -1; });
      return '<div class="sm-context">' + I("building-2", 16) + '<div><b>' + s.no + " " + esc(s.name) + "</b><small>选择要递交的文件，创建后为「待递交」，其余信息在编辑里补充</small></div></div>" +
        '<div class="sm-pick" style="grid-template-columns:1fr"><div class="col" style="height:320px"><div class="hd"><span>选择文件 <span class="subtle">已选 ' + nSel() + "</span></span>" +
          '<button type="button" class="btn link sm" data-allf>全选</button></div>' +
          '<div class="srch"><div class="input sm">' + I("search", 13) + '<input data-qf placeholder="搜索文件名或类型..." value="' + esc(qf) + '"></div></div>' +
          '<div class="ls">' + (list.length ? list.map(function (f) {
            return '<label><span class="check"><input type="checkbox" data-pf="' + f.id + '"' + (sf[f.id] ? " checked" : "") + '><span class="box">' + I("check", 12) + "</span></span>" +
              I("file-text", 15) + '<span class="nm">' + esc(f.name) + " <small>" + esc(f.tag) + "</small></span>" +
              (pending[f.id] ? '<span class="badge warning sq" style="margin-left:auto">已有待递交</span>' : "") + "</label>";
          }).join("") : '<div class="empty-ls">没有匹配的文件</div>') + "</div></div></div>" +
        '<div class="hint" style="margin-top:10px">新增后为待递交；递交渠道、计划 / 实际递交日期、递交信等在「编辑」里填写。</div>';
    }
    var api = K.dialog({
      title: "新增递交文件", desc: s.no + " " + esc(s.name) + " · 只需选择文件", icon: "file-plus", size: "lg",
      body: body(), okText: "确定", validate: false,
      onOk: function () {
        var fs = Object.keys(sf).filter(function (k) { return sf[k]; }).map(Number);
        if (!fs.length) { window.toast({ type: "danger", title: "请至少选择一个文件" }); return true; }
        M.createForSite({ si: i, files: fs, due: M.addDays(M.TODAY, 14) });
        render();
        window.toast({ type: "success", title: "已新增 " + fs.length + " 个待递交文件", desc: s.no + " " + s.name + " · 渠道和日期可在编辑里补充" });
      }
    });
    function redraw(focus) {
      var bd = api.el.querySelector(".dlg-bd");
      bd.innerHTML = body(); K.R(bd);
      if (focus) { var q = bd.querySelector("[" + focus + "]"); if (q) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); } }
    }
    api.el.addEventListener("change", function (e) {
      if (e.target.hasAttribute("data-pf")) { sf[e.target.getAttribute("data-pf")] = e.target.checked; redraw(); }
    });
    api.el.addEventListener("input", function (e) { if (e.target.hasAttribute("data-qf")) { qf = e.target.value.trim(); redraw("data-qf"); } });
    api.el.addEventListener("click", function (e) {
      if (!e.target.closest("[data-allf]")) { return; }
      var list = M.FILES.filter(function (f) { return !qf || (f.name + f.tag).indexOf(qf) > -1; });
      var all = list.every(function (f) { return sf[f.id]; });
      list.forEach(function (f) { sf[f.id] = !all; });
      redraw();
    });
  }

  /* ---------------- 事件 ---------------- */
  host.addEventListener("click", function (e) {
    if (si == null) { return; }
    var t;
    if (opt.back && e.target.closest(".ph a[href='#']")) { e.preventDefault(); if (opt.onBack) { opt.onBack(); } return; }
    if (e.target.closest(".w-check")) { return; }
    if ((t = e.target.closest("[data-quick]"))) {
      var qk = [{ eth: "", ins: "", pend: "" }, { eth: "", ins: "", pend: "wait" }, { eth: "", ins: "", pend: "over" }, { eth: "no", ins: "", pend: "" }, { eth: "", ins: "no", pend: "" }][+t.getAttribute("data-quick")];
      SF.eth = qk.eth; SF.ins = qk.ins; SF.pend = qk.pend; render(); return;
    }
    if ((t = e.target.closest("[data-sflt]"))) { siteFilterPop(t); return; }
    if ((t = e.target.closest("[data-unsf]"))) { SF[t.getAttribute("data-unsf")] = ""; render(); return; }
    if (e.target.closest("[data-sfclear]")) { SF.eth = SF.ins = SF.pend = ""; render(); return; }
    if (e.target.closest("[data-new-site]")) { newSiteDialog(si); return; }
    if ((t = e.target.closest("[data-edit]"))) { M.edit(M.byId(+t.getAttribute("data-edit")), render); return; }
  });
  host.addEventListener("change", function (e) {
    if (si == null) { return; }
    var t = e.target;
    if (t.hasAttribute("data-pick")) { SF.sel[t.getAttribute("data-pick")] = t.checked; render(); return; }
    if (t.hasAttribute("data-pick-all")) { siteRows(si).forEach(function (r) { SF.sel[r.id] = t.checked; }); render(); }
  });
  host.addEventListener("input", function (e) {
    if (si == null || !e.target.hasAttribute("data-skw")) { return; }
    SF.q = e.target.value.trim();
    render();
    var sk = host.querySelector("[data-skw]");
    if (sk) { sk.focus(); sk.setSelectionRange(SF.q.length, SF.q.length); }
  });

  function show(i) {
    if (i !== si) { si = i; SF = newSF(); }
    render();
  }
  return { show: show, render: render, siteIndex: function () { return si; } };
};
