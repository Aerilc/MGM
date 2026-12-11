"use strict";
/* 政策监测与匹配 —— 静态版应用逻辑 */
const LIB = window.LIB;

/* ================= utilities ================= */
function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

/* 政策原文链接：依据文件标题 → 发布机构官网原文页（逐个核实过的官方地址） */
const DOC_SRC_URLS = {
  "2026年北京市高精尖产业发展项目资金和支持中小企业发展资金实施指南（第一批）": "https://jxj.beijing.gov.cn/zwgk/2024zcwj/202602/t20260214_4516700.html",
  "2026年北京市高精尖产业发展项目资金和支持中小企业发展资金实施指南（第二批）": "https://jxj.beijing.gov.cn/zwgk/2024zcwj/202607/t20260730_4801241.html",
  "北京市高精尖产业发展项目资金指南": "https://jxj.beijing.gov.cn/zwgk/2024zcwj/202602/t20260214_4516700.html",
  "北京市西城区支持中小微企业高质量发展的若干措施": "https://www.bjxch.gov.cn/file/zcFile/20260113/1768274488889.pdf",
  "北京市西城区促进数据产业高质量发展的若干措施": "https://www.bjxch.gov.cn/file/zcFile/20251017/1760693829779101.pdf",
  "丰台区支持人工智能科技创新和产业创新融合发展的若干措施": "https://www.ncsti.gov.cn/kjdt/tzgg/202602/t20260209_237793.html",
  "怀柔区促进先进制造业及软件和信息技术服务业高质量发展扶持办法": "https://www.ncsti.gov.cn/kjdt/scyq/hrkxc/yhzc/202508/t20250807_215391.html",
  "石景山区关于激发企业活力加快发展新质生产力的若干措施": "https://www.bjsjs.gov.cn/gongkai/zcwj/202512/P020251231369516549861.pdf",
  "顺义区促进高端制造业和先进软件信息业高质量发展的扶持办法": "https://www.ncsti.gov.cn/kjdt/yqdy/syy2/syyzc/202410/t20241012_181877.html",
  "北京市东城区促进中小企业创新发展的若干措施": "https://www.bjdch.gov.cn/zwgk/zcwj2024/202511/t20251108_4266212.html",
  "北京市东城区关于推动科技创新发展的若干措施": "https://www.bjdch.gov.cn/zwgk/zcwj2024/202511/t20251114_4281360.html",
  "北京市东城区推动数字经济产业高质量发展的若干措施": "https://www.bjdch.gov.cn/zwgk/zcwj2024/202511/t20251121_4291891.html",
  "北京市东城区推动文化产业高质量发展的若干措施": "https://www.bjdch.gov.cn/zwgk/zcwj2024/202511/t20251114_4281386.html",
  "海淀区支持科技中小企业创新发展的若干措施": "https://www.ncsti.gov.cn/zcfg/zcwj/202510/t20251030_223669.html",
  "中关村科学城加快建设具有全球影响力人工智能产业高地的若干措施": "https://www.ncsti.gov.cn/zcfg/zcwj/202509/t20250909_218586.html",
  "昌平区加快高新技术企业培育发展支持办法": "https://www.beijing.gov.cn/zhengce/gfxwj/202305/t20230516_3104753.html",
  "朝阳区加快推进中小企业梯度培育若干措施": "https://english.bjchy.gov.cn/node/626",
  "石景山区推进北京国际科技创新中心建设加快创新发展支持办法": "https://www.ncsti.gov.cn/zcfg/zcwj/202206/t20220615_83387.html",
  "北京经济技术开发区关于进一步激发创新活力打造高精尖产业主阵地的若干意见": "https://www.ncsti.gov.cn/kjdt/yqdy/zcwj/202504/t20250417_201960.html",
  "优质中小企业梯度培育管理办法": "https://wap.miit.gov.cn/zwgk/zcwj/wjfb/tz/art/2026/art_5546b1a622ea4d73bd2ca395b73bd4eb.html",
  "专精特新中小企业认定标准": "https://wap.miit.gov.cn/zwgk/zcwj/wjfb/tz/art/2026/art_5546b1a622ea4d73bd2ca395b73bd4eb.html",
  "专精特新“小巨人”企业认定标准": "https://wap.miit.gov.cn/zwgk/zcwj/wjfb/tz/art/2026/art_5546b1a622ea4d73bd2ca395b73bd4eb.html",
  "高新技术企业认定管理办法": "https://most.gov.cn/tztg/201602/t20160204_123994.html",
  "绿色工厂梯度培育及管理暂行办法": "https://www.miit.gov.cn/jgsj/jns/lszz/art/2024/art_2ec4f019980543808c8af6eb33685bb3.html",
  "关于进一步完善首台（套）重大技术装备首批次新材料保险补偿政策的意见": "http://www.miit.gov.cn/jgsj/ycls/wjfb/art/2024/art_93cf085e7c174a8d96185057c1302583.html",
  "财政部税务总局关于进一步完善研发费用税前加计扣除政策的公告": "https://www.chinatax.gov.cn/chinatax/n810341/n810765/c102408/202301/c5196137/content.html",
  "财政部国家税务总局关于软件产品增值税政策的通知": "https://fgk.chinatax.gov.cn/zcfgk/c102416/c5204304/content.html",
  "财政部税务总局发展改革委工业和信息化部关于促进集成电路产业和软件产业高质量发展企业所得税政策的公告": "http://guangxi.chinatax.gov.cn/zcwj/zxwj/202012/t20201225_328783.html",
  "北京市促进医疗器械产业高质量发展若干措施": "https://jxj.beijing.gov.cn/zwgk/2024zcwj/202511/t20251124_4302358.html",
  "北京市关于加快打造信息技术应用创新产业高地的若干政策措施": "https://www.beijing.gov.cn/zhengce/zhengcefagui/202305/t20230511_3092996.html",
  "北京市支持科技服务业高质量发展若干措施": "https://www.beijing.gov.cn/zhengce/zhengcefagui/202501/t20250121_3994969.html",
  "北京市推动软件和信息服务业高质量发展的若干政策措施": "https://www.beijing.gov.cn/gate/big5/www.beijing.gov.cn/zhengce/gfxwj/202208/t20220803_2785023.html",
  "支持创新药合同研发生产机构提质增效的若干措施": "https://kw.beijing.gov.cn/zwgk/zcwj/202602/t20260214_4516944.html",
  "进一步提升本市中试服务能力促进科技创新和产业创新融合发展若干措施": "https://www.ncsti.gov.cn/zcfg/zcwj/202601/t20260105_234299.html",
  "北京高精尖产业设计中心认定管理办法": "https://jxj.beijing.gov.cn/zwgk/2024zcwj/202406/t20240621_3723803.html",
  "实施首都标准化战略补助资金管理办法": "https://www.beijing.gov.cn/zhengce/zhengcefagui/202406/t20240614_3713207.html",
  "北京市科技型企业孵化器管理办法": "https://kw.beijing.gov.cn/zwgk/zcwj/202512/t20251230_4378960.html",
  "北京市技术转移机构及技术经理人登记办法": "https://kw.beijing.gov.cn/zwgk/zcwj/202603/t20260325_4565442.html",
  "北京市概念验证平台建设工作指引": "https://www.ncsti.gov.cn/zcfg/zcwj/202604/t20260414_243826.html",
  "北京市医疗器械快速审评审批办法": "http://yjj.beijing.gov.cn/yjj/zwgk20/zcwj91/743723390/index.html",
  "北京市知识产权试点优势单位认定与管理办法": "https://www.beijing.gov.cn/zhengce/zhengcefagui/202410/t20241008_3912325.html",
  "北京市高价值专利扶持资金实施办法": "https://www.beijing.gov.cn/zhengce/zhengcefagui/202611/t20261103_4930459.html",
  "中关村国家自主创新示范区提升企业创新能力支持资金管理办法": "https://www.beijing.gov.cn/zhengce/gfxwj/sj/202411/t20241129_3952605.html",
  "2026年工业和信息化领域创新任务揭榜挂帅工作": "https://www.miit.gov.cn/zwgk/zcwj/wjfb/tz/art/2026/art_286751ceaf944364b5c282cacd71cb09.html",
  "关于开展2026年工业和信息化领域创新任务揭榜挂帅工作的通知": "https://www.miit.gov.cn/zwgk/zcwj/wjfb/tz/art/2026/art_286751ceaf944364b5c282cacd71cb09.html",
  "关于开展2026年度人形机器人与具身智能实景实训专项行动的通知": "https://www.miit.gov.cn/jgsj/kjs/wjfb/art/2026/art_cd666691abf8471fb8553d463aa416e3.html",
  "关于开展高端医疗装备推广应用项目申报工作的通知": "https://www.miit.gov.cn/zwgk/zcwj/wjfb/tz/art/2026/art_a71dece5351c40268b0ae98b42f2c0b4.html"
};
const NAME_SRC_URLS = {
  "北京市专精特新中小企业认定": "https://wap.miit.gov.cn/zwgk/zcwj/wjfb/tz/art/2026/art_5546b1a622ea4d73bd2ca395b73bd4eb.html",
  "国家专精特新“小巨人”企业": "https://wap.miit.gov.cn/zwgk/zcwj/wjfb/tz/art/2026/art_5546b1a622ea4d73bd2ca395b73bd4eb.html",
  "高新技术企业认定": "https://most.gov.cn/tztg/201602/t20160204_123994.html",
  "专用设备数字化智能化改造企业所得税抵免": "https://fgk.chinatax.gov.cn/zcfgk/c102416/c5232952/content.html",
  "先进制造业企业增值税加计抵减": "https://shanghai.chinatax.gov.cn/zcfw/zcfgk/zzs/202309/t468611.html",
  "北京市企业技术中心": "https://jxj.beijing.gov.cn/jxdt/tzgg/202308/t20230802_3212836.html",
  "中国专利奖": "https://www.cnipa.gov.cn/art/2025/10/29/art_394_202263.html",
  "北京市首台（套）重大技术装备产品": "https://fgw.beijing.gov.cn/fgwzwgk/2024zcwj/bwqtwj/202601/t20260116_4437384.htm",
  "北京市新技术新产品（服务）认定": "https://www.beijing.gov.cn/gate/big5/www.beijing.gov.cn/zhengce/zhengcefagui/202409/t20240924_3905312.html",
  "北京市知识产权试点单位/专利产品备案": "https://www.beijing.gov.cn/zhengce/zhengcefagui/202410/t20241008_3912325.html",
  "北京市知识产权试点单位/优势单位": "https://www.beijing.gov.cn/zhengce/zhengcefagui/202410/t20241008_3912325.html"
};
function normDocTitle(s) { return String(s == null ? "" : s).replace(/\s+/g, ""); }
const DOC_SRC_KEYS = Object.keys(DOC_SRC_URLS).map((k) => [normDocTitle(k), DOC_SRC_URLS[k]]);
function coreDocTitle(t) {
  let s = t;
  const i = s.indexOf("印发");
  if (i > 0 && i <= 24) s = s.slice(i + 2);
  return s.replace(/的通知$/, "").replace(/的公告$/, "");
}
function policySrcUrl(policy) {
  if (Object.prototype.hasOwnProperty.call(NAME_SRC_URLS, policy.name)) return NAME_SRC_URLS[policy.name];
  const titles = String(policy.cond || "").match(/《[^》]+》/g) || [];
  const cited = [];
  for (const raw of titles) {
    const t = normDocTitle(raw.slice(1, -1));
    if (t) cited.push(t);
  }
  for (const t of cited) {
    for (const pair of DOC_SRC_KEYS) { if (t === pair[0]) return pair[1]; }
  }
  for (const t of cited) {
    const c = coreDocTitle(t);
    if (c === t) continue;
    for (const pair of DOC_SRC_KEYS) { if (c === pair[0]) return pair[1]; }
  }
  for (const t of cited) {
    for (const pair of DOC_SRC_KEYS) {
      if (Math.min(t.length, pair[0].length) >= 12 && (t.indexOf(pair[0]) >= 0 || pair[0].indexOf(t) >= 0)) return pair[1];
    }
  }
  return null;
}
/* 申报通知链接：原文页在发文机关官网找不到时，挂官方发布的申报通知页（逐个核实过的官方地址），按政策 key 索引 */
const NOTICE_URLS = {
  "::专利产品备案/专利密集型产品认定": "https://www.cnipa.gov.cn/art/2023/7/21/art_75_186487.html",
  "::专精特新重点“小巨人”企业": "https://jxj.beijing.gov.cn/zwgk/2024zcwj/202602/t20260213_4513032.html",
  "::中小企业数字化转型/专精特新数字化赋能补助": "https://jxj.beijing.gov.cn/jxdt/tzgg/202306/t20230607_3126173.html",
  "::制造业中试平台": "https://jxj.beijing.gov.cn/zwgk/2024zcwj/202511/t20251121_4290918.html",
  "::制造业单项冠军企业": "https://www.miit.gov.cn/jgsj/zfs/gzdt/art/2023/art_69151b1c1165480c979d29c4a997a776.html",
  "::北京市国际科技创新中心知识产权能力提升计划": "https://zscqj.beijing.gov.cn/zscqj/zwgk/zcwj92/743905718/index.html",
  "::北京市科学技术奖": "https://kw.beijing.gov.cn/zwgk/zcwj/202505/t20250512_4087173.html",
  "::国家发展改革委企业技术中心": "https://www.ndrc.gov.cn/xxgk/zcfb/tz/202304/t20230406_1353309.html",
  "::国家级工业设计中心": "https://www.miit.gov.cn/zwgk/zcwj/wjfb/tz/art/2023/art_ee7c51f4e06649358144d8a4f62efc4b.html",
  "::工业领域设备更新贷款贴息及技改再贷款": "https://jrs.mof.gov.cn/zhengcefabu/phjr/202601/t20260119_3982162.htm",
  "::技术先进型服务企业认定": "https://kw.beijing.gov.cn/zwgk/zcwj/202601/t20260105_4401262.html",
  "::智能工厂梯度培育": "http://www.beijing.gov.cn/zhengce/zhengcefagui/202606/t20260604_4686022.html",
  "::校（院）企合作平台科研项目": "https://www.ncsti.gov.cn/kjdt/lqjs/sjwj/202606/t20260610_249381.html",
  "::检验检测促进产业优化升级试点": "https://www.samr.gov.cn/zw/zfxxgk/fdzdgknr/rkjcs/art/2026/art_ff538767267249978dbf4a0955616836.html",
  "::知识产权服务机构提升国际服务质量支持项目": "https://zscqj.beijing.gov.cn/zscqj/zwgk/zcwj92/744041075/index.html",
  "::超长期特别国债": "https://www.beijing.gov.cn/zhengce/zhengcefagui/qtwj/202512/t20251231_4381503.html",
  "::重点应用场景项目": "https://kw.beijing.gov.cn/zwgk/zcwj/202610/t20261028_4921409.html",
  "::首台（套）重大技术装备保险费补贴": "https://kw.beijing.gov.cn/zwgk/zwgksbrl/202508/t20250812_4171318.html",
  "::高精尖产业筑基工程揭榜": "https://jxj.beijing.gov.cn/zwgk/2024zcwj/202603/t20260320_4562945.html",
  "::北京市高精尖老旧厂房改造投资项目": "https://jxj.beijing.gov.cn/jxdt/tzgg/202401/t20240119_3541301.html",
  "通州区::《关于支持北京城市副中心数字经济高质量发展的实施细则》": "https://www.ncsti.gov.cn/kjdt/tzgg/202609/t20260903_255162.html",
  "通州区::数字经济备案类支持": "https://www.ncsti.gov.cn/kjdt/tzgg/202609/t20260903_255162.html",
  "通州区::新型数字基础设施支持": "https://www.ncsti.gov.cn/kjdt/tzgg/202609/t20260903_255162.html",
  "怀柔区::科学仪器关键技术研发攻关": "https://www.ncsti.gov.cn/kjdt/tzgg/202610/t20261029_260016.html",
  "怀柔区::产业技术研究院支持（科学仪器）": "https://www.ncsti.gov.cn/kjdt/tzgg/202610/t20261029_260016.html",
  "怀柔区::《关于精准支持怀柔科学城科学仪器和传感器产业创新发展的若干措施》第九条、第十一条、第十四条": "https://www.ncsti.gov.cn/kjdt/tzgg/202610/t20261029_260016.html",
  "经开区::绿色低碳支持（2.0版）": "https://kfqgw.beijing.gov.cn/zwgkkfq/2024zcwj/202603/t20260327_4568095.html"
};
function policyNoticeUrl(policy) {
  if (Object.prototype.hasOwnProperty.call(NOTICE_URLS, policy.key)) return NOTICE_URLS[policy.key];
  return null;
}
function srcNameHtml(policy) {
  const u = policySrcUrl(policy);
  if (u) return '<a class="mrow-name src-name" href="' + esc(u) + '" target="_blank" rel="noopener noreferrer" title="在发布机构官网查看政策原文">' + esc(policy.name) + ' <span class="src-arrow" aria-hidden="true">↗</span></a>';
  const n = policyNoticeUrl(policy);
  if (n) return '<a class="mrow-name src-name" href="' + esc(n) + '" target="_blank" rel="noopener noreferrer" title="查看官方申报通知">' + esc(policy.name) + ' <span class="src-arrow" aria-hidden="true">↗</span></a>';
  return '<span class="mrow-name">' + esc(policy.name) + "</span>";
}

