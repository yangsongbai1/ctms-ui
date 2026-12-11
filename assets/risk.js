/* ==========================================================================
   CTMS risk.js · 风险管理三页（风险登记表 / 风险发生记录 / 风险审批）共用的数据与弹窗
   --------------------------------------------------------------------------
   数据字段对应 types/risk.ts；枚举对应 risk_management/const.ts、risk_approval/const.ts
   弹窗对应：
     _components/RiskEmergencyForm.tsx     风险发生登记（新增 / 编辑 / 查看 / 审批查看）
     _components/RiskStatusDialog.tsx      关闭风险 / 开放风险（原因必填）
     _components/RiskOperationHistory.tsx  状态变更历史
     UnifiedApproval/SubmitApproval        发起审批（选择审批流程 + 审批原因 + 电子签名）
     UnifiedApproval/UnifiedApproval       审批（备注；通过 / 拒绝，拒绝时备注必填）
     UnifiedApproval/WithdrawApproval      撤销审批
     BatchApproval                         批量审批（最多 50 条，备注必填）
   Requires: kit.js (K), fields.js (F), approval.js (APPR), shell.js (toast / pop)
   ========================================================================== */
(function () {
  "use strict";
  var K = window.K, F = window.F, I = K.I, esc = K.esc;
  var NOW = "2026-11-27 10:24:36", TODAY = "2026-11-27", ME = "李娜";

  /* ---------------- 样式（三页共用，前缀 rk-）---------------- */
  var css = [
    ".rk-kv{display:grid;grid-template-columns:repeat(var(--cols,3),minmax(0,1fr));gap:14px 24px}",
    ".rk-kv .k{font-size:12px;color:var(--subtle-foreground)}",
    ".rk-kv .v{margin-top:4px;font-size:13px;line-height:1.65;white-space:pre-wrap;overflow-wrap:anywhere}",
    ".rk-kv .v.nil{color:var(--gray-400)}",
    ".rk-kv .full{grid-column:1/-1}",
    ".rk-sec+.rk-sec{margin-top:18px;padding-top:16px;border-top:1px solid var(--divider)}",
    ".rk-sec>h4{display:flex;align-items:center;gap:8px;margin:0 0 12px;font-size:13px;font-weight:600;color:var(--gray-800)}",
    ".rk-sec>h4 .ic{color:var(--primary-text)}",
    ".rk-link{margin-top:8px;padding:10px 12px;border-radius:var(--radius);background:var(--sub-surface);border:1px solid var(--divider)}",
    ".rk-link.nil{display:flex;align-items:center;gap:8px;color:var(--subtle-foreground);font-size:12px}",
    ".rk-link .meta-line{margin-bottom:6px}",
    ".rk-link p{margin:0;font-size:13px;line-height:1.6;color:var(--gray-700);white-space:pre-wrap}",
    ".rk-num{font:500 12px/1 var(--font-num);color:var(--gray-700);white-space:nowrap}",
    ".rk-cat{display:inline-flex;align-items:center;height:20px;padding:0 8px;border-radius:10px;font-size:12px;background:var(--muted);color:var(--gray-700);white-space:nowrap}",
    ".rk-desc{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;white-space:normal;line-height:1.5;max-width:420px}",
    ".rk-files{display:flex;flex-direction:column;gap:6px}",
    ".rk-meter{display:flex;align-items:center;gap:10px;font-size:12px}",
    ".rk-meter+.rk-meter{margin-top:8px}",
    ".rk-meter .k{width:64px;color:var(--muted-foreground)}",
    ".rk-meter .bars{display:flex;gap:3px;flex:1}",
    ".rk-meter .bars i{flex:1;height:6px;border-radius:3px;background:var(--gray-150)}",
    ".rk-meter .bars i.on{background:var(--teal-500)}",
    ".rk-meter .lv{width:16px;text-align:right;font-weight:600}",
    ".rk-rate{display:flex;align-items:center;gap:12px;padding:12px;border-radius:var(--radius);margin-bottom:14px;background:var(--sub-surface);border:1px solid var(--divider)}",
    ".rk-rate .big{width:44px;height:44px;border-radius:12px;display:grid;place-items:center;font-size:18px;font-weight:700}",
    ".rk-rate .big.l0{background:var(--neutral-bg);color:var(--neutral-text)}",
    ".rk-rate .big.l1{background:var(--warning-bg);color:var(--warning-text)}",
    ".rk-rate .big.l2{background:var(--danger-bg);color:var(--danger-text)}",
    ".rk-rate .big.none{background:var(--muted);color:var(--gray-400);font-size:14px}",
    ".rk-rate .t1{font-weight:600}.rk-rate .t2{font-size:12px;color:var(--muted-foreground);margin-top:2px}",
    ".rk-rate.pop-in .big{animation:rkPop .38s var(--ease-spring)}",
    "@keyframes rkPop{0%{transform:scale(.7);opacity:.3}100%{transform:scale(1);opacity:1}}",
    ".rk-mx{display:grid;grid-template-columns:auto repeat(3,minmax(0,1fr));gap:3px;margin-top:14px;font-size:11px}",
    ".rk-mx .ax{display:flex;align-items:center;justify-content:center;color:var(--subtle-foreground);padding:0 4px}",
    ".rk-mx .c{height:30px;border-radius:5px;display:grid;place-items:center;font-weight:600;border:2px solid transparent}",
    ".rk-mx .c.l0{background:var(--neutral-bg);color:var(--neutral-text)}",
    ".rk-mx .c.l1{background:var(--warning-bg);color:var(--warning-text)}",
    ".rk-mx .c.l2{background:var(--danger-bg);color:var(--danger-text)}",
    ".rk-mx .c.cur{border-color:var(--foreground);box-shadow:0 0 0 2px var(--card) inset}",
    ".rk-mx-cap{margin-top:6px;font-size:11px;color:var(--subtle-foreground);text-align:center}"
  ].join("\n");
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  /* ---------------- 枚举 ---------------- */
  var ST = { 0: ["danger", "开放", "outline"], 1: ["", "关闭"] };                          // RiskStatusOptions
  var RT = { 0: ["", "低"], 1: ["warning", "中"], 2: ["danger", "高"] };                   // RiskSeverityOptions（风险评级）
  var LV3 = { 2: "高", 1: "中", 0: "低" };
  var ASPECT = { 0: "质量", 1: "成本", 2: "进度" };                                        // RiskImpactAspectEnum
  var LEVEL = { 1: "系统层面", 4: "试验层面" };                                            // project_risk_level
  var AP = {                                                                               // ApprovalStatusOptions
    0: ["", "待审批"], 1: ["warning", "审批中"], 2: ["success", "已通过"], 3: ["danger", "已拒绝"], 4: ["", "已撤回"], 5: ["", "已终止"],
    6: ["warning", "编辑申请审批中"], 7: ["info", "编辑申请已通过"], 8: ["danger", "编辑申请已拒绝"], 9: ["", "编辑申请已撤回"]
  };
  var AQ = { 1: ["warning", "待审批"], 2: ["success", "已通过"], 3: ["danger", "已拒绝"] };     // ApprovalStatusQueryOptions（审批列表）
  var BT = {                                                                               // RiskBusinessTypeOptions
    risk_register_add: "风险登记", risk_register_update: "风险登记编辑",
    risk_occurrence_add: "风险发生", risk_occurrence_add_important: "风险发生", risk_occurrence_update: "风险发生编辑"
  };
  /* canEditRiskRegister / shouldShowEditPrompt / 审批中（显示撤销、禁用编辑）*/
  var canSubmit = function (a) { return a === 0 || a === 3 || a === 4 || a === 7; };
  var needEditAppr = function (a) { return a === 2 || a === 8 || a === 9; };
  var approving = function (a) { return a === 1 || a === 6; };
  function editPrompt(a) {
    return a === 2 ? "该风险已审批通过，如需修改请申请编辑" : a === 8 ? "编辑申请已拒绝，如需修改请重新申请" : a === 9 ? "编辑申请已撤回，如需修改请重新申请" : "当前状态不可编辑";
  }

  /* ---------------- 风险分类（store/riskCategoryStore，来自 riskGetRiskCategoryList）---------------- */
  var CATS = [
    { id: 1, name: "受试者安全" }, { id: 2, name: "数据质量" }, { id: 3, name: "方案依从性" }, { id: 4, name: "中心运营" },
    { id: 5, name: "试验用药品管理" }, { id: 6, name: "法规与伦理" }, { id: 7, name: "进度与预算" }
  ];

  /* ---------------- 风险登记表（RiskGetRiskRegisterDetailItems）---------------- */
  var REGS = [
    { id: 1, num: "RSK-2026-001", st: 0, ap: 2, cat: 1, lvl: 4, date: "2026-03-12", by: "李娜",
      desc: "受试者发生严重不良事件（SAE）后，研究中心未在获知后 24 小时内上报申办方。",
      causes: "研究者对 SAE 上报时限理解不一致；夜间及节假日缺少值班 CRC；中心内部上报链条过长。",
      asp: 0, impact: "可能导致药监部门检查发现严重缺陷，影响受试者安全性评价与数据可信度。", sev: 2, prob: 1, det: 1,
      explore: "每周核对 EDC 不良事件页与原始病历；监查访视时对 SAE 页面做 100% SDV。",
      mitig: "对全体研究者与 CRC 进行 SAE 上报再培训；建立中心 SAE 值班表与上报提醒。",
      trig: "单中心 1 个月内发生 ≥1 例 SAE 超时上报；或全项目累计超时上报 ≥3 例。" },
    { id: 2, num: "RSK-2026-002", st: 0, ap: 1, cat: 2, lvl: 4, date: "2026-04-08", by: "王芳",
      desc: "EDC 数据录入延迟，访视结束后超过 5 个工作日仍未完成录入。",
      causes: "CRC 同时负责多个项目，工作量饱和；部分中心网络不稳定。", asp: 2, impact: "影响数据清理进度与中期分析时间节点。", sev: 1, prob: 2, det: 0,
      explore: "EDC 系统每日生成录入延迟报表，CRA 每周跟进。", mitig: "与中心协商增派 CRC；对延迟超过 10 天的中心发送书面提醒。", trig: "单中心录入延迟率连续 2 周超过 20%。" },
    { id: 3, num: "RSK-2026-003", st: 0, ap: 6, cat: 5, lvl: 1, date: "2026-05-20", by: "李娜",
      desc: "试验用药品冷链运输过程中温度超出 2–8 °C 范围。",
      causes: "物流供应商温控设备故障；转运交接等待时间过长。", asp: 0, impact: "受影响批次药品需隔离评估，可能导致受试者给药中断。", sev: 2, prob: 1, det: 2,
      explore: "每批次运输附带温度记录仪，到货 24 小时内上传温度曲线。", mitig: "启用备用物流供应商；中心药房设置温度报警。", trig: "任一批次温度偏离持续超过 30 分钟。" },
    { id: 4, num: "RSK-2026-004", st: 0, ap: 0, cat: 4, lvl: 4, date: "2026-11-20", by: "张伟",
      desc: "07 中心主要研究者（PI）更换，中心启动可能延期。", causes: "原 PI 调岗；新 PI 资质文件准备与伦理备案周期较长。", asp: 2, impact: "", sev: 1, prob: 0, det: 1,
      explore: "每周确认新 PI 资质文件准备进度。", mitig: "提前准备 PI 变更所需文件清单；协调伦理委员会加快备案。", trig: "启动访视推迟超过 4 周。" },
    { id: 5, num: "RSK-2026-005", st: 0, ap: 3, cat: 3, lvl: 4, date: "2026-06-02", by: "张伟",
      desc: "受试者访视超窗率高于 10%。", causes: "部分受试者居住地距离中心较远；访视排期与节假日冲突。", asp: 0, impact: "超窗数据可能被排除在符合方案集之外。", sev: 1, prob: 1, det: 0,
      explore: "每月统计各中心访视超窗率。", mitig: "提供交通补贴；CRC 提前一周电话提醒访视。", trig: "单中心月度超窗率 >10%。",
      rej: "超窗率阈值需与统计师确认后再提交。" },
    { id: 6, num: "RSK-2026-006", st: 1, ap: 2, cat: 6, lvl: 1, date: "2026-02-15", by: "王芳",
      desc: "伦理委员会批件有效期即将到期，未及时提交跟踪审查。", causes: "批件到期提醒未纳入项目计划。", asp: 2, impact: "批件过期期间不得入组新受试者。", sev: 1, prob: 0, det: 0,
      explore: "在项目里程碑中维护批件到期日，提前 60 天提醒。", mitig: "提前 2 个月提交跟踪审查材料。", trig: "批件到期前 30 天仍未提交跟踪审查。" },
    { id: 7, num: "RSK-2026-007", st: 0, ap: 8, cat: 7, lvl: 1, date: "2026-07-11", by: "王芳",
      desc: "中心研究费付款延迟，影响中心配合度。", causes: "申办方付款审批周期长；发票信息不全被退回。", asp: 1, impact: "中心可能暂停新受试者筛选。", sev: 0, prob: 1, det: 1,
      explore: "每月核对付款计划与实际付款。", mitig: "提前收集发票信息；与申办方财务约定付款时限。", trig: "付款延迟超过 30 天。", erej: "影响方面应保持为「成本」，无需调整。" },
    { id: 8, num: "RSK-2026-008", st: 0, ap: 4, cat: 1, lvl: 4, date: "2026-11-05", by: "李娜",
      desc: "盲态药品编号错发，可能导致非预期揭盲。", causes: "药品编号与随机号人工核对；药房人员轮换。", asp: 0, impact: "破坏盲态，影响试验结果有效性。", sev: 2, prob: 0, det: 2,
      explore: "IWRS 发药记录与药房登记每周比对。", mitig: "发药时双人核对；药房人员上岗前完成 IWRS 培训。", trig: "发生 1 例错发。" },
    { id: 9, num: "RSK-2026-009", st: 0, ap: 7, cat: 2, lvl: 1, date: "2026-08-19", by: "张伟",
      desc: "中心实验室检测参考值范围更新后未同步至 EDC。", causes: "实验室变更通知未纳入数据管理流程。", asp: 0, impact: "实验室异常值判定错误，可能漏报不良事件。", sev: 1, prob: 1, det: 2,
      explore: "每季度向各中心收集最新参考值范围。", mitig: "数据管理计划中增加参考值变更流程。", trig: "发现 1 次参考值不一致。" },
    { id: 10, num: "RSK-2026-010", st: 1, ap: 9, cat: 4, lvl: 4, date: "2026-01-22", by: "王芳",
      desc: "中心 CRC 人员流动导致工作交接不完整。", causes: "SMO 人员流动率高；缺少交接清单。", asp: 2, impact: "文件缺失、访视遗漏。", sev: 0, prob: 1, det: 0,
      explore: "CRA 每次监查确认 CRC 人员是否变动。", mitig: "制定 CRC 交接清单并要求 SMO 执行。", trig: "单中心半年内更换 CRC ≥2 次。" },
    { id: 11, num: "RSK-2026-011", st: 0, ap: 1, cat: 3, lvl: 4, date: "2026-11-18", by: "张伟",
      desc: "研究中心使用了已失效版本的知情同意书。", causes: "知情同意书版本更新后，中心未及时回收旧版。", asp: 0, impact: "受试者需重新签署知情同意书，可能涉及伦理报告。", sev: 2, prob: 0, det: 1,
      explore: "监查访视时核对每位受试者签署的 ICF 版本。", mitig: "版本更新后 5 个工作日内完成中心旧版回收确认。", trig: "发现 1 例使用旧版 ICF。" },
    { id: 12, num: "RSK-2026-012", st: 0, ap: 2, cat: 7, lvl: 1, date: "2026-09-03", by: "李娜",
      desc: "整体入组速度低于计划 30%，可能影响项目整体进度。", causes: "竞争性试验较多；入排标准较严。", asp: 2, impact: "末例入组时间可能推迟 3 个月以上。", sev: 1, prob: 2, det: 1,
      explore: "每两周对比实际与计划入组曲线。", mitig: "评估新增中心；开展受试者招募宣传。", trig: "连续 2 个月入组完成率 <70%。" }
  ];

  /* ---------------- 风险发生记录（RiskGetRiskOccurrenceListItems + 详情字段）---------------- */
  var OCCS = [
    { id: 1, num: "OCC-2026-001", reg: 1, key: 1, ap: 2, by: "李娜", date: "2026-04-17", notify: "2026-04-18", done: 0, doneTime: "2026-04-30",
      measures: "立即补报 SAE 并向申办方书面说明延迟原因；对中心全体研究人员进行 SAE 上报流程再培训。", owner: "张伟（PI）\n李娜（CRA）",
      eval: "培训后 6 个月内该中心未再发生超时上报，措施有效。", files: [{ n: "SAE补报回执.pdf", m: "312 KB" }, { n: "SAE上报再培训签到表.pdf", m: "1.2 MB" }] },
    { id: 2, num: "OCC-2026-002", reg: 1, key: 1, ap: 1, by: "王芳", date: "2026-10-09", notify: "2026-10-10", done: 1,
      measures: "SAE 再次超时上报：已于获知后 31 小时补报；启动根因分析。", owner: "王芳（CRA）\n陈静（PM）",
      follow: "每周检查中心 SAE 值班表执行情况，11 月底前完成根因分析报告。", files: [{ n: "SAE补报回执-1009.pdf", m: "298 KB" }] },
    { id: 3, num: "OCC-2026-003", reg: 2, key: 0, ap: 2, by: "王芳", date: "2026-05-06", notify: null, done: 0, doneTime: "2026-05-20",
      measures: "向 03 中心发送书面提醒，协调 SMO 临时增派 CRC。", owner: "陈静（PM）", eval: "两周内补录完成，录入延迟率降至 5%。", files: [] },
    { id: 4, num: "OCC-2026-004", reg: 2, key: 0, ap: 2, by: "张伟", date: "2026-08-14", notify: "2026-08-15", done: 0, doneTime: "2026-08-29",
      measures: "05 中心网络故障期间改为纸质 CRF 暂存，恢复后集中录入。", owner: "张伟（CRA）", eval: "已全部补录并完成核查。", files: [{ n: "05中心补录清单.xlsx", m: "46 KB", k: "xls" }] },
    { id: 5, num: "OCC-2026-005", reg: 2, key: 0, ap: 0, by: "王芳", date: "2026-11-12", notify: "2026-11-13", done: 1,
      measures: "08 中心 11 月访视录入延迟，已电话沟通并约定补录时间。", owner: "王芳（CRA）", follow: "11 月 30 日前复核补录情况。", files: [] },
    { id: 6, num: "OCC-2026-006", reg: 3, key: 1, ap: 6, by: "李娜", date: "2026-06-25", notify: "2026-06-25", done: 0, doneTime: "2026-07-10",
      measures: "隔离受影响批次 B2306；启动温度偏离调查并申请申办方质量部评估。", owner: "李娜（CRA）\n周强（药品管理员）",
      eval: "评估结论为可继续使用，已解除隔离。", files: [{ n: "温度偏离调查报告.pdf", m: "2.4 MB" }, { n: "运输温度曲线.png", m: "860 KB", k: "img" }] },
    { id: 7, num: "OCC-2026-007", reg: 5, key: 0, ap: 1, by: "张伟", date: "2026-07-30", notify: "2026-08-01", done: 1,
      measures: "对超窗受试者进行方案偏离登记；调整后续访视排期。", owner: "张伟（CRA）", follow: "持续跟踪 02 中心访视排期，每月汇报超窗率。", files: [] },
    { id: 8, num: "OCC-2026-008", reg: 5, key: 0, ap: 3, by: "张伟", date: "2026-11-03", notify: null, done: 1,
      measures: "11 月 2 例受试者访视超窗，已登记方案偏离。", owner: "张伟（CRA）", follow: "与中心讨论交通补贴方案。", files: [] },
    { id: 9, num: "OCC-2026-009", reg: 12, key: 0, ap: 2, by: "李娜", date: "2026-10-21", notify: "2026-10-22", done: 0, doneTime: "2026-11-15",
      measures: "新增 2 家备选中心并启动可行性评估；上线患者招募海报。", owner: "陈静（PM）", eval: "11 月入组完成率回升至 82%。", files: [{ n: "备选中心可行性评估.docx", m: "128 KB", k: "doc" }] },
    { id: 10, num: "OCC-2026-010", reg: 9, key: 0, ap: 4, by: "张伟", date: "2026-11-21", notify: "2026-11-22", done: 1,
      measures: "发现 04 中心肝功能参考值未更新，已通知数据管理更新 EDC 配置。", owner: "张伟（CRA）\n孙丽（DM）", follow: "更新后复核历史数据的异常值判定。", files: [] }
  ];

  /* ---------------- 审批记录（RiskGetApprovalListItems）：business_id 指向风险登记或发生记录 ---------------- */
  var APPRS = [
    { aid: 1051, bt: "risk_occurrence_add", bid: 7, st: 1, user: "张伟", time: "2026-11-26 15:47:19", remark: "02 中心访视超窗发生登记" },
    { aid: 1050, bt: "risk_occurrence_update", bid: 6, st: 1, user: "李娜", time: "2026-11-26 10:02:45", remark: "补充冷链温度偏离调查结论" },
    { aid: 1049, bt: "risk_occurrence_add_important", bid: 2, st: 1, user: "王芳", time: "2026-11-25 11:30:02", remark: "SAE 再次超时上报，属关键问题" },
    { aid: 1048, bt: "risk_register_add", bid: 11, st: 1, user: "张伟", time: "2026-11-25 14:08:51", remark: "监查发现 ICF 版本使用错误风险" },
    { aid: 1047, bt: "risk_register_update", bid: 3, st: 1, user: "李娜", time: "2026-11-24 09:15:33", remark: "物流供应商已更换，需更新减缓策略" },
    { aid: 1046, bt: "risk_register_add", bid: 2, st: 1, user: "王芳", time: "2026-11-23 16:42:10", remark: "新识别风险：EDC 录入延迟" },
    { aid: 1045, bt: "risk_register_update", bid: 9, st: 2, user: "张伟", time: "2026-11-10 09:20:14", remark: "补充参考值变更流程" },
    { aid: 1044, bt: "risk_occurrence_add", bid: 9, st: 2, user: "李娜", time: "2026-10-22 13:05:40", remark: "入组进度风险发生登记" },
    { aid: 1043, bt: "risk_register_add", bid: 12, st: 2, user: "李娜", time: "2026-09-03 10:11:27", remark: "入组速度风险登记" },
    { aid: 1042, bt: "risk_occurrence_add", bid: 3, st: 2, user: "王芳", time: "2026-05-07 08:56:02", remark: "03 中心录入延迟发生登记" },
    { aid: 1041, bt: "risk_occurrence_add_important", bid: 1, st: 2, user: "李娜", time: "2026-04-18 17:32:45", remark: "SAE 超时上报，属关键问题" },
    { aid: 1040, bt: "risk_register_add", bid: 1, st: 2, user: "李娜", time: "2026-03-12 10:20:00", remark: "新识别 SAE 上报风险" },
    { aid: 1039, bt: "risk_occurrence_add", bid: 8, st: 3, user: "张伟", time: "2026-11-04 17:05:41", remark: "11 月访视超窗登记" },
    { aid: 1038, bt: "risk_register_update", bid: 7, st: 3, user: "王芳", time: "2026-10-15 13:40:22", remark: "调整付款延迟风险的影响方面" },
    { aid: 1037, bt: "risk_register_add", bid: 5, st: 3, user: "张伟", time: "2026-06-03 09:12:30", remark: "访视超窗风险登记" }
  ];

  /* ---------------- 状态变更历史（riskGetRiskOperationHistory）---------------- */
  var OPS = {
    6: [{ a: "off", user: "王芳", time: "2026-09-30 17:20:11", remark: "伦理跟踪审查批件已获取，有效期延长至 2027-09，风险已消除。" }],
    10: [
      { a: "off", user: "王芳", time: "2026-10-12 11:05:32", remark: "SMO 已执行交接清单，近 3 个月无人员变动。" },
      { a: "on", user: "陈静", time: "2026-07-02 09:40:18", remark: "06 中心再次更换 CRC，重新开放跟踪。" },
      { a: "off", user: "王芳", time: "2026-05-18 16:22:07", remark: "交接清单已发布。" }
    ],
    1: [{ a: "on", user: "陈静", time: "2026-10-10 08:31:44", remark: "SAE 再次超时上报，重新开放风险。" }, { a: "off", user: "李娜", time: "2026-07-01 14:12:09", remark: "培训完成且 2 个月内无超时上报。" }]
  };

  /* ---------------- 审批流程（SubmitApproval 根据 approval_type 拉取 workflow；step: [类型 0发起/1审批/2抄送, 人员, 方式 0或签/1会签, 是否签名]）---------------- */
  var WF = {
    register: [
      { id: 11, name: "风险登记标准审批", steps: [[0, "项目成员"], [1, "陈静（项目经理）", 0, 0], [2, "质量保证部"]] },
      { id: 12, name: "高风险登记审批（含 QA 电子签名）", sign: 1, steps: [[0, "项目成员"], [1, "陈静（项目经理）", 0, 0], [1, "赵敏（QA）", 0, 1], [2, "申办方项目负责人"]] }
    ],
    occ: [{ id: 21, name: "非关键问题审批", steps: [[0, "项目成员"], [1, "陈静（项目经理）", 0, 0]] }],
    key: [{ id: 31, name: "关键问题审批（项目经理 → 医学 → QA）", sign: 1, steps: [[0, "项目成员"], [1, "陈静（项目经理）", 0, 0], [1, "刘洋（医学经理）、赵敏（QA）", 1, 1], [2, "申办方医学负责人"]] }],
    edit: [{ id: 41, name: "编辑申请审批", steps: [[0, "项目成员"], [1, "陈静（项目经理）", 0, 0]] }]
  };
  var STEP = { 0: "发起", 1: "审批", 2: "抄送" }, MODE = { 0: "或签（一人审批即可）", 1: "会签（所有人审批）" };

  /* ---------------- 工具 ---------------- */
  var regOf = function (id) { return REGS.filter(function (x) { return x.id === +id; })[0]; };
  var occOf = function (id) { return OCCS.filter(function (x) { return x.id === +id; })[0]; };
  var catName = function (id) { var c = CATS.filter(function (x) { return x.id === +id; })[0]; return c ? c.name : "未分类"; };
  var catTag = function (id) { return '<span class="rk-cat">' + esc(catName(id)) + "</span>"; };
  /* 风险评级由后端 riskCalculateRiskRating 计算；设计稿用演示规则：三项等级之和 ≥4 为高，≥2 为中，其余为低 */
  function rateOf(s, p, d) {
    if (s && typeof s === "object") { d = s.det; p = s.prob; s = s.sev; }
    if (s === "" || p === "" || d === "" || s == null || p == null || d == null) return null;
    var t = +s + +p + +d; return t >= 4 ? 2 : t >= 2 ? 1 : 0;
  }
  var rateBadge = function (v) { return v == null ? '<span class="subtle">—</span>' : K.status(RT, v); };
  var occsOf = function (regId) { return OCCS.filter(function (o) { return o.reg === +regId; }).sort(function (a, b) { return a.date < b.date ? 1 : -1; }); };
  var cut = function (s, n) { s = String(s || ""); return s.length > n ? s.slice(0, n) + "…" : s; };
  function kv(items, cols) {
    return '<div class="rk-kv" style="--cols:' + (cols || 3) + '">' + items.filter(Boolean).map(function (x) {
      var v = x[1], empty = v == null || v === "";
      return '<div class="' + (x[2] ? "full" : "") + '"><div class="k">' + esc(x[0]) + '</div><div class="v' + (empty ? " nil" : "") + '">' + (empty ? "—" : x[3] ? v : esc(v)) + "</div></div>";
    }).join("") + "</div>";
  }
  function sec(title, icon, body) { return '<div class="rk-sec"><h4>' + I(icon, 15) + esc(title) + "</h4>" + body + "</div>"; }

  /* 审批历史（getApprovalLogByBusiness → ApprovalTimeline）*/
  function logsOf(r, kind) {
    var a = r.ap, name = kind === "reg" ? "风险登记审批" : r.key === 1 ? "关键问题审批" : "非关键问题审批", who = r.by || ME;
    if (a === 0) return [];
    var t0 = r.date + " 10:20:00", t1 = r.date + " 16:05:12";
    var L = [{ t: who + " 发起「" + name + "」", d: t0, tone: "info", icon: "send" }];
    if (a === 1) L.push({ t: "等待 陈静（项目经理）审批", d: "审批中", tone: "warning", icon: "clock-3" });
    if (a === 3) L.push({ t: "陈静（项目经理）拒绝", d: t1, tone: "danger", icon: "x", q: esc(r.rej || "风险描述不够具体，请补充触发条件后重新提交。") });
    if (a === 4) L.push({ t: who + " 撤销审批", d: r.date + " 11:02:40", tone: "", icon: "undo-2" });
    if (a === 5) L.push({ t: "审批流程已终止", d: t1, tone: "", icon: "ban" });
    if (a === 2 || a >= 6) L.push({ t: "陈静（项目经理）通过", d: t1, tone: "success", icon: "check", q: "同意" });
    if (a >= 6) {
      L.push({ t: who + " 发起「编辑审批」", d: "2026-11-20 09:30:00", tone: "info", icon: "file-pen-line" });
      if (a === 6) L.push({ t: "等待 陈静（项目经理）审批编辑申请", d: "审批中", tone: "warning", icon: "clock-3" });
      if (a === 7) L.push({ t: "陈静（项目经理）通过编辑申请", d: "2026-11-20 14:12:51", tone: "success", icon: "check", q: "同意修改，修改后请重新提交审批。" });
      if (a === 8) L.push({ t: "陈静（项目经理）拒绝编辑申请", d: "2026-11-20 14:12:51", tone: "danger", icon: "x", q: esc(r.erej || "当前内容无需调整。") });
      if (a === 9) L.push({ t: who + " 撤销编辑申请", d: "2026-11-21 08:45:03", tone: "", icon: "undo-2" });
    }
    return L;
  }

  /* 发起审批时的标题 / 审批流 / 业务类型（页面里的 SubmitApproval 配置）*/
  function submitInfo(r, kind) {
    if (needEditAppr(r.ap)) return { title: "编辑审批", wf: "edit", bt: kind === "reg" ? "risk_register_update" : "risk_occurrence_update", ap: 6 };
    if (kind === "reg") return { title: "风险登记审批", wf: "register", bt: "risk_register_add", ap: 1 };
    return r.key === 1 ? { title: "关键问题审批", wf: "key", bt: "risk_occurrence_add_important", ap: 1 } : { title: "非关键问题审批", wf: "occ", bt: "risk_occurrence_add", ap: 1 };
  }
  /* 审批结果回写：登记/发生的新建审批 → 已通过/已拒绝；编辑审批 → 编辑申请已通过/已拒绝 */
  function decide(a, action) {
    a.st = action === "approve" ? 2 : 3;
    var rec = /register/.test(a.bt) ? regOf(a.bid) : occOf(a.bid), upd = /update/.test(a.bt);
    if (rec) rec.ap = upd ? (action === "approve" ? 7 : 8) : (action === "approve" ? 2 : 3);
  }
  function emptyHtml(icon, t, d) { return '<div class="empty" style="padding:28px 0"><span class="e-art">' + I(icon, 22) + "</span><h4>" + esc(t) + "</h4><p>" + esc(d) + "</p></div>"; }
  var CLOSE_FT = '<button type="button" class="btn primary" data-x>关闭</button>';

  /* ---------------- 审批弹窗：统一使用 approval.js（APPR）---------------- */
  var A = window.APPR;
  function submitDlg(o) { return A.submit(Object.assign({ workflows: WF[o.wf] }, o)); }
  var withdrawDlg = A.withdraw, approveDlg = A.approve;

  function batchDlg(rows, onDone) {
    var n = rows.length, sign = rows.some(function (r) { return r.bt === "risk_occurrence_add_important"; });
    var list = '<div class="subcard" style="padding:4px 10px;max-height:172px;overflow:auto;margin-bottom:var(--form-gap-y)">' + rows.map(function (r) {
      return '<div class="row" style="gap:8px;height:30px;font-size:12px;border-bottom:1px solid var(--divider)"><span class="rk-cat">' + esc(BT[r.bt]) + '</span><span class="rk-num">' + esc(r.num) + '</span><span class="truncate subtle" style="min-width:0;flex:1">' + esc(r.desc) + "</span></div>";
    }).join("") + "</div>";
    return approveDlg({ title: "批量审批（" + n + "条）", desc: "已选择 " + n + " 条待审批", need: "both", batch: true, sign: sign, summary: list,
      files: sign ? ["关键问题审批文件"] : [], onDone: onDone, doneDesc: n + " 条风险审批" });
  }

  /* ---------------- 关闭 / 开放风险（RiskStatusDialog）---------------- */
  function statusDlg(r, onOk) {
    var off = r.st === 0, t = off ? "关闭风险" : "开放风险", lb = off ? "关闭原因" : "开放原因";
    return K.dialog({ title: t, desc: esc(r.num) + " · " + esc(cut(r.desc, 26)), icon: off ? "octagon-x" : "circle-check", tone: off ? "danger" : "", okText: "确认",
      body: '<div class="alert' + (off ? " warning" : "") + '" style="margin-bottom:14px">' + I(off ? "triangle-alert" : "info", 15) + "<span>" + (off ? "关闭后该风险不再计入「开放风险」，如再次出现可重新开放。" : "重新开放后该风险重新计入「开放风险」并恢复跟踪。") + "</span></div>" +
        '<div class="form-grid" style="--cols:1">' + F.field({ field_name: "remark", field_label: lb, field_type: "textarea", field_required: 1, rows: 4, placeholder: "请输入" + lb }, { prefix: "rs" }) + "</div>",
      onOk: function () {
        (OPS[r.id] = OPS[r.id] || []).unshift({ a: off ? "off" : "on", user: ME, time: NOW, remark: document.getElementById("rs_remark").value.trim() });
        r.st = off ? 1 : 0;
        if (onOk) onOk(r);
        window.toast({ type: "success", title: t + "成功", desc: r.num });
      } });
  }

  /* ---------------- 状态变更历史（RiskOperationHistory）/ 审批历史（ApprovalTimeline）---------------- */
  function opHistoryDlg(r) {
    var list = OPS[r.id] || [];
    K.dialog({ title: "状态变更历史", desc: esc(r.num), icon: "history", footer: CLOSE_FT,
      body: list.length ? K.timeline(list.map(function (x) {
        var off = x.a === "off";
        return { t: esc(x.user) + '<span class="badge sq ' + (off ? "" : "success") + '" style="margin-left:8px">' + (off ? "关闭风险" : "开放风险") + "</span>", d: "操作时间：" + x.time, q: x.remark ? "备注：" + esc(x.remark) : "", tone: off ? "" : "success", icon: off ? "octagon-x" : "circle-check" };
      })) : emptyHtml("history", "暂无风险历史", "关闭或重新开放风险后，这里会记录操作人、时间和原因。") });
  }
  function apHistoryDlg(num, logs) { A.history(num, logs); }


  /* ---------------- 风险评级卡（详情右栏 / 表单实时计算）---------------- */
  function ratingCard(g, anim) {
    var v = rateOf(g), has = v != null, d = g.det === "" || g.det == null ? 1 : +g.det;
    var meters = [["严重程度", g.sev], ["发生可能性", g.prob], ["可探测度", g.det]].map(function (m) {
      var n = m[1] === "" || m[1] == null ? -1 : +m[1];
      return '<div class="rk-meter"><span class="k">' + m[0] + '</span><span class="bars">' + [0, 1, 2].map(function (i) { return '<i class="' + (i <= n ? "on" : "") + '"></i>'; }).join("") + '</span><span class="lv">' + (n < 0 ? '<span class="subtle">—</span>' : LV3[n]) + "</span></div>";
    }).join("");
    var rows = [2, 1, 0].map(function (s) {
      return '<span class="ax">' + LV3[s] + "</span>" + [0, 1, 2].map(function (p) {
        var rv = rateOf(s, p, d), cur = has && +g.sev === s && +g.prob === p;
        return '<span class="c l' + rv + (cur ? " cur" : "") + '" title="严重程度' + LV3[s] + " · 可能性" + LV3[p] + " → " + LV3[rv] + '">' + LV3[rv] + "</span>";
      }).join("");
    }).join("");
    var axis = '<span class="ax"></span>' + [0, 1, 2].map(function (p) { return '<span class="ax">' + LV3[p] + "</span>"; }).join("");
    return '<div class="rk-rate' + (anim ? " pop-in" : "") + '"><span class="big ' + (has ? "l" + v : "none") + '">' + (has ? LV3[v] : "?") + '</span><div><div class="t1">' + (has ? "风险评级：" + LV3[v] : "待计算") + '</div><div class="t2">' + (has ? "基于严重程度、可能性和可探测度自动计算" : "选择三项评估等级后自动计算") + "</div></div></div>" + meters +
      '<div class="rk-mx" role="img" aria-label="风险矩阵：纵轴严重程度，横轴发生可能性">' + rows + axis + '</div><div class="rk-mx-cap">纵轴：严重程度 · 横轴：发生可能性 · 可探测度按「' + LV3[d] + "」</div>";
  }

  /* ---------------- 风险登记只读详情（RiskManagementDetail readOnly）与审批进度 ---------------- */
  function regSections(g) {
    return K.section("风险识别", kv([["风险识别日期", g.date], ["风险分类", catTag(g.cat), 0, 1], ["项目风险层级", LEVEL[g.lvl]], ["风险描述", g.desc, 1], ["风险的潜在原因", g.causes, 1]]), { desc: "识别和描述潜在风险" }) +
      K.section("风险评估", kv([["风险潜在影响方面", ASPECT[g.asp]], ["风险评级（自动计算）", rateBadge(rateOf(g)), 0, 1], null, ["影响程度详细描述", g.impact, 1], ["风险发生严重程度", LV3[g.sev]], ["风险发生的可能性", LV3[g.prob]], ["可探测度", LV3[g.det]]]), { desc: "评估风险的影响和发生可能性" }) +
      K.section("风险应对策略", kv([["风险探查策略", g.explore, 1], ["风险减缓策略", g.mitig, 1], ["应急触发点 / 容忍度值", g.trig, 1]]), { desc: "制定风险探查和减缓措施" });
  }
  function apprCard(r, kind) {
    var L = logsOf(r, kind);
    return K.section("审批进度", L.length ? K.timeline(L) : '<p class="subtle" style="font-size:12px;margin:0;line-height:1.6">尚未发起审批。保存后可在列表或本页发起「' + (kind === "reg" ? "风险登记审批" : "风险发生审批") + "」。</p>", { tools: K.status(AP, r.ap) });
  }

  /* ---------------- 风险发生登记（RiskEmergencyForm）---------------- */
  var MOCK_FILES = [{ n: "应急措施执行记录.pdf", m: "420 KB" }, { n: "申办方告知邮件截图.png", m: "212 KB", k: "img" }, { n: "根因分析.docx", m: "96 KB", k: "doc" }];
  function linkCard(id) {
    var g = regOf(id);
    if (!g) return '<div class="rk-link nil">' + I("info", 14) + "选择关联风险后，这里显示该风险的评级、分类和描述</div>";
    return '<div class="rk-link"><div class="meta-line"><span class="rk-num">' + esc(g.num) + "</span>" + rateBadge(rateOf(g)) + catTag(g.cat) + K.status(ST, g.st) + "</div><p>" + esc(g.desc) + "</p></div>";
  }
  function fileRow(x) {
    return '<div class="file-row"><span class="file-ic ' + (x.k || "pdf") + '">' + (x.k || "pdf").toUpperCase().slice(0, 3) + '</span><div class="fr-main"><span class="fr-name">' + esc(x.n) + '</span><span class="fr-meta num">' + esc(x.m || "") + '</span></div><button type="button" class="btn ghost icon sm" data-pv="' + esc(x.n) + '" aria-label="预览" title="预览">' + I("eye", 14) + '</button><button type="button" class="btn ghost icon sm" aria-label="下载" title="下载">' + I("download", 14) + "</button></div>";
  }
  function occView(o) {
    var r = o.occ, g = regOf(r.reg), done = r.done === 0;
    var body = sec("关联风险", "link-2", linkCard(r.reg)) +
      sec("基本信息", "file-text", kv([["风险发生编号", r.num], ["风险达到应急触发点的日期", r.date], ["该事件是否属于关键问题", r.key === 1 ? '<span class="badge sq danger">Y - 是</span>' : '<span class="badge sq">N - 否</span>', 0, 1]])) +
      sec("应急响应", "siren", kv([["实际应急措施", r.measures, 1], ["措施责任人", r.owner], ["告知申办方日期", r.notify || "未告知"]], 2)) +
      sec("措施执行", "list-checks", kv(done ? [["应急措施是否已完成", '<span class="badge success"><span class="d"></span>Y - 已完成</span>', 0, 1], ["措施完成时间", r.doneTime], ["措施有效性评估", r.eval, 1]]
        : [["应急措施是否已完成", '<span class="badge warning"><span class="d"></span>N - 进行中</span>', 0, 1], null, ["后续跟进措施", r.follow, 1]], 2)) +
      sec("附件", "paperclip", r.files && r.files.length ? '<div class="rk-files">' + r.files.map(fileRow).join("") + "</div>" : '<span class="subtle" style="font-size:12px">未上传附件</span>');
    var api = K.dialog({ title: "查看风险发生登记", desc: esc(r.num) + " · 关联 " + esc(g ? g.num : "—"), icon: "eye", size: "lg", body: body,
      eyebrow: K.status(AP, r.ap) + (r.key === 1 ? '<span class="badge sq danger">关键问题</span>' : ""),
      footer: o.approval ? '<button type="button" class="btn" data-x>关闭</button><button type="button" class="btn primary" data-appr>' + I("file-check", 15) + "审批</button>" : CLOSE_FT });
    api.el.addEventListener("click", function (e) {
      var pv = e.target.closest("[data-pv]");
      if (pv) { window.toast({ type: "info", title: "预览附件", desc: pv.getAttribute("data-pv") }); return; }
      if (!e.target.closest("[data-appr]")) return;
      approveDlg({ title: "审批", desc: esc(o.apTitle || r.num), sign: r.key === 1, onDone: function (a, rm) { api.close(); o.approval(a, rm); } });
    });
    return api;
  }
  function occDialog(o) {
    if (o.mode === "view") return occView(o);
    var r = o.occ || {}, edit = o.mode === "edit", P = "oc";
    var s = { reg: r.reg || o.regId || null, done: r.done != null ? String(r.done) : "", files: (r.files || []).slice() };
    var fileCtl = function () { return F.control({ field_type: "file", files: s.files, accept: "单个文件不超过 50 MB" }, P + "_files"); };
    var regOpts = REGS.map(function (g) { return { label: g.num + " · " + cut(g.desc, 20), value: g.id }; });
    var body =
      sec("关联风险", "link-2", F.group([{ field_name: "reg", field_label: "风险编号", field_type: "select", field_required: 1, field_options: regOpts, value: s.reg, disabled: !!o.fixed, placeholder: "请选择关联的风险编号", hint: o.fixed ? "从风险登记表发起，关联风险已锁定" : "" }], { cols: 1, prefix: P }) + "<div data-link>" + linkCard(s.reg) + "</div>") +
      sec("基本信息", "file-text", F.group([
        edit ? { field_name: "num", field_label: "风险发生编号", field_type: "text", value: r.num, readonly: true } : null,
        { field_name: "date", field_label: "风险达到应急触发点的日期", field_type: "date", field_required: 1, value: r.date || "", placeholder: "请选择" },
        { field_name: "key", field_label: "该事件是否属于关键问题", field_type: "radio", field_required: 1, full: true, value: r.key != null ? String(r.key) : "", field_options: [{ label: "Y - 是", value: "1" }, { label: "N - 否", value: "0" }], hint: "关键问题是指可能对受试者安全、数据完整性或研究质量产生重大影响的事件；关键问题走「关键问题审批」流程" }
      ].filter(Boolean), { cols: 2, prefix: P })) +
      sec("应急响应", "siren", F.group([
        { field_name: "measures", field_label: "实际应急措施", field_type: "textarea", field_required: 1, rows: 3, value: r.measures || "", placeholder: "描述风险发生后实际采取的应急措施" },
        { field_name: "owner", field_label: "措施责任人", field_type: "textarea", field_required: 1, rows: 2, value: r.owner || "", placeholder: "每行填写一位责任人，例如：张伟（PI）" },
        { field_name: "notify", field_label: "告知申办方日期", field_type: "date", field_required: 1, value: r.notify || "", placeholder: "请选择告知申办方日期", hint: "如需告知申办方，请填写实际发送告知的日期" }
      ], { cols: 2, prefix: P })) +
      sec("措施执行", "list-checks", F.group([{ field_name: "done", field_label: "应急措施是否已完成", field_type: "radio", field_required: 1, full: true, value: s.done, field_options: [{ label: "Y - 已完成", value: "0" }, { label: "N - 进行中", value: "1" }] }], { cols: 2, prefix: P }) +
        '<div data-done="0" style="margin-top:var(--form-gap-y)"' + (s.done === "0" ? "" : " hidden") + ">" + F.group([{ field_name: "doneTime", field_label: "措施完成时间", field_type: "date", value: r.doneTime || "", placeholder: "请选择措施完成时间" }, { field_name: "eval", field_label: "措施有效性评估", field_type: "textarea", rows: 3, value: r.eval || "" }], { cols: 2, prefix: P }) + "</div>" +
        '<div data-done="1" style="margin-top:var(--form-gap-y)"' + (s.done === "1" ? "" : " hidden") + ">" + F.group([{ field_name: "follow", field_label: "后续跟进措施", field_type: "textarea", rows: 3, value: r.follow || "" }], { cols: 1, prefix: P }) + "</div>") +
      sec("附件", "paperclip", "<div data-files>" + fileCtl() + "</div>");
    var api = K.dialog({ title: edit ? "编辑风险发生登记" : "新增风险发生登记", desc: edit ? esc(r.num) + " · 保存后需重新发起审批" : "风险达到应急触发点时，登记实际应急措施与执行情况", icon: "triangle-alert", size: "lg", body: body, okText: "保存", busy: 800,
      eyebrow: edit ? K.status(AP, r.ap) : "",
      onOk: function () {
        var v = function (n) { var el = document.getElementById(P + "_" + n); return el ? el.value.trim() : ""; };
        var rd = function (n) { var c = api.el.querySelector('input[name="' + P + "_" + n + '"]:checked'); return c ? c.value : ""; };
        var rec = { reg: +s.reg, date: v("date"), key: +rd("key"), measures: v("measures"), owner: v("owner"), notify: v("notify") || null, done: +rd("done"), doneTime: v("doneTime"), eval: v("eval"), follow: v("follow"), files: s.files };
        if (rec.done === 1) { rec.doneTime = ""; rec.eval = ""; } else rec.follow = "";
        if (edit) Object.assign(r, rec);
        else { rec.id = Math.max.apply(null, OCCS.map(function (x) { return x.id; })) + 1; rec.num = "OCC-2026-" + String(rec.id).padStart(3, "0"); rec.ap = 0; rec.by = ME; OCCS.unshift(rec); r = rec; }
        if (o.onSave) o.onSave(r, !edit);
        window.toast({ type: "success", title: edit ? "保存成功" : "新增成功", desc: r.num + (edit ? "" : " · 审批状态为「待审批」，可在列表中发起审批") });
      } });
    api.el.addEventListener("change", function (e) {
      var t = e.target;
      if (t.id === P + "_reg" && e.detail) { s.reg = +e.detail.value; var l = api.el.querySelector("[data-link]"); l.innerHTML = linkCard(s.reg); K.R(l); }
      if (t.name === P + "_done") { s.done = t.value; api.el.querySelectorAll("[data-done]").forEach(function (b) { b.hidden = b.getAttribute("data-done") !== s.done; }); }
    });
    api.el.addEventListener("click", function (e) {
      var fb = e.target.closest("[data-files]"); if (!fb) return;
      var rm = e.target.closest('button[aria-label="移除"]');
      if (rm) s.files.splice(Array.prototype.indexOf.call(fb.querySelectorAll(".file-row"), rm.closest(".file-row")), 1);
      else if (e.target.closest(".dropzone")) s.files.push(Object.assign({}, MOCK_FILES[s.files.length % MOCK_FILES.length]));
      else return;
      fb.innerHTML = fileCtl(); K.R(fb);
    });
    return api;
  }

  window.RISK = {
    NOW: NOW, TODAY: TODAY, ME: ME, ST: ST, RT: RT, LV3: LV3, ASPECT: ASPECT, LEVEL: LEVEL, AP: AP, AQ: AQ, BT: BT,
    CATS: CATS, REGS: REGS, OCCS: OCCS, APPRS: APPRS, OPS: OPS, WF: WF,
    canSubmit: canSubmit, needEditAppr: needEditAppr, approving: approving, editPrompt: editPrompt, submitInfo: submitInfo, decide: decide,
    regOf: regOf, occOf: occOf, catName: catName, catTag: catTag, rateOf: rateOf, rateBadge: rateBadge, occsOf: occsOf, cut: cut, kv: kv, sec: sec, logsOf: logsOf,
    submitDlg: submitDlg, withdrawDlg: withdrawDlg, approveDlg: approveDlg, batchDlg: batchDlg, statusDlg: statusDlg, opHistoryDlg: opHistoryDlg, apHistoryDlg: apHistoryDlg,
    ratingCard: ratingCard, regSections: regSections, apprCard: apprCard, occDialog: occDialog, linkCard: linkCard, fileRow: fileRow, emptyHtml: emptyHtml
  };
})();
