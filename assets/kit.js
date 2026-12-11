/* ==========================================================================
   CTMS kit.js · page kit shared by every route mockup
   K.list(el, cfg)      list page body: status tabs, toolbar, filters, table, bulk bar, pager
                        cfg.notice = [{tone, icon, text}]  只在有需要提醒的事项时渲染的一行提示（替代统计卡）
   K.dialog(cfg)        modal (form / confirm / info), returns {el, close}
   K.drawer(cfg)        right drawer, returns {el, close}
   K.confirm(cfg)       destructive / important confirm
   K.section(title, body, opt)  card section for detail & form pages
   K.dl(fields, cols)   description list from field configs (uses F.display)
   K.status(map, v)     status badge from a status map {v:[tone,label]}
   K.timeline(items)    approval / audit timeline
   K.busy(btn, ms)      button loading → resolves
   K.money(n, cur)      formatted money
   Requires: shell.js (toast/pop), fields.js (F)
   ========================================================================== */
(function () {
  "use strict";
  var I = function (n, s, c) { return '<i data-i="' + n + '"' + (s ? ' data-s="' + s + '"' : "") + (c ? ' class="' + c + '"' : "") + "></i>"; };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var R = function (el) { if (window.renderIcons) window.renderIcons(el); };
  var SYM = { CNY: "¥", USD: "$", SGD: "S$", JPY: "¥", EUR: "€" };
  function money(n, cur) { if (n === "" || n == null) return "—"; var v = Number(n); return (SYM[cur || "CNY"] || "") + " " + v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function status(map, v) { var s = map[v] || ["", "未知"]; return '<span class="badge ' + s[0] + (s[2] ? " " + s[2] : "") + '">' + (s[0] === "dashed" ? "" : '<span class="d"></span>') + esc(s[1]) + "</span>"; }
  function avatar(name, t) { return '<span class="row" style="gap:6px;white-space:nowrap"><span class="avatar sm ' + (t || "t" + ((String(name).charCodeAt(0) % 5) + 1)) + '">' + esc(String(name)[0] || "?") + "</span>" + esc(name) + "</span>"; }
  function busy(btn, ms) {
    return new Promise(function (res) {
      if (!btn) return setTimeout(res, ms || 700);
      btn.classList.add("loading"); btn.insertAdjacentHTML("beforeend", '<span class="spin-wrap">' + I("loader-circle", 15, "spin") + "</span>"); R(btn);
      setTimeout(function () { btn.classList.remove("loading"); var s = btn.querySelector(".spin-wrap"); if (s) s.remove(); res(); }, ms || 700);
    });
  }

  /* ---------------- overlays ---------------- */
  var stack = [];
  function overlay(kind, cfg) {
    var scrim = document.createElement("div"); scrim.className = "scrim";
    var el = document.createElement(kind === "drawer" ? "aside" : "div");
    el.className = kind === "drawer" ? "drawer" : "dialog" + (cfg.size ? " " + cfg.size : "");
    el.setAttribute("role", cfg.role || "dialog"); el.setAttribute("aria-modal", "true");
    if (kind === "drawer" && cfg.width) el.style.width = "min(" + cfg.width + "px,100vw)";
    var hd = '<div class="dlg-hd">' + (cfg.icon ? '<span class="dlg-icon ' + (cfg.tone || "") + '"' + (cfg.tone ? "" : ' style="background:var(--muted);color:var(--gray-600)"') + ">" + I(cfg.icon, 18) + "</span>" : "") +
      '<div class="grow" style="min-width:0">' + (cfg.eyebrow ? '<div class="row" style="gap:8px;margin-bottom:2px">' + cfg.eyebrow + "</div>" : "") + "<h3>" + esc(cfg.title) + "</h3>" + (cfg.desc ? "<p>" + cfg.desc + "</p>" : "") + "</div>" +
      (cfg.headTools || "") + '<button type="button" class="btn ghost icon sm close" data-x aria-label="关闭">' + I("x", 16) + "</button></div>";
    var ft = cfg.footer === false ? "" : '<div class="dlg-ft">' + (cfg.footLeft ? '<span class="left">' + cfg.footLeft + "</span>" : "") + (cfg.footer || '<button type="button" class="btn" data-x>' + esc(cfg.cancelText || "取消") + '</button><button type="button" class="btn ' + (cfg.danger ? "danger" : "primary") + '" data-ok>' + esc(cfg.okText || "确定") + "</button>") + "</div>";
    el.innerHTML = hd + '<div class="dlg-bd">' + (cfg.body || "") + "</div>" + ft;
    document.body.appendChild(scrim); document.body.appendChild(el); R(el);
    var api = { el: el, close: close };
    function close() { scrim.remove(); el.remove(); stack = stack.filter(function (x) { return x !== api; }); if (window.F) window.F.closeSel(); }
    stack.push(api);
    scrim.addEventListener("click", function () { if (!cfg.sticky) close(); });
    el.addEventListener("click", function (e) {
      if (e.target.closest("[data-x]")) { close(); return; }
      var ok = e.target.closest("[data-ok]");
      if (ok && cfg.onOk) {
        if (cfg.validate !== false && window.F && window.F.validate(el.querySelector(".dlg-bd"))) return;
        busy(ok, cfg.busy || 600).then(function () { var keep = cfg.onOk(api); if (keep !== true) close(); });
      } else if (ok) close();
    });
    var f = el.querySelector(".dlg-bd input:not([readonly]),.dlg-bd textarea"); if (f && !cfg.noFocus) setTimeout(function () { f.focus({ preventScroll: true }); }, 60);
    if (cfg.onOpen) cfg.onOpen(api);
    return api;
  }
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && stack.length && !document.querySelector(".pop")) stack[stack.length - 1].close(); });
  function dialog(cfg) { return overlay("dialog", cfg); }
  function drawer(cfg) { return overlay("drawer", cfg); }
  function confirm(cfg) {
    return overlay("dialog", { size: "sm", role: "alertdialog", icon: cfg.icon || (cfg.danger ? "trash-2" : "circle-alert"), tone: cfg.danger ? "danger" : "warning", title: cfg.title, desc: cfg.desc, body: cfg.body || "", okText: cfg.okText || (cfg.danger ? "删除" : "确定"), danger: cfg.danger, onOk: cfg.onOk || function () { if (cfg.toast) window.toast(cfg.toast); }, validate: !!cfg.body });
  }

  /* ---------------- detail helpers ---------------- */
  function section(title, body, opt) {
    opt = opt || {};
    return '<section class="card' + (opt.flush ? " flush" : "") + '"' + (opt.id ? ' id="' + opt.id + '"' : "") + '><div class="card-hd"><h3>' + esc(title) + "</h3>" + (opt.desc ? '<span class="desc">' + opt.desc + "</span>" : "") + (opt.tools ? '<div class="tools">' + opt.tools + "</div>" : "") + '</div><div class="card-bd">' + body + "</div></section>";
  }
  function dl(fields, cols) { return '<dl class="dl" style="--cols:' + (cols || 3) + '">' + fields.map(function (f) { return window.F.display(f); }).join("") + "</dl>"; }
  function timeline(items) {
    return '<div class="tl">' + items.map(function (x) {
      return '<div class="tl-i"><span class="tl-dot ' + (x.tone || "") + '">' + I(x.icon || "circle-dot", 12) + '</span><div class="tl-body"><div class="t1">' + x.t + "</div>" + (x.d ? '<div class="t2">' + x.d + "</div>" : "") + (x.q ? '<div class="quote">' + x.q + "</div>" : "") + "</div></div>";
    }).join("") + "</div>";
  }

  /* ---------------- list page ---------------- */
  function list(host, cfg) {
    var st = { tab: cfg.tabs ? cfg.tabs[0].key : null, kw: "", sel: {}, filters: {}, dfrom: "", dto: "", page: 1 };
    function nFlt() { var n = 0; Object.keys(st.filters).forEach(function (k) { n += (st.filters[k] || []).length; }); if (st.dfrom || st.dto) n++; return n; }
    var rows = cfg.rows.slice();
    var key = cfg.key || "id";
    host.innerHTML =
      (cfg.stats ? '<div class="grid" style="grid-template-columns:repeat(' + cfg.stats.length + ',minmax(0,1fr))">' + cfg.stats.map(function (s) {
        return '<div class="card kpi"><span class="k-lbl">' + (s.tone ? '<span class="status ' + s.tone + '"></span>' : s.icon ? I(s.icon, 14) : "") + esc(s.label) + '</span><span class="k-val">' + s.value + (s.unit ? "<small>" + esc(s.unit) + "</small>" : "") + "</span>" + (s.foot ? '<span class="k-foot">' + s.foot + "</span>" : "") + (s.bar != null ? '<div class="progress sm"><i style="width:' + s.bar + "%" + (s.barColor ? ";background:" + s.barColor : "") + '"></i></div>' : "") + "</div>";
      }).join("") + "</div>" : "") +
      (cfg.notice && cfg.notice.filter(Boolean).length ? '<div class="list-notice">' + cfg.notice.filter(Boolean).map(function (n) { return '<span class="ln-i ' + (n.tone || "") + '">' + I(n.icon || "circle-alert", 14) + n.text + "</span>"; }).join("") + "</div>" : "") +
      (cfg.above || "") +
      '<div class="list-top">' +
        (cfg.search !== false ? '<div class="input search"><i data-i="search" data-s="15"></i><input data-kw placeholder="' + esc(cfg.searchPh || "搜索") + '"></div>' : "") +
        ((cfg.filters && cfg.filters.length) || cfg.dateFilter ? '<button type="button" class="btn filter-btn" data-flt>' + I("list-filter", 15) + "筛选" + (nFlt() ? '<span class="n">' + nFlt() + "</span>" : "") + "</button>" : "") +
        '<span class="sp"></span>' + (cfg.tools || "") +
        (cfg.colsBtn !== false ? '<button type="button" class="btn ghost icon" title="列设置" aria-label="列设置">' + I("columns-3", 16) + "</button>" : "") +
        '<button type="button" class="btn ghost icon" title="刷新" aria-label="刷新" data-refresh>' + I("refresh-cw", 16) + "</button>" +
      "</div>" +
      '<div data-fchips class="active-filters"></div>' +
      '<div class="card flush" data-list>' +
      (cfg.tabs ? '<div style="padding:0 var(--card-pad)"><div class="tabs" role="tablist" style="border-bottom:0" data-tabs>' + cfg.tabs.map(function (t, i) { return '<button type="button" role="tab" class="' + (i === 0 ? "on" : "") + '" data-tab="' + t.key + '">' + esc(t.label) + (t.count != null ? ' <span class="tag-count">' + t.count + "</span>" : "") + "</button>"; }).join("") + "</div></div>" : "") +
      '<div data-bulk></div>' +
      '<div class="tbl-wrap"><table class="tbl" aria-label="' + esc(cfg.title || "列表") + '"><thead><tr>' +
        (cfg.select ? '<th class="w-check"><label class="check"><input type="checkbox" data-all><span class="box">' + I("check", 12) + "</span></label></th>" : "") +
        cfg.cols.map(function (c) { return '<th class="' + (c.align === "r" ? "r" : c.align === "c" ? "c" : "") + '"' + (c.w ? ' style="' + (typeof c.w === "number" ? "min-width:" + c.w + "px" : c.w) + '"' : "") + ">" + (c.sort ? '<span class="sort">' + esc(c.label) + I("arrow-down-up", 12) + "</span>" : esc(c.label)) + "</th>"; }).join("") +
        (cfg.actions ? '<th class="r sticky-r" style="width:1%">操作</th>' : "") +
      "</tr></thead><tbody data-rows></tbody></table></div>" +
      '<div class="pager"><span data-total></span><span class="sp"></span><button type="button" class="pg" aria-label="上一页">' + I("chevron-left", 14) + '</button><button type="button" class="pg on">1</button><button type="button" class="pg">2</button><button type="button" class="pg">3</button><button type="button" class="pg" aria-label="下一页">' + I("chevron-right", 14) + '</button><div class="select sm" style="width:96px" data-select data-opts="' + esc(JSON.stringify([{ label: "10 条/页", value: 10 }, { label: "20 条/页", value: 20 }, { label: "50 条/页", value: 50 }])) + '"><span class="val num">10 条/页</span>' + I("chevron-down", 14, "chev") + "</div></div>" +
      "</div>";
    var tb = host.querySelector("[data-rows]");
    function visible() {
      return rows.filter(function (r) {
        if (cfg.tabs && st.tab) { var t = cfg.tabs.filter(function (x) { return x.key === st.tab; })[0]; if (t && t.match && !t.match(r)) return false; }
        if (st.kw) { var hay = (cfg.searchKeys || Object.keys(r)).map(function (k) { return r[k]; }).join(" "); if (hay.indexOf(st.kw) < 0) return false; }
        for (var k in st.filters) { var fa = st.filters[k]; if (fa && fa.length && fa.map(String).indexOf(String(r[k])) < 0) return false; }
        if (cfg.dateKey && (st.dfrom || st.dto)) { var dv = String(r[cfg.dateKey] || "").slice(0, 10); if ((st.dfrom && dv < st.dfrom) || (st.dto && dv > st.dto)) return false; }
        return true;
      });
    }
    function render() {
      var vs = visible();
      tb.innerHTML = vs.length ? vs.map(function (r) {
        var id = r[key], on = !!st.sel[id];
        return '<tr class="' + (cfg.onRow ? "clickable" : "") + (on ? " sel" : "") + (r.__new ? " row-new" : "") + '" data-id="' + esc(id) + '">' +
          (cfg.select ? '<td class="w-check"><label class="check" data-stop><input type="checkbox" data-chk' + (on ? " checked" : "") + '><span class="box">' + I("check", 12) + "</span></label></td>" : "") +
          cfg.cols.map(function (c) { var v = c.render ? c.render(r) : esc(r[c.key] == null || r[c.key] === "" ? "—" : r[c.key]); return '<td class="' + (c.align === "r" ? "r num" : c.align === "c" ? "c" : "") + (c.num ? " num" : "") + (c.muted ? " subtle" : "") + (c.wrap ? " wrap" : "") + '">' + v + "</td>"; }).join("") +
          (cfg.actions ? '<td class="r sticky-r"><div class="acts">' + rowActs(r) + "</div></td>" : "") + "</tr>";
      }).join("") : '<tr><td colspan="' + (cfg.cols.length + (cfg.select ? 1 : 0) + (cfg.actions ? 1 : 0)) + '" style="height:auto;white-space:normal"><div class="empty"><span class="e-art">' + I(cfg.emptyIcon || "inbox", 24) + "</span><h4>" + esc(cfg.emptyTitle || "暂无数据") + "</h4><p>" + esc(cfg.emptyDesc || "调整筛选条件或新建一条记录。") + "</p></div></td></tr>";
      R(tb);
      host.querySelector("[data-total]").innerHTML = "共 <b class=\"num\">" + (cfg.total || vs.length) + "</b> 条" + (cfg.totalExtra ? " · " + cfg.totalExtra(vs) : "");
      var fb = host.querySelector("[data-flt]");
      if (fb) { fb.innerHTML = I("list-filter", 15) + "筛选" + (nFlt() ? '<span class="n">' + nFlt() + "</span>" : ""); fb.classList.toggle("soft", !!nFlt()); R(fb); }
      var fc = host.querySelector("[data-fchips]");
      if (fc) {
        var chips = [];
        (cfg.filters || []).forEach(function (f) {
          var opts = (f.options || []).map(function (o) { return typeof o === "string" ? { label: o, value: o } : o; });
          (st.filters[f.name] || []).forEach(function (v) { var o = opts.filter(function (x) { return String(x.value) === String(v); })[0]; chips.push('<span class="fchip">' + esc(f.label) + " <b>" + esc(o ? o.label : v) + '</b><span class="x" data-unf="' + f.name + '" data-unv="' + esc(v) + '">' + I("x", 12) + "</span></span>"); });
        });
        if (st.dfrom || st.dto) chips.push('<span class="fchip">' + esc(cfg.dateFilter || "日期") + " <b>" + esc(st.dfrom || "…") + " → " + esc(st.dto || "…") + '</b><span class="x" data-unf="date">' + I("x", 12) + "</span></span>");
        fc.innerHTML = chips.join(""); fc.hidden = !chips.length; if (fc.hidden) fc.innerHTML = "";
      }
      bulk();
    }
    function filterPop(anchor) {
      var draft = {}; Object.keys(st.filters).forEach(function (k) { draft[k] = (st.filters[k] || []).slice(); });
      var html = '<div class="flt-pop">' + ((cfg.filters || []).map(function (f) {
        var opts = (f.options || []).map(function (o) { return typeof o === "string" ? { label: o, value: o } : o; });
        return '<div class="flt-g"><div class="ttl">' + esc(f.label) + '</div><div class="opt-group" data-fk="' + f.name + '">' + opts.map(function (o) { var v = String(o.value); return '<button type="button" class="opt' + ((draft[f.name] || []).indexOf(v) > -1 ? " on" : "") + '" data-v="' + esc(v) + '">' + esc(o.label) + "</button>"; }).join("") + "</div></div>";
      }).join("")) + (cfg.dateFilter ? '<div class="flt-g"><div class="ttl">' + esc(cfg.dateFilter) + '</div><div class="row" style="gap:8px"><div class="input picker" style="flex:1" data-picker="date">' + I("calendar", 15) + '<input class="num" data-fd placeholder="开始日期" value="' + esc(st.dfrom) + '" readonly></div><div class="input picker" style="flex:1" data-picker="date">' + I("calendar", 15) + '<input class="num" data-ft placeholder="结束日期" value="' + esc(st.dto) + '" readonly></div></div></div>' : "") +
        '<div class="ft"><button type="button" class="btn ghost sm" data-freset>' + I("x", 13) + '重置筛选</button><span style="flex:1"></span><button type="button" class="btn sm" data-fcancel>取消</button><button type="button" class="btn primary sm" data-fok>确定</button></div></div>';
      var p = window.pop(anchor, html, { width: 360, align: "right" });
      if (!p) return;
      p.addEventListener("click", function (e) {
        if (e.target.closest("[data-freset]")) { st.filters = {}; st.dfrom = st.dto = ""; window.closePop(); render(); return; }
        if (e.target.closest("[data-fcancel]")) { window.closePop(); return; }
        if (e.target.closest("[data-fok]")) {
          var nf = {};
          p.querySelectorAll("[data-fk]").forEach(function (g) { var on = [].map.call(g.querySelectorAll(".opt.on"), function (b) { return b.getAttribute("data-v"); }); if (on.length) nf[g.getAttribute("data-fk")] = on; });
          st.filters = nf;
          var a = p.querySelector("[data-fd]"), b2 = p.querySelector("[data-ft]");
          st.dfrom = a ? a.value : ""; st.dto = b2 ? b2.value : "";
          window.closePop(); render(); return;
        }
      });
    }
    function rowActs(r) {
      var acts = cfg.actions(r).filter(function (a) { return !a.hidden; });
      var inline = acts.filter(function (a) { return a.inline; }), more = acts.filter(function (a) { return !a.inline; });
      return inline.map(function (a) { return a.label && !a.iconOnly ? '<button type="button" class="btn ' + (a.tone || "soft") + ' sm" data-act="' + a.key + '">' + (a.icon ? I(a.icon, 13) : "") + esc(a.label) + "</button>" : '<button type="button" class="btn ghost icon sm" data-act="' + a.key + '" title="' + esc(a.label) + '" aria-label="' + esc(a.label) + '">' + I(a.icon, 14) + "</button>"; }).join("") +
        (more.length ? '<button type="button" class="btn ghost icon sm" data-more aria-label="更多操作" aria-haspopup="true">' + I("ellipsis", 14) + "</button>" : "");
    }
    function bulk() {
      if (!cfg.select) return;
      var ids = Object.keys(st.sel).filter(function (k) { return st.sel[k]; });
      var slot = host.querySelector("[data-bulk]");
      var all = host.querySelector("[data-all]"), vs = visible(), n = vs.filter(function (r) { return st.sel[r[key]]; }).length;
      all.checked = n > 0 && n === vs.length; all.nextElementSibling.classList.toggle("ind", n > 0 && n < vs.length);
      if (!ids.length) { slot.innerHTML = ""; return; }
      if (!slot.firstChild) {
        slot.innerHTML = '<div class="bulkbar"><span>已选 <b class="num" data-n></b> 项<span data-bx></span></span>' + (cfg.bulk || []).map(function (b) { return '<button type="button" class="btn sm" data-bulk-act="' + b.key + '">' + (b.icon ? I(b.icon, 13) : "") + esc(b.label) + "</button>"; }).join("") + '<span class="sp"></span><button type="button" class="btn sm" style="--b-bd:transparent;--b-bg:transparent" data-clear>取消选择</button></div>';
        R(slot);
      }
      slot.querySelector("[data-n]").textContent = ids.length;
      if (cfg.bulkExtra) slot.querySelector("[data-bx]").innerHTML = " · " + cfg.bulkExtra(rows.filter(function (r) { return st.sel[r[key]]; }));
    }
    render();
    host.addEventListener("click", function (e) {
      var t;
      if ((t = e.target.closest("[data-tab]"))) { host.querySelectorAll("[data-tabs] button").forEach(function (b) { b.classList.toggle("on", b === t); }); st.tab = t.getAttribute("data-tab"); render(); return; }
      if ((t = e.target.closest("[data-chk]"))) { var tr = t.closest("tr"); st.sel[tr.getAttribute("data-id")] = t.checked; tr.classList.toggle("sel", t.checked); bulk(); return; }
      if (e.target.closest("[data-stop]")) return;
      if (e.target.closest("[data-clear]")) { st.sel = {}; render(); return; }
      if ((t = e.target.closest("[data-bulk-act]"))) { var b = cfg.bulk.filter(function (x) { return x.key === t.getAttribute("data-bulk-act"); })[0]; b.run(rows.filter(function (r) { return st.sel[r[key]]; }), api); return; }
      if (e.target.closest("[data-refresh]")) { tb.style.opacity = .5; setTimeout(function () { tb.style.opacity = ""; }, 400); return; }
      if ((t = e.target.closest("[data-flt]"))) { filterPop(t); return; }
      if ((t = e.target.closest("[data-unf]"))) { var uf = t.getAttribute("data-unf"); if (uf === "date") { st.dfrom = st.dto = ""; } else { st.filters[uf] = (st.filters[uf] || []).filter(function (v) { return String(v) !== t.getAttribute("data-unv"); }); } render(); return; }
      var row = e.target.closest("tr[data-id]"); if (!row) return;
      var r = rows.filter(function (x) { return String(x[key]) === row.getAttribute("data-id"); })[0];
      if ((t = e.target.closest("[data-act]"))) { e.stopPropagation(); var a = cfg.actions(r).filter(function (x) { return x.key === t.getAttribute("data-act"); })[0]; if (a && a.run) a.run(r, api); return; }
      if ((t = e.target.closest("[data-more]"))) {
        e.stopPropagation();
        var more = cfg.actions(r).filter(function (a) { return !a.hidden && !a.inline; });
        var p = window.pop(t, more.map(function (a) { return (a.sep ? '<div class="menu-sep"></div>' : "") + '<button type="button" class="menu-i' + (a.danger ? " danger" : "") + '" data-m="' + a.key + '"' + (a.disabled ? " disabled style=\"opacity:.45;pointer-events:none\"" : "") + ">" + I(a.icon || "circle-dot", 15) + esc(a.label) + (a.hint ? '<span class="subtle" style="margin-left:auto;font-size:11px">' + esc(a.hint) + "</span>" : "") + "</button>"; }).join(""), { width: 200, align: "right" });
        if (p) p.addEventListener("click", function (ev) { var m = ev.target.closest("[data-m]"); if (!m) return; window.closePop(); var a2 = more.filter(function (x) { return x.key === m.getAttribute("data-m"); })[0]; if (a2 && a2.run) a2.run(r, api); });
        return;
      }
      if (cfg.onRow) cfg.onRow(r, api);
    });
    host.addEventListener("change", function (e) {
      var t = e.target;
      if (t.matches && t.matches("[data-all]")) { visible().forEach(function (r) { st.sel[r[key]] = t.checked; }); render(); return; }

    });
    var kw = host.querySelector("[data-kw]"); if (kw) kw.addEventListener("input", function () { st.kw = kw.value.trim(); render(); });
    var api = {
      rows: rows, render: render,
      add: function (r) { r.__new = true; rows.unshift(r); render(); setTimeout(function () { delete r.__new; }, 2200); },
      update: function (id, patch) { rows.forEach(function (r) { if (String(r[key]) === String(id)) { for (var k in patch) r[k] = patch[k]; r.__new = true; setTimeout(function () { delete r.__new; }, 2200); } }); render(); },
      remove: function (id) { var tr = tb.querySelector('tr[data-id="' + id + '"]'); if (tr) tr.style.cssText = "opacity:0;transition:opacity .25s"; setTimeout(function () { rows.splice(0, rows.length, ...rows.filter(function (r) { return String(r[key]) !== String(id); })); delete st.sel[id]; render(); }, 250); },
      sel: function () { return Object.keys(st.sel).filter(function (k) { return st.sel[k]; }); },
      clearSel: function () { st.sel = {}; render(); }
    };
    return api;
  }

  /* ---------------- page header ---------------- */
  function header(cfg) {
    return '<div class="ph' + (cfg.bordered ? " bordered" : "") + '"><div class="ph-main">' + (cfg.back ? '<a class="btn ghost sm" href="' + cfg.back + '" style="align-self:flex-start;margin-left:-8px">' + I("arrow-left", 14) + esc(cfg.backText || "返回") + "</a>" : "") + '<h1 class="ph-title">' + esc(cfg.title) + (cfg.badge || "") + "</h1>" + (cfg.desc ? '<p class="ph-desc">' + cfg.desc + "</p>" : "") + "</div>" + (cfg.actions ? '<div class="ph-actions">' + cfg.actions + "</div>" : "") + "</div>";
  }

  window.K = { list: list, dialog: dialog, drawer: drawer, confirm: confirm, section: section, dl: dl, timeline: timeline, status: status, money: money, avatar: avatar, busy: busy, header: header, I: I, esc: esc, R: R };
})();