function policyBookUrl(policy) {
  return policySrcUrl(policy) || policyNoticeUrl(policy);
}
function srcDetailLinkHtml(policy) {
  const u = policySrcUrl(policy);
  if (u) return '<p style="margin:0"><a class="src-btn" href="' + esc(u) + '" target="_blank" rel="noopener noreferrer">在官方网站查看原文 <span class="src-arrow" aria-hidden="true">\u2197</span></a></p>';
  const n = policyNoticeUrl(policy);
  if (n) return '<p style="margin:0"><a class="src-btn" href="' + esc(n) + '" target="_blank" rel="noopener noreferrer">查看官方申报通知 <span class="src-arrow" aria-hidden="true">\u2197</span></a></p>';
  return "";
}
/* 免申即享判定：条文写明「免申即享」的政策不用申报、自动享受，不进规划书
   （与 2026-11-30 从政策库删免申即享同一口径；现行 269 条里这类已删净，
   此判定作生成规划书时的排除守卫，结果列表里照常显示）。 */
function isMianShenJiXiang(policy) {
  return (policy.name + " " + (policy.cond || "") + " " + (policy.ben || "")).indexOf("免申即享") > -1;
}
const DATE_FMT = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Shanghai" });
function shanghaiToday() {
  return DATE_FMT.format(new Date());
}
function addDays(dateStr, days) {
  const d = new Date(dateStr + "T00:00:00+08:00");
  d.setDate(d.getDate() + days);
  return DATE_FMT.format(d);
}
function daysLeft(de, today) {
  const a = new Date(de + "T00:00:00+08:00").getTime();
  const b = new Date(today + "T00:00:00+08:00").getTime();
  return Math.round((a - b) / 86400000);
}
function el(html) {
  const t = document.createElement("template");
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
}
const CHEV = '<svg class="chev" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
const CHECK = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';
const XICON = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>';

/* ================= monitor data layer (MGM 口径) ================= */
const ORG_COLORS = {
  "北京市经济和信息化局": "#1E7A46", "北京市科学技术委员会": "#1D5FA8",
  "北京市发展和改革委员会": "#94701C", "北京经济技术开发区管委会": "#B02A5E",
  "通州区人民政府": "#0E7C86", "北京市政策兑现专区": "#E8490F",
  "优质中小企业梯度培育平台": "#5F7A1E", "工业和信息化部": "#7C2D12",
  "北京市人民政府": "#8A3324",
};
function orgColor(o) { return ORG_COLORS[o] || "#6B5B45"; }

const ZONES = [
  { k: "cd", name: "申报中·即将截止" },
  { k: "money", name: "申报中·截止较远" },
  { k: "fresh", name: "新发布" },
  { k: "win", name: "结果公示" },
  { k: "rule", name: "政策文件与解读" },
  { k: "wind", name: "新闻与数据" },
  { k: "end", name: "已截止与往期" },
];
function zoneName(k) { const z = ZONES.find((z) => z.k === k); return z ? z.name : k; }
const WIN_KW = ["公示", "拟支持", "拟入库", "拟立项", "名单", "入选"];
const DX_ORG = "北京市政策兑现专区";
function isEndedStatus(st) {
  if (!st) return false;
  return st === "已截止" || st === "已结束" || st === "已过期" || st.indexOf("结束") > -1 || st.indexOf("过期") > -1 || st.indexOf("截止") > -1;
}
function classify(a, today) {
  if (a.o === DX_ORG) {
    if ((a.de && a.de < today) || isEndedStatus(a.st)) return "end";
    if (a.st === "申报中" && a.de) {
      const left = daysLeft(a.de, today);
      if (left >= 0 && left <= 30) return "cd";
    }
    return "money";
  }
  const t = a.t || "";
  for (const kw of WIN_KW) if (t.indexOf(kw) > -1) return "win";
  if (a.o === "工业和信息化部" && a.c === "文件公示") return "win";
  if (a.fm === "政策文件" || a.fm === "政策解读") return "rule";
  if (a.fm === "互动征集" && (t.indexOf("征求意见") > -1 || t.indexOf("征集") > -1)) return "rule";
  if (a.fm === "新闻动态" || a.fm === "数据发布" || a.fm === "互动征集") return "wind";
  if (a.d && a.d >= addDays(today, -14)) return "fresh";
  return "end";
}
const FAMILIES = ["政策文件", "政策解读", "通知公告", "新闻动态", "数据发布", "互动征集", "申报项目"];
function familyLabel(fm) { return fm; }
function matchesQuery(a, q) {
  if (!q.trim()) return true;
  const hay = (a.t + " " + (a.rg || "") + " " + (a.gv || "")).toLowerCase();
  return q.trim().toLowerCase().split(/\s+/).every((w) => hay.indexOf(w) > -1);
}
function articleRowHTML(a, today) {
  const left = a.de ? daysLeft(a.de, today) : null;
  let meta = "";
  if (a.rg) meta += "<span>" + esc(a.rg) + "</span>";
  if (a.gv) meta += "<span>" + esc(a.gv) + "</span>";
  if (a.d) meta += "<span>发布 " + esc(a.d) + "</span>";
  if (a.st) meta += "<span>" + esc(a.st) + "</span>";
  if (a.de) meta += "<span>截止 " + esc(a.de) + (left != null && left >= 0 ? "（剩 " + left + " 天）" : "") + "</span>";
  if (a.mm != null) meta += "<span>最高 " + a.mm + " 万元</span>";
  return '<div class="arow">' +
    '<div class="arow-main"><a class="arow-title" href="' + esc(a.u) + '" target="_blank" rel="noreferrer">' + esc(a.t) + "</a>" +
    '<div class="arow-meta">' + meta + "</div></div></div>";
}

