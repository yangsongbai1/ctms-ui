/* ==========================================================================
   CTMS fields.js · ONE renderer for every form field in the product
   --------------------------------------------------------------------------
   Consumes the backend field-config shape used across the codebase:
     expense item config   : { field_name, field_label, field_type, field_placeholder,
                               field_required: 0|1, field_mode: 0 custom | 1 system,
                               field_options: [{label,value}] }
     report fields         : { field_id, field_name, field_type, field_options: string[],
                               is_required, is_readonly, field_description,
                               table_config: { table_type, allow_add_row, min_rows, max_rows,
                                               table_columns:[{columnName,label,columnType,options}] } }
   field_type covered (union of DynamicField.tsx, AddFieldDialog.tsx, report-form.tsx):
     text input number textarea date datetime time daterange datetimerange date_range
     datetime_range select radio checkbox Checkbox table radio_table
     + product-level extras used by fixed forms: currency money percent user site file switch
       email-tags readonly
   Rendering rules (the point of this file):
     · same label / required / help / error / AI-filled treatment for every type
     · system fields (field_mode 1) carry a small "系统" marker and load options remotely
     · options ≤ 4 → radio cards / chips; > 4 → select; > 8 → searchable select
     · table / radio_table render as an inline editable grid with row add/remove
   Design-only: values live in the DOM, nothing is submitted.
   ========================================================================== */
