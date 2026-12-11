/* ==========================================================================
   CTMS approval.js · 统一审批弹窗（对应 components/Customize/UnifiedApproval 与 BatchApproval）
   APPR.submit({title, desc, workflows, count, pre, onOk(workflow, reason)})   pre：放在顶部的附加内容（如只读的中心名称）   发起审批：选择审批流程 + 审批原因 + 电子签名
       workflow = { id, name, sign, steps:[[类型 0发起/1审批/2抄送, 人员, 方式 0或签/1会签, 是否签名]] }
   APPR.approve({title, desc, sign, need:"reject"|"both", files, summary, batch, doneDesc, onDone(action, remark)})
       审批：通过 / 拒绝；拒绝只校验备注（validateFields: ["comments"]），通过校验签名
   APPR.withdraw(desc, onOk)       撤销审批
   APPR.history(num, logs)         审批历史（K.timeline 数据）
   APPR.signHtml(prefix)           电子签名区（签名原因 + 签名密码 + 邮箱验证码）
   Requires: kit.js (K), fields.js (F), shell.js (toast)
   ========================================================================== */
(function () {
  "use strict";
  var K = window.K, F = window.F, I = K.I, esc = K.esc;
  var STEP = { 0: "发起", 1: "审批", 2: "抄送" }, MODE = { 0: "或签（一人审批即可）", 1: "会签（所有人审批）" };
  var css = [
    ".ap-wf{border:1px solid var(--border);border-radius:var(--radius);background:var(--card);transition:border-color var(--dur-2),box-shadow var(--dur-2)}",
    ".ap-wf+.ap-wf{margin-top:8px}",
    ".ap-wf.on{border-color:var(--primary);box-shadow:0 0 0 3px var(--primary-ring)}",
    ".ap-wf-hd{display:flex;align-items:center;gap:10px;padding:9px 12px;cursor:pointer}",
    ".ap-wf-hd b{font-weight:500}",
    ".ap-wf-steps{padding:2px 12px 10px 40px;border-top:1px solid var(--divider)}",
    ".ap-step{position:relative;padding:8px 0 0 14px;font-size:12px;color:var(--muted-foreground);line-height:1.6}",
    ".ap-step:before{content:'';position:absolute;left:0;top:15px;width:6px;height:6px;border-radius:50%;background:var(--teal-400)}",
    ".ap-step.cc:before{background:var(--gray-300)}",
    ".ap-step b{display:block;color:var(--foreground);font-weight:500;font-size:13px}",
    ".ap-code{display:flex;gap:8px;flex-wrap:wrap}.ap-code .input{flex:1}.ap-code .err-msg{order:3;width:100%}",
    ".ap-sign{margin-top:var(--form-gap-y);padding:12px 14px;border-radius:var(--radius);border:1px dashed var(--ai-bd);background:var(--ai-bg)}",
    ".ap-sign .ap-sign-hd{display:flex;align-items:center;gap:6px;margin-bottom:10px;font-size:12px;font-weight:600;color:var(--ai-text)}"
  ].join("\n");
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  /* ---------------- 电子签名区（SubmitApproval / UnifiedApproval / BatchApproval：签名原因 + 签名密码 + 邮箱验证码）---------------- */
  function signHtml(p) {
    return '<div class="ap-sign"><div class="ap-sign-hd">' + I("signature", 14) + "该审批流程要求电子签名</div>" +
      '<div class="form-grid" style="--cols:1">' +
      F.field({ field_name: "why", field_label: "签名原因", field_type: "select", field_required: 1, placeholder: "请选择签名原因", field_options: ["我批准此文档", "我已审查此文档", "我是此文档的作者"] }, { prefix: p }) +
      '<div class="field" data-field="pwd"><label class="label" for="' + p + '_pwd">签名密码<span class="req" aria-hidden="true">*</span></label><div class="input">' + I("lock", 15) + '<input id="' + p + '_pwd" type="password" autocomplete="off" placeholder="请输入签名密码"></div></div>' +
      '<div class="field" data-field="code"><label class="label" for="' + p + '_code">邮箱验证码<span class="req" aria-hidden="true">*</span></label><div class="ap-code"><div class="input">' + I("mail", 15) + '<input id="' + p + '_code" class="num" inputmode="numeric" placeholder="请输入邮箱验证码"></div><button type="button" class="btn" data-code>发送验证码</button></div></div>' +
      "</div></div>";
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-code]"); if (!b || b.disabled) return;
    b.disabled = true; b.textContent = "发送中...";
    setTimeout(function () {
      window.toast({ type: "success", title: "验证码已发送", desc: "已发送至 li.na@example.com，5 分钟内有效" });
      var n = 60; b.textContent = n + "秒后重试";
      var t = setInterval(function () { n--; if (!document.body.contains(b) || n <= 0) { clearInterval(t); b.disabled = false; b.textContent = "发送验证码"; return; } b.textContent = n + "秒后重试"; }, 1000);
    }, 600);
  });

  /* ---------------- 发起审批（SubmitApproval）---------------- */
  function submitDlg(o) {
    var list = o.workflows || [], sel = list.length === 1 ? list[0].id : null, open = sel;
    var wfOf = function (id) { return list.filter(function (w) { return w.id === id; })[0]; };
    function cards() {
      return list.map(function (w) {
        var on = w.id === sel, ex = w.id === open;
        return '<div class="ap-wf' + (on ? " on" : "") + '" data-wf="' + w.id + '"><div class="ap-wf-hd" role="button" tabindex="0" aria-expanded="' + ex + '"><label class="check radio"><input type="radio" name="rk_wf"' + (on ? " checked" : "") + '><span class="box"></span></label><b class="grow">' + esc(w.name) + "</b>" +
          (w.sign ? '<span class="badge sq ai">' + I("signature", 11) + "需电子签名</span>" : "") + I(ex ? "chevron-up" : "chevron-down", 15) + "</div>" +
          (ex ? '<div class="ap-wf-steps">' + w.steps.map(function (s, i) {
            return '<div class="ap-step' + (s[0] === 2 ? " cc" : "") + '"><b>第' + (i + 1) + "步 - " + STEP[s[0]] + "</b>" +
              (s[0] === 0 ? "发起人：" + esc(s[1]) + " · 是否签名：否" : s[0] === 1 ? "审批人：" + esc(s[1]) + " · " + MODE[s[2] || 0] + " · 是否签名：" + (s[3] ? "是" : "否") : "抄送人：" + esc(s[1])) + "</div>";
          }).join("") + "</div>" : "") + "</div>";
      }).join("");
    }
    var body = (o.pre || "") + (o.count > 1 ? '<div class="alert" style="margin-bottom:14px">' + I("info", 15) + '<span>已选择 <b class="num">' + o.count + "</b> 条记录，将按同一审批流程分别发起审批。</span></div>" : "") +
      '<div class="field full"><span class="label">选择审批流程<span class="subtle" style="font-weight:400;margin-left:6px">- ' + esc(o.title) + '</span><span class="req" aria-hidden="true">*</span></span>' +
      '<span class="hint" style="margin:0 0 8px">当前操作触发了 ' + list.length + " 个审批流程，请选择使用的审批流程</span><div data-wfs></div></div>" +
      '<div style="margin-top:var(--form-gap-y)">' + F.field({ field_name: "why", field_label: "审批原因", field_type: "textarea", rows: 3, placeholder: "请输入审批原因" }, { prefix: "sa" }) + "</div><div data-sign></div>";
    var api = K.dialog({ title: o.title, desc: o.desc, icon: "send", body: body, okText: "提交", busy: 900,
      onOk: function () {
        var why = document.getElementById("sa_why"), w = wfOf(sel);
        if (o.onOk) o.onOk(w, why ? why.value.trim() : "");
        window.toast({ type: "success", title: "已提交审批", desc: (o.count > 1 ? o.count + " 条记录" : o.desc) + " 已进入「" + w.name + "」" });
      } });
    var ok = api.el.querySelector("[data-ok]");
    function sync() {
      ok.disabled = !sel;
      api.el.querySelector("[data-wfs]").innerHTML = cards();
      var w = wfOf(sel), box = api.el.querySelector("[data-sign]");
      if (w && w.sign) { if (!box.firstChild) box.innerHTML = signHtml("sg"); } else box.innerHTML = "";
      K.R(api.el);
    }
    sync();
    api.el.addEventListener("click", function (e) {
      var hd = e.target.closest(".ap-wf-hd"); if (!hd) return;
      var id = +hd.parentNode.getAttribute("data-wf");
      if (e.target.closest(".check")) { e.preventDefault(); open = id; } else open = open === id ? null : id;
      sel = id; sync();
    });
    return api;
  }

  /* ---------------- 撤销审批（WithdrawApproval）---------------- */
  function withdrawDlg(desc, onOk) {
    return K.confirm({ title: "撤销审批", icon: "undo-2", okText: "撤销审批", desc: "确认撤销本次审批吗？撤销后可修改内容并重新发起。" + (desc ? '<br><span class="subtle">' + esc(desc) + "</span>" : ""),
      onOk: function () { if (onOk) onOk(); window.toast({ type: "success", title: "已撤销审批", desc: desc }); } });
  }

  /* ---------------- 审批（UnifiedApproval：通过 / 拒绝）与批量审批（BatchApproval）---------------- */
  function approveDlg(o) {
    var both = o.need === "both";
    var body = (o.summary || "") +
      (o.files && o.files.length ? '<div class="field full" style="margin-bottom:var(--form-gap-y)"><span class="label">审批文件</span><div class="row" style="gap:8px;flex-wrap:wrap">' + o.files.map(function (f) { return '<button type="button" class="btn sm" data-pv="' + esc(f) + '">' + I("eye", 14) + esc(f) + "</button>"; }).join("") + "</div></div>" : "") +
      '<div class="form-grid" style="--cols:1">' + F.field({ field_name: "remark", field_label: "备注", field_type: "textarea", rows: 3, field_required: both ? 1 : 0, placeholder: both ? "请输入备注" : "请输入备注；拒绝时必填", hint: both ? "" : "通过时可不填写，默认记为「同意」" }, { prefix: "ap" }) + "</div>" +
      (o.sign ? signHtml("as") : "");
    var api = K.dialog({ title: o.title, desc: o.desc, icon: "file-check", body: body,
      footer: '<button type="button" class="btn" data-x>取消</button><button type="button" class="btn danger" data-rj>' + I("x", 15) + '拒绝</button><button type="button" class="btn primary" data-ap>' + I("check", 15) + "通过</button>" });
    api.el.addEventListener("click", function (e) {
      var pv = e.target.closest("[data-pv]");
      if (pv) { window.toast({ type: "info", title: "预览文件", desc: pv.getAttribute("data-pv") }); return; }
      var b = e.target.closest("[data-ap],[data-rj]"); if (!b) return;
      /* 通过：校验签名等必填项；拒绝：与 UnifiedApproval 的 validateFields: ["comments"] 一致，只校验备注 */
      var rj = b.hasAttribute("data-rj"), ta = document.getElementById("ap_remark"), box = ta.closest(".textarea");
      var bad = rj ? null : F.validate(api.el.querySelector(".dlg-bd"));
      if (rj && !ta.value.trim()) {
        var wrap = box.parentNode, old = wrap.querySelector(".err-msg"), hint = wrap.querySelector(".hint");
        if (old) old.remove(); if (hint) hint.remove();
        box.classList.add("invalid"); box.insertAdjacentHTML("afterend", '<span class="err-msg">' + I("circle-alert", 13) + "拒绝时请填写备注</span>"); K.R(wrap);
        if (!bad) { ta.focus(); bad = box; }
      }
      if (bad) return;
      K.busy(b, 700).then(function () {
        api.close();
        if (o.onDone) o.onDone(rj ? "reject" : "approve", ta.value.trim() || (rj ? "" : "同意"));
        window.toast({ type: rj ? "warning" : "success", title: (o.batch ? "批量" : "") + (rj ? "拒绝" : "通过") + "成功", desc: o.doneDesc || o.desc });
      });
    });
    return api;
  }
  function history(num, logs) {
    K.dialog({ title: "审批历史", desc: esc(num), icon: "history", footer: '<button type="button" class="btn primary" data-x>关闭</button>',
      body: logs.length ? K.timeline(logs) : '<div class="empty" style="padding:28px 0"><span class="e-art">' + I("history", 22) + '</span><h4>暂无审批记录</h4><p>发起审批后，审批人、审批意见和时间会显示在这里。</p></div>' });
  }
  window.APPR = { submit: submitDlg, approve: approveDlg, withdraw: withdrawDlg, history: history, signHtml: signHtml, STEP: STEP, MODE: MODE };
})();