/* ================= profile & adjustments (localStorage) ================= */
const QUALIFICATION_ALL = [
  "高新技术企业", "创新型中小企业", "科技型中小企业", "专精特新中小企业",
  "专精特新小巨人", "北京市知识产权试点单位", "专精特新重点小巨人",
  "国家制造业单项冠军", "北京市企业技术中心", "国家企业技术中心",
  "北京市知识产权优势单位", "瞪羚企业", "独角兽企业",
];
const EMPTY_PROFILE = {
  name: "", foundedYear: null, registeredCapital: "", contactName: "",
  contactPhone: "", creditCode: "", legalRep: "", registeredAddress: "",
  mailAddress: "", district: "", govInvestment: "", industryCat: "",
  industryMajor: "", focus: [], industryMiddles: [], qualifications: [], revenue: null,
  rdExpense: null, employees: null, rdStaff: null, inventionPatents: null,
  totalPatents: null, softwareCopyrights: null, honors: "", mainProduct: "",
  standardParticipation: "",
};
const LS_PROFILE = "damai.profile.v1";
const LS_ADJ = "damai.adjustments.v1";
function loadProfile() {
  try {
    const raw = JSON.parse(localStorage.getItem(LS_PROFILE) || "null");
    if (!raw) return { ...EMPTY_PROFILE };
    delete raw.commRecord;
    return { ...EMPTY_PROFILE, ...raw, focus: raw.focus || [], industryMiddles: raw.industryMiddles || [], qualifications: raw.qualifications || [] };
  } catch (e) { return { ...EMPTY_PROFILE }; }
}
function loadAdjustments() {
  try {
    const raw = JSON.parse(localStorage.getItem(LS_ADJ) || "null");
    if (!raw) return { removed: [], added: [], order: [] };
    return { removed: raw.removed || [], added: raw.added || [], order: raw.order || [] };
  } catch (e) { return { removed: [], added: [], order: [] }; }
}
const S = {
  view: "monitor",
  data: null,        // {articles, sources}
  dataError: "",
  profile: loadProfile(),
  adjustments: loadAdjustments(),
};
function saveProfile() { try { localStorage.setItem(LS_PROFILE, JSON.stringify(S.profile)); } catch (e) {} }
function saveAdjustments() { try { localStorage.setItem(LS_ADJ, JSON.stringify(S.adjustments)); } catch (e) {} }
function setProfile(patch) { Object.assign(S.profile, patch); saveProfile(); }

/* ================= shared dropdown behaviour ================= */
let openDropdown = null;
function registerDropdown(root, panel, onClose) {
  const api = { root, panel, close() { panel.style.display = "none"; onClose && onClose(); if (openDropdown === api) openDropdown = null; } };
  return api;
}
document.addEventListener("mousedown", (e) => {
  if (openDropdown && !openDropdown.root.contains(e.target)) openDropdown.close();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && openDropdown) openDropdown.close();
});

/* 收起式多选 */
function buildMultiSelect(opts) {
  const root = el('<div class="msel"></div>');
  const labelOf = new Map();
  opts.groups.forEach((g) => g.options.forEach((o) => labelOf.set(o.value, o.label)));
  let open = false;
  const btn = el('<button type="button" class="msel-btn" aria-haspopup="listbox"></button>');
  btn.setAttribute("aria-label", opts.ariaLabel);
  const panel = el('<div class="dropdown" role="listbox" aria-multiselectable="true" style="display:none"></div>');
  panel.setAttribute("aria-label", opts.ariaLabel);
  const chips = el('<div class="chips" style="display:none"></div>');
  root.appendChild(btn); root.appendChild(chips); root.appendChild(panel);
  const dd = registerDropdown(root, panel, () => { open = false; paintBtn(); });
  function paintBtn() {
    const n = opts.selected.length;
    btn.innerHTML = '<span class="' + (n ? "" : "ph") + '">' + esc(opts.placeholder) + "</span>" +
      '<span class="ssel-right">' + (n ? "<span class=\"small\">已选 " + n + " 项</span>" : "") + CHEV + "</span>";
    btn.querySelector(".chev").classList.toggle("open", open);
    btn.setAttribute("aria-expanded", String(open));
  }
  function paintChips() {
    if (!opts.selected.length) { chips.style.display = "none"; chips.innerHTML = ""; return; }
    chips.style.display = "flex";
    chips.innerHTML = "";
    opts.selected.forEach((v) => {
      const c = el('<span class="chip">' + esc(labelOf.get(v) || v) + "</span>");
      const x = el('<button type="button" aria-label="取消 ' + esc(labelOf.get(v) || v) + '">' + XICON + "</button>");
      x.addEventListener("click", () => { opts.onToggle(v); paintAll(); });
      c.appendChild(x); chips.appendChild(c);
    });
  }
  let query = "";
  function paintPanel() {
    const q = query.trim();
    let h = "";
    if (opts.searchable)
      h += '<div style="padding:4px 4px 8px"><input class="input" type="search" placeholder="搜代码或名称，如 651、软件" value="' + esc(query) + '" aria-label="搜索选项"></div>';
    h += '<div class="scroll">';
    let shown = 0;
    opts.groups.forEach((g) => {
      const options = q ? g.options.filter((o) => (o.value + " " + o.label).indexOf(q) > -1) : g.options;
      if (!options.length) return;
      shown += options.length;
      if (g.group) h += '<p class="group-name">' + esc(g.group) + "</p>";
      options.forEach((o) => {
        const on = opts.selected.indexOf(o.value) > -1;
        h += '<button type="button" class="opt" role="option" aria-selected="' + on + '" data-v="' + esc(o.value) + '">' +
          '<span style="display:flex;align-items:center;gap:10px"><span class="check' + (on ? " on" : "") + '">' + CHECK + "</span>" + esc(o.label) + "</span></button>";
      });
    });
    if (!shown) h += '<p class="small dim" style="padding:12px;margin:0">没有匹配的选项</p>';
    h += '</div><div class="foot"><span class="small dim">已选 ' + opts.selected.length + ' 项</span><button type="button" class="done-btn">完成</button></div>';
    panel.innerHTML = h;
    panel.querySelectorAll(".opt").forEach((b) => b.addEventListener("click", () => { opts.onToggle(b.getAttribute("data-v")); paintAll(); }));
    const search = panel.querySelector('input[type="search"]');
    if (search) search.addEventListener("input", () => {
      query = search.value;
      const pos = search.selectionStart;
      paintPanel();
      const s2 = panel.querySelector('input[type="search"]');
      if (s2) { s2.focus(); try { s2.setSelectionRange(pos, pos); } catch (e) { /* noop */ } }
    });
    panel.querySelector(".done-btn").addEventListener("click", () => dd.close());
  }
  function paintAll() { paintBtn(); paintChips(); if (open) paintPanel(); }
  btn.addEventListener("click", () => {
    if (open) { dd.close(); return; }
    if (openDropdown) openDropdown.close();
    open = true; panel.style.display = "flex"; openDropdown = dd; paintBtn(); paintPanel();
  });
  paintAll();
  return root;
}

/* 收起式单选 */
function buildSingleSelect(opts) {
  const cancellable = opts.cancellable !== false;
  const wrap = el('<div class="ssel"><span class="ssel-label">' + esc(opts.label) + '</span></div>');
  const root = el('<div class="ssel-wrap"></div>');
  wrap.appendChild(root);
  let open = false;
  const btn = el('<button type="button" class="ssel-btn" aria-haspopup="listbox"></button>');
  btn.setAttribute("aria-label", opts.label);
  const panel = el('<div class="dropdown" role="listbox" style="display:none"></div>');
  panel.setAttribute("aria-label", opts.label);
  root.appendChild(btn); root.appendChild(panel);
  const dd = registerDropdown(root, panel, () => { open = false; paintBtn(); });
  function current() { return opts.options.find((o) => o.value === opts.value); }
  function paintBtn() {
    const cur = current();
    btn.innerHTML = '<span class="truncate">' + esc(cur ? cur.label : "全部") + "</span>" +
      '<span class="ssel-right">' + (cur && cur.count != null ? '<span class="small">' + cur.count + "</span>" : "") + CHEV + "</span>";
    btn.querySelector(".chev").classList.toggle("open", open);
    btn.setAttribute("aria-expanded", String(open));
  }
  function paintPanel() {
    let h = '<div class="scroll">';
    opts.options.forEach((o) => {
      const sel = o.value === opts.value;
      h += '<button type="button" class="opt' + (sel ? " selected" : "") + '" role="option" aria-selected="' + sel + '" data-v="' + esc(o.value) + '">' +
        '<span class="truncate">' + esc(o.label) + "</span>" + (o.count != null ? '<span class="cnt">' + o.count + "</span>" : "") + "</button>";
    });
    h += "</div>";
    if (cancellable && opts.value !== "") {
      h += '<div class="foot" style="justify-content:flex-end"><button type="button" class="btn-small" data-clear="1" style="border:none">清空</button></div>';
    }
    panel.innerHTML = h;
    panel.querySelectorAll(".opt").forEach((b) => b.addEventListener("click", () => {
      const v = b.getAttribute("data-v");
      opts.onChange(cancellable && v !== "" && v === opts.value ? "" : v);
      dd.close();
    }));
    const clr = panel.querySelector("[data-clear]");
    if (clr) clr.addEventListener("click", () => { opts.onChange(""); dd.close(); });
  }
  btn.addEventListener("click", () => {
    if (open) { dd.close(); return; }
    if (openDropdown) openDropdown.close();
    open = true; panel.style.display = "flex"; openDropdown = dd; paintBtn(); paintPanel();
  });
  paintBtn();
  wrap.refresh = paintBtn;
  return wrap;
}