(function () {
  "use strict";
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var I = function (n, s, cls) { return '<i data-i="' + n + '"' + (s ? ' data-s="' + s + '"' : "") + (cls ? ' class="' + cls + '"' : "") + "></i>"; };
  var uid = 0;
  var TYPE_LABEL = {
    text: "文本", input: "文本", number: "数字", textarea: "文本域", date: "日期", datetime: "日期时间", time: "时间",
    daterange: "日期范围", date_range: "日期范围", datetimerange: "日期时间范围", datetime_range: "日期时间范围",
    select: "下拉选择", radio: "单选", checkbox: "多选", Checkbox: "多选", table: "表格", radio_table: "选择 + 表格",
    currency: "币种", money: "金额", percent: "百分比", user: "人员", site: "中心", file: "附件", switch: "开关", "email-tags": "邮箱"
  };
  var TYPE_ICON = {
    text: "pen-line", input: "pen-line", number: "hash", textarea: "align-left", date: "calendar", datetime: "calendar-clock", time: "clock-3",
    daterange: "calendar-range", date_range: "calendar-range", datetimerange: "calendar-range", datetime_range: "calendar-range",
    select: "chevrons-up-down", radio: "circle-dot", checkbox: "square-check", Checkbox: "square-check", table: "table", radio_table: "list-checks",
    currency: "coins", money: "banknote", percent: "percent", user: "user", site: "hospital", file: "paperclip", switch: "toggle-left", "email-tags": "at-sign"
  };
  function opts(f) {
    var o = f.field_options || f.options || [];
    if (!Array.isArray(o)) o = Object.keys(o).map(function (k) { return { label: o[k], value: k }; });
    return o.map(function (x) {
      if (typeof x === "string") return { label: x, value: x };
      var it = { label: x.label != null ? x.label : String(x.value), value: x.value != null ? String(x.value) : x.label };
      /* kw：额外参与关键词搜索的文本（科室、电话、邮箱等），不显示在选项上 */
      if (x.kw) it.kw = x.kw;
      return it;
    });
  }
  function req(f) { return f.field_required === 1 || f.field_required === true || f.is_required === true || f.required === true; }
  function label(f, id) {
    var sys = f.field_mode === 1 || f.field_mode === "system";
    return '<label class="label" for="' + id + '">' + esc(f.field_label || f.field_name || f.label) +
      (req(f) ? '<span class="req" aria-hidden="true">*</span>' : "") +
      (f.optional ? '<span class="optional">' + esc(f.optional) + "</span>" : "") +
      (sys ? '<span class="sys-tag" title="系统字段：选项由系统数据提供">系统</span>' : "") +
      (f.field_description || f.help ? '<span class="help" tabindex="0" data-help="' + esc(f.field_description || f.help) + '" aria-label="填写说明">' + I("circle-help", 13) + "</span>" : "") +
      "</label>";
  }
  function after(f) {
    var h = "";
    if (f.error) h += '<span class="err-msg">' + I("circle-alert", 13) + esc(f.error) + "</span>";
    else if (f.hint) h += '<span class="hint">' + esc(f.hint) + "</span>";
    return h;
  }
  function aiBadge(f) { return f.ai ? '<span class="badge ai sq" style="height:18px" title="由 AI 填写，请确认">' + I("sparkles", 10) + "AI</span>" : ""; }
  function boxCls(f, base) { return base + (f.error ? " invalid" : "") + (f.disabled ? " disabled" : "") + (f.readonly ? " readonly" : "") + (f.ai ? " ai-filled" : ""); }
  function val(f) { var v = f.value != null ? f.value : f.field_value != null ? f.field_value : f.default_value; return v == null ? "" : v; }
  function ph(f, d) { return f.field_placeholder || f.placeholder || d || "请输入"; }

  function control(f, id) {
    var t = f.field_type || f.type || "text", v = val(f), o;
    switch (t) {
      case "text": case "input": case "email":
        return '<div class="' + boxCls(f, "input") + '">' + (f.icon ? I(f.icon, 15) : "") + '<input id="' + id + '" value="' + esc(v) + '" placeholder="' + esc(ph(f)) + '"' + (f.disabled ? " disabled" : "") + (f.readonly ? " readonly" : "") + ">" + (f.suffix ? '<span class="affix">' + esc(f.suffix) + "</span>" : "") + aiBadge(f) + "</div>";
      case "number": case "percent":
        return '<div class="' + boxCls(f, "input") + '"><input id="' + id + '" class="num" inputmode="decimal" value="' + esc(v) + '" placeholder="' + esc(ph(f, "0")) + '"' + (f.disabled ? " disabled" : "") + ">" + ((t === "percent" || f.suffix) ? '<span class="affix">' + esc(f.suffix || "%") + "</span>" : "") + aiBadge(f) + "</div>";
      case "money":
        return '<div class="' + boxCls(f, "input") + '"><span class="affix" data-cur>' + esc(f.currency || "CNY") + '</span><input id="' + id + '" class="num" inputmode="decimal" style="text-align:right" value="' + esc(v) + '" placeholder="0.00"' + (f.disabled ? " disabled" : "") + (f.readonly ? " readonly" : "") + ">" + aiBadge(f) + "</div>";
      case "textarea":
        return '<div class="' + boxCls(f, "textarea") + '"><textarea id="' + id + '" rows="' + (f.rows || 3) + '" placeholder="' + esc(ph(f)) + '"' + (f.disabled ? " disabled" : "") + ">" + esc(v) + "</textarea>" + (f.max ? '<span class="count num">' + String(v).length + " / " + f.max + "</span>" : "") + "</div>";
      case "date": case "datetime": case "time":
        return '<div class="' + boxCls(f, "input") + ' picker" data-picker="' + t + '">' + I(t === "time" ? "clock-3" : "calendar", 15) + '<input id="' + id + '" class="num" value="' + esc(v) + '" placeholder="' + esc(ph(f, t === "time" ? "选择时间" : t === "datetime" ? "选择日期时间" : "选择日期")) + '" readonly>' + aiBadge(f) + (v ? '<button type="button" class="clr" aria-label="清除">' + I("x", 13) + "</button>" : "") + "</div>";
      case "daterange": case "date_range": case "datetimerange": case "datetime_range":
        var a = Array.isArray(v) ? v : String(v).split(/\s*[~→]\s*/);
        return '<div class="' + boxCls(f, "input") + ' picker range" data-picker="' + t + '">' + I("calendar-range", 15) + '<input id="' + id + '" class="num" value="' + esc(a[0] || "") + '" placeholder="开始" readonly><span class="subtle">→</span><input class="num" value="' + esc(a[1] || "") + '" placeholder="结束" readonly aria-label="结束">' + aiBadge(f) + "</div>";
      case "select": case "currency": case "user": case "site":
        o = t === "currency" ? [{ label: "人民币 (CNY)", value: "CNY" }, { label: "美元 (USD)", value: "USD" }, { label: "新加坡元 (SGD)", value: "SGD" }, { label: "日元 (JPY)", value: "JPY" }] : opts(f);
        var cur = o.filter(function (x) { return String(x.value) === String(v) || x.label === v; })[0];
        var sys = f.field_mode === 1;
        /* 人员 / 记录类选择器一律带关键词搜索（联系人、监查员、主管、中心、供应商、费用项等），
           选项少时也能按姓名、科室、电话搜；纯枚举（状态、币种、是否）仍只在选项多时才出现搜索框 */
        var pick = /^(cid|si|site|dept|org|party|sup|pm|cra|bcra|owner|user|who|cfg|item|ms)$/.test(f.field_name || "");
        var search = f.search === true || (f.search !== false && (t === "user" || t === "site" || pick || o.length > 8 || sys));
        var sph = f.searchPh || (t === "user" ? "搜索姓名、角色" : "搜索关键词");
        return '<div class="' + boxCls(f, "select") + '" id="' + id + '" role="combobox" tabindex="0" aria-haspopup="listbox" aria-expanded="false" data-select' + (search ? " data-search" : "") + (sph ? ' data-search-ph="' + esc(sph) + '"' : "") + (f.multiple ? " data-multi" : "") + ' data-opts="' + esc(JSON.stringify(o)) + '"' + (sys ? ' data-remote="' + esc(f.field_name) + '"' : "") + ">" +
          (t === "user" && cur ? '<span class="avatar sm t1">' + esc(cur.label[0]) + "</span>" : "") +
          '<span class="val' + (cur ? "" : " placeholder") + '">' + esc(cur ? cur.label : ph(f, "请选择")) + "</span>" + aiBadge(f) + I("chevron-down", 15, "chev") + "</div>";
      case "radio":
        o = opts(f);
        if (o.length <= 4 && !f.compact) return '<div class="choice-row" role="radiogroup" id="' + id + '">' + o.map(function (x) { return '<label class="check radio"' + (f.disabled ? ' style="opacity:.6;cursor:not-allowed"' : "") + '><input type="radio" name="' + id + '" value="' + esc(x.value) + '"' + (String(x.value) === String(v) || x.label === v ? " checked" : "") + (f.disabled ? " disabled" : "") + '><span class="box"></span>' + esc(x.label) + "</label>"; }).join("") + "</div>";
        return '<div class="opt-group" role="radiogroup" id="' + id + '" data-single>' + o.map(function (x) { return '<button type="button" class="opt' + (String(x.value) === String(v) || x.label === v ? " on" : "") + '"' + (f.disabled ? " disabled" : "") + '>' + esc(x.label) + "</button>"; }).join("") + "</div>";
      case "checkbox": case "Checkbox":
        o = opts(f); var vs = Array.isArray(v) ? v.map(String) : String(v).split(",").filter(Boolean);
        if (o.length > 6) return '<div class="opt-group" id="' + id + '">' + o.map(function (x) { return '<button type="button" class="opt' + (vs.indexOf(String(x.value)) > -1 || vs.indexOf(x.label) > -1 ? " on" : "") + '">' + esc(x.label) + "</button>"; }).join("") + "</div>";
        return '<div class="choice-row" id="' + id + '">' + o.map(function (x) { return '<label class="check"' + (f.disabled ? ' style="opacity:.6;cursor:not-allowed"' : "") + '><input type="checkbox" value="' + esc(x.value) + '"' + (vs.indexOf(String(x.value)) > -1 || vs.indexOf(x.label) > -1 ? " checked" : "") + (f.disabled ? " disabled" : "") + '><span class="box">' + I("check", 12) + "</span>" + esc(x.label) + "</label>"; }).join("") + "</div>";
      case "switch":
        return '<div class="row" style="height:var(--ctl-h)"><button type="button" id="' + id + '" class="switch' + (v ? " on" : "") + '" aria-pressed="' + !!v + '"></button><span class="subtle" style="font-size:12px" data-sw-text="' + esc((f.texts || ["否", "是"]).join("|")) + '">' + esc((f.texts || ["否", "是"])[v ? 1 : 0]) + "</span></div>";
      case "email-tags":
        var tags = Array.isArray(v) ? v : String(v).split(",").filter(Boolean);
        return '<div class="' + boxCls(f, "input") + ' tags" style="height:auto;min-height:var(--ctl-h);flex-wrap:wrap;padding:3px 6px">' + tags.map(function (x) { return '<span class="chip">' + esc(x) + '<span class="x" role="button" aria-label="移除">' + I("x", 11) + "</span></span>"; }).join("") + '<input id="' + id + '" style="min-width:160px;height:24px" placeholder="' + esc(ph(f, "输入邮箱，按回车添加")) + '"></div>';
      case "file":
        var files = f.files || [];
        return '<div class="col" style="gap:6px">' + files.map(function (x) { return '<div class="file-row"><span class="file-ic ' + (x.k || "pdf") + '">' + (x.k || "pdf").toUpperCase().slice(0, 3) + '</span><div class="fr-main"><span class="fr-name">' + esc(x.n) + '</span><span class="fr-meta num">' + esc(x.m || "") + '</span></div><button type="button" class="btn ghost icon sm" aria-label="预览">' + I("eye", 14) + '</button><button type="button" class="btn ghost icon sm" aria-label="移除">' + I("x", 14) + "</button></div>"; }).join("") +
          '<div class="dropzone" style="padding:12px;flex-direction:row;gap:10px"><span class="dz-ic" style="width:28px;height:28px">' + I("cloud-upload", 14) + '</span><span><b>点击或拖拽上传</b>' + (f.accept ? ' <span class="hint">' + esc(f.accept) + "</span>" : "") + "</span></div></div>";
      case "readonly":
        return '<div class="ro-val' + (v ? "" : " nil") + '" id="' + id + '">' + (v ? esc(v) : "—") + "</div>";
      case "table": case "radio_table":
        return tableField(f, id);
      default:
        return '<div class="input"><input id="' + id + '" value="' + esc(v) + '"></div>';
    }
  }

  /* table / radio_table · inline editable grid (report forms) */
  function tableField(f, id) {
    var tc = f.table_config || {}, cols = tc.table_columns || [], rows = f.rows_data || tc.table_rows || [];
    var canAdd = tc.allow_add_row === undefined ? true : !(tc.allow_add_row === "1" || tc.allow_add_row === 1 || tc.allow_add_row === false);
    var h = "";
    if (f.field_type === "radio_table") {
      var o = opts(f); var rv = f.radio_value || "";
      h += '<div class="choice-row" role="radiogroup" style="margin-bottom:8px">' + o.map(function (x) { return '<label class="check radio"><input type="radio" name="' + id + '_r" value="' + esc(x.value) + '"' + (x.value === rv ? " checked" : "") + ' data-rt-toggle="' + id + '"><span class="box"></span>' + esc(x.label) + "</label>"; }).join("") + "</div>";
    }
    var show = f.field_type !== "radio_table" || (f.radio_value && f.radio_value === (f.table_when || opts(f)[0] && opts(f)[0].value));
    h += '<div class="ftable" id="' + id + '_t"' + (show ? "" : " hidden") + '><div class="tbl-wrap" style="border:1px solid var(--border);border-radius:var(--radius);border-top:1px solid var(--border)"><table class="tbl bordered"><thead><tr><th style="width:36px" class="c">#</th>' +
      cols.map(function (c) { return "<th" + (c.width ? ' style="min-width:' + c.width + 'px"' : "") + ">" + esc(c.label) + (c.required ? '<span class="req" style="color:var(--destructive);margin-left:2px">*</span>' : "") + "</th>"; }).join("") + (canAdd ? '<th style="width:44px"></th>' : "") + "</tr></thead><tbody>" +
      (rows.length ? rows : [{}]).map(function (r, ri) {
        return '<tr><td class="c num subtle">' + (ri + 1) + "</td>" + cols.map(function (c) {
          var cv = r[c.columnName] != null ? r[c.columnName] : "";
          if (c.columnType === "select") return '<td class="cell-edit"><div class="select sm cell" data-select data-opts="' + esc(JSON.stringify((c.options || []).map(function (x) { return typeof x === "string" ? { label: x, value: x } : x; }))) + '"><span class="val' + (cv ? "" : " placeholder") + '">' + esc(cv || "请选择") + "</span>" + I("chevron-down", 13, "chev") + "</div></td>";
          if (c.columnType === "date") return '<td class="cell-edit"><div class="input sm cell picker" data-picker="date">' + '<input class="num" value="' + esc(cv) + '" placeholder="选择日期" readonly></div></td>';
          return '<td class="cell-edit"><div class="input sm cell"><input' + (c.columnType === "number" ? ' class="num"' : "") + ' value="' + esc(cv) + '" placeholder="' + (c.readonly ? "" : "请输入") + '"' + (c.readonly ? " readonly" : "") + "></div></td>";
        }).join("") + (canAdd ? '<td class="c"><button type="button" class="btn ghost icon sm" data-row-del aria-label="删除行">' + I("trash-2", 13) + "</button></td>" : "") + "</tr>";
      }).join("") + "</tbody></table></div>" +
      (canAdd ? '<button type="button" class="btn ghost sm" data-row-add style="margin-top:6px">' + I("plus", 13) + "添加一行" + (tc.max_rows ? '<span class="subtle num" style="font-size:11px">（最多 ' + tc.max_rows + " 行）</span>" : "") + "</button>" : "") + "</div>";
    return h;
  }

  function field(f, opt) {
    opt = opt || {};
    var id = (opt.prefix || "f") + "_" + (f.field_name || f.field_id || ++uid);
    var t = f.field_type || f.type || "text";
    var wide = t === "textarea" || t === "table" || t === "radio_table" || t === "file" || t === "checkbox" && opts(f).length > 4 || f.full;
    var layout = opt.layout || "v";
    var cls = "field" + (layout === "h" ? " h" : "") + (wide ? " full" : "") + (f.span ? " span-" + f.span : "") + (f.ai ? " is-ai" : "");
    if (layout === "h") return '<div class="' + cls + '" data-field="' + esc(f.field_name || "") + '" data-type="' + t + '">' + label(f, id) + '<div class="ctrl">' + control(f, id) + after(f) + "</div></div>";
    return '<div class="' + cls + '" data-field="' + esc(f.field_name || "") + '" data-type="' + t + '">' + label(f, id) + control(f, id) + after(f) + "</div>";
  }
  function group(list, opt) {
    opt = opt || {};
    return '<div class="form-grid" style="--cols:' + (opt.cols || 2) + (opt.labelW ? ";--label-w:" + opt.labelW + "px" : "") + '">' + list.map(function (f) { return field(f, opt); }).join("") + "</div>";
  }
  /* read-only presentation of the same config (detail pages / approval views) */
  function display(f) {
    var t = f.field_type || f.type || "text", v = val(f), o, out;
    if (t === "select" || t === "radio" || t === "currency") { o = opts(f); var m = o.filter(function (x) { return String(x.value) === String(v) || x.label === v; })[0]; out = m ? esc(m.label) : esc(v); }
    else if (t === "checkbox" || t === "Checkbox") { o = opts(f); var vs = Array.isArray(v) ? v : String(v).split(",").filter(Boolean); out = vs.map(function (x) { var mm = o.filter(function (y) { return String(y.value) === String(x) || y.label === x; })[0]; return '<span class="chip" style="padding-right:8px">' + esc(mm ? mm.label : x) + "</span>"; }).join(" "); }
    else if (t === "money") out = '<span class="num">' + esc(f.symbol || "¥") + " " + esc(v) + "</span>";
    else if (/range/.test(t)) out = '<span class="num">' + esc(Array.isArray(v) ? v.join(" → ") : v) + "</span>";
    else if (t === "file") out = (f.files || []).map(function (x) { return '<a href="#" class="row" style="gap:6px;display:inline-flex">' + I("paperclip", 13) + esc(x.n) + "</a>"; }).join("<br>");
    else if (t === "switch") out = v ? "是" : "否";
    else out = esc(v);
    return '<div class="di"><dt>' + esc(f.field_label || f.field_name || f.label) + ((f.field_mode === 1) ? ' <span class="sys-tag">系统</span>' : "") + "</dt><dd" + (out ? "" : ' class="nil"') + ">" + (out || "—") + "</dd></div>";
  }

  /* ---------------- interactions (delegated, once) ---------------- */
  var popEl = null;
  /* 下拉 / 日历靠近视口底部时向上弹出 */
  function place(el, r, gap) {
    var h = el.offsetHeight, below = r.bottom + gap;
    if (below + h > window.innerHeight - 8 && r.top - gap - h >= 8) el.style.top = (r.top - gap - h) + "px";
    else el.style.top = Math.max(8, Math.min(below, window.innerHeight - h - 8)) + "px";
  }
  function closeSel() { if (popEl) { popEl.anchor.classList.remove("open"); popEl.anchor.setAttribute("aria-expanded", "false"); popEl.el.remove(); popEl = null; } }
  function openSel(sel) {
    if (popEl && popEl.anchor === sel) { closeSel(); return; }
    closeSel();
    var o = JSON.parse(sel.getAttribute("data-opts") || "[]"), cur = sel.querySelector(".val").textContent, remote = sel.hasAttribute("data-remote");
    var sph = sel.getAttribute("data-search-ph") || "搜索";
    var el = document.createElement("div"); el.className = "pop"; el.setAttribute("role", "listbox");
    var r = sel.getBoundingClientRect();
    el.style.cssText = "position:fixed;left:" + r.left + "px;top:" + (r.bottom + 4) + "px;width:" + Math.max(r.width, 200) + "px;max-height:300px;overflow:auto";
    function render(q) {
      /* 关键词搜索：忽略大小写，空格分词需全部命中；同时匹配选项文字与隐藏的 kw（科室、电话、邮箱） */
      var toks = String(q || "").toLowerCase().split(/\s+/).filter(Boolean);
      var list = o.filter(function (x) {
        if (!toks.length) return true;
        var hay = (x.label + " " + (x.kw || "") + " " + (x.value || "")).toLowerCase();
        return toks.every(function (k) { return hay.indexOf(k) > -1; });
      });
      el.querySelector(".sel-list").innerHTML = list.map(function (x) { return '<button type="button" class="menu-i' + (x.label === cur ? " on" : "") + '" data-v="' + esc(x.value) + '" role="option">' + esc(x.label) + (x.label === cur ? I("check", 14, "check-ic") : "") + "</button>"; }).join("") || '<div class="subtle" style="padding:10px;font-size:12px">没有匹配项，换个关键词试试</div>';
      window.renderIcons && window.renderIcons(el);
      place(el, r, 4);
    }
    el.innerHTML = (sel.hasAttribute("data-search") ? '<div style="padding:4px"><div class="input sm">' + I("search", 13) + '<input placeholder="' + esc(sph) + '"></div></div>' : "") +
      (remote ? '<div class="pop-hd" style="display:flex;gap:4px;align-items:center">' + I("database", 11) + "系统数据 · 来自本项目</div>" : "") + '<div class="sel-list"></div>';
    document.body.appendChild(el);
    sel.classList.add("open"); sel.setAttribute("aria-expanded", "true");
    popEl = { el: el, anchor: sel };
    if (remote) {
      el.querySelector(".sel-list").innerHTML = '<div style="padding:8px;display:flex;flex-direction:column;gap:6px"><div class="skel" style="height:22px"></div><div class="skel" style="height:22px;width:80%"></div><div class="skel" style="height:22px;width:60%"></div></div>';
      setTimeout(function () { if (popEl && popEl.el === el) render(""); }, 420);
    } else render("");
    var s = el.querySelector("input"); if (s) { s.focus(); s.addEventListener("input", function () { render(s.value); }); }
    window.renderIcons && window.renderIcons(el);
    el.addEventListener("click", function (e) {
      var b = e.target.closest("[data-v]"); if (!b) return;
      var v = sel.querySelector(".val"); v.textContent = b.textContent; v.classList.remove("placeholder");
      sel.classList.remove("invalid"); var er = sel.parentNode.querySelector(".err-msg"); if (er) er.remove();
      closeSel();
      sel.dispatchEvent(new CustomEvent("change", { bubbles: true, detail: { value: b.getAttribute("data-v"), label: b.textContent } }));
    });
  }
  /* mini date popover：可翻月 / 翻年，点选日期；保留 .cal-d / data-d / 今天 以兼容已有页面 */
  function pad2(n) { return String(n).padStart(2, "0"); }
  function openPicker(box, which) {
    closeSel();
    var isRange = box.classList.contains("range");
    var inputs = box.querySelectorAll("input");
    var idx = isRange && which === 1 ? 1 : 0;
    var input = inputs[idx] || inputs[0];
    var startInp = isRange ? inputs[0] : null;
    var r = box.getBoundingClientRect();
    var datetime = box.getAttribute("data-picker") === "datetime";
    var today = "2026-11-27";
    var el = document.createElement("div"); el.className = "pop";
    el.style.cssText = "position:fixed;left:" + r.left + "px;top:" + (r.bottom + 4) + "px;width:264px;padding:10px";
    function draw(ym) {
      var y = +ym.slice(0, 4), mo = +ym.slice(5, 7) - 1;
      var lead = (new Date(y, mo, 1).getDay() + 6) % 7, days = new Date(y, mo + 1, 0).getDate();
      var cur = (input.value || "").slice(0, 10);
      /* 选结束日期时，早于开始日期的日子不可选 */
      var minD = isRange && idx === 1 && startInp.value ? startInp.value.slice(0, 10) : "";
      var h = '<div class="row between" style="margin-bottom:6px">' +
        '<span class="row" style="gap:0"><button type="button" class="btn ghost icon sm" data-nav="-12" aria-label="上一年" title="上一年">«</button>' +
        '<button type="button" class="btn ghost icon sm" data-nav="-1" aria-label="上个月" title="上个月">' + I("chevron-left", 14) + "</button></span>" +
        '<b class="num" style="font-weight:600;font-size:13px">' + y + " 年 " + (mo + 1) + " 月</b>" +
        '<span class="row" style="gap:0"><button type="button" class="btn ghost icon sm" data-nav="1" aria-label="下个月" title="下个月">' + I("chevron-right", 14) + "</button>" +
        '<button type="button" class="btn ghost icon sm" data-nav="12" aria-label="下一年" title="下一年">»</button></span></div>';
      h += '<div style="display:grid;grid-template-columns:repeat(7,1fr);gap:2px;text-align:center;font:500 12px var(--font-num)">' +
        ["一", "二", "三", "四", "五", "六", "日"].map(function (x) { return '<span class="subtle" style="height:24px;line-height:24px;font-family:var(--font-sans)">' + x + "</span>"; }).join("");
      for (var i = 0; i < lead; i++) h += "<span></span>";
      for (var k = 1; k <= days; k++) {
        var ds = y + "-" + pad2(mo + 1) + "-" + pad2(k);
        var off = minD && ds < minD;
        h += '<button type="button" class="cal-d' + (ds === today ? " today" : "") + (ds === cur ? " sel" : "") + '" data-d="' + ds + '"' + (off ? ' disabled style="opacity:.32;cursor:not-allowed"' : "") + ">" + k + "</button>";
      }
      h += '</div><div class="row between" style="margin-top:8px"><span class="row" style="gap:6px"><button type="button" class="btn ghost sm" data-today>今天</button>' +
        (cur ? '<button type="button" class="btn ghost sm" data-clear>清除</button>' : "") + "</span>" +
        (datetime ? '<div class="input sm" style="width:90px"><input class="num" value="09:00"></div>' : "") + "</div>";
      el.innerHTML = h; window.renderIcons && window.renderIcons(el); place(el, r, 4); el.setAttribute("data-ym", ym);
    }
    var ym = /^\d{4}-\d{2}/.test(input.value || "") ? input.value.slice(0, 7) : today.slice(0, 7);
    draw(ym);
    document.body.appendChild(el);
    popEl = { el: el, anchor: box };
    el.addEventListener("click", function (e) {
      e.stopPropagation();   /* 翻月会重建内部 DOM，阻止冒泡避免被「点外部关闭」误判 */
      var nav = e.target.closest("[data-nav]");
      if (nav) {
        var y = +el.getAttribute("data-ym").slice(0, 4), mo = +el.getAttribute("data-ym").slice(5, 7) - 1 + (+nav.getAttribute("data-nav"));
        var nm = new Date(y, mo, 1);
        draw(nm.getFullYear() + "-" + pad2(nm.getMonth() + 1));
        return;
      }
      if (e.target.closest("[data-today]")) { input.value = today + (datetime ? " 09:00" : ""); done(); return; }
      if (e.target.closest("[data-clear]")) { input.value = ""; done(); return; }
      var b = e.target.closest("[data-d]"); if (!b) return;
      input.value = b.getAttribute("data-d") + (datetime ? " 09:00" : "");
      done();
    });
    function done() {
      if (box.classList.contains("invalid")) { box.classList.remove("invalid"); var er = box.nextElementSibling; if (er && er.classList.contains("err-msg")) er.remove(); }
      closeSel(); box.dispatchEvent(new Event("change", { bubbles: true }));
      /* 区间选择：选完开始日期后自动接着选结束，避免只填一半 */
      if (isRange && idx === 0 && input.value && !inputs[1].value) setTimeout(function () { if (document.body.contains(box)) openPicker(box, 1); }, 0);
    }
  }
  document.addEventListener("click", function (e) {
    var t;
    if ((t = e.target.closest("[data-select]")) && !t.classList.contains("disabled")) { e.preventDefault(); openSel(t); return; }
    if ((t = e.target.closest(".picker")) && !t.classList.contains("disabled") && !e.target.closest(".clr")) {
      if (!t.classList.contains("range")) { openPicker(t); return; }
      /* 区间：点到哪个输入框就编辑哪个；点图标 / 空白时，开始已填则默认编辑结束 */
      var ins = t.querySelectorAll("input"), hit = e.target.closest("input");
      var i = hit === ins[1] ? 1 : hit === ins[0] ? 0 : ins[0].value && !ins[1].value ? 1 : 0;
      openPicker(t, i); return;
    }
    if ((t = e.target.closest(".clr"))) { var inp = t.parentNode.querySelector("input"); inp.value = ""; t.remove(); return; }
    if (popEl && !popEl.el.contains(e.target)) closeSel();
    if ((t = e.target.closest(".opt-group .opt"))) {
      var g = t.parentNode;
      if (g.hasAttribute("data-single")) g.querySelectorAll(".opt").forEach(function (x) { x.classList.remove("on"); });
      t.classList.toggle("on", g.hasAttribute("data-single") ? true : !t.classList.contains("on"));
      g.dispatchEvent(new Event("change", { bubbles: true })); return;
    }
    if ((t = e.target.closest("button.switch"))) {
      var on = !t.classList.contains("on"); t.classList.toggle("on", on); t.setAttribute("aria-pressed", on);
      var tx = t.parentNode.querySelector("[data-sw-text]"); if (tx) tx.textContent = tx.getAttribute("data-sw-text").split("|")[on ? 1 : 0];
      t.dispatchEvent(new Event("change", { bubbles: true })); return;
    }
    if ((t = e.target.closest("[data-row-add]"))) {
      var tb = t.parentNode.querySelector("tbody"), last = tb.lastElementChild, nr = last.cloneNode(true);
      nr.querySelectorAll("input").forEach(function (x) { x.value = ""; });
      nr.querySelectorAll(".select .val").forEach(function (x) { x.textContent = "请选择"; x.classList.add("placeholder"); });
      nr.firstElementChild.textContent = tb.children.length + 1; nr.classList.add("row-new"); tb.appendChild(nr); return;
    }
    if ((t = e.target.closest("[data-row-del]"))) { var tr = t.closest("tr"), body = tr.parentNode; if (body.children.length > 1) { tr.remove(); Array.prototype.forEach.call(body.children, function (r, i) { r.firstElementChild.textContent = i + 1; }); } return; }
    if ((t = e.target.closest(".tags .chip .x"))) { t.closest(".chip").remove(); return; }
  });
  document.addEventListener("change", function (e) {
    var t = e.target;
    /* 单选 / 多选校验报错后，一旦勾选就清除红框和紧跟的提示 */
    var cr = t.closest && t.closest(".choice-row.invalid");
    if (cr && t.checked) { cr.classList.remove("invalid"); var ce = cr.nextElementSibling; if (ce && ce.classList.contains("err-msg")) ce.remove(); }
    if (!t.matches || !t.matches("[data-rt-toggle]")) return;
    var box = document.getElementById(t.getAttribute("data-rt-toggle") + "_t"); if (!box) return;
    var first = t.closest(".choice-row").querySelector("input");
    box.hidden = t !== first;
  });
  document.addEventListener("keydown", function (e) {
    var t = e.target;
    if (e.key === "Escape") closeSel();
    if ((e.key === "Enter" || e.key === " ") && t.matches && t.matches("[data-select]")) { e.preventDefault(); openSel(t); }
    if (e.key === "Enter" && t.closest && t.closest(".tags") && t.value.trim()) { e.preventDefault(); var c = document.createElement("span"); c.className = "chip"; c.innerHTML = esc(t.value.trim()) + '<span class="x" role="button" aria-label="移除">' + I("x", 11) + "</span>"; t.before(c); t.value = ""; window.renderIcons && window.renderIcons(c); }
  });
  /* help tooltip */
  var tip;
  document.addEventListener("mouseover", function (e) {
    var h = e.target.closest && e.target.closest("[data-help]"); if (!h) { if (tip) { tip.remove(); tip = null; } return; }
    if (tip) tip.remove();
    tip = document.createElement("div"); tip.className = "tip"; tip.style.cssText = "position:fixed;max-width:280px;white-space:normal;line-height:1.5;padding:8px 10px";
    tip.textContent = h.getAttribute("data-help"); document.body.appendChild(tip);
    var r = h.getBoundingClientRect(); tip.style.left = Math.min(window.innerWidth - 290, r.left) + "px"; tip.style.top = (r.bottom + 6) + "px";
  });

  /* validate: marks required empties, returns first invalid */
  function validate(root) {
    var first = null;
    root.querySelectorAll(".field").forEach(function (fd) {
      var isReq = fd.querySelector(".label .req"); if (!isReq) return;
      var empty = false, box = fd.querySelector(".input,.select,.textarea,.choice-row,.opt-group");
      if (!box) return;
      if (box.matches(".select")) empty = box.querySelector(".val").classList.contains("placeholder");
      else if (box.matches(".choice-row")) empty = !box.querySelector("input:checked");
      else if (box.matches(".opt-group")) empty = !box.querySelector(".opt.on");
      else { var i = box.querySelector("input,textarea"); empty = !i || !i.value.trim(); }
      var old = fd.querySelector(".err-msg"); if (old) old.remove();
      box.classList.toggle("invalid", empty);
      if (empty) { box.insertAdjacentHTML("afterend", '<span class="err-msg">' + I("circle-alert", 13) + "此项为必填项</span>"); if (!first) first = fd; }
    });
    window.renderIcons && window.renderIcons(root);
    if (first) { first.scrollIntoView({ behavior: "smooth", block: "center" }); var b = first.querySelector(".input,.select,.textarea"); if (b) { b.classList.add("shake"); setTimeout(function () { b.classList.remove("shake"); }, 450); } }
    return first;
  }

  /* 校验报错后，文本框 / 文本域一旦输入内容就清除红框和提示（只处理紧跟在输入框后面的 .err-msg，不影响页面自定义的错误提示） */
  document.addEventListener("input", function (e) {
    var t = e.target; if (!t || !t.closest) return;
    var box = t.closest(".input.invalid,.textarea.invalid");
    if (!box || !String(t.value || "").trim()) return;
    var er = box.nextElementSibling;
    if (!er || !er.classList.contains("err-msg")) return;
    box.classList.remove("invalid"); er.remove();
  });

  window.F = { field: field, group: group, display: display, control: control, validate: validate, TYPE_LABEL: TYPE_LABEL, TYPE_ICON: TYPE_ICON, opts: opts, esc: esc, I: I, closeSel: closeSel };
})();
