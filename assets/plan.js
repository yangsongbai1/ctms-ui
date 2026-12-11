/* ==========================================================================
   CTMS plan.js · 里程碑树表 + 入组计划网格（立项配置 / 中心概览 / 项目概览 / 里程碑模版配置 共用）
   --------------------------------------------------------------------------
   对应代码：
     app/(g)/project/_components/AddMilestone.tsx / SelectMilestoneTemplate.tsx / SelectMilestone.tsx
     setup_config 项目里程碑、中心里程碑、项目入组计划；project_trace / center_trace_view 的里程碑与入组进度
     configuration/milestone/[type]/detail（模版详情：只有名称、阶段、权重、时长、备注）
   PLAN.ms(host, cfg)      里程碑卡片（树表 + 选择模版 + 新增 / 编辑 / 删除 + 拖拽排序）
   PLAN.enroll(host, cfg)  入组计划（计划入组周期 / 入组周期 / 计划入组数 → 按年分表的周期网格）
   PLAN.doneWeight(rows)   已完成权重（父节点已完成计自身权重，否则累加已完成子孙权重）
   Requires: kit.js (K), fields.js (F), shell.js (toast)
   ========================================================================== */
(function () {
  "use strict";
  var K = window.K, F = window.F, I = K.I, esc = K.esc;
  var STAGE = { 0: "准备", 1: "启动", 2: "执行", 3: "收尾" };
  var MST = { 0: ["", "未开始"], 1: ["info", "进行中"], 2: ["success", "已完成"] };

  var css = [
    ".pl-tree td.nm{white-space:nowrap}",
    ".pl-tree .tw{display:inline-flex;align-items:center;gap:4px}",
    ".pl-tree .tg{width:20px;height:20px;display:inline-grid;place-items:center;border:0;background:transparent;border-radius:4px;color:var(--gray-500);cursor:pointer;padding:0}",
    ".pl-tree .tg:hover{background:var(--muted)}",
    ".pl-tree .tg.leaf{visibility:hidden}",
    ".pl-tree .grip{color:var(--gray-300);cursor:grab;display:inline-grid;place-items:center;width:16px}",
    ".pl-tree tr:hover .grip{color:var(--gray-500)}",
    ".pl-tree tr.drag-over td{box-shadow:inset 0 2px 0 var(--primary)}",
    ".pl-tree tr.dragging{opacity:.4}",
    ".pl-tree tr.lv0 .nmt{font-weight:600}",
    ".pl-tree .two{display:flex;flex-direction:column;gap:2px;font-size:12px;line-height:1.45;white-space:nowrap}",
    ".pl-tree .two .k{color:var(--subtle-foreground)}",
    ".pl-tree .dev-l{color:var(--danger-text);font-size:12px}.pl-tree .dev-e{color:var(--success-text);font-size:12px}",
    ".pl-tree .inh{margin-left:6px}",
    ".bk-dp{display:flex;flex-direction:column;gap:3px}",
    ".bk-dp .bk{display:flex;align-items:center;gap:4px}",
    ".bk-dp .k{color:var(--subtle-foreground);font-size:11px;white-space:nowrap}",
    ".bk-dp input{flex:1;min-width:0;width:100%;height:24px;border:1px solid var(--border);border-radius:4px;background:var(--card);font:500 11px var(--font-num);padding:0 4px;color:var(--foreground)}",
    ".bk-dp input:focus{outline:none;border-color:var(--primary);box-shadow:0 0 0 3px var(--primary-ring)}",

    ".bk-dp .bk.chg input{border-color:var(--teal-300);background:var(--primary-soft)}",
    ".pl-batch{display:flex;align-items:flex-start;gap:8px;margin:0 var(--card-pad) 10px;padding:8px 10px;border-radius:var(--radius);border:1px solid var(--ai-bd);background:var(--ai-bg);color:var(--ai-text);font-size:12px;line-height:1.6}",
    ".pl-batch .ic{flex-shrink:0;margin-top:2px}",
    ".pb-cnt{margin-right:2px;font-size:12px;color:var(--muted-foreground)}",
    ".pb-cnt b{font-family:var(--font-num);color:var(--primary-text)}",
    ".pl-tree.batch td{padding:3px 5px}",
    ".pl-tree.batch td .input{height:26px;width:64px;border-color:var(--border);background:var(--card)}",
    ".pl-tree.batch td .input input{width:100%;min-width:0;padding:0 6px}",
    ".pl-tree.batch td.nm .input{width:132px}",
    ".pl-tree.batch td.nm .tw{padding-left:0!important}",
    ".pl-tree.batch td.nm .tw .tg{margin-left:0}",
    ".pl-tree.batch td .input.chg{border-color:var(--teal-300);background:var(--primary-soft)}",
    ".pl-tree.batch{table-layout:auto;width:auto;min-width:100%}",
    ".pl-tree.batch .bk-dp .picker{height:26px;width:100%;min-width:0;border:1px solid var(--border);border-radius:5px;background:var(--card);padding:0 6px;gap:4px}",
    ".pl-tree.batch .bk-dp .picker input{flex:1;min-width:0;width:100%;height:24px;border:0;background:transparent;padding:0;font-size:11px}",
    ".pl-tree.batch .bk-dp .picker.chg{border-color:var(--teal-300);background:var(--primary-soft)}",
    ".pl-tree tr.bchg-row td{background:color-mix(in srgb,var(--primary-soft) 30%,transparent)}",
    ".pl-bsel{height:26px;width:56px;padding:0 2px;border:1px solid var(--border);border-radius:5px;background:var(--card);color:var(--foreground);font:inherit;font-size:var(--text-sm)}",
    ".pl-bsel.chg{border-color:var(--teal-300);background:var(--primary-soft)}",
    ".pl-w{display:inline-flex;align-items:center;gap:6px}.pl-w i{display:block;width:36px;height:4px;border-radius:2px;background:var(--gray-150);overflow:hidden}.pl-w i b{display:block;height:100%;background:var(--teal-500)}",
    ".pl-sumw{display:flex;align-items:center;gap:8px;padding:8px var(--card-pad);border-top:1px solid var(--divider);font-size:12px;color:var(--muted-foreground)}",
    ".pl-sumw.bad{color:var(--warning-text)}",
    ".pl-sub{display:flex;align-items:center;gap:12px;padding:0 var(--card-pad)}",
    ".pl-prev{margin-top:12px;border:1px solid var(--border);border-radius:var(--radius);max-height:280px;overflow:auto}",
    ".en-form{display:flex;align-items:flex-end;gap:16px;flex-wrap:wrap}",
    ".en-form .field{margin:0}",
    ".en-stats{display:flex;align-items:center;gap:20px;padding:12px 0;font-size:13px;color:var(--muted-foreground)}",
    ".en-stats b{font:600 16px var(--font-num);color:var(--foreground);margin-left:4px}",
    ".en-stats b.neg{color:var(--danger-text)}",
    ".en-stats .sp{flex:1}",
    ".en-year{border:1px solid var(--border);border-radius:var(--radius);overflow:auto}",
    ".en-year+.en-year{margin-top:12px}",
    ".en-year table{border-collapse:separate;border-spacing:0;font-size:12px;min-width:100%}",
    ".en-year th,.en-year td{height:34px;padding:0 6px;border-right:1px solid var(--divider);border-bottom:1px solid var(--divider);text-align:center;white-space:nowrap;min-width:58px}",
    ".en-year th{background:var(--table-head);font-weight:500;color:var(--gray-700)}",
    ".en-year .stk{position:sticky;left:0;z-index:1;background:var(--sub-surface);text-align:left;min-width:148px;font-weight:500;color:var(--gray-800)}",
    ".en-year th.stk{background:var(--table-head);font-weight:600}",
    ".en-year tr:last-child td{border-bottom:0}",
    ".en-year td.out{color:var(--gray-300)}",
    ".en-year td.num{font-family:var(--font-num)}",
    ".en-year input{width:52px;height:24px;border:1px solid var(--border);border-radius:5px;text-align:center;font:500 12px var(--font-num);background:var(--card);color:var(--foreground)}",
    ".en-year input:focus{outline:none;border-color:var(--primary);box-shadow:0 0 0 3px var(--primary-ring)}",
    ".en-year input.has{background:var(--primary-soft);border-color:var(--teal-200)}",
    ".en-year td.ctr{font-weight:500;text-align:left;background:var(--card);position:sticky;left:0;z-index:1}",
    ".en-year tr.sum td{background:var(--sub-surface)}",
    ".en-flash{animation:enFlash .6s var(--ease-out)}",
    "@keyframes enFlash{0%{background:var(--teal-100)}100%{background:var(--primary-soft)}}"
  ].join("\n");
  var stEl = document.createElement("style"); stEl.textContent = css; document.head.appendChild(stEl);

  /* ---------------- 树工具 ---------------- */
  function kids(rows, pid) { return rows.filter(function (r) { return (r.pid || 0) === pid; }).sort(function (a, b) { return (a.ord || 0) - (b.ord || 0); }); }
  function flat(rows, pid, lv, out, closed) {
    kids(rows, pid).forEach(function (r) { out.push({ r: r, lv: lv, has: kids(rows, r.id).length > 0 }); if (!closed[r.id]) flat(rows, r.id, lv + 1, out, closed); });
    return out;
  }
  function desc(rows, id) { var o = []; kids(rows, id).forEach(function (c) { o.push(c.id); o = o.concat(desc(rows, c.id)); }); return o; }
  function doneWeight(rows) {
    var tot = 0, any = false;
    function walk(r) { if (r.st === 2) { tot += +r.w || 0; any = true; return; } kids(rows, r.id).forEach(walk); }
    kids(rows, 0).forEach(walk);
    return any ? tot.toFixed(2) : "--";
  }
  function two(a, b, ka, kb) { return a || b ? '<div class="two"><span><span class="k">' + ka + "：</span>" + (a || "—") + '</span><span><span class="k">' + kb + "：</span>" + (b || "—") + "</span></div>" : '<span class="subtle">-</span>'; }

  /* ---------------- 里程碑卡片 ---------------- */
  function ms(host, cfg) {
    var mode = cfg.mode || "setup", rows = cfg.rows, closed = {}, edit = cfg.editable !== false, P = cfg.prefix || "ms";
    var batch = false, draft = {};   /* 批量编辑：draft[行 id] = { 字段: 新值 }；colW 记住切换前的列宽 */
    var track = mode === "track" || mode === "center";
    function cols() {
      var c = [["里程碑名称", "nm"], ["所属阶段"]];
      if (mode === "template") c.push(["权重"], ["预期时长（天）", "r"], ["备注"]);
      else if (mode === "setup") c.push(["预期时长（天）", "r"], ["计划时期"], ["调整计划时期"], ["权重"], ["备注"]);
      else { c.push(["状态"], ["权重"], ["预期时长（天）", "r"], [mode === "center" ? "计划时期" : "首次计划时期"], ["调整计划时期"], ["实际完成日期"]); if (mode === "center") c.push(["实际时长（天）", "r"]); c.push(["备注"]); }
      return c;
    }
    function wcell(r) { var w = +r.w || 0; return '<span class="pl-w num"><i><b style="width:' + Math.min(100, w * 100) + '%"></b></i>' + w.toFixed(2) + "</span>"; }
    function stcell(r) {
      var s = K.status(MST, r.st || 0);
      if (r.dev) s += r.dev > 0 ? ' <span class="dev-l">（延期' + r.dev + "天）</span>" : ' <span class="dev-e">（提前' + -r.dev + "天）</span>";
      return s;
    }
    /* ---------- 批量编辑（对应代码 isBatchEditing / editingData：行内直接改名称、阶段、时长、权重、备注）---------- */
    function bget(r, k) { var d = draft[r.id]; return d && d[k] !== undefined ? d[k] : r[k]; }
    function bchg(r, k) { return !!(draft[r.id] && draft[r.id][k] !== undefined); }
    function bn() { return Object.keys(draft).length; }
    function bset(r, k, v) {
      var cur = r[k];
      if (k === "stage" || k === "days" || k === "w") {
        if (v === "") { if (draft[r.id]) { delete draft[r.id][k]; if (!Object.keys(draft[r.id]).length) delete draft[r.id]; } return; }
        v = +v;
      } else if (String(v) === String(cur == null ? "" : cur)) {
        if (draft[r.id]) { delete draft[r.id][k]; if (!Object.keys(draft[r.id]).length) delete draft[r.id]; }
        return;
      }
      (draft[r.id] = draft[r.id] || {})[k] = v;
    }
    function binp(r, k, type, extra) {
      var v = bget(r, k);
      return '<div class="input sm cell bk' + (bchg(r, k) ? " chg" : "") + '"><input data-bk="' + k + '" data-bid="' + r.id + '"' + (type === "number" ? ' class="num" inputmode="decimal"' : "") + ' title="' + esc(v == null ? "" : v) + '" value="' + esc(v == null ? "" : v) + '"' + (extra || "") + "></div>";
    }
    function bsel(r, k) {
      var v = String(bget(r, k));
      return '<select class="pl-bsel' + (bchg(r, k) ? " chg" : "") + '" data-bk="' + k + '" data-bid="' + r.id + '">' + [0, 1, 2, 3].map(function (i) { return '<option value="' + i + '"' + (String(i) === v ? " selected" : "") + ">" + STAGE[i] + "</option>"; }).join("") + "</select>";
    }
    /* B：日期仍占一列，批量时同一格上下两行「起 / 止」直接输入 */
    function dpair(r, k1, k2, l1, l2, locked) {
      if (!batch || locked) return two(r[k1], r[k2], l1, l2);
      function one(k, lb, short) {
        var v = bget(r, k) || "";
        return '<div class="bk' + (bchg(r, k) ? " chg" : "") + '"><span class="k" title="' + lb + '">' + short + '</span>' +
          '<div class="input sm cell picker" data-picker="date" data-bk="' + k + '" data-bid="' + r.id + '" title="' + lb + '：点击选择日期">' + I("calendar", 12) +
          '<input class="num" readonly value="' + esc(v) + '"></div></div>';
      }
      return '<div class="bk-dp">' + one(k1, l1, "起") + one(k2, l2, "止") + "</div>";
    }
    function bnum(r, k, align) { return "<td" + (align ? ' class="r"' : "") + ">" + binp(r, k, "number", ' step="0.01"') + "</td>"; }
    function btxt(r, k) { return "<td>" + binp(r, k, "text", ' style="width:100%"') + "</td>"; }
    function rowHtml(x) {
      var r = x.r, c = [], ih = !!r.inh, ed = batch && !ih;
      c.push('<td class="nm"><span class="tw" style="padding-left:' + x.lv * 20 + 'px">' + (edit && !batch && cfg.drag !== false ? '<span class="grip" draggable="true" data-grip title="拖拽调整顺序">' + I("grip-vertical", 14) + "</span>" : "") +
        '<button type="button" class="tg' + (x.has ? "" : " leaf") + '" data-tg aria-label="展开或收起">' + I(closed[r.id] ? "chevron-right" : "chevron-down", 14) + '</button>' +
        (ed ? binp(r, "name", "text", ' style="width:100%"') : '<span class="nmt">' + esc(r.name) + "</span>") +
        (r.inh ? '<span class="badge sq inh" title="继承自项目里程碑：删除不可用，基础字段锁定">项目</span>' : "") + "</span></td>");
      c.push(ed ? "<td>" + bsel(r, "stage") + "</td>" : "<td>" + STAGE[r.stage] + "</td>");
      if (mode === "template") c.push(ed ? "<td>" + binp(r, "w", "number", ' step="0.01"') + "</td>" + bnum(r, "days", true) + btxt(r, "remark") : "<td>" + wcell(r) + '</td><td class="r num">' + (r.days || "—") + '</td><td class="subtle">' + esc(r.remark || "—") + "</td>");
      else if (mode === "setup") c.push((ed ? bnum(r, "days", true) : '<td class="r num">' + (r.days || "—") + "</td>") + "<td>" + two(r.ps, r.pe, "计划开始", "计划结束") + "</td><td>" + two(r.as, r.ae, "计划开始", "计划结束") + "</td>" + (ed ? "<td>" + binp(r, "w", "number", ' step="0.01"') + btxt(r, "remark") : "<td>" + wcell(r) + '</td><td class="subtle">' + esc(r.remark || "—") + "</td>"));
      else {
        /* 跟踪模式：状态紧跟阶段，避免宽表中被挤到横向滚动区 */
        c.push('<td style="white-space:nowrap">' + stcell(r) + "</td>" + (ed ? "<td>" + binp(r, "w", "number", ' step="0.01"') + "</td>" + bnum(r, "days", true) : "<td>" + wcell(r) + '</td><td class="r num">' + (r.days || "—") + "</td>") + "<td>" + dpair(r, "ps", "pe", "计划开始", "计划结束", ih) + "</td><td>" + dpair(r, "as", "ae", "计划开始", "计划结束") + "</td><td>" + dpair(r, "rs", "re", "实际开始", "实际结束") + "</td>");
        if (mode === "center") c.push('<td class="r num">' + (r.rdays || "—") + "</td>");
        c.push(batch ? btxt(r, "remark") : '<td class="subtle">' + esc(r.remark || "—") + "</td>");
      }
      return '<tr class="lv' + Math.min(x.lv, 1) + (draft[r.id] ? " bchg-row" : "") + '" data-id="' + r.id + '">' + c.join("") + (edit && !batch ? '<td class="r sticky-r"><div class="acts"><button type="button" class="btn ghost icon sm" data-ed title="编辑" aria-label="编辑">' + I("pencil", 14) + '</button><button type="button" class="btn ghost icon sm" data-del title="' + (r.inh ? "继承自项目的里程碑不可删除" : "删除") + '" aria-label="删除"' + (r.inh ? " disabled" : "") + ">" + I("trash-2", 14) + "</button></div></td>" : "") + "</tr>";
    }
    function sumLine() {
      var top = kids(rows, 0), s = 0; top.forEach(function (r) { s += batch ? (+bget(r, "w") || 0) : (+r.w || 0); });
      var ok = Math.abs(s - 1) < 0.001;
      return '<div class="pl-sumw' + (ok ? "" : " bad") + '">' + I(ok ? "circle-check" : "triangle-alert", 13) + "一级里程碑权重合计 <b class=\"num\">" + s.toFixed(2) + "</b>" + (ok ? "" : "，建议合计为 1.00") + (track ? '<span style="margin-left:auto">已完成权重 <b class="num">' + doneWeight(rows) + "</b></span>" : "") + "</div>";
    }
    /* 批量模式：按内容留出舒适列宽，表格超宽时由 .tbl-wrap 横向滚动 */
    var BW = { "里程碑名称": 210, "所属阶段": 96, "状态": 116, "权重": 92, "预期时长（天）": 96, "首次计划时期": 128, "计划时期": 128, "调整计划时期": 128, "实际完成日期": 128, "实际时长（天）": 92, "备注": 160 };
    function thW(label) { return batch && BW[label] ? ' style="min-width:' + BW[label] + 'px"' : ""; }
    function render() {
      var list = flat(rows, 0, 0, [], closed), cs = cols();
      host.innerHTML = '<section class="card flush"><div class="card-hd"><h3>' + esc(cfg.title || "里程碑") + "</h3>" + (cfg.desc && !batch ? '<span class="desc">' + cfg.desc + "</span>" : "") +
        '<div class="tools">' + (edit ? (batch
          ? '<span class="pb-cnt">已修改 <b class="num" data-pbc>' + bn() + '</b> 行</span><button type="button" class="btn sm" data-bc>取消</button><button type="button" class="btn sm primary" data-bs' + (bn() ? "" : " disabled") + ">" + I("save", 14) + "保存</button>"
          : '<button type="button" class="btn sm" data-bb>' + I("square-pen", 14) + "批量编辑</button>") : "") +
          (edit && !batch && cfg.templates ? '<button type="button" class="btn sm" data-tpl>' + I("layers", 14) + "选择模版</button>" : "") + (edit && !batch ? '<button type="button" class="btn sm primary" data-add>' + I("plus", 14) + "新增里程碑</button>" : "") + "</div></div>" +
        (batch ? '<div class="pl-batch">' + I("square-pen", 14) + "<span>批量编辑中：直接修改行内的里程碑名称、所属阶段、预计时长、权重、日期和备注，点「保存」一次生效；日期格式 YYYY-MM-DD，开始日期不能晚于结束日期；带「项目」标记的继承里程碑基础字段不可修改。</span></div>" : "") +
        (cfg.above || "") +
        '<div class="tbl-wrap"><table class="tbl pl-tree' + (batch ? " batch" : "") + '" aria-label="' + esc(cfg.title || "里程碑") + '"><thead><tr>' + cs.map(function (c) { return '<th class="' + (c[1] === "r" ? "r" : "") + '"' + thW(c[0]) + ">" + c[0] + "</th>"; }).join("") + (edit && !batch ? '<th class="r sticky-r" style="width:1%">操作</th>' : "") + "</tr></thead><tbody>" +
        (list.length ? list.map(rowHtml).join("") : '<tr><td colspan="' + (cs.length + 1) + '" style="height:auto;white-space:normal"><div class="empty"><span class="e-art">' + I("target", 24) + "</span><h4>暂无里程碑</h4><p>点击「新增里程碑」逐条添加，或「选择模版」一次导入一组里程碑。</p></div></td></tr>") +
        "</tbody></table></div>" + (list.length && mode !== "template" ? sumLine() : "") + "</section>";
      K.R(host);
      if (cfg.onRender) cfg.onRender(rows);
    }
    function byId(id) { return rows.filter(function (r) { return r.id === +id; })[0]; }
    /* 新增 / 编辑里程碑（AddMilestone）*/
    function dlg(r) {
      var isE = !!r, v = r || {}, lock = isE && v.inh, planSet = isE && v.ps;
      var parents = rows.filter(function (x) { return !isE || x.id !== v.id; }).map(function (x) { return { label: x.name, value: x.id }; });
      var f = [
        { field_name: "name", field_label: "里程碑名称", field_type: "text", field_required: 1, value: v.name || "", disabled: lock },
        { field_name: "pid", field_label: "父级里程碑", field_type: "select", value: v.pid || "", field_options: parents, disabled: isE, placeholder: "不选则为一级里程碑", hint: isE ? "编辑时不可修改父级" : "" },
        { field_name: "stage", field_label: "所属阶段", field_type: "select", field_required: 1, value: v.stage != null ? v.stage : "", field_options: [0, 1, 2, 3].map(function (k) { return { label: STAGE[k], value: k }; }), disabled: lock },
        { field_name: "w", field_label: "权重", field_type: "number", field_required: 1, value: v.w != null ? v.w : "", placeholder: "请输入权重(0-1之间的小数，如0.1、0.01)", disabled: lock },
        { field_name: "days", field_label: mode === "template" ? "预计时长（天）" : "预计时长（天）", field_type: "number", value: v.days || "", disabled: lock }
      ];
      if (mode !== "template") {
        f.push({ field_name: "plan", field_label: "计划时期", field_type: "daterange", value: v.ps ? [v.ps, v.pe] : "", disabled: planSet || lock, hint: planSet ? "计划时期设定后不可修改，如需调整请填写「调整计划时期」" : "" });
        if (mode === "center") f.push({ field_name: "rdays", field_label: "实际时长（天）", field_type: "number", value: v.rdays || "" });
        if (planSet) f.push({ field_name: "adj", field_label: "调整计划时期", field_type: "daterange", value: v.as ? [v.as, v.ae] : "" });
        if (track) f.push({ field_name: "real", field_label: "实际完成日期", field_type: "daterange", value: v.rs ? [v.rs, v.re] : "" });
      }
      f.push({ field_name: "remark", field_label: "备注", field_type: "textarea", rows: 2, value: v.remark || "" });
      var st = { pid: v.pid || 0, stage: v.stage != null ? v.stage : "" };
      var api = K.dialog({ title: isE ? "编辑里程碑" : "新增里程碑", desc: lock ? "继承自项目里程碑：名称、阶段、权重、时长和计划时期已锁定" : (cfg.dlgDesc || ""), icon: "target", size: "lg", body: F.group(f, { cols: 2, prefix: P }), okText: "提交",
        onOk: function () {
          var g = function (n) { var el = document.getElementById(P + "_" + n); return el ? el.value.trim() : ""; };
          var rg = function (n) { var el = document.getElementById(P + "_" + n); if (!el) return ["", ""]; var ins = el.closest(".picker").querySelectorAll("input"); return [ins[0].value, ins[1].value]; };
          var rec = { name: g("name"), stage: +st.stage, w: +parseFloat(g("w")).toFixed(2), days: g("days") ? +g("days") : "", remark: g("remark") };
          if (mode !== "template") { var p = rg("plan"); rec.ps = p[0]; rec.pe = p[1] || p[0]; if (document.getElementById(P + "_adj")) { var a = rg("adj"); rec.as = a[0]; rec.ae = a[1]; } if (document.getElementById(P + "_real")) { var q = rg("real"); rec.rs = q[0]; rec.re = q[1]; if (q[1]) rec.st = 2; else if (q[0]) rec.st = 1; } if (document.getElementById(P + "_rdays")) rec.rdays = g("rdays"); }
          if (isE) Object.assign(r, rec);
          else { rec.id = Math.max.apply(null, [0].concat(rows.map(function (x) { return x.id; }))) + 1; rec.pid = +st.pid || 0; rec.ord = kids(rows, rec.pid).length; rec.st = rec.st || 0; rows.push(rec); r = rec; }
          render(); var tr = host.querySelector('tr[data-id="' + r.id + '"]'); if (tr) tr.classList.add("row-new");
          window.toast({ type: "success", title: isE ? "保存成功" : "新增成功", desc: r.name });
          if (cfg.onChange) cfg.onChange(rows);
        } });
      /* 权重校验：0 ≤ w < 1，最多两位小数（提交前额外校验，错误文案与代码一致）*/
      var ok = api.el.querySelector("[data-ok]");
      ok.addEventListener("click", function (e) {
        var inp = document.getElementById(P + "_w"); if (!inp || !inp.value.trim()) return;
        var n = Number(inp.value), msg = isNaN(n) ? "请输入有效的数字" : n < 0 ? "权重必须大于等于0" : n >= 1 ? "权重必须小于1" : "";
        var box = inp.closest(".input"), old = box.parentNode.querySelector(".err-msg"); if (old) old.remove();
        if (msg) { e.stopImmediatePropagation(); box.classList.add("invalid"); box.insertAdjacentHTML("afterend", '<span class="err-msg">' + I("circle-alert", 13) + msg + "</span>"); K.R(box.parentNode); }
      }, true);
      api.el.addEventListener("change", function (e) { var m = (e.target.id || "").match(new RegExp("^" + P + "_(pid|stage)$")); if (m && e.detail) st[m[1]] = e.detail.value; });
    }
    /* 选择模版（SelectMilestoneTemplate）*/
    function tplDlg() {
      var T = cfg.templates, cur = null;
      function prev() {
        var t = T.filter(function (x) { return String(x.id) === String(cur); })[0];
        if (!t) return '<div class="pl-prev"><div class="empty" style="padding:20px 0"><span class="e-art">' + I("layers", 20) + "</span><h4>请选择模版</h4><p>选择后预览模版中的里程碑。</p></div></div>";
        var l = flat(t.rows, 0, 0, [], {});
        return '<div class="pl-prev"><table class="tbl pl-tree"><thead><tr><th>里程碑名称</th><th>所属阶段</th><th>权重</th><th class="r">预期时长（天）</th></tr></thead><tbody>' + l.map(function (x) { return '<tr class="lv' + Math.min(x.lv, 1) + '"><td class="nm"><span class="tw" style="padding-left:' + x.lv * 18 + 'px"><span class="nmt">' + esc(x.r.name) + "</span></span></td><td>" + STAGE[x.r.stage] + "</td><td>" + wcell(x.r) + '</td><td class="r num">' + (x.r.days || "—") + "</td></tr>"; }).join("") + "</tbody></table></div>";
      }
      var api = K.dialog({ title: "新增里程碑模版", desc: "选择一套" + (cfg.tplKind || "项目") + "里程碑模版，提交后导入到当前列表", icon: "layers", size: "lg", okText: "提交",
        body: F.group([{ field_name: "tpl", field_label: "模版名称", field_type: "select", field_required: 1, field_options: T.map(function (t) { return { label: t.name, value: t.id }; }) }], { cols: 1, prefix: P + "t" }) + "<div data-prev>" + prev() + "</div>" +
          (rows.length ? '<div class="alert warning" style="margin-top:12px">' + I("triangle-alert", 15) + "<span>导入后将追加到现有 " + rows.length + " 个里程碑之后，同名里程碑不会被覆盖。</span></div>" : ""),
        onOk: function () {
          var t = T.filter(function (x) { return String(x.id) === String(cur); })[0], base = Math.max.apply(null, [0].concat(rows.map(function (x) { return x.id; }))), ord = kids(rows, 0).length;
          t.rows.forEach(function (x) { var n = Object.assign({}, x, { id: x.id + base, pid: x.pid ? x.pid + base : 0, st: 0 }); if (!x.pid) n.ord = ord++; rows.push(n); });
          render(); window.toast({ type: "success", title: "已导入模版", desc: t.name + " · " + t.rows.length + " 个里程碑" });
          if (cfg.onChange) cfg.onChange(rows);
        } });
      api.el.addEventListener("change", function (e) { if (e.target.id === P + "t_tpl" && e.detail) { cur = e.detail.value; var b = api.el.querySelector("[data-prev]"); b.innerHTML = prev(); K.R(b); } });
    }
    /* 批量编辑：实时同步修改行数、保存按钮与权重合计 */
    function syncBatch() {
      var n = bn(), sb = host.querySelector("[data-bs]"), c = host.querySelector("[data-pbc]");
      if (c) c.textContent = n; if (sb) sb.disabled = !n;
      var top = kids(rows, 0), s = 0; top.forEach(function (r) { s += +bget(r, "w") || 0; });
      var box = host.querySelector(".pl-sumw");
      if (box) { var ok = Math.abs(s - 1) < 0.001; box.classList.toggle("bad", !ok); var b = box.querySelector("b.num"); if (b) b.textContent = s.toFixed(2); }
    }
    function onBk(e) {
      var i = e.target.closest && e.target.closest("[data-bk]"); if (!i || !batch) return;
      var id = +i.getAttribute("data-bid"), k = i.getAttribute("data-bk"), r = byId(id); if (!r) return;
      var LOCK = { name: 1, stage: 1, days: 1, w: 1, ps: 1, pe: 1 };
      if (r.inh && LOCK[k]) return;
      var inp = i.tagName === "INPUT" ? i : i.querySelector("input");
      bset(r, k, inp ? inp.value : "");
      var box = i.closest(".bk") || i; box.classList.toggle("chg", bchg(r, k));
      if (i.classList.contains("picker")) i.classList.toggle("chg", bchg(r, k));
      var tr = i.closest("tr"); if (tr) tr.classList.toggle("bchg-row", !!draft[id]);
      syncBatch();
    }
    function saveBatch() {
      var n = 0, bad = [];
      Object.keys(draft).forEach(function (id) {
        var r = byId(id), d = draft[id]; if (!r || !d) return;
        if (d.name !== undefined && !String(d.name).trim()) { bad.push((r.name || "未命名") + "：里程碑名称不能为空"); return; }
        if (d.w !== undefined && (isNaN(+d.w) || +d.w < 0 || +d.w >= 1)) { bad.push(r.name + "：权重需在 0 到 1 之间（小于 1）"); return; }
        if (d.days !== undefined && (isNaN(+d.days) || +d.days < 0)) { bad.push(r.name + "：预计时长需为非负数字"); return; }
        /* 日期：格式 YYYY-MM-DD，成对校验开始 ≤ 结束 */
        var dBad = false;
        [["ps", "pe", "首次计划时期"], ["as", "ae", "调整计划时期"], ["rs", "re", "实际完成日期"]].forEach(function (pr) {
          var a = d[pr[0]] !== undefined ? String(d[pr[0]]).trim() : r[pr[0]] || "";
          var b = d[pr[1]] !== undefined ? String(d[pr[1]]).trim() : r[pr[1]] || "";
          if (d[pr[0]] !== undefined && a && !/^\d{4}-\d{2}-\d{2}$/.test(a)) { bad.push(r.name + "：" + pr[2] + " 日期格式应为 YYYY-MM-DD"); dBad = true; }
          if (d[pr[1]] !== undefined && b && !/^\d{4}-\d{2}-\d{2}$/.test(b)) { bad.push(r.name + "：" + pr[2] + " 日期格式应为 YYYY-MM-DD"); dBad = true; }
          if (a && b && a > b) { bad.push(r.name + "：" + pr[2] + " 的开始日期不能晚于结束日期"); dBad = true; }
        });
        if (dBad) return;
        Object.keys(d).forEach(function (k) { r[k] = k === "stage" ? +d[k] : k === "w" ? +(+d[k]).toFixed(2) : k === "days" ? +d[k] : String(d[k]).trim(); });
        n++;
      });
      if (bad.length) { window.toast({ type: "danger", title: "有 " + bad.length + " 处需要修正", desc: bad.slice(0, 2).join("；") }); return; }
      draft = {}; batch = false; render();
      window.toast({ type: "success", title: "已保存 " + n + " 行修改", desc: "名称、阶段、预计时长、权重、日期和备注已更新" });
      if (cfg.onChange) cfg.onChange(rows);
    }
    host.addEventListener("input", onBk);
    host.addEventListener("change", onBk);
    render();
    host.addEventListener("click", function (e) {
      var t, tr = e.target.closest("tr[data-id]"), r = tr && byId(tr.getAttribute("data-id"));
      if (e.target.closest("[data-bb]")) {
        batch = true; draft = {}; render(); return;
      }
      if (e.target.closest("[data-bc]")) { draft = {}; batch = false; render(); return; }
      if (e.target.closest("[data-bs]")) { saveBatch(); return; }
      if (e.target.closest("[data-add]")) { dlg(null); return; }
      if (e.target.closest("[data-tpl]")) { tplDlg(); return; }
      if (!r) return;
      if (e.target.closest("[data-tg]")) { closed[r.id] = !closed[r.id]; render(); return; }
      if (e.target.closest("[data-ed]")) { dlg(r); return; }
      if ((t = e.target.closest("[data-del]")) && !t.disabled) {
        var d = desc(rows, r.id);
        K.confirm({ title: "删除", danger: true, desc: "确认删除该资源吗？" + (d.length ? "<br><span class=\"subtle\">将同时删除其下 " + d.length + " 个子里程碑。</span>" : ""), okText: "确定",
          onOk: function () { var ids = [r.id].concat(d); rows.splice(0, rows.length, ...rows.filter(function (x) { return ids.indexOf(x.id) < 0; })); render(); window.toast({ type: "success", title: "删除成功", desc: r.name }); if (cfg.onChange) cfg.onChange(rows); } });
      }
    });
    /* 拖拽排序：同一父级内调整顺序，松手即保存 */
    var dragId = null;
    host.addEventListener("dragstart", function (e) { var g = e.target.closest && e.target.closest("[data-grip]"); if (!g) return; var tr = g.closest("tr"); dragId = +tr.getAttribute("data-id"); tr.classList.add("dragging"); e.dataTransfer.effectAllowed = "move"; try { e.dataTransfer.setData("text/plain", String(dragId)); } catch (er) { /* ignore */ } });
    host.addEventListener("dragover", function (e) { if (dragId == null) return; var tr = e.target.closest("tr[data-id]"); if (!tr) return; var t = byId(tr.getAttribute("data-id")), s = byId(dragId); if (!t || !s || (t.pid || 0) !== (s.pid || 0) || t.id === s.id) return; e.preventDefault(); host.querySelectorAll(".drag-over").forEach(function (x) { x.classList.remove("drag-over"); }); tr.classList.add("drag-over"); });
    host.addEventListener("drop", function (e) {
      var tr = e.target.closest("tr[data-id]"); if (dragId == null || !tr) return; e.preventDefault();
      var t = byId(tr.getAttribute("data-id")), s = byId(dragId); if (!t || !s || (t.pid || 0) !== (s.pid || 0)) return;
      var sib = kids(rows, s.pid || 0).filter(function (x) { return x.id !== s.id; }), at = sib.indexOf(t); sib.splice(at, 0, s); sib.forEach(function (x, i) { x.ord = i; });
      dragId = null; render(); window.toast({ type: "success", title: "顺序已保存", desc: s.name + " 已移动到 " + t.name + " 之前" });
    });
    host.addEventListener("dragend", function () { dragId = null; host.querySelectorAll(".dragging,.drag-over").forEach(function (x) { x.classList.remove("dragging", "drag-over"); }); });
    return { render: render, rows: rows };
  }

  /* ---------------- 入组计划网格 ---------------- */
  var UNIT = { 0: "天", 1: "周", 2: "月", 3: "季度" };
  function pad(n) { return String(n).padStart(2, "0"); }
  function iso(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  /* 生成周期：月 / 季度显示整年（区间外显示 -），周 / 天只显示区间内 */
  function periods(a, b, unit) {
    var s = new Date(a + "T00:00:00"), e = new Date(b + "T00:00:00"), out = [], y, k;
    if (unit === 2 || unit === 3) {
      for (y = s.getFullYear(); y <= e.getFullYear(); y++) {
        var n = unit === 2 ? 12 : 4;
        for (k = 1; k <= n; k++) {
          var ps = new Date(y, unit === 2 ? k - 1 : (k - 1) * 3, 1), pe = new Date(y, unit === 2 ? k : k * 3, 0);
          out.push({ y: y, k: y + (unit === 2 ? "-M" : "-Q") + k, l: k + (unit === 2 ? "月" : "季度"), inr: pe >= s && ps <= e });
        }
      }
    } else if (unit === 1) {
      var d = new Date(s); while (d <= e) { var j = Math.ceil(((d - new Date(d.getFullYear(), 0, 1)) / 864e5 + 1) / 7); out.push({ y: d.getFullYear(), k: d.getFullYear() + "-W" + j, l: j + "周", inr: true }); d.setDate(d.getDate() + 7); }
    } else {
      var t = new Date(s), c = 0; while (t <= e && c < 400) { out.push({ y: t.getFullYear(), k: iso(t), l: pad(t.getMonth() + 1) + "-" + pad(t.getDate()), inr: true }); t.setDate(t.getDate() + 1); c++; }
    }
    return out;
  }
  /* cfg: { range, unit, total, plan:{k:n}, mode:'setup'|'track'|'sites'|'center-ro'|'center-edit', actual:{k:n}, sites:[{name,plan:{},actual:{}}], editable, lockUnit, title, onSave } */
  function enroll(host, cfg) {
    var P = cfg.prefix || "en", mode = cfg.mode || "setup", ro = mode === "sites" || mode === "center-ro" || cfg.editable === false;
    var st = { range: cfg.range ? cfg.range.slice() : null, unit: cfg.unit != null ? cfg.unit : 0, total: cfg.total || "", plan: Object.assign({}, cfg.plan || {}) };
    function filled() { var s = 0; Object.keys(st.plan).forEach(function (k) { s += +st.plan[k] || 0; }); return s; }
    function sumOf(o) { var s = 0; Object.keys(o || {}).forEach(function (k) { s += +o[k] || 0; }); return s; }
    function formHtml() {
      return '<div class="en-form">' +
        F.field({ field_name: "range", field_label: "计划入组周期", field_type: "daterange", field_required: ro ? 0 : 1, value: st.range || "", disabled: ro }, { prefix: P }) +
        F.field({ field_name: "unit", field_label: "入组周期", field_type: "radio", value: String(st.unit), field_options: [0, 1, 2, 3].map(function (u) { return { label: UNIT[u], value: String(u) }; }), disabled: ro || cfg.lockUnit }, { prefix: P }) +
        F.field({ field_name: "total", field_label: "计划入组数", field_type: "number", field_required: ro ? 0 : 1, value: st.total, disabled: ro, suffix: "人" }, { prefix: P }) +
        (ro ? "" : '<button type="button" class="btn primary" data-en-ok style="margin-bottom:1px">' + I("check", 15) + "确认</button>") + "</div>";
    }
    function statsHtml() {
      var f = filled(), left = (+st.total || 0) - f;
      return '<div class="en-stats"><span>已填写计划数<b>' + f + '</b></span><span>待填写计划数<b class="' + (left < 0 ? "neg" : "") + '">' + left + "</b></span>" +
        (mode === "center-ro" ? '<span>实际入组数<b>' + sumOf(cfg.actual) + "</b></span>" : "") + (left < 0 ? '<span class="err-msg" style="margin:0">' + I("circle-alert", 13) + "已填写超出计划入组数，请调整后保存</span>" : "") +
        '<span class="sp"></span>' + (ro ? "" : '<button type="button" class="btn sm" data-en-fill>' + I("wand-sparkles", 14) + '快速填写</button><button type="button" class="btn sm" data-en-clr>' + I("eraser", 14) + '清除</button><button type="button" class="btn sm primary" data-en-save' + (left < 0 ? " disabled" : "") + ">" + I("save", 14) + "保存</button>") + "</div>";
    }
    function gridHtml() {
      if (!st.range) return '<div class="empty" style="padding:28px 0"><span class="e-art">' + I("calendar-range", 22) + "</span><h4>尚未生成入组计划</h4><p>选择计划入组周期、入组周期和计划入组数后点击「确认」，按周期生成填写表格。</p></div>";
      var ps = periods(st.range[0], st.range[1], st.unit), years = [];
      ps.forEach(function (p) { if (years.indexOf(p.y) < 0) years.push(p.y); });
      return years.map(function (y) {
        var yp = ps.filter(function (p) { return p.y === y; });
        var head = "<tr>" + (mode === "sites" ? '<th class="stk">中心名称</th>' : "") + '<th class="stk"' + (mode === "sites" ? ' style="left:148px"' : "") + ">" + y + "年</th>" + yp.map(function (p) { return "<th>" + p.l + "</th>"; }).join("") + "</tr>";
        function cell(p, v, input) { if (!p.inr) return '<td class="out">-</td>'; if (input) return '<td><input class="' + (+v ? "has" : "") + '" inputmode="numeric" data-k="' + p.k + '" value="' + (+v ? v : "") + '" placeholder="0" aria-label="' + y + "年" + p.l + '计划入组人数"></td>'; return '<td class="num">' + (+v ? v : "") + "</td>"; }
        function line(lb, get, input, cls) { return '<tr class="' + (cls || "") + '"><td class="stk">' + lb + "</td>" + yp.map(function (p) { return cell(p, get(p), input); }).join("") + "</tr>"; }
        var body = "";
        if (mode === "setup" || mode === "center-edit") body = line("计划入组人数", function (p) { return st.plan[p.k]; }, true);
        else if (mode === "track") {
          var cum = function (o, upto) { var s = 0, idx = -1; ps.forEach(function (p, j) { if (p.k === upto) idx = j; }); ps.forEach(function (p, j) { if (j <= idx && p.inr) s += +o[p.k] || 0; }); return s; };  /* 按周期顺序累计：不能用字符串比较，2026-M10 会排在 2026-M3 之前 */
          body = line("各中心计划入组人数", function (p) { return cfg.sitePlan ? cfg.sitePlan[p.k] : ""; }) + line("项目计划入组人数", function (p) { return st.plan[p.k]; }, cfg.editable !== false) +
            line("项目实际入组人数", function (p) { return (cfg.actual || {})[p.k]; }) + line("项目累计计划入组人数", function (p) { return cum(st.plan, p.k) || ""; }, false, "sum") + line("项目累计实际入组人数", function (p) { return (cfg.actual || {})[p.k] != null ? cum(cfg.actual, p.k) : ""; }, false, "sum");
        } else if (mode === "center-ro") body = (cfg.showPlan ? line("计划入组人数", function (p) { return st.plan[p.k]; }) : "") + line("实际入组人数", function (p) { return (cfg.actual || {})[p.k]; });
        else if (mode === "sites") body = (cfg.sites || []).map(function (s) {
          return '<tr><td class="ctr" rowspan="2">' + esc(s.name) + '</td><td class="stk" style="left:148px">计划入组人数</td>' + yp.map(function (p) { return cell(p, s.plan[p.k]); }).join("") + '</tr><tr><td class="stk" style="left:148px">实际入组人数</td>' + yp.map(function (p) { return cell(p, s.actual[p.k]); }).join("") + "</tr>";
        }).join("");
        return '<div class="en-year"><table><thead>' + head + "</thead><tbody>" + body + "</tbody></table></div>";
      }).join("");
    }
    function render() {
      host.innerHTML = formHtml() + "<div data-en-stats>" + (st.range ? statsHtml() : "") + "</div><div data-en-grid>" + gridHtml() + "</div>";
      K.R(host);
    }
    function refreshStats() { var s = host.querySelector("[data-en-stats]"); s.innerHTML = statsHtml(); K.R(s); }
    function inRange() { return periods(st.range[0], st.range[1], st.unit).filter(function (p) { return p.inr; }); }
    render();
    host.addEventListener("input", function (e) {
      var k = e.target.getAttribute && e.target.getAttribute("data-k"); if (!k) return;
      var v = String(e.target.value).replace(/\D/g, ""); e.target.value = v; st.plan[k] = v ? +v : 0; e.target.classList.toggle("has", !!+v); refreshStats();
      if (mode === "track") { var g = host.querySelector("[data-en-grid]"); var pos = e.target.selectionStart; g.innerHTML = gridHtml(); var ni = g.querySelector('[data-k="' + k + '"]'); if (ni) { ni.focus(); try { ni.setSelectionRange(pos, pos); } catch (er) { /* ignore */ } } }
    });
    host.addEventListener("change", function (e) { if (e.target.name === P + "_unit") st.unit = +e.target.value; });
    host.addEventListener("click", function (e) {
      if (e.target.closest("[data-en-ok]")) {
        if (F.validate(host.querySelector(".en-form"))) return;
        var ins = document.getElementById(P + "_range").closest(".picker").querySelectorAll("input"), tv = +document.getElementById(P + "_total").value;
        if (!(tv > 0)) { window.toast({ type: "danger", title: "计划入组数必须大于0" }); return; }
        st.range = [ins[0].value, ins[1].value || ins[0].value]; st.total = tv; st.plan = {};
        render(); window.toast({ type: "success", title: "已生成入组计划", desc: inRange().length + " 个" + UNIT[st.unit] + "周期，请填写各周期计划入组人数" }); return;
      }
      if (e.target.closest("[data-en-clr]")) { st.plan = {}; render(); window.toast({ type: "info", title: "已清除", desc: "所有周期计划入组人数已置为 0" }); return; }
      if (e.target.closest("[data-en-fill]")) {
        var pr = inRange(), keys;
        /* 立项配置：只把剩余人数分配给仍为 0 的周期；项目概览：重置后平均分配全部人数 */
        if (mode === "track") { st.plan = {}; keys = pr.map(function (p) { return p.k; }); } else keys = pr.filter(function (p) { return !+st.plan[p.k]; }).map(function (p) { return p.k; });
        var rem = (+st.total || 0) - filled();
        if (!keys.length || rem <= 0) { window.toast({ type: "info", title: "无需快速填写", desc: "没有待分配的人数或空白周期" }); return; }
        var base = Math.floor(rem / keys.length), extra = rem % keys.length;
        keys.forEach(function (k, i) { st.plan[k] = base + (i < extra ? 1 : 0); });
        render(); host.querySelectorAll("input.has").forEach(function (x) { x.classList.add("en-flash"); });
        window.toast({ type: "success", title: "已快速填写", desc: rem + " 人平均分配到 " + keys.length + " 个周期" }); return;
      }
      var sv = e.target.closest("[data-en-save]");
      if (sv && !sv.disabled) K.busy(sv, 700).then(function () { window.toast({ type: "success", title: "入组计划已保存", desc: "已填写 " + filled() + " / " + st.total + " 人" }); if (cfg.onSave) cfg.onSave(st); });
    });
    return { state: st, render: render };
  }

  window.PLAN = { ms: ms, enroll: enroll, doneWeight: doneWeight, STAGE: STAGE, MST: MST, UNIT: UNIT, periods: periods };
})();