/* 表单控件 */
function fieldWrap(label, control, hint) {
  const w = el('<label class="field"><span class="flabel">' + esc(label) + "</span></label>");
  w.appendChild(control);
  if (hint) { const s = el('<span class="hint">' + esc(hint) + "</span>"); w.appendChild(s); }
  return w;
}
function textInput(value, ariaLabel, onChange, placeholder) {
  const i = el('<input class="input" type="text">');
  i.value = value || ""; i.setAttribute("aria-label", ariaLabel);
  if (placeholder) i.placeholder = placeholder;
  i.addEventListener("input", () => onChange(i.value));
  return i;
}
function numInput(value, ariaLabel, onChange, placeholder) {
  const i = el('<input class="input" type="number" inputmode="decimal">');
  i.value = value == null ? "" : String(value);
  i.setAttribute("aria-label", ariaLabel);
  i.placeholder = placeholder || "未填";
  i.addEventListener("input", () => { const v = i.value.trim(); onChange(v === "" ? null : Number(v)); });
  return i;
}
function selectInput(value, ariaLabel, options, onChange) {
  const s = el('<select class="input"></select>');
  s.setAttribute("aria-label", ariaLabel);
  s.innerHTML = options.map((o) => '<option value="' + esc(o.value) + '">' + esc(o.label) + "</option>").join("");
  s.value = value;
  s.addEventListener("change", () => onChange(s.value));
  return s;
}
function pageTitle(title, desc) {
  return '<div class="page-title"><div><h1>' + esc(title) + "</h1>" + (desc ? "<p>" + esc(desc) + "</p>" : "") + "</div></div>";
}

/* ================= 政策监测 ================= */
const monState = { day: null, showAll: false };
function renderMonitor(root) {
  const today = shanghaiToday();
  if (!monState.day) monState.day = today;
  const arts = S.data.articles;
  const cd = arts.filter((a) => a.st === "申报中" && a.de && daysLeft(a.de, today) >= 0 && daysLeft(a.de, today) <= 30);
  const minLeft = cd.length ? Math.min.apply(null, cd.map((a) => daysLeft(a.de, today))) : null;
  const from7 = addDays(today, -7);
  const n7 = arts.filter((a) => a.d && a.d >= from7 && a.d <= today).length;
  const maxFound = arts.reduce((m, a) => (a.f && a.f > m ? a.f : m), "");
  root.innerHTML = pageTitle("政策监测", "共收录 " + arts.length + " 条" + (maxFound ? " · 更新至 " + maxFound : "")) +
    '<div class="stats">' +
    '<div class="stat-card"><div class="stat-num">' + cd.length + '</div><div class="stat-cap">正在申报 · 30 天内截止</div></div>' +
    '<div class="stat-card"><div class="stat-num">' + (minLeft == null ? "—" : minLeft) + '</div><div class="stat-cap">' +
      (minLeft == null ? "暂无 30 天内截止的项目" : minLeft === 0 ? "天 · 就在今天到期" : "天 · 最近一项的剩余时间") + "</div></div>" +
    '<div class="stat-card"><div class="stat-num">' + n7 + '</div><div class="stat-cap">近 7 天新发 · 按发布日期 ' + from7 + " 至 " + today + "</div></div>" +
    "</div>" +
    '<h2 class="section-h" style="margin-top:32px">新到</h2>' +
    '<p class="dim" style="margin:4px 0 0">按发现日期选一天，只列那天新到的条目。</p>' +
    '<div id="mon-daybar" style="margin-top:12px;display:flex;flex-wrap:wrap;align-items:center;gap:8px"></div>' +
    '<section id="mon-daylist" style="margin-top:16px"></section>';

  const daybar = root.querySelector("#mon-daybar");
  const prev = el('<button type="button" class="btn-small">前一天</button>');
  prev.addEventListener("click", () => pickDay(addDays(monState.day, -1)));
  const dateIn = el('<input type="date" class="input" style="width:auto;border-radius:999px;padding:6px 16px" aria-label="选择发现日期">');
  dateIn.value = monState.day; dateIn.max = today;
  dateIn.addEventListener("change", () => { if (dateIn.value) pickDay(dateIn.value); });
  const next = el('<button type="button" class="btn-small">后一天</button>');
  next.disabled = monState.day >= today;
  next.addEventListener("click", () => pickDay(addDays(monState.day, 1)));
  daybar.appendChild(prev); daybar.appendChild(dateIn); daybar.appendChild(next);
  if (monState.day !== today) {
    const back = el('<button type="button" class="btn-small">回到今天</button>');
    back.addEventListener("click", () => pickDay(today));
    daybar.appendChild(back);
  }
  function pickDay(d) { monState.day = d; monState.showAll = false; renderMonitor(root); }
  function dayLabel(day) {
    if (day === today) return "今日（" + day + "）";
    if (day === addDays(today, -1)) return "昨日（" + day + "）";
    if (day === addDays(today, -2)) return "前天（" + day + "）";
    return day;
  }
  const dayItems = arts.filter((a) => a.f === monState.day);
  const list = root.querySelector("#mon-daylist");
  let lh = '<h3 style="font-size:14px;font-weight:500;margin:0 0 4px">' + esc(dayLabel(monState.day)) + " · " + dayItems.length + " 条</h3>";
  if (!dayItems.length) lh += '<p class="dim" style="padding:16px 0">这天没有新增。</p>';
  else {
    lh += "<div>" + (monState.showAll ? dayItems : dayItems.slice(0, 20)).map((a) => articleRowHTML(a, today)).join("") + "</div>";
    if (dayItems.length > 20) lh += '<div style="margin-top:8px"><button type="button" class="btn-small" id="mon-expand">' + (monState.showAll ? "收起" : "展开全部 " + dayItems.length + " 条") + "</button></div>";
  }
  list.innerHTML = lh;
  const exp = list.querySelector("#mon-expand");
  if (exp) exp.addEventListener("click", () => { monState.showAll = !monState.showAll; renderMonitor(root); });

}

/* ================= 政策库 ================= */
const libState = { q: "", zone: "", family: "", time: "", upd: "", sort: "urgency", limit: 100 };
function renderLibrary(root) {
  const today = shanghaiToday();
  const arts = S.data.articles;
  const zoneCache = new Map();
  const zoneOf = (a) => { let z = zoneCache.get(a); if (z === undefined) { z = classify(a, today); zoneCache.set(a, z); } return z; };
  root.innerHTML = pageTitle("政策库", "全部 " + arts.length + " 条") +
    '<input id="lib-q" class="input search-input" aria-label="搜索政策" placeholder="搜索标题、区域、主管部门（Ctrl+K）">' +
    '<div class="filter-panel" id="lib-filters"></div>' +
    '<p class="dim" id="lib-count" style="margin:12px 0 0"></p>' +
    '<div id="lib-list"></div><div id="lib-more" style="margin-top:16px"></div>';
  const qIn = root.querySelector("#lib-q");
  qIn.value = libState.q;
  qIn.addEventListener("input", () => { libState.q = qIn.value; libState.limit = 100; paintResults(); });

  const zoneCounts = new Map(), familyCounts = new Map();
  arts.forEach((a) => {
    const z = zoneOf(a); zoneCounts.set(z, (zoneCounts.get(z) || 0) + 1);
    familyCounts.set(a.fm, (familyCounts.get(a.fm) || 0) + 1);
  });
  const updCounts = {
    today: arts.filter((a) => a.f === today).length,
    yday: arts.filter((a) => a.f === addDays(today, -1)).length,
    all: arts.filter((a) => a.f).length,
  };
  const timeCounts = {
    d7: arts.filter((a) => a.d && a.d >= addDays(today, -7)).length,
    d30: arts.filter((a) => a.d && a.d >= addDays(today, -30)).length,
    old: arts.filter((a) => a.d && a.d < addDays(today, -30)).length,
  };
  const F = root.querySelector("#lib-filters");
  const mk = (label, key, options, cancellable) => {
    const o = {
      label, value: libState[key], options, cancellable,
      onChange: (v) => { libState[key] = v; o.value = v; libState.limit = 100; s.refresh(); paintResults(); paintClear(); },
    };
    const s = buildSingleSelect(o);
    F.appendChild(s); return s;
  };
  mk("分区", "zone", [{ value: "", label: "全部", count: arts.length }, ...ZONES.map((z) => ({ value: z.k, label: z.name, count: zoneCounts.get(z.k) || 0 }))]);
  mk("类别", "family", [{ value: "", label: "全部", count: arts.length }, ...FAMILIES.map((f) => ({ value: f, label: familyLabel(f), count: familyCounts.get(f) || 0 }))]);
  mk("时间", "time", [
    { value: "", label: "全部时间", count: arts.length },
    { value: "7", label: "近 7 天", count: timeCounts.d7 },
    { value: "30", label: "近 30 天", count: timeCounts.d30 },
    { value: "old", label: "更早", count: timeCounts.old },
  ]);
  mk("更新", "upd", [
    { value: "today", label: "今日新增", count: updCounts.today },
    { value: "yday", label: "昨日新增", count: updCounts.yday },
    { value: "all", label: "全部新到", count: updCounts.all },
  ]);
  mk("排序", "sort", [
    { value: "urgency", label: "紧急度" },
    { value: "date", label: "发布时间" },
    { value: "money", label: "金额" },
  ], false);
  const clearWrap = el('<div style="display:flex;justify-content:flex-end;padding-top:8px"></div>');
  F.appendChild(clearWrap);
  function paintClear() {
    const has = libState.q || libState.zone || libState.family || libState.time || libState.upd;
    clearWrap.innerHTML = has ? '<button type="button" class="btn-small">清空全部筛选</button>' : "";
    if (has) clearWrap.querySelector("button").addEventListener("click", () => {
      Object.assign(libState, { q: "", zone: "", family: "", time: "", upd: "", limit: 100 });
      renderLibrary(root);
    });
  }
  function filteredRows() {
    const zoneOrder = new Map(ZONES.map((z, i) => [z.k, i]));
    const rows = arts.filter((a) => {
      if (!matchesQuery(a, libState.q)) return false;
      if (libState.zone && zoneOf(a) !== libState.zone) return false;
      if (libState.family && a.fm !== libState.family) return false;
      if (libState.time === "7" && !(a.d && a.d >= addDays(today, -7))) return false;
      if (libState.time === "30" && !(a.d && a.d >= addDays(today, -30))) return false;
      if (libState.time === "old" && !(a.d && a.d < addDays(today, -30))) return false;
      if (libState.upd === "today" && a.f !== today) return false;
      if (libState.upd === "yday" && a.f !== addDays(today, -1)) return false;
      if (libState.upd === "all" && !a.f) return false;
      return true;
    });
    const byDateDesc = (x, y) => { const a = x.d || "", b = y.d || ""; return a === b ? 0 : a < b ? 1 : -1; };
    rows.sort((x, y) => {
      if (libState.sort === "money") return (y.mm != null ? y.mm : -1) - (x.mm != null ? x.mm : -1);
      if (libState.sort === "date") return byDateDesc(x, y);
      const zx = zoneOrder.get(zoneOf(x)), zy = zoneOrder.get(zoneOf(y));
      if (zx !== zy) return zx - zy;
      if (zoneOf(x) === "cd" && x.de && y.de) return daysLeft(x.de, today) - daysLeft(y.de, today);
      return byDateDesc(x, y);
    });
    return rows;
  }
  function paintResults() {
    const rows = filteredRows();
    root.querySelector("#lib-count").textContent = rows.length + " 条" + (libState.zone ? " · " + zoneName(libState.zone) : "");
    root.querySelector("#lib-list").innerHTML = rows.slice(0, libState.limit).map((a) => articleRowHTML(a, today)).join("");
    const more = root.querySelector("#lib-more");
    more.innerHTML = rows.length > libState.limit ? '<button type="button" class="btn-plain">再显示 100 条（已显示 ' + libState.limit + " / " + rows.length + "）</button>" : "";
    if (rows.length > libState.limit) more.querySelector("button").addEventListener("click", () => { libState.limit += 100; paintResults(); });
  }
  paintClear();
  paintResults();
}

