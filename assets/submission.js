/* ==========================================================================
   中心递交管理 · 任务维度演示数据（mockup 专用）
   --------------------------------------------------------------------------
   任务（Task）= 发起一份待递交清单：一批文件 × 一批中心，不指定渠道。
   递交项（Item）= 任务内的最小单位，一条 = 一个文件 × 一家中心。
   递交项下分「伦理递交 / 机构递交」两条渠道记录，实际递交时按需填写，
   一个中心可以只做伦理、只做机构，或两条都做。
   完成度按递交项算：任一条渠道已递交即视为该中心这份文件已递交。
   ========================================================================== */
(function () {
  var model = null;

  function pad(n) { return n < 10 ? "0" + n : "" + n; }

  function addDays(d, n) {
    var p = d.split("-");
    var dt = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2]));
    dt.setUTCDate(dt.getUTCDate() + n);
    return dt.getUTCFullYear() + "-" + pad(dt.getUTCMonth() + 1) + "-" + pad(dt.getUTCDate());
  }

  function diffDays(a, b) {
    var pa = a.split("-"), pb = b.split("-");
    return Math.round((Date.UTC(+pa[0], +pa[1] - 1, +pa[2]) - Date.UTC(+pb[0], +pb[1] - 1, +pb[2])) / 86400000);
  }

  function build() {
    var C = window.CTMS;
    var SITES = C.SITES;
    var TODAY = "2026-12-08";

    var FILES = [
      { id: 1, name: "研究方案 V2.0", tag: "方案" },
      { id: 2, name: "知情同意书 V2.0", tag: "知情" },
      { id: 3, name: "研究者手册 2025 版", tag: "IB" },
      { id: 4, name: "方案修订说明 V2.0", tag: "方案" },
      { id: 5, name: "受试者招募广告 V1.0", tag: "招募" },
      { id: 6, name: "研究病历 V1.1", tag: "病历" },
      { id: 7, name: "临床试验保险凭证 2026", tag: "保险" }
    ];

    /* 与 review.html 完全一致的字典 */
    var SUB_INST = { 1: "立项", 2: "备案", 3: "其他" };
    var FORM_INST = { 1: "会议", 2: "快审" };
    var SUB_ETH = { 1: "备案", 2: "其他", 3: "初始审查", 4: "复审申请", 5: "免除伦理审查", 6: "跟踪审查 (修正案审查)", 7: "跟踪审查 (研究进展报告)", 8: "跟踪审查 (严重不良事件报告)", 9: "跟踪审查 (违背方案报告)", 10: "跟踪审查 (暂停/终止研究报告)" };
    var FORM_ETH = { 1: "会议", 2: "快速", 3: "备案", 4: "其他" };

    var CH = {
      ethics: { key: "ethics", name: "伦理", label: "伦理递交", short: "伦", cls: "brand", icon: "scale", sub: SUB_ETH, form: FORM_ETH, appr: true },
      institution: { key: "institution", name: "机构", label: "机构递交", short: "机", cls: "info", icon: "landmark", sub: SUB_INST, form: FORM_INST, appr: false }
    };

    /* 递交任务。map：文件 id → 每家中心一位状态码
       0 不递交 / 1 待递交 / 2 已递交
       mode 只是演示数据用：这条任务里各中心实际走了哪个渠道 */
    var TASKS = [
      {
        id: 1, name: "方案 V2.0 递交", owner: "李娜", created: "2026-11-20", due: "2026-12-20",
        remark: "伦理会审，统一递交至各中心伦理委员会",
        sites: [0, 1, 2, 3, 4, 5, 6, 7], mode: "both",
        map: { 1: "22222221", 2: "22221102", 3: "21212111", 4: "02121012" }
      },
      {
        id: 2, name: "IB 2025 版更新", owner: "王芳", created: "2026-11-05", due: "2026-11-30",
        remark: "研究者手册年度更新，按机构备案通道递交",
        sites: [0, 1, 2, 3, 4, 5, 6, 7], mode: "institution",
        map: { 3: "22222222", 5: "22220222" }
      },
      {
        id: 3, name: "知情同意书 V1.3 修订", owner: "李娜", created: "2026-10-08", due: "2026-10-30",
        remark: "补充受试者补偿条款后的版本更新",
        sites: [0, 1, 2, 3], mode: "ethics",
        map: { 2: "2211" }
      },
      {
        id: 4, name: "受试者招募广告备案", owner: "张伟", created: "2026-12-01", due: "2026-12-31",
        remark: "新增招募渠道材料备案",
        sites: [0, 1, 2], mode: "institution",
        map: { 5: "211" }
      }
    ];

    var RECS = [];
    var nextId = 1;

    function fileOf(id) {
      for (var i = 0; i < FILES.length; i++) { if (FILES[i].id === +id) return FILES[i]; }
      return FILES[0];
    }

    function taskById(id) {
      for (var i = 0; i < TASKS.length; i++) { if (TASKS[i].id === +id) return TASKS[i]; }
      return null;
    }

    function byId(id) {
      for (var i = 0; i < RECS.length; i++) { if (RECS[i].id === +id) return RECS[i]; }
      return null;
    }

    function makeSub(chKey, f, si, t, accepted) {
      var ps = addDays(t.created, 2 + (si % 5));
      var as = addDays(ps, 3 + (si % 3));
      var rd = addDays(as, 3 + (si % 3));
      var ch = CH[chKey];
      return {
        st: 2,
        sub: chKey === "ethics" ? 6 : 2,
        ps: ps, pp: addDays(ps, 14), as: as,
        desc: f.name + (chKey === "ethics" ? " 修正案审查" : " 备案"),
        form: (si % 2) + 1, other: "",
        rd: rd, ap: accepted ? addDays(rd, 2) : "",
        result: accepted ? (chKey === "ethics" ? "同意" : "备案通过") : "",
        rdesc: accepted ? (chKey === "ethics" ? "委员会审查通过，同意继续开展" : "机构办备案通过") : "",
        remark: "",
        files: [{ n: f.name.replace(/\s+/g, "") + "-递交信.pdf", m: "320 KB" }],
        appr: ch.appr && accepted ? [{ n: "伦理批件-" + f.name.replace(/\s+/g, "") + ".pdf", m: "560 KB" }] : []
      };
    }

    function expandTask(t) {
      t.fileList = Object.keys(t.map).map(Number).sort(function (a, b) { return a - b; });
      t.siteList = t.sites.map(function (i) { return SITES[i]; });
      t.items = [];
      t.fileList.forEach(function (fid) {
        var f = fileOf(fid);
        var str = t.map[fid];
        for (var k = 0; k < t.sites.length; k++) {
          var si = t.sites[k];
          var st = +str.charAt(k);
          var r = {
            id: nextId++, taskId: t.id, fid: fid, si: si, st: st,
            subs: { ethics: null, institution: null },
            reason: "", user: ""
          };
          if (st === 2) {
            var a1 = ((fid * 3 + si * 5) % 7 !== 0);
            var a2 = ((fid * 3 + si * 5 + 2) % 7 !== 0);
            if (t.mode === "ethics" || t.mode === "both") { r.subs.ethics = makeSub("ethics", f, si, t, a1); }
            if (t.mode === "institution" || (t.mode === "both" && si % 3 === 0)) { r.subs.institution = makeSub("institution", f, si, t, a2); }
            r.user = ["李娜", "王芳", "张伟"][si % 3];
          }
          if (st === 0) {
            r.reason = fid === 5 ? "该中心不招募院外受试者，无需递交招募广告" : "该中心已退出项目，不再递交";
          }
          t.items.push(r);
          RECS.push(r);
        }
      });
    }

    TASKS.forEach(expandTask);

    /* 完成度：按递交项算；不递交不进分母；应递交为 0 时按 100% 处理 */
    function stat(list) {
      var o = { total: list.length, ok: 0, wait: 0, no: 0, acc: 0 };
      for (var i = 0; i < list.length; i++) {
        var r = list[i];
        if (r.st === 2) {
          o.ok++;
          if ((r.subs.ethics && r.subs.ethics.result) || (r.subs.institution && r.subs.institution.result)) { o.acc++; }
        } else if (r.st === 1) { o.wait++; }
        else { o.no++; }
      }
      o.due = o.ok + o.wait;
      o.pct = o.due ? Math.round((o.ok / o.due) * 100) : 100;
      return o;
    }

    function taskState(t) {
      var o = stat(t.items);
      if (o.wait === 0) { return "done"; }
      if (t.due < TODAY) { return "overdue"; }
      return "doing";
    }

    function centerItems(si) {
      var out = [];
      TASKS.forEach(function (t) {
        t.items.forEach(function (r) { if (r.si === si) { out.push(r); } });
      });
      return out;
    }

    function centerTasks(si) {
      return TASKS.filter(function (t) { return t.sites.indexOf(si) > -1; });
    }

    /* 渠道递交数：有多少个递交项在这一渠道上已递交 */
    function channelCount(list, k) {
      var n = 0;
      list.forEach(function (r) { if (r.subs[k] && r.subs[k].st === 2) { n++; } });
      return n;
    }

    function createTask(opts) {
      var maxId = 0;
      TASKS.forEach(function (t) { if (t.id > maxId) { maxId = t.id; } });
      var t = {
        id: maxId + 1,
        name: opts.name,
        owner: opts.owner || "李娜",
        created: TODAY,
        due: opts.due,
        remark: opts.remark || "",
        sites: opts.sites.slice(),
        mode: "both",
        map: {}
      };
      opts.files.forEach(function (fid) {
        var s = "";
        for (var i = 0; i < t.sites.length; i++) { s += "1"; }
        t.map[fid] = s;
      });
      expandTask(t);
      TASKS.unshift(t);
      return t;
    }

    /* 中心视角新增：只选文件，不选中心。内部仍生成一条单中心任务，中心界面只展示文件维度 */
    function createForSite(o) {
      var t = createTask({ name: o.name || ("中心递交 · " + SITES[o.si].no + " " + TODAY), due: o.due, files: o.files, sites: [o.si] });
      var chans = o.channel === "both" ? ["ethics", "institution"] : (o.channel ? [o.channel] : []);
      t.items.forEach(function (r) {
        chans.forEach(function (k) {
          if (r.subs[k]) { return; }
          r.subs[k] = {
            st: o.as ? 2 : 1,
            sub: k === "ethics" ? 6 : 2,
            ps: o.ps || o.due || "", pp: "", as: o.as || "", desc: "",
            form: "", other: "", rd: "", ap: "", result: "", rdesc: "",
            remark: o.remark || "",
            files: (o.letters || []).map(function (x) { return { n: x.n, m: x.m }; }),
            appr: []
          };
        });
        if (o.as) { r.st = 2; r.user = "李娜"; }
      });
      if (o.channel) { t.mode = o.channel === "both" ? "both" : o.channel; }
      return t;
    }

    /* 单元格 / 行内状态 */
    function cellState(r, overdue) {
      if (r.st === 0) { return { cls: "none", icon: "minus", label: "不递交" }; }
      if (r.st === 1) {
        return overdue
          ? { cls: "over", icon: "clock", label: "逾期未递交" }
          : { cls: "wait", icon: "circle-dashed", label: "待递交" };
      }
      var res = (r.subs.ethics && r.subs.ethics.result) || (r.subs.institution && r.subs.institution.result);
      return res
        ? { cls: "ok", icon: "check", label: "已递交 · " + res }
        : { cls: "sub", icon: "check", label: "已递交 · 待审查" };
    }

    /* 单条渠道记录的状态（矩阵两半格、表格渠道列） */
    function channelState(r, k) {
      var s = r.subs[k];
      if (!s || s.st === 0 || s.st === 3) { return { cls: "none", label: "未填写" }; }
      if (s.st === 2) {
        return s.result
          ? { cls: "ok", label: "已递交 · " + s.result }
          : { cls: "sub", label: "已递交 · 待审查" };
      }
      return { cls: "wait", label: "待递交" };
    }

    function subName(k, s) { var ch = CH[k]; return s && ch.sub[s.sub] ? ch.sub[s.sub] : "-"; }
    function formName(k, s) { var ch = CH[k]; return s && ch.form[s.form] ? ch.form[s.form] : "-"; }

    /* ---------------- 递交抽屉：一条递交项 × 两个渠道 ----------------
       批量编辑也用这一份表单：传入数组即可，表单内容和单个编辑完全一致，只是顶部为多个文件，
       保存时把同一份填写写入每个文件。单选时以该文件现有内容预填，多选时以第一个文件预填 */
    function edit(rr, done) {
      var K = window.K, F = window.F, I = C.I, esc = C.esc;
      var recs = Array.isArray(rr) ? rr.filter(Boolean) : [rr];
      var multi = recs.length > 1;
      var r = recs[0];
      var f = fileOf(r.fid), s = SITES[r.si], t = taskById(r.taskId);
      function emptySub(k) {
        var ch = CH[k];
        return {
          st: 0, sub: k === "ethics" ? 6 : 2, ps: addDays(t.created, 2), pp: addDays(t.created, 16), as: "",
          desc: "", form: "", other: "", rd: "", ap: "", result: "", rdesc: "", remark: "",
          files: [], appr: []
        };
      }
      function draft(k) {
        var src = r.subs[k];
        if (!src) { return emptySub(k); }
        var o = { st: src.st, files: (src.files || []).slice(), appr: (src.appr || []).slice() };
        ["sub", "ps", "pp", "as", "desc", "form", "other", "rd", "ap", "result", "rdesc", "remark"].forEach(function (x) { o[x] = src[x] || ""; });
        return o;
      }
      var d = {
        /* 批量编辑默认进入「已递交」，一打开就是完整表单；单个编辑沿用原逻辑，先选状态 */
        st: multi ? (r.st === 0 ? "0" : "2") : (r.st === 1 ? "" : String(r.st)),
        reason: r.reason || "",
        ch: "ethics",
        subs: { ethics: draft("ethics"), institution: draft("institution") }
      };
      var api;

      function chMeta() { return CH[d.ch]; }
      function field(n) { return document.getElementById("ed_" + n); }
      function val(n) {
        var el = field(n);
        if (!el) { return ""; }
        if (el.matches("[data-select]")) {
          var v = el.querySelector(".val");
          return v && !v.classList.contains("placeholder") ? v.textContent.trim() : "";
        }
        return el.value != null ? el.value.trim() : "";
      }
      function keyOf(map, label) {
        var k = Object.keys(map).filter(function (x) { return map[x] === label; })[0];
        return k || "";
      }
      function readChannel() {
        var cur = d.subs[d.ch];
        var ch = chMeta();
        if (field("sub")) { cur.sub = keyOf(ch.sub, val("sub")); }
        if (field("ps")) { cur.ps = val("ps"); }
        if (field("pp")) { cur.pp = val("pp"); }
        if (field("as")) { cur.as = val("as"); }
        if (field("desc")) { cur.desc = val("desc"); }
        if (field("form")) { cur.form = keyOf(ch.form, val("form")); }
        if (field("other")) { cur.other = val("other"); }
        if (field("rd")) { cur.rd = val("rd"); }
        if (field("ap")) { cur.ap = val("ap"); }
        if (field("result")) { cur.result = val("result"); }
        if (field("rdesc")) { cur.rdesc = val("rdesc"); }
        if (field("remark")) { cur.remark = val("remark"); }
      }
      function opt(v, title, desc, on) {
        return '<label><span class="check radio"><input type="radio" name="ed_s" value="' + v + '"' + (on ? " checked" : "") + '><span class="box"></span></span><span><b>' + title + "</b><small>" + desc + "</small></span></label>";
      }
      function tabState(k) {
        var cur = d.subs[k];
        if (cur.as) { return cur.result ? "ok" : "sub"; }
        return "none";
      }
      function tabs() {
        var st = tabState(d.ch);
        var stateTxt = st === "ok" ? "已出结果" : (st === "sub" ? "已递交，待出结果" : "尚未填写");
        return '<div class="ch-head"><span class="ch-lb">递交渠道</span>' +
          '<div class="seg ch-tabs" role="tablist">' + ["ethics", "institution"].map(function (k) {
            var ch = CH[k], sk = tabState(k), on = d.ch === k;
            return '<button type="button" class="' + (on ? "on" : "") + '" role="tab" aria-selected="' + on + '" data-chtab="' + k + '">' +
              '<i class="tab-dot ' + sk + '"></i>' + ch.label + "</button>";
          }).join("") + "</div>" +
          '<span class="ch-state">' + stateTxt + "</span></div>";
      }
      function filesBlock(k, label) {
        return '<div class="field full" style="margin-top:var(--form-gap-y)"><span class="label">' + label + '</span><div data-up="' + k + '">' +
          F.control({ field_type: "file", files: d.subs[d.ch][k], accept: "可上传多个附件，最多 10 个" }, "ed_" + k) + "</div></div>";
      }
      function channelBody() {
        var ch = chMeta(), cur = d.subs[d.ch];
        return '<div class="rv-sec">基本信息</div>' + F.group([
          { field_name: "sub", field_label: "递交类型", field_type: "select", value: cur.sub, field_options: Object.keys(ch.sub).map(function (k) { return { label: ch.sub[k], value: k }; }) },
          { field_name: "ps", field_label: "计划递交日期", field_type: "date", value: cur.ps },
          { field_name: "pp", field_label: "计划通过日期", field_type: "date", value: cur.pp },
          { field_name: "as", field_label: "实际递交日期", field_type: "date", value: cur.as },
          { field_name: "desc", field_label: "审查描述", field_type: "textarea", rows: 2, value: cur.desc }
        ], { cols: 2, prefix: "ed" }) +
          filesBlock("files", "递交信（可上传多个附件）") +
          '<div class="rv-sec" style="margin-top:20px">审查结果</div>' + F.group([
            { field_name: "form", field_label: "审查形式", field_type: "select", value: cur.form, field_options: Object.keys(ch.form).map(function (k) { return { label: ch.form[k], value: k }; }) }
          ].concat(d.ch === "ethics" && cur.form === "4" ? [{ field_name: "other", field_label: "其他审查形式", field_type: "text", value: cur.other }] : []).concat([
            { field_name: "rd", field_label: "审查日期", field_type: "date", value: cur.rd },
            { field_name: "ap", field_label: "实际通过日期", field_type: "date", value: cur.ap },
            { field_name: "result", field_label: "审查结果", field_type: "text", value: cur.result, placeholder: "如：同意 / 修改后同意 / 不同意" },
            { field_name: "rdesc", field_label: "结果描述", field_type: "textarea", rows: 2, value: cur.rdesc }
          ]), { cols: 2, prefix: "ed" }) +
          (ch.appr ? filesBlock("appr", "批件") : "") +
          '<div style="margin-top:var(--form-gap-y)">' + F.group([{ field_name: "remark", field_label: "备注", field_type: "textarea", rows: 2, value: cur.remark, placeholder: "选填" }], { cols: 1, prefix: "ed" }) + "</div>";
      }

      function body() {
        var b = multi
          ? '<div class="sm-context be-ctx"><span class="be-count">' + recs.length + "</span><div style=\"min-width:0\"><b>已选 " + recs.length + " 个文件</b><small>" +
              '<span class="site-no">' + s.no + "</span>" + esc(s.name) + '</small><div class="be-files">' + recs.map(function (x) {
                var xf = fileOf(x.fid);
                return '<span class="be-f"><span class="be-tag">' + esc(xf.tag) + "</span>" + esc(xf.name) + "</span>";
              }).join("") + "</div></div></div>"
          : '<div class="sm-context"><span class="file-ic pdf">' + esc(f.tag.slice(0, 2)) + "</span><div><b>" + esc(f.name) + "</b><small>" +
              '<span class="site-no">' + s.no + "</span>" + esc(s.name) + "</small></div></div>";
        b += '<div class="label">递交状态</div><div class="sm-choice">' +
          opt("2", "已递交", "按中心实际走的渠道填写伦理 / 机构表单", d.st === "2") +
          opt("0", "不递交", multi ? "这些文件都不递交到此中心，需要说明原因" : "这份文件不递交到此中心，需要说明原因", d.st === "0") +
          "</div>";
        if (d.st === "0") {
          b += F.group([{ field_name: "reason", field_label: "不递交原因", field_type: "textarea", field_required: 1, rows: 3, value: d.reason }], { cols: 1, prefix: "ed" });
        }
        if (d.st === "2") {
          b += tabs() + '<div class="ch-pane">' + channelBody() + "</div>" +
            '<div class="hint" style="margin-top:10px">只填其中一个渠道也可以，另一个渠道留空即可。' + (multi ? "保存后，以上内容会同样写入所选的 " + recs.length + " 个文件。" : "") + "</div>";
        }
        return b;
      }

      function redraw() {
        var bd = api.el.querySelector(".dlg-bd");
        bd.innerHTML = body();
        K.R(bd);
      }

      api = K.drawer({
        title: multi ? "批量编辑递交信息" : "递交信息",
        desc: multi ? "与单个编辑相同的表单，保存后应用到所选 " + recs.length + " 个文件" : "先有任务，实际递交时再补伦理 / 机构表单",
        icon: multi ? "pencil" : "send",
        width: 560,
        body: body(),
        okText: "保存",
        onOk: function () {
          var checked = api.el.querySelector('input[name="ed_s"]:checked');
          if (checked) { d.st = checked.value; }
          if (!d.st) { window.toast({ type: "danger", title: "请选择递交状态" }); return true; }
          if (d.st === "0") {
            d.reason = val("reason");
            if (!d.reason) { window.toast({ type: "danger", title: "请填写不递交原因" }); return true; }
            recs.forEach(function (x) {
              x.st = 0;
              x.reason = d.reason;
              x.subs = { ethics: null, institution: null };
              delete x.user;
            });
          } else {
            readChannel();
            var any = false, next = {};
            ["ethics", "institution"].forEach(function (k) {
              var cur = d.subs[k];
              var filled = cur.as || cur.result || cur.desc || (cur.files && cur.files.length) || (cur.appr && cur.appr.length);
              if (!filled) { next[k] = null; return; }
              next[k] = cur;
              if (cur.as) { any = true; }
            });
            if (!any) { window.toast({ type: "danger", title: "至少一个渠道需要填写实际递交日期" }); return true; }
            recs.forEach(function (x) {
              ["ethics", "institution"].forEach(function (k) {
                var cur = next[k];
                if (!cur) { x.subs[k] = null; return; }
                x.subs[k] = {
                  st: cur.as ? 2 : 1,
                  sub: +cur.sub || "", ps: cur.ps, pp: cur.pp, as: cur.as, desc: cur.desc,
                  form: +cur.form || "", other: cur.other, rd: cur.rd, ap: cur.ap,
                  result: cur.result, rdesc: cur.rdesc, remark: cur.remark,
                  files: (cur.files || []).map(function (z) { return { n: z.n, m: z.m }; }),
                  appr: CH[k].appr ? (cur.appr || []).map(function (z) { return { n: z.n, m: z.m }; }) : []
                };
              });
              x.st = 2;
              x.user = x.user || "李娜";
              delete x.reason;
            });
          }
          window.toast({ type: "success", title: multi ? "已批量保存 " + recs.length + " 个文件" : "保存成功", desc: (multi ? "" : f.name + " · ") + (d.st === "2" ? "已递交" : "不递交") });
          if (done) { done(); }
        }
      });

      api.el.addEventListener("change", function (e) {
        if (e.target.name === "ed_s") { d.st = e.target.value; redraw(); return; }
        if (e.target.id === "ed_form" && e.detail) { readChannel(); d.subs[d.ch].form = String(e.detail.value); redraw(); }
      });
      api.el.addEventListener("click", function (e) {
        var tab = e.target.closest("[data-chtab]");
        if (tab) {
          readChannel();
          d.ch = tab.getAttribute("data-chtab");
          redraw();
          return;
        }
        var u = e.target.closest("[data-up]");
        if (!u) { return; }
        var k = u.getAttribute("data-up"), cur = d.subs[d.ch];
        var rm = e.target.closest('button[aria-label="移除"]');
        if (rm) {
          cur[k].splice(Array.prototype.indexOf.call(u.querySelectorAll(".file-row"), rm.closest(".file-row")), 1);
        } else if (e.target.closest(".dropzone")) {
          if (cur[k].length >= 10) { window.toast({ type: "warning", title: "最多上传 10 个附件" }); return; }
          cur[k].push(k === "appr" ? { n: "伦理批件-" + (cur[k].length + 1) + ".pdf", m: "560 KB" } : { n: "递交信-" + (cur[k].length + 1) + ".pdf", m: "320 KB" });
        } else { return; }
        u.innerHTML = F.control({ field_type: "file", files: cur[k], accept: "可上传多个附件，最多 10 个" }, "ed_" + k);
        K.R(u);
      });
    }

    return {
      TODAY: TODAY,
      SITES: SITES,
      FILES: FILES,
      TASKS: TASKS,
      RECS: RECS,
      CH: CH,
      CHANNEL_KEYS: ["ethics", "institution"],
      stateMeta: {
        doing: { label: "进行中", cls: "info" },
        overdue: { label: "已逾期", cls: "danger" },
        done: { label: "已完成", cls: "success" }
      },
      fileOf: fileOf,
      taskById: taskById,
      byId: byId,
      stat: stat,
      taskState: taskState,
      centerItems: centerItems,
      centerTasks: centerTasks,
      channelCount: channelCount,
      createTask: createTask,
      createForSite: createForSite,
      cellState: cellState,
      channelState: channelState,
      subName: subName,
      formName: formName,
      edit: edit,
      addDays: addDays,
      diffDays: diffDays
    };
  }

  window.SUB = function () {
    if (!model) { model = build(); }
    return model;
  };
})();
