/* ==========================================================================
   CTMS reports.js · 报告撰写（监查计划 / 监查报告 / 沟通报告 / 文档报告）共用部分
   对应：project/dateil/[studyId]/report_writing/*、project/center/[studyId]/center_* 以及 report/[id]
   REP.MT            监查类型 MonitorTypeEnum
   REP.MS / REP.CS   监查状态 / 沟通状态（ApprovalStatus 0–9，两套文案）
   REP.node(st, done, due)   提交状态 / 定稿状态单元格（ReportNodeStatusCell）
   REP.exportBtn(cols)       「导出」下拉：选择导出列（全选 / 导出）
   REP.download(name)        下载文件类型选择（文档 / 完成证书 / 全部（压缩包）/ 合并为一个PDF）
   REP.blindTabs(cur)        非盲态 / 盲态 分段（非开放性项目）
   REP.cra(siteIndex)        中心 CRA 选项（姓名 (username@tenant)）
   REP.dur(a, b)             计划时长 = 含首尾天数 × 8 小时
   Requires: kit.js (K), fields.js (F), shell.js (toast / pop / CTMS)
   ========================================================================== */
(function () {
  "use strict";
  var K = window.K, I = K.I, esc = K.esc;
  var MT = { 1: "研究中心筛选访视", 2: "研究中心启动访视", 3: "计划外访视", 4: "监查访视", 5: "研究中心关闭访视" };
  var MS = { 0: ["", "未触发"], 1: ["info", "已触发"], 2: ["success", "已完成"], 3: ["warning", "报告撰写审批中"], 4: ["", "已取消"], 5: ["danger", "报告撰写审核驳回"], 6: ["warning", "计划取消审批中"], 7: ["danger", "计划取消审核驳回"], 8: ["", "报告撰写已撤销"], 9: ["", "计划取消已撤销"] };
  var CS = { 0: ["", "未触发"], 1: ["info", "未开始"], 2: ["success", "已完成"], 3: ["warning", "审批中"], 4: ["", "已取消"], 5: ["danger", "审核驳回"], 6: ["warning", "计划取消审批中"], 7: ["danger", "计划取消审核驳回"], 8: ["", "已撤销"], 9: ["", "计划取消已撤销"] };
  var NODE = { 1: ["", "未开始"], 2: ["outline", "进行中"], 3: ["danger", "已超时"], 4: ["success", "已完成"], 5: ["danger", "超时完成", "outline"] };
  var CRA = [["李娜", "lina", 1], ["王芳", "wangfang", 1], ["张伟", "zhangwei", 1], ["周敏", "zhoumin", 0], ["孙丽", "sunli", 0]];
  var css = [
    ".rp-node{display:flex;flex-direction:column;gap:2px;font-size:12px;white-space:nowrap}",
    ".rp-node .d{color:var(--subtle-foreground)}",
    ".rp-two{display:flex;flex-direction:column;gap:2px;font-size:12px;line-height:1.45;white-space:nowrap}",
    ".rp-two .k{color:var(--subtle-foreground)}",
    ".rp-top{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-top:var(--section-gap)}",
    ".rp-exp{padding:10px;min-width:240px}",
    ".rp-exp .hd{display:flex;align-items:center;justify-content:space-between;font-size:12px;font-weight:600;color:var(--gray-700);margin-bottom:6px}",
    ".rp-exp .ls{display:flex;flex-direction:column;gap:2px;max-height:280px;overflow:auto;padding:2px 0}",
    ".rp-exp .ls label{display:flex;align-items:center;gap:8px;padding:4px 2px;font-size:13px;cursor:pointer}",
    ".rp-exp .ft{display:flex;justify-content:flex-end;gap:8px;margin-top:8px;padding-top:8px;border-top:1px solid var(--divider)}",
    ".rp-dl{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}",
    ".rp-dl label{display:flex;gap:10px;align-items:flex-start;padding:12px;border:1px solid var(--border);border-radius:var(--radius);cursor:pointer}",
    ".rp-dl label:has(input:checked){border-color:var(--primary);background:var(--primary-soft)}",
    ".rp-dl b{display:block;font-weight:500}.rp-dl small{display:block;font-size:12px;color:var(--muted-foreground)}",
    ".rp-anom .textarea{background:var(--warning-bg);border-color:var(--warning-bd)}"
  ].join("\n");
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  function node(s, done, due) {
    if (!s) return '<span class="subtle">-</span>';
    var n = NODE[s], b = '<span class="badge ' + n[0] + (n[2] ? " " + n[2] : "") + '">' + (n[0] === "outline" ? "" : '<span class="d"></span>') + n[1] + "</span>";
    return '<span class="rp-node">' + b + '<span class="d num">' + (s === 4 || s === 5 ? done || "" : due ? "规定：" + due : "") + "</span></span>";
  }
  function two(a, b, ka, kb) { return a || b ? '<span class="rp-two"><span><span class="k">' + ka + "：</span>" + (a || "-") + '</span><span><span class="k">' + kb + "：</span>" + (b || "-") + "</span></span>" : '<span class="subtle">-</span>'; }
  function exportBtn(cols, file) {
    return '<button type="button" class="btn" data-rp-export="' + esc(JSON.stringify({ cols: cols, file: file })) + '">' + I("download", 15) + "导出" + I("chevron-down", 14) + "</button>";
  }
  /* 导出列选择浮层（委托到 document，任何页面放上 exportBtn 即可用）*/
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-rp-export]"); if (!b) return;
    var cfg = JSON.parse(b.getAttribute("data-rp-export")), on = {}; cfg.cols.forEach(function (c) { on[c] = 1; });
    function html() { var n = cfg.cols.filter(function (c) { return on[c]; }).length; return '<div class="rp-exp"><div class="hd">选择导出列<label class="check" style="font-weight:400"><input type="checkbox" data-xall' + (n === cfg.cols.length ? " checked" : "") + '><span class="box' + (n && n < cfg.cols.length ? " ind" : "") + '">' + I("check", 12) + '</span>全选</label></div><div class="ls">' + cfg.cols.map(function (c) { return '<label class="check"><input type="checkbox" data-xc="' + esc(c) + '"' + (on[c] ? " checked" : "") + '><span class="box">' + I("check", 12) + "</span>" + esc(c) + "</label>"; }).join("") + '</div><div class="ft"><button type="button" class="btn primary sm" data-xgo' + (n ? "" : " disabled") + ">导出（" + n + " 列）</button></div></div>"; }
    var p = window.pop(b, html(), { width: 260, align: "right" }); if (!p) return;
    p.addEventListener("change", function (ev) { var t = ev.target; if (t.hasAttribute("data-xall")) cfg.cols.forEach(function (c) { if (t.checked) on[c] = 1; else delete on[c]; }); else if (t.hasAttribute("data-xc")) { if (t.checked) on[t.getAttribute("data-xc")] = 1; else delete on[t.getAttribute("data-xc")]; } p.innerHTML = html(); K.R(p); });
    p.addEventListener("click", function (ev) { var g = ev.target.closest("[data-xgo]"); if (!g || g.disabled) return; window.closePop(); window.toast({ type: "success", title: "已开始导出", desc: cfg.file + " · " + cfg.cols.filter(function (c) { return on[c]; }).length + " 列" }); });
  });
  function download(name) {
    var opts = [["1", "文档", "PDF · 报告正文"], ["2", "完成证书", "PDF · 电子签名审计信息"], ["3", "全部（压缩包）", "ZIP · 文档 + 证书 + 附件"], ["4", "合并为一个PDF", "PDF · 文档与证书合并"]];
    var api = K.dialog({ title: "下载文件", desc: esc(name), icon: "download", okText: "下载", validate: false,
      body: '<p style="margin:0 0 10px;font-size:13px">选择要下载的文件：</p><div class="rp-dl">' + opts.map(function (o, i) { return '<label><span class="check radio"><input type="radio" name="rp_dl" value="' + o[0] + '"' + (i === 0 ? " checked" : "") + '><span class="box"></span></span><span><b>' + o[1] + "</b><small>" + o[2] + "</small></span></label>"; }).join("") + "</div>",
      onOk: function () { var v = api.el.querySelector('input[name="rp_dl"]:checked').value, o = opts.filter(function (x) { return x[0] === v; })[0]; window.toast({ type: "success", title: "已开始下载", desc: name + " · " + o[1] }); } });
    var ok = api.el.querySelector("[data-ok]"); ok.addEventListener("click", function () { ok.innerHTML = I("loader-circle", 15, "spin") + "下载中..."; K.R(ok); }, true);
  }
  function blindTabs(cur) { return '<div class="seg" role="tablist" aria-label="盲态">' + ["非盲态", "盲态"].map(function (t, i) { return '<button type="button" class="' + (i === cur ? "on" : "") + '" data-rp-blind="' + i + '">' + I(i ? "eye-off" : "eye", 13) + t + "</button>"; }).join("") + "</div>"; }
  function cra(si) { var i0 = si % 3; return CRA.map(function (c, i) { return { label: c[0] + " (" + c[1] + "@1001)", value: c[0], blind: c[2], primary: i === i0 }; }); }
  function dur(a, b) { if (!a) return ""; var d = Math.round((new Date((b || a) + "T00:00:00") - new Date(a + "T00:00:00")) / 864e5) + 1; return (d * 8).toFixed(1); }
  function days(a, b) { return Math.round((new Date(b + "T00:00:00") - new Date(a + "T00:00:00")) / 864e5); }
  window.REP = { MT: MT, MS: MS, CS: CS, NODE: NODE, node: node, two: two, exportBtn: exportBtn, download: download, blindTabs: blindTabs, cra: cra, dur: dur, days: days, CRA: CRA };
})();