/* ================= 全局搜索（Ctrl+K） ================= */
function openSearch() {
  const today = shanghaiToday();
  const rootEl = document.getElementById("overlay-root");
  const ov = el('<div class="overlay" role="dialog" aria-label="搜索政策"></div>');
  ov.innerHTML = '<div class="overlay-panel"><input class="input search-input" aria-label="搜索关键词" placeholder="搜索标题、机构、栏目、区域、主管部门">' +
    '<div class="overlay-results"></div><div style="margin-top:12px;text-align:right"><button type="button" class="btn-small">关闭</button></div></div>';
  rootEl.appendChild(ov);
  const input = ov.querySelector("input");
  const results = ov.querySelector(".overlay-results");
  input.focus();
  input.addEventListener("input", () => {
    const q = input.value;
    const rows = q.trim() ? S.data.articles.filter((a) => matchesQuery(a, q)).slice(0, 30) : [];
    results.innerHTML = rows.map((a) => articleRowHTML(a, today)).join("") +
      (q.trim() && !rows.length ? '<p class="dim" style="padding:16px 0">没有找到相关条目。</p>' : "");
  });
  input.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
  ov.addEventListener("mousedown", (e) => { if (e.target === ov) close(); });
  ov.querySelector("button").addEventListener("click", close);
  function close() { ov.remove(); }
}
document.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); if (S.data) openSearch(); }
});

/* ================= 智能匹配 ================= */
const MATCH_STEPS = ["企业信息", "注册与行业", "补关键数", "匹配结果", "生成规划书"];
const matchState = { step: 0, nameError: "", copied: false, dragKey: null };
function computeRows() {
  const profile = S.profile, adj = S.adjustments;
  const visible = LIB.visiblePolicies(profile);
  const rows = visible.map((policy) => {
    const result = LIB.matchPolicy(policy, profile);
    const excludeReason = result.status === "已持有" ? null :
      (LIB.specialistExcludeReason(policy, profile) ?? LIB.autoExcludeReason(policy, profile));
    let included = !excludeReason && result.status !== "已持有";
    if (adj.removed.indexOf(policy.key) > -1) included = false;
    if (adj.added.indexOf(policy.key) > -1) included = true;
    return { policy, result, excludeReason, included };
  });
  const ordered = LIB.applyOrder(rows.map((r) => r.policy), adj.order);
  const byKey = new Map(rows.map((r) => [r.policy.key, r]));
  return ordered.map((p) => byKey.get(p.key)).filter(Boolean);
}
function rowStatusText(r) {
  if (r.result.status === "已持有") return "已持有";
  if (!r.included && r.excludeReason) return "未纳入";
  return r.result.status;
}
function matchCounts(rows) {
  const c = { "符合": 0, "待确认": 0, "差条件": 0, "已持有": 0, "未纳入": 0 };
  rows.forEach((r) => { const s = rowStatusText(r); if (s in c) c[s]++; });
  return c;
}
function renderMatch(root) {
  const profile = S.profile;
  const rows = computeRows();
  const included = rows.filter((r) => r.included);
  const notIncluded = rows.filter((r) => !r.included);
  const counts = matchCounts(rows);
  const step = matchState.step;
  let h = pageTitle("智能匹配", "政策库共 " + LIB.POLICIES.length + " 条，按企业信息逐条判定。");
  h += '<nav class="stepnav" aria-label="匹配步骤">' + MATCH_STEPS.map((label, i) =>
    '<button type="button" data-step="' + i + '"' + (step === i ? ' class="active" aria-current="step"' : "") + ">" + (i + 1) + ". " + label + "</button>").join("") + "</nav>";
  h += '<div id="match-body"></div>';
  h += '<div style="margin-top:32px;display:flex;gap:8px" id="match-nav"></div>';
  h += '<div class="statusbar"><div class="statusbar-inner" id="match-status"></div></div><div style="height:48px"></div>';
  root.innerHTML = h;
  root.querySelectorAll(".stepnav button").forEach((b) => b.addEventListener("click", () => goStep(Number(b.getAttribute("data-step")))));
  const body = root.querySelector("#match-body");
  const nav = root.querySelector("#match-nav");
  function paintStatus() {
    root.querySelector("#match-status").innerHTML =
      "<span>" + esc(profile.name || "未填企业") + "</span><span>进入匹配 " + rows.length + " 条</span><span>已纳入 " + included.length + " 条</span>" +
      "<span>符合 " + counts["符合"] + " · 待确认 " + counts["待确认"] + " · 差条件 " + counts["差条件"] + " · 已持有 " + counts["已持有"] + "</span>";
  }
  function goStep(n) {
    if (n > 0 && !S.profile.name.trim()) { matchState.nameError = "先填企业全称。"; matchState.step = 0; renderMatch(root); return; }
    matchState.nameError = ""; saveProfile(); matchState.step = n; renderMatch(root);
  }
  matchState.goStep = goStep;
  if (step > 0) {
    const prev = el('<button type="button" class="btn-plain">上一步</button>');
    prev.addEventListener("click", () => goStep(step - 1)); nav.appendChild(prev);
  }
  if (step < 4) {
    const next = el('<button type="button" class="btn-primary">下一步</button>');
    next.addEventListener("click", () => goStep(step + 1)); nav.appendChild(next);
  }
  const saveBtn = el('<button type="button" class="btn-plain">保存企业信息</button>');
  saveBtn.addEventListener("click", () => { saveProfile(); saveBtn.textContent = "已保存"; setTimeout(() => { saveBtn.textContent = "保存企业信息"; }, 1500); });
  nav.appendChild(saveBtn);
  paintStatus();

  const toggleList = (fieldName, value) => {
    const list = S.profile[fieldName];
    const i = list.indexOf(value);
    if (i > -1) list.splice(i, 1); else list.push(value);
    saveProfile();
  };

  if (step === 0) {
    const g = el('<div class="grid2"></div>');
    g.appendChild(fieldWrap("企业全称（必填）", textInput(profile.name, "企业全称", (v) => setProfile({ name: v }))));
    if (matchState.nameError) { const e = el('<p class="err" style="grid-column:1/-1;margin:0">' + esc(matchState.nameError) + "</p>"); g.appendChild(e); }
    g.appendChild(fieldWrap("成立年份", numInput(profile.foundedYear, "成立年份", (v) => setProfile({ foundedYear: v }), "如 2018")));
    g.appendChild(fieldWrap("注册资本", textInput(profile.registeredCapital, "注册资本", (v) => setProfile({ registeredCapital: v }), "如 1000 万元")));
    g.appendChild(fieldWrap("联系人", textInput(profile.contactName, "联系人", (v) => setProfile({ contactName: v }))));
    g.appendChild(fieldWrap("联系电话", textInput(profile.contactPhone, "联系电话", (v) => setProfile({ contactPhone: v }))));
    g.appendChild(fieldWrap("统一社会信用代码", textInput(profile.creditCode, "统一社会信用代码", (v) => setProfile({ creditCode: v }))));
    g.appendChild(fieldWrap("法定代表人", textInput(profile.legalRep, "法定代表人", (v) => setProfile({ legalRep: v }))));
    g.appendChild(fieldWrap("注册地址", textInput(profile.registeredAddress, "注册地址", (v) => setProfile({ registeredAddress: v }))));
    g.appendChild(fieldWrap("通讯地址", textInput(profile.mailAddress, "通讯地址", (v) => setProfile({ mailAddress: v }))));
    body.appendChild(g);
  }

  if (step === 1) {
    const wrap = el('<div></div>');
    const g = el('<div class="grid2"></div>');
    g.appendChild(fieldWrap("注册区", selectInput(profile.district, "注册区",
      [{ value: "", label: "请选择" }, ...LIB.DISTRICTS.map((d) => ({ value: d, label: d }))],
      (v) => setProfile({ district: v }))));
    g.appendChild(fieldWrap("是否接受政府投资", selectInput(profile.govInvestment, "是否接受政府投资",
      [{ value: "", label: "未确认" }, { value: "接受", label: "接受" }, { value: "不接受", label: "不接受" }],
      (v) => setProfile({ govInvestment: v }))));
    let paintMiddles = () => {};
    const catSel = selectInput(profile.industryCat, "行业门类",
      [{ value: "", label: "请选择" }, ...LIB.GB_CATEGORIES.map((c) => ({ value: c.letter, label: c.letter + " " + c.name }))],
      (v) => { setProfile({ industryCat: v, industryMajor: "" }); paintMajors(); paintMiddles(); });
    g.appendChild(fieldWrap("行业门类", catSel));
    const majorSel = el('<select class="input" aria-label="行业大类"></select>');
    function paintMajors() {
      const cat = LIB.GB_CATEGORIES.find((c) => c.letter === S.profile.industryCat);
      majorSel.innerHTML = [{ value: "", label: cat ? "请选择" : "先选行业门类" },
        ...((cat && cat.majors) || []).map((m) => ({ value: m.code, label: m.code + " " + m.name }))]
        .map((o) => '<option value="' + esc(o.value) + '">' + esc(o.label) + "</option>").join("");
      majorSel.value = S.profile.industryMajor || "";
    }
    majorSel.addEventListener("change", () => { setProfile({ industryMajor: majorSel.value }); paintMiddles(); });
    paintMajors();
    g.appendChild(fieldWrap("行业大类", majorSel));
    wrap.appendChild(g);
    const fh = el('<div style="margin-top:20px"><h3 style="font-size:14px;font-weight:500;margin:0 0 6px">行业中类（可多选）</h3></div>');
    const midWrap = el("<div></div>");
    fh.appendChild(midWrap);
    const derivedEl = el('<p class="small dim" style="margin:8px 0 0"></p>');
    fh.appendChild(derivedEl);
    const legacyEl = el('<p class="small" style="margin:8px 0 0;color:var(--accent)"></p>');
    fh.appendChild(legacyEl);
    function paintDerived() {
      const labels = LIB.focusLabelsForProfile(S.profile);
      derivedEl.textContent = labels.length ? "按所选中类，匹配时会覆盖这些专项方向：" + labels.join("、") : "";
    }
    function paintLegacy() {
      const old = S.profile.focus || [];
      legacyEl.textContent = old.length && !(S.profile.industryMiddles || []).length
        ? "这份档案以前选的是细分方向（" + old.map((k) => { const f = LIB.FOCUS_OPTIONS.find((x) => x.key === k); return f ? f.label : k; }).join("、") + "）。现在改按行业中类匹配，旧方向暂时仍生效；勾选任一中类后即以中类为准。"
        : "";
    }
    paintMiddles = () => {
      midWrap.innerHTML = "";
      const major = S.profile.industryMajor;
      if (!major && !(S.profile.industryMiddles || []).length) {
        midWrap.appendChild(el('<p class="small dim" style="margin:0">先选行业门类和行业大类，这里会列出该大类下的行业中类（GB/T 4754-2017）。</p>'));
      } else {
        const groups = [];
        const seen = new Set();
        const pushGroup = (code) => {
          if (seen.has(code)) return;
          seen.add(code);
          const f = LIB.findMajor(code);
          const list = LIB.GB_MIDDLES[code] || [];
          if (list.length)
            groups.push({ group: code + " " + (f ? f.major.name : ""), options: list.map((x) => ({ value: x[0], label: x[0] + " " + x[1] })) });
        };
        if (major) pushGroup(major);
        LIB.GB_CATEGORIES.forEach((c) => c.majors.forEach((m) => pushGroup(m.code)));
        midWrap.appendChild(buildMultiSelect({
          placeholder: "点击选择行业中类", ariaLabel: "行业中类（可多选）", searchable: true,
          groups,
          selected: S.profile.industryMiddles,
          onToggle: (v) => {
            toggleList("industryMiddles", v);
            if (S.profile.industryMiddles.length && (S.profile.focus || []).length)
              setProfile({ focus: [] });
            paintLegacy();
            paintDerived();
          },
        }));
        midWrap.appendChild(el('<p class="small dim" style="margin:8px 0 0">先列所选大类下的中类；企业还涉及其他行业时，可搜索勾选其他大类下的中类。</p>'));
      }
      paintDerived();
    };
    paintMiddles();
    paintLegacy();
    wrap.appendChild(fh);
    const qh = el('<div style="margin-top:20px"><h3 style="font-size:14px;font-weight:500;margin:0 0 6px">已持有资质/荣誉（可多选）</h3></div>');
    qh.appendChild(buildMultiSelect({
      placeholder: "点击选择已持有资质/荣誉", ariaLabel: "已持有资质/荣誉（可多选）",
      groups: [{ options: QUALIFICATION_ALL.map((q) => ({ value: q, label: q })) }],
      selected: profile.qualifications, onToggle: (v) => toggleList("qualifications", v),
    }));
    wrap.appendChild(qh);
    body.appendChild(wrap);
  }

  if (step === 2) {
    const wrap = el('<div></div>');
    wrap.appendChild(el('<p class="dim" style="margin:0 0 16px">以下都选填。不确定的留空，留空的项在判定里记为待确认，不编数。</p>'));
    const g = el('<div class="grid2"></div>');
    g.appendChild(fieldWrap("上年度营业收入（万元）", numInput(profile.revenue, "上年度营业收入（万元）", (v) => setProfile({ revenue: v }))));
    g.appendChild(fieldWrap("上年度研发费用（万元）", numInput(profile.rdExpense, "上年度研发费用（万元）", (v) => setProfile({ rdExpense: v }))));
    g.appendChild(fieldWrap("从业人员（人）", numInput(profile.employees, "从业人员（人）", (v) => setProfile({ employees: v }))));
    g.appendChild(fieldWrap("研发人员（人）", numInput(profile.rdStaff, "研发人员（人）", (v) => setProfile({ rdStaff: v }))));
    g.appendChild(fieldWrap("已授权发明专利（件）", numInput(profile.inventionPatents, "已授权发明专利（件）", (v) => setProfile({ inventionPatents: v }))));
    g.appendChild(fieldWrap("专利总数（件）", numInput(profile.totalPatents, "专利总数（件）", (v) => setProfile({ totalPatents: v }))));
    g.appendChild(fieldWrap("软件著作权（件）", numInput(profile.softwareCopyrights, "软件著作权（件）", (v) => setProfile({ softwareCopyrights: v }))));
    g.appendChild(fieldWrap("已获荣誉", textInput(profile.honors, "已获荣誉", (v) => setProfile({ honors: v }))));
    g.appendChild(fieldWrap("主营产品", textInput(profile.mainProduct, "主营产品", (v) => setProfile({ mainProduct: v }))));
    g.appendChild(fieldWrap("标准参与情况", textInput(profile.standardParticipation, "标准参与情况", (v) => setProfile({ standardParticipation: v }), "如：主导制定国家标准1项、参与行业标准2项")));
    wrap.appendChild(g);
    body.appendChild(wrap);
  }

  if (step === 3) {
    const wrap = el('<div></div>');
    wrap.appendChild(el('<p class="dim" style="margin:0">进入匹配 ' + rows.length + " 条：符合 " + counts["符合"] + " · 待确认 " + counts["待确认"] + " · 差条件 " + counts["差条件"] + " · 已持有 " + counts["已持有"] + " · 未纳入 " + counts["未纳入"] + "。每条可去掉、加回、上移、下移或拖拽排序，调整会自动保存。</p>"));
    const move = (key, dir) => {
      const order = rows.map((r) => r.policy.key);
      const i = order.indexOf(key), j = i + dir;
      if (i < 0 || j < 0 || j >= order.length) return;
      const tmp = order[i]; order[i] = order[j]; order[j] = tmp;
      S.adjustments = { ...S.adjustments, order }; saveAdjustments(); renderMatch(root);
    };
    const dropOn = (targetKey) => {
      const dk = matchState.dragKey;
      if (!dk || dk === targetKey) return;
      const order = rows.map((r) => r.policy.key).filter((k) => k !== dk);
      order.splice(order.indexOf(targetKey), 0, dk);
      S.adjustments = { ...S.adjustments, order }; saveAdjustments();
      matchState.dragKey = null; renderMatch(root);
    };
    const toggleIncluded = (r) => {
      const key = r.policy.key, adj = S.adjustments;
      if (r.included) S.adjustments = { removed: [...new Set([...adj.removed, key])], added: adj.added.filter((k) => k !== key), order: adj.order };
      else S.adjustments = { removed: adj.removed.filter((k) => k !== key), added: [...new Set([...adj.added, key])], order: adj.order };
      saveAdjustments(); renderMatch(root);
    };
    const renderRow = (r) => {
      const timing = LIB.suggestTiming(r.policy, r.result, S.profile);
      const row = el('<div class="mrow" draggable="true"></div>');
      let rh = '<div class="mrow-head">' + srcNameHtml(r.policy) +
        '<span class="small dim">' + esc(rowStatusText(r)) + "</span>" +
        '<span class="small dim">' + esc(r.policy.dept) + " · " + esc(r.policy.type) + " · 预计申报 " + esc(r.policy.time) + "</span>" +
        '<span class="mrow-actions"><button type="button" class="btn-small" data-act="up">上移</button>' +
        '<button type="button" class="btn-small" data-act="down">下移</button>' +
        '<button type="button" class="btn-small" data-act="toggle">' + (r.included ? "去掉" : "加回") + "</button></span></div>";
      rh += '<p class="dim" style="margin:4px 0 0">' + esc(LIB.oneLiner(r.result)) + "</p>";
      if (r.excludeReason && !r.included) rh += '<p class="dim" style="margin:4px 0 0">未纳入原因：' + esc(r.excludeReason) + "</p>";
      if (r.result.gaps.length) rh += "<ul>" + r.result.gaps.map((g) => "<li>" + esc(g.text) + "</li>").join("") + "</ul>";
      if (r.result.missing.length) rh += '<p class="dim" style="margin:4px 0 0">还缺信息：' + esc(r.result.missing.join("、")) + "</p>";
      if (timing) rh += '<p class="dim" style="margin:4px 0 0">' + esc(timing.text) + "</p>";
      rh += '<details><summary>基本条件与项目利好</summary><div style="margin-top:8px;display:flex;flex-direction:column;gap:8px">' +
        "<p style='margin:0'>主管部门：" + esc(r.policy.auth) + "（" + esc(r.policy.dept) + "）</p>" +
        "<p style='margin:0'>项目类型：" + esc(r.policy.type) + " · " + esc(r.policy.cat) + "</p>" +
        "<p style='margin:0'>基本条件：" + esc(r.policy.cond) + "</p>" +
        "<p style='margin:0'>项目利好：" + esc(r.policy.ben) + "</p>" + srcDetailLinkHtml(r.policy) + "</div></details>";
      row.innerHTML = rh;
      row.querySelector('[data-act="up"]').addEventListener("click", () => move(r.policy.key, -1));
      row.querySelector('[data-act="down"]').addEventListener("click", () => move(r.policy.key, 1));
      row.querySelector('[data-act="toggle"]').addEventListener("click", () => toggleIncluded(r));
      row.addEventListener("dragstart", () => { matchState.dragKey = r.policy.key; });
      row.addEventListener("dragover", (e) => e.preventDefault());
      row.addEventListener("drop", () => dropOn(r.policy.key));
      return row;
    };
    wrap.appendChild(el('<h3 class="section-h" style="margin-top:20px">已纳入（' + included.length + " 条）</h3>"));
    const incDiv = el("<div></div>"); included.forEach((r) => incDiv.appendChild(renderRow(r))); wrap.appendChild(incDiv);
    if (!included.length) wrap.appendChild(el('<p class="dim" style="padding:12px 0">暂无纳入的政策。</p>'));
    wrap.appendChild(el('<h3 class="section-h" style="margin-top:32px">未纳入（' + notIncluded.length + " 条）</h3>"));
    const excDiv = el("<div></div>"); notIncluded.forEach((r) => excDiv.appendChild(renderRow(r))); wrap.appendChild(excDiv);
    body.appendChild(wrap);
  }

  if (step === 4) {
    const bookRows = included.filter((r) => !isMianShenJiXiang(r.policy));
    const mianCount = included.length - bookRows.length;
    const wrap = el('<div></div>');
    wrap.appendChild(el('<p class="dim" style="margin:0">按已纳入的 ' + bookRows.length + " 条生成 Word 规划书" + (mianCount ? "（另有 " + mianCount + " 条免申即享政策不用申报，不进规划书）" : "") + "，包含企业信息快照、申报节奏总表、逐条展开、缺口清单与补数建议、已持有资质五部分。政策名称可点击查看官方原文。</p>"));
    const btns = el('<div style="margin-top:16px;display:flex;flex-wrap:wrap;gap:8px"></div>');
    const gen = el('<button type="button" class="btn-primary">生成并下载规划书（Word）</button>');
    gen.disabled = !bookRows.length;
    gen.addEventListener("click", () => {
      const srcUrls = {};
      bookRows.forEach((r) => { const u = policyBookUrl(r.policy); if (u) srcUrls[r.policy.key] = u; });
      LIB.generatePlanDoc(S.profile, bookRows.map((r) => r.result), { __srcUrls: srcUrls });
    });
    btns.appendChild(gen);
    const cp = el('<button type="button" class="btn-plain">' + (matchState.copied ? "已复制" : "复制申报节奏总表") + "</button>");
    cp.disabled = !bookRows.length;
    cp.addEventListener("click", () => {
      const text = bookRows.map((r, i) => {
        const timing = LIB.suggestTiming(r.policy, r.result, S.profile);
        return (i + 1) + ". " + r.policy.name + "｜" + r.policy.dept + "｜预计申报 " + r.policy.time + (timing ? "｜" + timing.text : "");
      }).join("\n");
      navigator.clipboard.writeText(text).then(() => { matchState.copied = true; cp.textContent = "已复制"; });
    });
    btns.appendChild(cp);
    const back = el('<button type="button" class="btn-plain">回到第 4 步改名单</button>');
    back.addEventListener("click", () => goStep(3)); btns.appendChild(back);
    const restart = el('<button type="button" class="btn-plain">重新开始</button>');
    restart.addEventListener("click", () => { S.adjustments = { removed: [], added: [], order: [] }; saveAdjustments(); goStep(0); });
    btns.appendChild(restart);
    wrap.appendChild(btns);
    wrap.appendChild(el('<h3 class="section-h" style="margin-top:24px">申报节奏总表</h3>'));
    const list = el('<div style="margin-top:8px"></div>');
    list.innerHTML = bookRows.map((r, i) => {
      const timing = LIB.suggestTiming(r.policy, r.result, S.profile);
      return '<div class="rhythm-row"><span class="dim" style="font-variant-numeric:tabular-nums">' + (i + 1) + "</span>" + srcNameHtml(r.policy) + '<span class="dim">' + esc(r.policy.dept) + '</span><span class="dim">预计申报 ' + esc(r.policy.time) + "</span>" + (timing ? '<span class="dim">' + esc(timing.text) + "</span>" : "") + "</div>";
    }).join("");
    wrap.appendChild(list);
    body.appendChild(wrap);
  }
}

/* ================= 资质自评 ================= */
const LEVEL_ORDER = ["国家级", "市级", "区级"];
function levelOf(a) {
  const rg = a.rg || "", gv = a.gv || "";
  if (rg.indexOf("亦庄") > -1 || rg.indexOf("经开区") > -1) return "区级";
  if (rg && rg !== "北京市" && rg.endsWith("区")) return "区级";
  if (rg === "全国" || rg === "国家级" || gv.startsWith("国家") || gv.indexOf("国务院") > -1 || gv.endsWith("部")) return "国家级";
  if (rg === "北京市" || gv.startsWith("市") || gv.startsWith("北京市")) return "市级";
  if (gv.indexOf("区") > -1) return "区级";
  return "市级";
}
const DISTRICT_NAMES = ["东城区", "西城区", "朝阳区", "海淀区", "丰台区", "石景山区", "门头沟区", "房山区", "通州区", "顺义区", "昌平区", "大兴区", "怀柔区", "平谷区", "密云区", "延庆区"];
function districtOf(a) {
  const rg = (a.rg || "").trim();
  if (rg.indexOf("亦庄") > -1 || rg.indexOf("经开区") > -1 || rg.indexOf("经济技术开发区") > -1) return "北京经济技术开发区";
  const bare = rg.replace(/^北京市/, "");
  if (bare && bare !== "北京市" && bare.endsWith("区")) return bare;
  const dept = (a.gv || "") + " " + (a.o || "");
  if (dept.indexOf("亦庄") > -1 || dept.indexOf("经开区") > -1 || dept.indexOf("经济技术开发区") > -1) return "北京经济技术开发区";
  return DISTRICT_NAMES.find((d) => dept.indexOf(d) > -1) || "其他区";
}
function findPolicy(article) {
  const title = article.t;
  const exact = LIB.POLICIES.find((p) => title.indexOf(p.name) > -1 || p.name.indexOf(title) > -1);
  if (exact) return exact;
  let best = null, bestScore = 0;
  for (const p of LIB.POLICIES) {
    const core = p.name.replace(/[“”《》]/g, "");
    if (core.length < 6) continue;
    let score = 0;
    for (let i = 0; i + 4 <= core.length; i += 4) if (title.indexOf(core.slice(i, i + 4)) > -1) score += 4;
    if (score > bestScore) { bestScore = score; best = p; }
  }
  return bestScore >= 8 ? best : null;
}
const evalState = { q: "", level: "", expanded: new Set(), selected: null };
function renderSelfEval(root) {
  const today = shanghaiToday();
  const profile = S.profile;
  if (evalState.selected) { renderSelfEvalDetail(root, evalState.selected, today); return; }
  const open = S.data.articles
    .filter((a) => a.st === "申报中" && (!a.de || a.de >= today))
    .sort((x, y) => ((x.de || "9999") < (y.de || "9999") ? -1 : 1));
  const levelCounts = new Map();
  open.forEach((a) => levelCounts.set(levelOf(a), (levelCounts.get(levelOf(a)) || 0) + 1));
  const levelsPresent = LEVEL_ORDER.filter((l) => levelCounts.get(l) > 0);
  const filtered = open.filter((a) => (!evalState.level || levelOf(a) === evalState.level) && matchesQuery(a, evalState.q));
  const byKey = new Map();
  filtered.forEach((a) => {
    const level = levelOf(a);
    const label = level === "区级" ? districtOf(a) : level + " · " + (a.gv || a.o || "未注明主管部门");
    const key = level + "|" + label;
    if (!byKey.has(key)) byKey.set(key, { key, level, label, items: [] });
    byKey.get(key).items.push(a);
  });
  const groups = [...byKey.values()].sort((x, y) => {
    const lv = LEVEL_ORDER.indexOf(x.level) - LEVEL_ORDER.indexOf(y.level);
    if (lv !== 0) return lv;
    return (x.items[0].de || "9999") < (y.items[0].de || "9999") ? -1 : 1;
  });
  let h = pageTitle("资质自评", "现在可以申报的政策共 " + open.length + " 条，来自政策监测的在申报项目，监测更新后这里自动增减。点开一条，按它的条件逐条自评。");
  root.innerHTML = h;
  const q = el('<input class="input search-input" aria-label="搜索在申报政策" placeholder="搜索政策、区域、主管部门">');
  q.value = evalState.q;
  q.addEventListener("input", () => {
    evalState.q = q.value;
    evalState.expanded = evalState.q.trim() ? new Set(groups.map((g) => g.key)) : new Set();
    paintGroups();
  });
  root.appendChild(q);
  const chips = el('<div class="level-chips" role="group" aria-label="按级别筛选"></div>');
  const chipDefs = [["", "全部", open.length], ...levelsPresent.map((l) => [l, l, levelCounts.get(l)])];
  chipDefs.forEach(([v, label, count]) => {
    const b = el('<button type="button" aria-pressed="' + (evalState.level === v) + '" aria-label="' + esc(label) + " " + count + ' 条" class="' + (evalState.level === v ? "active" : "") + '">' + esc(label) + " " + count + "</button>");
    b.addEventListener("click", () => {
      evalState.level = v;
      evalState.expanded = evalState.q.trim() ? new Set(groups.map((g) => g.key)) : new Set();
      renderSelfEval(root);
    });
    chips.appendChild(b);
  });
  root.appendChild(chips);
  const hint = el('<p class="dim" style="margin:12px 0 0"></p>');
  root.appendChild(hint);
  const listWrap = el("<div></div>");
  root.appendChild(listWrap);
  function paintGroups() {
    hint.textContent = filtered.length + " 条，" +
      (evalState.level === "区级" ? "按区分组，选对应的区展开看它的政策" : evalState.level ? "按主管部门分组" : "市级按主管部门分组、区级按区分组") +
      "，组内按截止日期排。点组标题展开。";
    // recompute groups (q may have changed)
    const f2 = open.filter((a) => (!evalState.level || levelOf(a) === evalState.level) && matchesQuery(a, evalState.q));
    const bk = new Map();
    f2.forEach((a) => {
      const level = levelOf(a);
      const label = level === "区级" ? districtOf(a) : level + " · " + (a.gv || a.o || "未注明主管部门");
      const key = level + "|" + label;
      if (!bk.has(key)) bk.set(key, { key, level, label, items: [] });
      bk.get(key).items.push(a);
    });
    const gs = [...bk.values()].sort((x, y) => {
      const lv = LEVEL_ORDER.indexOf(x.level) - LEVEL_ORDER.indexOf(y.level);
      if (lv !== 0) return lv;
      return (x.items[0].de || "9999") < (y.items[0].de || "9999") ? -1 : 1;
    });
    if (evalState.q.trim()) evalState.expanded = new Set(gs.map((g) => g.key));
    listWrap.innerHTML = "";
    gs.forEach((g) => {
      const sec = el('<section class="group"></section>');
      const expanded = evalState.expanded.has(g.key);
      const head = el('<button type="button" class="group-head" aria-expanded="' + expanded + '" aria-label="' + esc(g.label) + "（" + g.items.length + '）"><span class="glabel">' + esc(g.label) + "（" + g.items.length + "）</span>" + CHEV + "</button>");
      head.querySelector(".chev").classList.toggle("open", expanded);
      head.addEventListener("click", () => {
        if (evalState.expanded.has(g.key)) evalState.expanded.delete(g.key); else evalState.expanded.add(g.key);
        paintGroups();
      });
      sec.appendChild(head);
      if (expanded) {
        g.items.forEach((a) => {
          const item = el('<div class="group-item"></div>');
          let ih = '<button type="button" class="title">' + esc(a.t) + '</button><div style="margin-top:2px;display:flex;flex-wrap:wrap;gap:0 12px" class="small dim"><span>' + esc((a.rg || "") + " " + (a.gv || "")) + "</span>";
          if (a.de) ih += "<span>截止 " + esc(a.de) + "（剩 " + daysLeft(a.de, today) + " 天）</span>";
          if (a.mm != null) ih += "<span>最高 " + a.mm + " 万元</span>";
          ih += "</div>";
          item.innerHTML = ih;
          item.querySelector("button.title").addEventListener("click", () => { evalState.selected = a; renderSelfEval(root); });
          sec.appendChild(item);
        });
      }
      listWrap.appendChild(sec);
    });
    if (!f2.length) listWrap.innerHTML = '<p class="dim" style="padding:24px 0">没有符合条件的在申报政策。</p>';
  }
  paintGroups();
}
function renderSelfEvalDetail(root, selected, today) {
  const profile = S.profile;
  const policy = findPolicy(selected);
  const fields = policy ? LIB.selfEvalFields(policy) : [];
  let h = '<button type="button" class="btn-small" id="se-back">返回在申报政策清单</button>';
  h += '<h1 style="font-size:24px;line-height:1.5;margin:20px 0 0">' + esc(selected.t) + "</h1>";
  h += '<div style="margin-top:8px;display:flex;flex-wrap:wrap;gap:0 12px" class="dim">';
  if (selected.rg) h += "<span>" + esc(selected.rg) + "</span>";
  if (selected.gv) h += "<span>" + esc(selected.gv) + "</span>";
  if (selected.de) h += "<span>截止 " + esc(selected.de) + "（剩 " + daysLeft(selected.de, today) + " 天）</span>";
  if (selected.mm != null) h += "<span>最高 " + selected.mm + " 万元</span>";
  h += '<a href="' + esc(selected.u) + '" target="_blank" rel="noreferrer" style="color:var(--accent)">查看申报原文</a></div>';
  if (policy) {
    h += '<div class="policy-card"><p style="margin:0">对应政策：' + esc(policy.name) + "（" + esc(policy.auth) + " · " + esc(policy.type) + " · 预计申报 " + esc(policy.time) + "）</p>" +
      '<p style="margin:8px 0 0">基本条件：' + esc(policy.cond) + '</p><p style="margin:8px 0 0">项目利好：' + esc(policy.ben) + "</p></div>";
  }
  if (!fields.length) {
    // 没有结构化条件：不摆通用表单，只给原文和直白说明
    h += '<p class="policy-card dim">' + (policy
      ? "这条政策没有可逐项判定的结构化条件（不卡注册区、行业或具体数值），自评结论只能待确认。请对照上面的基本条件和申报原文逐条核对。"
      : "这条政策暂无结构化条件，自评结论只能待确认。请对照申报原文逐条核对条件。") + "</p>" +
      '<div style="margin-top:16px;display:flex;flex-wrap:wrap;gap:8px">' +
      '<a class="btn-plain" href="' + esc(selected.u) + '" target="_blank" rel="noreferrer" style="text-decoration:none">查看申报原文</a>' +
      '<button type="button" class="btn-plain" id="se-gomatch">去智能匹配填企业信息</button></div>';
    root.innerHTML = h;
    root.querySelector("#se-back").addEventListener("click", () => { evalState.selected = null; renderSelfEval(root); });
    root.querySelector("#se-gomatch").addEventListener("click", () => { S.view = "match"; renderNav(); renderView(); });
    return;
  }
  h += '<h2 class="section-h" style="margin-top:24px">按这条政策的条件填写</h2>' +
    '<p class="dim" style="margin:4px 0 0">只列这条政策条件实际用到的信息。已在智能匹配里填过的自动带过来，未填项不参与判定，留空不编。</p><div id="se-form"></div><div id="se-verdict"></div>';
  root.innerHTML = h;
  root.querySelector("#se-back").addEventListener("click", () => { evalState.selected = null; renderSelfEval(root); });
  const form = root.querySelector("#se-form");
  const verdictBox = root.querySelector("#se-verdict");
  function paintVerdict() {
    const p2 = S.profile;
    const res2 = LIB.matchPolicy(policy, p2);
    let exc2 = res2.status !== "已持有" ? (LIB.specialistExcludeReason(policy, p2) ?? LIB.autoExcludeReason(policy, p2)) : null;
    if (!exc2 && policy.district && p2.district && p2.district !== policy.district)
      exc2 = "注册区不对口：该政策仅面向注册在" + policy.district + "的企业，企业注册区为" + p2.district;
    const v2 = res2.status === "已持有" ? "已持有" : exc2 ? "不符合" : res2.status === "差条件" ? "不符合" : res2.status === "符合" ? "符合" : "待确认";
    let vh = '<p style="font-size:16px;margin:0">自评结论：<strong>' + esc(v2) + "</strong></p>";
    if (exc2) vh += '<p class="dim" style="margin:4px 0 0">' + esc(exc2) + "</p>";
    if (res2.gaps.length) vh += "<ul>" + res2.gaps.map((x) => "<li>" + esc(x.text) + "</li>").join("") + "</ul>";
    const missing = [...res2.missing];
    if (policy.district && !p2.district) missing.unshift("注册区");
    if (missing.length) vh += '<p class="dim" style="margin:4px 0 0">还缺信息：' + esc(missing.join("、")) + "</p>";
    res2.notes.forEach((n) => { vh += '<p class="dim" style="margin:4px 0 0">' + esc(n) + "</p>"; });
    vh += '<div style="margin-top:16px"><button type="button" class="btn-plain" id="se-save">保存填写的信息</button></div>';
    verdictBox.innerHTML = vh;
    verdictBox.querySelector("#se-save").addEventListener("click", (e) => { saveProfile(); e.target.textContent = "已保存"; setTimeout(() => { e.target.textContent = "保存填写的信息"; }, 1500); });
  }
  const upd = (patch) => { setProfile(patch); paintVerdict(); };
  const g = el('<div class="grid2" style="margin-top:16px"></div>');
  form.appendChild(g);
  if (fields.includes("district")) {
    g.appendChild(fieldWrap("注册区", selectInput(profile.district, "注册区",
      [{ value: "", label: "请选择" }, ...LIB.DISTRICTS.map((d) => ({ value: d, label: d }))], (v) => upd({ district: v }))));
  }
  if (fields.includes("industry")) {
    let paintMiddles = () => {};
    const catSel = selectInput(profile.industryCat, "行业门类",
      [{ value: "", label: "请选择" }, ...LIB.GB_CATEGORIES.map((c) => ({ value: c.letter, label: c.letter + " " + c.name }))],
      (v) => { upd({ industryCat: v, industryMajor: "" }); paintMajors(); paintMiddles(); });
    g.appendChild(fieldWrap("行业门类", catSel));
    const majorSel = el('<select class="input" aria-label="行业大类"></select>');
    function paintMajors() {
      const cat = LIB.GB_CATEGORIES.find((c) => c.letter === S.profile.industryCat);
      majorSel.innerHTML = [{ value: "", label: cat ? "请选择" : "先选行业门类" },
        ...((cat && cat.majors) || []).map((m) => ({ value: m.code, label: m.code + " " + m.name }))]
        .map((o) => '<option value="' + esc(o.value) + '">' + esc(o.label) + "</option>").join("");
      majorSel.value = S.profile.industryMajor || "";
    }
    majorSel.addEventListener("change", () => { upd({ industryMajor: majorSel.value }); paintMiddles(); });
    paintMajors();
    g.appendChild(fieldWrap("行业大类", majorSel));
    const midWrap = el('<div style="grid-column:1/-1"></div>');
    g.appendChild(midWrap);
    paintMiddles = () => {
      midWrap.innerHTML = "";
      const major = S.profile.industryMajor;
      if (!major && !(S.profile.industryMiddles || []).length) {
        midWrap.appendChild(el('<p class="small dim" style="margin:0">选完行业大类后，这里列出该大类下的行业中类（GB/T 4754-2017）。</p>'));
        return;
      }
      const groups = [];
      const seen = new Set();
      const pushGroup = (code) => {
        if (seen.has(code)) return;
        seen.add(code);
        const f = LIB.findMajor(code);
        const list = LIB.GB_MIDDLES[code] || [];
        if (list.length)
          groups.push({ group: code + " " + (f ? f.major.name : ""), options: list.map((x) => ({ value: x[0], label: x[0] + " " + x[1] })) });
      };
      if (major) pushGroup(major);
      LIB.GB_CATEGORIES.forEach((c) => c.majors.forEach((m) => pushGroup(m.code)));
      midWrap.appendChild(fieldWrap("行业中类（可多选）", buildMultiSelect({
        placeholder: "点击选择行业中类", ariaLabel: "行业中类（可多选）", searchable: true,
        groups,
        selected: S.profile.industryMiddles,
        onToggle: (v) => {
          const list = S.profile.industryMiddles;
          const i = list.indexOf(v); if (i > -1) list.splice(i, 1); else list.push(v);
          if (list.length && (S.profile.focus || []).length) S.profile.focus = [];
          saveProfile(); paintVerdict();
        },
      })));
    };
    paintMiddles();
  }
  const NUM_FIELDS = {
    foundedYear: "成立年份",
    revenue: "上年度营业收入（万元）",
    rdExpense: "上年度研发费用（万元）",
    inventionPatents: "已授权发明专利（件）",
  };
  for (const f of fields) {
    if (NUM_FIELDS[f])
      g.appendChild(fieldWrap(NUM_FIELDS[f], numInput(profile[f], NUM_FIELDS[f], (v) => upd({ [f]: v }))));
  }
  if (fields.includes("qualifications")) {
    const qh = el('<div style="margin-top:16px"><h3 style="font-size:14px;font-weight:500;margin:0 0 6px">已持有资质/荣誉</h3></div>');
    qh.appendChild(buildMultiSelect({
      placeholder: "点击选择已持有资质/荣誉", ariaLabel: "已持有资质/荣誉（可多选）",
      groups: [{ options: QUALIFICATION_ALL.map((q) => ({ value: q, label: q })) }],
      selected: profile.qualifications,
      onToggle: (v) => {
        const list = S.profile.qualifications;
        const i = list.indexOf(v); if (i > -1) list.splice(i, 1); else list.push(v);
        saveProfile(); paintVerdict();
      },
    }));
    form.appendChild(qh);
  }
  verdictBox.className = "verdict";
  paintVerdict();
}

/* ================= nav & boot ================= */
const NAV = [
  { key: "monitor", label: "政策监测", icon: '<path d="M3 12h4l2.5-6 4 12L16 12h5"/>' },
  { key: "match", label: "智能匹配", icon: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5"/>' },
  { key: "library", label: "政策库", icon: '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11"/>' },
  { key: "selfeval", label: "资质自评", icon: '<rect x="6" y="4" width="12" height="17" rx="2"/><path d="M9 4.5h6"/><path d="m9.5 13 2 2 3.5-4"/>' },
];
function navIcon(inner) {
  return '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex-shrink:0">' + inner + "</svg>";
}
function renderNav() {
  ["nav-desktop", "nav-mobile"].forEach((id) => {
    const nav = document.getElementById(id);
    nav.innerHTML = "";
    NAV.forEach((n) => {
      const b = el('<button type="button" class="' + (S.view === n.key ? "active" : "") + '">' + navIcon(n.icon) + esc(n.label) + "</button>");
      if (S.view === n.key) b.setAttribute("aria-current", "page");
      b.addEventListener("click", () => { S.view = n.key; renderNav(); renderView(); });
      nav.appendChild(b);
    });
  });
}
function renderView() {
  const root = document.getElementById("view");
  if (!S.data) {
    root.innerHTML = S.dataError
      ? '<p class="err" style="padding:40px 0">数据加载失败：' + esc(S.dataError) + "</p>"
      : '<p class="loading">加载中…</p>';
    return;
  }
  if (S.view === "monitor") renderMonitor(root);
  else if (S.view === "library") renderLibrary(root);
  else if (S.view === "match") renderMatch(root);
  else if (S.view === "selfeval") renderSelfEval(root);
}
renderNav();
renderView();
fetch("../data.json")
  .then((r) => { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
  .then((d) => { S.data = { articles: d.articles || [], sources: d.sources || [] }; renderView(); })
  .catch((e) => { S.dataError = e.message || String(e); renderView(); });
