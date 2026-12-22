"use strict";
/* 今日动态与匹配 —— 静态版应用逻辑 */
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

const ZONES = [
  { k: "cd", name: "申报中·即将截止" },
  { k: "newopen", name: "申报中·刚开始征集" },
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
const SOL_INC_KW = ["征集", "申报", "遴选", "揭榜"];
const SOL_EXC_KW = ["征求意见", "征集意见", "意见的通知", "公示", "名单", "公布", "拟支持", "拟入库",
  "拟立项", "入选", "中标", "成交", "中选", "比选", "采购", "废止", "失效", "注销", "催告", "送达", "验收结果"];
function isSolicitationTitle(t) {
  for (const kw of SOL_EXC_KW) if (t.indexOf(kw) > -1) return false;
  for (const kw of SOL_INC_KW) if (t.indexOf(kw) > -1) return true;
  return false;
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
  /* 非兑现专区条目没有申报状态/截止日期字段，按标题判定是否征集申报类通知，
     再按发布日期划分状态：14 天内刚开始征集，60 天内申报中，超过按原归类。
     新收录条目自动套用同一规则，无需改数据管线。 */
  if (a.fm !== "新闻动态" && a.fm !== "数据发布" && isSolicitationTitle(t)) {
    const base = a.d || a.f;
    if (base) {
      const age = daysLeft(today, base);
      if (age >= 0 && age <= 14) return "newopen";
      if (age > 14 && age <= 60) return "money";
    }
  }
  if (a.fm === "政策文件" || a.fm === "政策解读") return "rule";
  if (a.fm === "互动征集" && (t.indexOf("征求意见") > -1 || t.indexOf("征集") > -1)) return "rule";
  if (a.fm === "新闻动态" || a.fm === "数据发布" || a.fm === "互动征集") return "wind";
  if (a.d && a.d >= addDays(today, -14)) return "fresh";
  return "end";
}
/* 刚开始征集：申报中且近 14 天内新发现（数据无申报开始日期，以首次抓到日期为准）。
   与即将截止可重叠，不进 classify 互斥归类，只作筛选口径。 */
function isNewOpen(a, today) {
  return a.o === DX_ORG && a.st === "申报中" && !(a.de && a.de < today) &&
    !!a.f && a.f >= addDays(today, -14) && a.f <= today;
}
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
  if (a.mm != null && a.mm > 0) meta += "<span>最高 " + a.mm + " 万元</span>";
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
  "国家级绿色工厂", "国家技术创新示范企业", "国家科学技术进步奖", "国家知识产权优势企业",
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

/* 表单控件 */
function fieldWrap(label, control, hint) {
  const w = el('<label class="field"><span class="flabel">' + esc(label) + "</span></label>");
  w.appendChild(control);
  const s = el('<span class="hint">' + esc(hint || "") + "</span>");
  w.appendChild(s);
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

/* ================= 今日动态 ================= */
const monState = { day: null, page: 1, pageSize: 10, kind: "policy" };
function renderMonitor(root) {
  const today = shanghaiToday();
  if (!monState.day) monState.day = today;
  const arts = S.data.articles;
  /* 日期可选范围 = 数据实际覆盖区间：最早为数据里最早的新增日期（运行时计算），最晚为今天 */
  let earliestDay = today;
  arts.forEach((a) => { if (a.f && a.f < earliestDay) earliestDay = a.f; });
  if (monState.day < earliestDay) monState.day = earliestDay;
  if (monState.day > today) monState.day = today;
  const cd = arts.filter((a) => a.st === "申报中" && a.de && daysLeft(a.de, today) >= 0 && daysLeft(a.de, today) <= 30);
  const minLeft = cd.length ? Math.min.apply(null, cd.map((a) => daysLeft(a.de, today))) : null;
  const from7 = addDays(today, -7);
  const n7 = arts.filter((a) => a.d && a.d >= from7 && a.d <= today).length;
  root.innerHTML = pageTitle("今日动态") +
    '<div class="stats">' +
    '<div class="stat-card"><div class="stat-num">' + cd.length + '</div><div class="stat-cap">正在申报 · 30 天内截止</div></div>' +
    '<div class="stat-card"><div class="stat-num">' + (minLeft == null ? "—" : minLeft) + '</div><div class="stat-cap">' +
      (minLeft == null ? "暂无 30 天内截止的项目" : minLeft === 0 ? "天 · 就在今天到期" : "天 · 最近一项的剩余时间") + "</div></div>" +
    '<div class="stat-card"><div class="stat-num">' + n7 + '</div><div class="stat-cap">近 7 天新发 · 按发布日期 ' + from7 + " 至 " + today + "</div></div>" +
    "</div>" +
    '<h2 class="section-h" style="margin-top:32px">按天看新增</h2>' +
    '<p class="dim" style="margin:4px 0 0">选一天，只列那天新增的条目，默认是今天。</p>' +
    '<div id="mon-daybar" style="margin-top:12px;display:flex;flex-wrap:wrap;align-items:center;gap:8px"></div>' +
    '<section id="mon-daylist" style="margin-top:16px"></section>';

  const daybar = root.querySelector("#mon-daybar");
  const prev = el('<button type="button" class="btn-plain">前一天</button>');
  prev.disabled = monState.day <= earliestDay;
  prev.addEventListener("click", () => pickDay(addDays(monState.day, -1)));
  const dateIn = el('<input type="date" class="input mon-date" aria-label="选择日期">');
  dateIn.value = monState.day; dateIn.min = earliestDay; dateIn.max = today;
  dateIn.addEventListener("change", () => { if (dateIn.value) pickDay(dateIn.value); });
  dateIn.addEventListener("click", () => { try { dateIn.showPicker(); } catch (e) { /* 不支持时走原生图标 */ } });
  const next = el('<button type="button" class="btn-plain">后一天</button>');
  next.disabled = monState.day >= today;
  next.addEventListener("click", () => pickDay(addDays(monState.day, 1)));
  daybar.appendChild(prev); daybar.appendChild(dateIn); daybar.appendChild(next);
  if (monState.day !== today) {
    const back = el('<button type="button" class="btn-plain">回到今天</button>');
    back.addEventListener("click", () => pickDay(today));
    daybar.appendChild(back);
  }
  function pickDay(d) { monState.day = d < earliestDay ? earliestDay : d > today ? today : d; monState.page = 1; renderMonitor(root); }
  function dayLabel(day) {
    if (day === today) return "今日（" + day + "）";
    if (day === addDays(today, -1)) return "昨日（" + day + "）";
    if (day === addDays(today, -2)) return "前天（" + day + "）";
    return day;
  }
  const isNews = (a) => a.fm === "新闻动态" || a.fm === "数据发布";
  const dayAll = arts.filter((a) => a.f === monState.day);
  const dayItems = dayAll.filter((a) => monState.kind === "news" ? isNews(a) : !isNews(a));
  const list = root.querySelector("#mon-daylist");
  const pageCount = Math.max(1, Math.ceil(dayItems.length / monState.pageSize));
  if (monState.page > pageCount) monState.page = pageCount;
  if (monState.page < 1) monState.page = 1;
  const pageItems = dayItems.slice((monState.page - 1) * monState.pageSize, monState.page * monState.pageSize);
  let lh = '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin:0 0 4px">' +
    '<h3 style="font-size:14px;font-weight:500;margin:0">' + esc(dayLabel(monState.day)) + " · " + dayItems.length + " 条</h3>" +
    '<div style="display:inline-flex;flex-wrap:wrap;align-items:center;gap:8px">' +
    '<div style="display:inline-flex;gap:6px" role="group" aria-label="新增类别">' +
    [["policy", "政策新增"], ["news", "新闻新增"]].map((k) =>
      '<button type="button" class="btn-small mon-kind" data-kind="' + k[0] + '"' +
      (monState.kind === k[0] ? ' aria-current="true" style="border-color:var(--leaf);color:var(--accent);font-weight:600"' : "") +
      ">" + k[1] + "</button>").join("") +
    "</div>" +
    (dayItems.length ? '<label style="display:inline-flex;align-items:center;gap:6px;font-size:14px">每页' +
      '<select id="mon-pagesize" class="input" aria-label="每页条数" style="width:auto">' +
      [10, 30, 50].map((n) => '<option value="' + n + '"' + (monState.pageSize === n ? " selected" : "") + ">" + n + " 条</option>").join("") +
      "</select></label>" : "") +
    "</div></div>";
  if (!dayItems.length) lh += '<p class="dim" style="padding:16px 0">这天没有' + (monState.kind === "news" ? "新闻" : "政策") + '新增。</p>';
  else {
    lh += "<div>" + pageItems.map((a) => articleRowHTML(a, today)).join("") + "</div>";
    if (pageCount > 1) {
      lh += '<div style="margin-top:16px;display:flex;flex-wrap:wrap;align-items:center;gap:8px">';
      lh += '<button type="button" class="btn-small" id="mon-prev-page"' + (monState.page <= 1 ? " disabled" : "") + ">上一页</button>";
      for (let p = 1; p <= pageCount; p++) {
        if (p === 1 || p === pageCount || Math.abs(p - monState.page) <= 2) {
          lh += '<button type="button" class="btn-small mon-page-num" data-page="' + p + '"' +
            (p === monState.page ? ' aria-current="page" style="border-color:var(--leaf);color:var(--accent);font-weight:600"' : "") + ">" + p + "</button>";
        } else if (Math.abs(p - monState.page) === 3) {
          lh += '<span class="dim" aria-hidden="true">…</span>';
        }
      }
      lh += '<button type="button" class="btn-small" id="mon-next-page"' + (monState.page >= pageCount ? " disabled" : "") + ">下一页</button>";
      lh += '<span class="dim" style="font-size:14px">第 ' + monState.page + " / " + pageCount + " 页</span>";
      lh += "</div>";
    }
  }
  list.innerHTML = lh;
  list.querySelectorAll(".mon-kind").forEach((b) => b.addEventListener("click", () => { monState.kind = b.dataset.kind; monState.page = 1; renderMonitor(root); }));
  const sizeSel = list.querySelector("#mon-pagesize");
  if (sizeSel) sizeSel.addEventListener("change", () => { monState.pageSize = Number(sizeSel.value); monState.page = 1; renderMonitor(root); });
  const prevPage = list.querySelector("#mon-prev-page");
  if (prevPage) prevPage.addEventListener("click", () => { monState.page -= 1; renderMonitor(root); });
  const nextPage = list.querySelector("#mon-next-page");
  if (nextPage) nextPage.addEventListener("click", () => { monState.page += 1; renderMonitor(root); });
  list.querySelectorAll(".mon-page-num").forEach((b) => b.addEventListener("click", () => { monState.page = Number(b.dataset.page); renderMonitor(root); }));

}

/* ================= 政策库 ================= */
/* 左右两栏：左筛选（申报状态/政策层级/所在地区/主管部门，维内单选、维间叠加），
   右搜索＋已选标签＋排序＋卡片列表。七类归类口径不变（classify），
   同一维度内分「申报状态/文件类别」两组呈现——七类是互斥归类结果，
   拆成两个独立维度做叠加会选出空集，故不拆。
   层级/地区/主管部门判定：兑现专区条目用 rg/gv，其余条目用发布机构 o 映射；
   判定不了的层级归「其他」，条目不丢。选项旁不带条数、列表不显示结果条数（藏家底规则）。 */
const LIB_CITY_ORGS = ["北京市科学技术委员会", "北京市经济和信息化局", "北京市发展和改革委员会"];
const LIB_DEPT_OF_ORG = {
  "北京市科学技术委员会": "市科委、中关村管委会",
  "北京市经济和信息化局": "市经济和信息化局",
  "北京市发展和改革委员会": "市发展和改革委员会",
  "工业和信息化部": "工业和信息化部",
  "优质中小企业梯度培育平台": "工业和信息化部",
  "通州区人民政府": "通州区人民政府",
  "东城区人民政府": "东城区人民政府",
  "西城区人民政府": "西城区人民政府",
  "朝阳区人民政府": "朝阳区人民政府",
  "丰台区人民政府": "丰台区人民政府",
  "石景山区人民政府": "石景山区人民政府",
  "海淀区人民政府": "海淀区人民政府",
  "门头沟区人民政府": "门头沟区人民政府",
  "房山区人民政府": "房山区人民政府",
  "顺义区人民政府": "顺义区人民政府",
  "昌平区人民政府": "昌平区人民政府",
  "大兴区人民政府": "大兴区人民政府",
  "怀柔区人民政府": "怀柔区人民政府",
  "平谷区人民政府": "平谷区人民政府",
  "密云区人民政府": "密云区人民政府",
  "延庆区人民政府": "延庆区人民政府",
  "北京经济技术开发区管委会": "北京经济技术开发区管委会",
};
const LIB_REGION_ORDER = ["北京市", "东城区", "西城区", "朝阳区", "丰台区", "石景山区", "海淀区",
  "门头沟区", "房山区", "通州区", "顺义区", "昌平区", "大兴区", "怀柔区", "平谷区", "密云区",
  "延庆区", "北京经济技术开发区"];
function libLevelOf(a) {
  if (a.o === "工业和信息化部" || a.o === "优质中小企业梯度培育平台") return "国家级";
  if (a.rg === "北京市" || LIB_CITY_ORGS.indexOf(a.o) > -1) return "市级";
  if (a.rg) return "区级";
  if (a.o && a.o.indexOf("北京市") === 0) return "市级";
  if (a.o && (a.o.indexOf("区人民政府") > -1 || a.o.indexOf("管委会") > -1)) return "区级";
  if (a.o && (a.o.indexOf("部") > -1 || a.o.indexOf("国家") > -1)) return "国家级";
  return "其他";
}
function libRegionOf(a) {
  if (a.rg) return a.rg;
  if (a.o === "通州区人民政府") return "通州区";
  if (a.o === "北京经济技术开发区管委会") return "北京经济技术开发区";
  if (LIB_CITY_ORGS.indexOf(a.o) > -1) return "北京市";
  const m = a.o && a.o.match(/^(.+?区)人民政府/);
  if (m && LIB_REGION_ORDER.indexOf(m[1]) > -1) return m[1];
  return "";
}
function libDeptOf(a) {
  if (a.gv) return a.gv;
  return LIB_DEPT_OF_ORG[a.o] || "";
}
/* 筛选维度元数据：地区选项、层级是否有「其他」、主管部门联动
   （市级/国家级直选部门；区级或未选层级须先选地区，部门只列该地区）。
   政策库与新闻与数据共用同一口径。 */
function filterMeta(arts) {
  const regionSet = new Set();
  const deptByRegion = new Map(), deptByLevel = new Map();
  let hasOther = false;
  arts.forEach((a) => {
    const r = libRegionOf(a), d = libDeptOf(a), lv = libLevelOf(a);
    if (r) regionSet.add(r);
    if (lv === "其他") hasOther = true;
    if (!d) return;
    if (r) {
      if (!deptByRegion.has(r)) deptByRegion.set(r, new Map());
      const m = deptByRegion.get(r); m.set(d, (m.get(d) || 0) + 1);
    }
    if (!deptByLevel.has(lv)) deptByLevel.set(lv, new Map());
    const m2 = deptByLevel.get(lv); m2.set(d, (m2.get(d) || 0) + 1);
  });
  const sortDepts = (m) => m ? [...m.keys()].sort((x, y) => m.get(y) - m.get(x) || (x < y ? -1 : 1)) : [];
  return {
    hasOther,
    regionOptions: LIB_REGION_ORDER.filter((r) => regionSet.has(r))
      .concat([...regionSet].filter((r) => LIB_REGION_ORDER.indexOf(r) < 0).sort()),
    deptEnabled: (st) => st.level === "市级" || st.level === "国家级" || !!st.region,
    allowedDepts: (st) => {
      if (st.level === "市级" || st.level === "国家级") return sortDepts(deptByLevel.get(st.level));
      if (st.region) return sortDepts(deptByRegion.get(st.region));
      return [];
    },
  };
}
function libCardHTML(a, today) {
  const left = a.de ? daysLeft(a.de, today) : null;
  let status = "", statusCls = "";
  if (a.st === "申报中") {
    if (left != null && left < 0) { status = "已截止"; statusCls = " ended"; }
    else if (left === 0) { status = "申报中 · 今天截止"; statusCls = " live"; }
    else if (left != null) { status = "申报中 · 剩 " + left + " 天"; statusCls = " live"; }
    else { status = "申报中"; statusCls = " live"; }
  } else if (isEndedStatus(a.st) || (left != null && left < 0)) { status = "已截止"; statusCls = " ended"; }
  else if (a.st) status = a.st;
  else {
    const z = classify(a, today);
    if (z === "newopen") { status = "申报中 · 刚开始征集"; statusCls = " live"; }
    else if (z === "money") { status = "申报中"; statusCls = " live"; }
  }
  let meta = "";
  if (status) meta += '<span class="lib-status' + statusCls + '">' + esc(status) + "</span>";
  if (a.mm != null && a.mm > 0) meta += '<span class="lib-money">最高 ' + a.mm + " 万元</span>";
  if (a.de) meta += "<span>截止 " + esc(a.de) + "</span>";
  const rg = libRegionOf(a);
  if (rg) meta += "<span>" + esc(rg) + "</span>";
  const gv = libDeptOf(a);
  if (gv) meta += "<span>" + esc(gv) + "</span>";
  if (a.d) meta += "<span>发布 " + esc(a.d) + "</span>";
  return '<article class="lib-card"><a class="lib-card-title" href="' + esc(a.u) +
    '" target="_blank" rel="noreferrer">' + esc(a.t) + "</a>" +
    (meta ? '<div class="lib-card-meta">' + meta + "</div>" : "") + "</article>";
}
const libState = { q: "", zone: "", level: "", region: "", dept: "", sort: "date", limit: 100 };
const LIB_HOT_WORDS = ["专精特新", "高新技术企业", "贷款贴息", "首台套", "研发费用", "人才"];
function buildFilterBlock(refreshers, title, groups, getValue, onPick, searchable, extra) {
  const block = el('<section class="lib-filter"></section>');
  const head = el('<button type="button" class="lib-filter-head" aria-haspopup="listbox" aria-expanded="false"></button>');
  head.setAttribute("aria-label", title);
  const panel = el('<div class="lib-filter-panel" role="listbox" style="display:none"></div>');
  panel.setAttribute("aria-label", title);
  block.appendChild(head); block.appendChild(panel);
  let query = "", open = false;
  const dd = registerDropdown(block, panel, () => { open = false; paintHead(); });
  if (searchable) {
    const sIn = el('<input class="input lib-filter-search" type="search" aria-label="搜索' + esc(title) +
      '" placeholder="搜' + esc(title) + '">');
    sIn.addEventListener("input", () => { query = sIn.value.trim(); paintList(); });
    panel.appendChild(sIn);
  }
  const list = el('<div class="lib-opts lib-opts-scroll"></div>');
  panel.appendChild(list);
  const groupsNow = () => (typeof groups === "function" ? groups() : groups);
  function curLabel() {
    const cur = getValue();
    for (const g of groupsNow()) for (const o of g.options) if (o.value === cur) return o.label;
    return "全部";
  }
  function paintHead() {
    const cur = getValue();
    const dis = !!(extra && extra.disabled && extra.disabled());
    head.disabled = dis;
    head.innerHTML = '<span class="lib-filter-title">' + esc(title) + "</span>" +
      '<span class="lib-filter-cur' + (cur && !dis ? " on" : "") + '">' +
      esc(dis && extra.hint ? extra.hint : curLabel()) + "</span>" + CHEV;
    head.querySelector(".chev").classList.toggle("open", open);
    head.setAttribute("aria-expanded", String(open));
  }
  function paintList() {
    const cur = getValue();
    let h = "";
    groupsNow().forEach((g) => {
      const opts = query ? g.options.filter((o) => o.label.indexOf(query) > -1) : g.options;
      if (!opts.length) return;
      if (g.sub) h += '<p class="lib-opt-sub">' + esc(g.sub) + "</p>";
      opts.forEach((o) => {
        const on = o.value === cur;
        h += '<button type="button" class="lib-opt' + (on ? " on" : "") + '" role="option" aria-selected="' + on +
          '" data-v="' + esc(o.value) + '">' + esc(o.label) + "</button>";
      });
    });
    list.innerHTML = h || '<p class="small dim" style="margin:4px 0">没有匹配的选项</p>';
    list.querySelectorAll(".lib-opt").forEach((b) => b.addEventListener("click", () => {
      const v = b.getAttribute("data-v");
      onPick(v !== "" && v === getValue() ? "" : v);
      dd.close();
    }));
  }
  function paint() { paintHead(); paintList(); }
  head.addEventListener("click", () => {
    if (open) { dd.close(); return; }
    if (openDropdown) openDropdown.close();
    open = true; panel.style.display = "block"; openDropdown = dd; paint();
  });
  paint();
  refreshers.push(paint);
  return block;
}

function renderLibrary(root) {
  const today = shanghaiToday();
  if (libState.zone === "wind") libState.zone = "";
  const arts = S.data.articles.filter((a) => classify(a, today) !== "wind");
  const cached = (fn) => {
    const cache = new Map();
    return (a) => { let v = cache.get(a); if (v === undefined) { v = fn(a); cache.set(a, v); } return v; };
  };
  const zoneOf = cached((a) => classify(a, today));
  const levelOf = cached(libLevelOf);
  const regionOf = cached(libRegionOf);
  const deptOf = cached(libDeptOf);

  const meta = filterMeta(arts);
  const regionOptions = meta.regionOptions, hasOther = meta.hasOther;
  const deptEnabled = () => meta.deptEnabled(libState);
  const allowedDepts = () => meta.allowedDepts(libState);
  function validateDept() {
    if (libState.dept && allowedDepts().indexOf(libState.dept) < 0) libState.dept = "";
  }

  root.innerHTML = pageTitle("政策库") +
    '<div class="lib-layout"><aside class="lib-rail" id="lib-rail" aria-label="筛选"></aside>' +
    '<section class="lib-main">' +
    '<input id="lib-q" class="input search-input" aria-label="搜索政策" placeholder="搜索标题、区域、主管部门（Ctrl+K）">' +
    '<div class="lib-hot"><span>热门搜索</span>' +
    LIB_HOT_WORDS.map((w) => '<button type="button" class="btn-small" data-hot="' + esc(w) + '">' + esc(w) + "</button>").join("") +
    '<label class="lib-sort">排序<select id="lib-sort" class="input" aria-label="排序方式">' +
    '<option value="urgency">紧急度</option><option value="deadline">截止时间最近</option>' +
    '<option value="money">金额从高到低</option><option value="date">发布日期最新</option>' +
    "</select></label></div>" +
    '<div class="lib-toolbar" id="lib-toolbar" style="display:none"><div id="lib-tags"></div></div>' +
    '<div id="lib-list"></div><div id="lib-more" style="margin-top:16px"></div>' +
    "</section></div>";

  const qIn = root.querySelector("#lib-q");
  qIn.value = libState.q;
  qIn.addEventListener("input", () => { libState.q = qIn.value; libState.limit = 100; paintTags(); paintResults(); });
  root.querySelectorAll("[data-hot]").forEach((b) => b.addEventListener("click", () => {
    libState.q = b.getAttribute("data-hot"); qIn.value = libState.q; libState.limit = 100;
    paintTags(); paintResults();
  }));
  const sortSel = root.querySelector("#lib-sort");
  sortSel.value = libState.sort;
  sortSel.addEventListener("change", () => { libState.sort = sortSel.value; libState.limit = 100; paintResults(); });

  const refreshers = [];
  function refreshAll() { validateDept(); refreshers.forEach((p) => p()); paintTags(); paintResults(); }
  const pick = (key) => (v) => { libState[key] = v; libState.limit = 100; refreshAll(); };
  const rail = root.querySelector("#lib-rail");
  rail.appendChild(buildFilterBlock(refreshers, "申报状态", [
    { sub: null, options: [{ value: "", label: "全部" }]
      .concat(["cd", "newopen", "money", "end"].map((k) => ({ value: k, label: zoneName(k) }))) },
    { sub: "文件类别", options: ["fresh", "win", "rule"].map((k) => ({ value: k, label: zoneName(k) })) },
  ], () => libState.zone, pick("zone"), false));
  rail.appendChild(buildFilterBlock(refreshers, "政策层级", [
    { sub: null, options: [{ value: "", label: "全部" }]
      .concat(["国家级", "市级", "区级"].concat(hasOther ? ["其他"] : [])
        .map((v) => ({ value: v, label: v }))) },
  ], () => libState.level, pick("level"), false));
  rail.appendChild(buildFilterBlock(refreshers, "所在地区", [
    { sub: null, options: [{ value: "", label: "全部" }]
      .concat(regionOptions.map((v) => ({ value: v, label: v }))) },
  ], () => libState.region, pick("region"), true));
  rail.appendChild(buildFilterBlock(refreshers, "主管部门", () => [
    { sub: null, options: [{ value: "", label: "全部" }]
      .concat(allowedDepts().map((v) => ({ value: v, label: v }))) },
  ], () => libState.dept, pick("dept"), true,
  { disabled: () => !deptEnabled(), hint: "先选所在地区" }));

  function paintTags() {
    const tags = [];
    if (libState.q.trim()) tags.push({ key: "q", label: "关键词：" + libState.q.trim() });
    if (libState.zone) tags.push({ key: "zone", label: zoneName(libState.zone) });
    if (libState.level) tags.push({ key: "level", label: libState.level });
    if (libState.region) tags.push({ key: "region", label: libState.region });
    if (libState.dept) tags.push({ key: "dept", label: libState.dept });
    const wrap = root.querySelector("#lib-tags");
    wrap.innerHTML = "";
    const bar = root.querySelector("#lib-toolbar");
    if (!tags.length) { bar.style.display = "none"; return; }
    bar.style.display = "flex";
    tags.forEach((t) => {
      const c = el('<span class="chip">' + esc(t.label) + "</span>");
      const x = el('<button type="button" aria-label="撤销 ' + esc(t.label) + '">' + XICON + "</button>");
      x.addEventListener("click", () => {
        libState[t.key] = ""; libState.limit = 100;
        if (t.key === "q") qIn.value = "";
        refreshAll();
      });
      c.appendChild(x); wrap.appendChild(c);
    });
    const clear = el('<button type="button" class="btn-small">清空全部筛选</button>');
    clear.addEventListener("click", () => {
      Object.assign(libState, { q: "", zone: "", level: "", region: "", dept: "", limit: 100 });
      qIn.value = "";
      refreshAll();
    });
    wrap.appendChild(clear);
  }
  function filteredRows() {
    const zoneOrder = new Map(ZONES.map((z, i) => [z.k, i]));
    const rows = arts.filter((a) => {
      if (!matchesQuery(a, libState.q)) return false;
      if (libState.zone === "newopen") { if (!isNewOpen(a, today) && zoneOf(a) !== "newopen") return false; }
      else if (libState.zone && zoneOf(a) !== libState.zone) return false;
      if (libState.level && levelOf(a) !== libState.level) return false;
      if (libState.region && regionOf(a) !== libState.region) return false;
      if (libState.dept && deptOf(a) !== libState.dept) return false;
      return true;
    });
    const byDateDesc = (x, y) => { const a = x.d || x.f || "", b = y.d || y.f || ""; return a === b ? 0 : a < b ? 1 : -1; };
    const deadlineRank = (a) => {
      const ended = (a.de && a.de < today) || isEndedStatus(a.st);
      if (a.de && !ended) return 0;
      if (!a.de && !ended) return 1;
      return 2;
    };
    rows.sort((x, y) => {
      if (libState.sort === "money")
        return (y.mm != null ? y.mm : -1) - (x.mm != null ? x.mm : -1) || byDateDesc(x, y);
      if (libState.sort === "date") return byDateDesc(x, y);
      if (libState.sort === "deadline") {
        const rx = deadlineRank(x), ry = deadlineRank(y);
        if (rx !== ry) return rx - ry;
        if (rx === 0 && x.de !== y.de) return x.de < y.de ? -1 : 1;
        if (rx === 2 && x.de && y.de && x.de !== y.de) return x.de > y.de ? -1 : 1;
        return byDateDesc(x, y);
      }
      const zx = zoneOrder.get(zoneOf(x)), zy = zoneOrder.get(zoneOf(y));
      if (zx !== zy) return zx - zy;
      if (zoneOf(x) === "cd" && x.de && y.de) return daysLeft(x.de, today) - daysLeft(y.de, today);
      return byDateDesc(x, y);
    });
    return rows;
  }
  function paintResults() {
    const rows = filteredRows();
    root.querySelector("#lib-list").innerHTML = rows.length
      ? rows.slice(0, libState.limit).map((a) => libCardHTML(a, today)).join("")
      : '<p class="dim" style="padding:16px 0">没有符合条件的条目。</p>';
    const more = root.querySelector("#lib-more");
    more.innerHTML = rows.length > libState.limit ? '<button type="button" class="btn-plain">显示更多</button>' : "";
    if (rows.length > libState.limit)
      more.querySelector("button").addEventListener("click", () => { libState.limit += 100; paintResults(); });
  }
  paintTags();
  paintResults();
}

/* ================= 新闻与数据 ================= */
const newsState = { q: "", cat: "", level: "", region: "", dept: "", limit: 100 };
function renderNews(root) {
  const today = shanghaiToday();
  const items = S.data.articles
    .filter((a) => classify(a, today) === "wind")
    .sort((x, y) => { const a = x.d || "", b = y.d || ""; return a === b ? 0 : a < b ? 1 : -1; });
  const meta = filterMeta(items);
  const catOptions = ["新闻动态", "数据发布", "互动征集"].filter((c) => items.some((a) => a.fm === c));
  const deptEnabled = () => meta.deptEnabled(newsState);
  const allowedDepts = () => meta.allowedDepts(newsState);
  function validateDept() {
    if (newsState.dept && allowedDepts().indexOf(newsState.dept) < 0) newsState.dept = "";
  }
  root.innerHTML = pageTitle("新闻与数据") +
    '<div class="lib-layout"><aside class="lib-rail" id="news-rail" aria-label="筛选"></aside>' +
    '<section class="lib-main">' +
    '<input id="news-q" class="input search-input" aria-label="搜索新闻与数据" placeholder="搜索标题、主管部门">' +
    '<div class="lib-toolbar" id="news-toolbar" style="display:none"><div id="news-tags"></div></div>' +
    '<div id="news-list"></div><div id="news-more" style="margin-top:16px"></div>' +
    "</section></div>";
  const qIn = root.querySelector("#news-q");
  qIn.value = newsState.q;
  qIn.addEventListener("input", () => { newsState.q = qIn.value; newsState.limit = 100; paintTags(); paint(); });
  const refreshers = [];
  function refreshAll() { validateDept(); refreshers.forEach((fn) => fn()); paintTags(); paint(); }
  const pick = (key) => (v) => { newsState[key] = v; newsState.limit = 100; refreshAll(); };
  const rail = root.querySelector("#news-rail");
  rail.appendChild(buildFilterBlock(refreshers, "类别", [
    { sub: null, options: [{ value: "", label: "全部" }]
      .concat(catOptions.map((v) => ({ value: v, label: v }))) },
  ], () => newsState.cat, pick("cat"), false));
  rail.appendChild(buildFilterBlock(refreshers, "政策层级", [
    { sub: null, options: [{ value: "", label: "全部" }]
      .concat(["国家级", "市级", "区级"].concat(meta.hasOther ? ["其他"] : [])
        .map((v) => ({ value: v, label: v }))) },
  ], () => newsState.level, pick("level"), false));
  rail.appendChild(buildFilterBlock(refreshers, "所在地区", [
    { sub: null, options: [{ value: "", label: "全部" }]
      .concat(meta.regionOptions.map((v) => ({ value: v, label: v }))) },
  ], () => newsState.region, pick("region"), true));
  rail.appendChild(buildFilterBlock(refreshers, "主管部门", () => [
    { sub: null, options: [{ value: "", label: "全部" }]
      .concat(allowedDepts().map((v) => ({ value: v, label: v }))) },
  ], () => newsState.dept, pick("dept"), true,
  { disabled: () => !deptEnabled(), hint: "先选所在地区" }));
  function paintTags() {
    const tags = [];
    if (newsState.q.trim()) tags.push({ key: "q", label: "关键词：" + newsState.q.trim() });
    if (newsState.cat) tags.push({ key: "cat", label: newsState.cat });
    if (newsState.level) tags.push({ key: "level", label: newsState.level });
    if (newsState.region) tags.push({ key: "region", label: newsState.region });
    if (newsState.dept) tags.push({ key: "dept", label: newsState.dept });
    const wrap = root.querySelector("#news-tags");
    const bar = root.querySelector("#news-toolbar");
    wrap.innerHTML = "";
    if (!tags.length) { bar.style.display = "none"; return; }
    bar.style.display = "flex";
    tags.forEach((t) => {
      const c = el('<span class="chip">' + esc(t.label) + "</span>");
      const x = el('<button type="button" aria-label="撤销 ' + esc(t.label) + '">' + XICON + "</button>");
      x.addEventListener("click", () => {
        newsState[t.key] = ""; newsState.limit = 100;
        if (t.key === "q") qIn.value = "";
        refreshAll();
      });
      c.appendChild(x); wrap.appendChild(c);
    });
    const clear = el('<button type="button" class="btn-small">清空全部筛选</button>');
    clear.addEventListener("click", () => {
      Object.assign(newsState, { q: "", cat: "", level: "", region: "", dept: "", limit: 100 });
      qIn.value = "";
      refreshAll();
    });
    wrap.appendChild(clear);
  }
  function paint() {
    const q = newsState.q.trim().toLowerCase();
    const rows = items.filter((a) => {
      if (newsState.cat && a.fm !== newsState.cat) return false;
      if (newsState.level && libLevelOf(a) !== newsState.level) return false;
      if (newsState.region && libRegionOf(a) !== newsState.region) return false;
      if (newsState.dept && libDeptOf(a) !== newsState.dept) return false;
      if (q && (a.t + " " + (libDeptOf(a) || "")).toLowerCase().indexOf(q) === -1) return false;
      return true;
    });
    root.querySelector("#news-list").innerHTML = rows.length
      ? rows.slice(0, newsState.limit).map((a) => {
          const gv = libDeptOf(a);
          const metaHtml = (a.fm ? "<span>" + esc(a.fm) + "</span>" : "") +
            (gv ? "<span>" + esc(gv) + "</span>" : "") +
            (a.d ? "<span>发布 " + esc(a.d) + "</span>" : "");
          return '<div class="arow"><div class="arow-main"><a class="arow-title" href="' + esc(a.u) +
            '" target="_blank" rel="noreferrer">' + esc(a.t) + "</a>" +
            (metaHtml ? '<div class="arow-meta">' + metaHtml + "</div>" : "") + "</div></div>";
        }).join("")
      : '<p class="dim" style="padding:16px 0">没有符合条件的条目。</p>';
    const more = root.querySelector("#news-more");
    more.innerHTML = rows.length > newsState.limit ? '<button type="button" class="btn-plain">显示更多</button>' : "";
    if (rows.length > newsState.limit)
      more.querySelector("button").addEventListener("click", () => { newsState.limit += 100; paint(); });
  }
  paintTags();
  paint();
}

/* ================= 全局搜索（Ctrl+K） ================= */
function openSearch() {
  const today = shanghaiToday();
  const rootEl = document.getElementById("overlay-root");
  const ov = el('<div class="overlay" role="dialog" aria-label="搜索政策"></div>');
  ov.innerHTML = '<div class="overlay-panel"><input class="input search-input" aria-label="搜索关键词" placeholder="搜索标题、区域、主管部门">' +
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
    const taxReason = policy.dept === "财政部/国家税务总局" ? "税务优惠类政策，规划书定稿口径默认不列入（需要可加回）" : null;
    const districtReason = policy.district ? "区级政策，规划书定稿口径默认不列入（需要可加回）" : null;
    const excludeReason = result.status === "已持有" ? null :
      (taxReason ?? districtReason ?? LIB.specialistExcludeReason(policy, profile) ?? LIB.autoExcludeReason(policy, profile));
    let included = !excludeReason && (result.status !== "已持有" || LIB.heldMaintenanceIncluded(policy, profile) || LIB.heldStillListed(policy, profile));
    if (adj.removed.indexOf(policy.key) > -1) included = false;
    if (adj.added.indexOf(policy.key) > -1) included = true;
    return { policy, result, excludeReason, included, defaultHeld: !!(taxReason || districtReason) && result.status !== "已持有", userRemoved: adj.removed.indexOf(policy.key) > -1 };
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
  let h = pageTitle("智能匹配", "按企业信息逐条判定。");
  h += '<nav class="stepnav" aria-label="匹配步骤">' + MATCH_STEPS.map((label, i) =>
    '<button type="button" data-step="' + i + '"' + (step === i ? ' class="active" aria-current="step"' : "") + ">" + (i + 1) + ". " + label + "</button>").join("") + "</nav>";
  h += '<div id="match-body"></div>';
  h += '<div style="margin-top:32px;display:flex;gap:8px" id="match-nav"></div>';
  root.innerHTML = h;
  root.querySelectorAll(".stepnav button").forEach((b) => b.addEventListener("click", () => goStep(Number(b.getAttribute("data-step")))));
  const body = root.querySelector("#match-body");
  const nav = root.querySelector("#match-nav");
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
  if (step === 0) {
    const clearBtn = el('<button type="button" class="btn-plain">清空企业信息</button>');
    clearBtn.addEventListener("click", () => {
      if (!window.confirm("清空当前企业信息？填过的内容和匹配调整都会清掉，不能恢复。")) return;
      S.profile = { ...EMPTY_PROFILE, focus: [], industryMiddles: [], qualifications: [] };
      S.adjustments = { removed: [], added: [], order: [] };
      saveProfile(); saveAdjustments();
      matchState.nameError = ""; matchState.step = 0;
      renderMatch(root);
    });
    nav.appendChild(clearBtn);
  }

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
    wrap.appendChild(el('<p class="dim" style="margin:0">每条可去掉、加回、上移、下移或拖拽排序，调整会自动保存。</p>'));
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
    const heldBack = notIncluded.filter((r) => r.defaultHeld && !r.userRemoved);
    const others = notIncluded.filter((r) => heldBack.indexOf(r) < 0);
    wrap.appendChild(el('<h3 class="section-h" style="margin-top:20px">已纳入</h3>'));
    const incDiv = el("<div></div>"); included.forEach((r) => incDiv.appendChild(renderRow(r))); wrap.appendChild(incDiv);
    if (!included.length) wrap.appendChild(el('<p class="dim" style="padding:12px 0">暂无纳入的政策。</p>'));
    if (heldBack.length) {
      wrap.appendChild(el('<div class="heldback"><h3 class="section-h" style="margin-top:0">默认不纳入规划书</h3><p style="margin:6px 0 0">区级政策和税务类政策默认不纳入规划书。需要的话，在下面逐条点「加回」，加回后会进入已纳入清单并写进规划书，也可以再去掉。</p></div>'));
      const hbDiv = el("<div></div>"); heldBack.forEach((r) => hbDiv.appendChild(renderRow(r))); wrap.appendChild(hbDiv);
    }
    if (others.length) {
      wrap.appendChild(el('<h3 class="section-h" style="margin-top:32px">未纳入</h3>'));
      const excDiv = el("<div></div>"); others.forEach((r) => excDiv.appendChild(renderRow(r))); wrap.appendChild(excDiv);
    }
    body.appendChild(wrap);
  }

  if (step === 4) {
    const bookRows = included.filter((r) => !isMianShenJiXiang(r.policy));
    const mianCount = included.length - bookRows.length;
    const wrap = el('<div></div>');
    wrap.appendChild(el('<p class="dim" style="margin:0">按已纳入的政策生成 Word 规划书' + (mianCount ? "（免申即享政策不用申报，不进规划书）" : "") + "，包含公司概况、项目规划总表、项目明细与咨询建议。政策名称可点击查看官方原文。</p>"));
    if (notIncluded.some((r) => r.defaultHeld && !r.userRemoved))
      wrap.appendChild(el('<p class="dim" style="margin:8px 0 0">区级政策和税务类政策默认未纳入规划书。需要加进去的，回上一步逐条加回。</p>'));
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
  if (qualState.mode === "qual") { renderQualEval(root); return; }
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
  let h = pageTitle("资质自评", "现在可以申报的政策，点开一条，按它的条件逐条自评。");
  root.innerHTML = h;
  const toolbar = el('<div class="se-toolbar"></div>');
  toolbar.appendChild(qualModeToggle());
  const q = el('<input class="input search-input se-search" aria-label="搜索在申报政策" placeholder="搜索政策、区域、主管部门">');
  q.value = evalState.q;
  q.addEventListener("input", () => {
    evalState.q = q.value;
    evalState.expanded = evalState.q.trim() ? new Set(groups.map((g) => g.key)) : new Set();
    paintGroups();
  });
  toolbar.appendChild(q);
  const chips = el('<div class="level-chips se-levels" role="group" aria-label="按级别筛选"></div>');
  const chipDefs = [["", "全部"], ...levelsPresent.map((l) => [l, l])];
  chipDefs.forEach(([v, label]) => {
    const b = el('<button type="button" aria-pressed="' + (evalState.level === v) + '" aria-label="' + esc(label) + '" class="' + (evalState.level === v ? "active" : "") + '">' + esc(label) + "</button>");
    b.addEventListener("click", () => {
      evalState.level = v;
      evalState.expanded = evalState.q.trim() ? new Set(groups.map((g) => g.key)) : new Set();
      renderSelfEval(root);
    });
    chips.appendChild(b);
  });
  toolbar.appendChild(chips);
  root.appendChild(toolbar);
  const hint = el('<p class="dim" style="margin:12px 0 0"></p>');
  root.appendChild(hint);
  const listWrap = el("<div></div>");
  root.appendChild(listWrap);
  function paintGroups() {
    hint.textContent =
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
      const head = el('<button type="button" class="group-head" aria-expanded="' + expanded + '" aria-label="' + esc(g.label) + '"><span class="glabel">' + esc(g.label) + "</span>" + CHEV + "</button>");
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
          if (a.mm != null && a.mm > 0) ih += "<span>最高 " + a.mm + " 万元</span>";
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
  if (selected.mm != null && selected.mm > 0) h += "<span>最高 " + selected.mm + " 万元</span>";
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
  const g = el('<div class="grid2" style="margin-top:4px"></div>');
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

/* ================= 资质自评（按资质） ================= */
const LS_QUAL = "damai.selfeval.v1";
function loadQualValues() {
  try {
    const raw = JSON.parse(localStorage.getItem(LS_QUAL) || "null");
    return {
      gaoxin: (raw && raw.gaoxin) || {},
      zhuanjing: (raw && raw.zhuanjing) || {},
      kexiao: (raw && raw.kexiao) || {},
      chuangxin: (raw && raw.chuangxin) || {},
    };
  } catch (e) { return { gaoxin: {}, zhuanjing: {}, kexiao: {}, chuangxin: {} }; }
}
const qualState = { mode: "qual", tab: "kexiao", values: loadQualValues() };
function saveQualValues() { try { localStorage.setItem(LS_QUAL, JSON.stringify(qualState.values)); } catch (e) {} }

/*QUAL-LOGIC-START*/
/* 四套资质自评判定逻辑（纯函数，可独立实测）
   高新：国科发火〔2016〕32号＋工作指引（国科发火〔2016〕195号）创新能力评价表
   专精特新中小：工信部企业〔2026〕2号附件1六项；评价指标体系暂按企业〔2022〕63号附件2十三项实现
   科技型中小：国科发政〔2017〕115号评价指标与直通车
   创新型中小：企业〔2026〕2号第30条明确新标准发布前继续按原标准，评价指标按企业〔2022〕63号附件1；
   通用申报要求按企业〔2026〕2号第11条核对 */
function qFilled(v) { return v !== null && v !== undefined && v !== ""; }
function qNum(v) { return qFilled(v) && !isNaN(Number(v)) ? Number(v) : null; }
function qPct(x) { return (Math.round(x * 10) / 10) + "%"; }
function qItem(name, status, detail, suggestion) {
  return { name: name, status: status, detail: detail || "", suggestion: suggestion || "" };
}
function qCombine(subs) {
  if (subs.indexOf("fail") > -1) return "fail";
  if (subs.indexOf("unknown") > -1) return "unknown";
  return "pass";
}
function qConclude(items, filled, minFilled) {
  const fails = items.filter((i) => i.status === "fail");
  const unknowns = items.filter((i) => i.status === "unknown");
  const hardPass = items.filter((i) => i.status === "pass").length;
  let kind, headline, reason;
  if (fails.length) {
    kind = "fail"; headline = "暂不具备申报条件";
    reason = "有 " + fails.length + " 项不达标：" + fails.map((i) => i.name).join("、") + "。";
  } else if (filled < minFilled) {
    kind = "unknown"; headline = "信息不足，暂不能确认";
    reason = "已填 " + filled + " 项，至少填 " + minFilled + " 项才出结论，继续填写。";
  } else if (unknowns.length) {
    kind = "unknown"; headline = "还不能确认";
    reason = "已填信息未发现不达标项，但还有 " + unknowns.length + " 项待确认，补齐后才能下结论。";
  } else {
    kind = "pass"; headline = "具备申报条件";
    reason = "按已填信息，各项条件均达标。";
  }
  return { kind: kind, headline: headline, reason: reason, hardPass: hardPass, hardTotal: items.length };
}
function qScoreStatus(floor, ceil, threshold) {
  if (floor >= threshold) return "pass";
  if (ceil < threshold) return "fail";
  return "unknown";
}
/* 分档取分：value 为空返回 {floor:0, ceil:max}；bands 为 [下限, 分值] 降序 */
function qBand(value, bands, max) {
  if (value === null || value === undefined) return { floor: 0, ceil: max };
  for (const b of bands) if (value >= b[0]) return { floor: b[1], ceil: b[1] };
  return { floor: 0, ceil: 0 };
}
function qSelectScore(value, map, max) {
  if (!qFilled(value) || !(value in map)) return { floor: 0, ceil: max };
  return { floor: map[value], ceil: map[value] };
}
function qSumComps(comps) {
  return {
    floor: comps.reduce((s, c) => s + c.floor, 0),
    ceil: comps.reduce((s, c) => s + c.ceil, 0),
  };
}

/* ---------- 高新技术企业 ---------- */
function evalGaoxin(v) {
  const items = [];
  const regYears = qNum(v.regYears), ip1 = qNum(v.ip1), ip2 = qNum(v.ip2);
  const staff = qNum(v.staffTotal), tech = qNum(v.techStaff), sales = qNum(v.sales);
  const rd3y = qNum(v.rd3y), domestic = qNum(v.rdDomesticPct), hiIncome = qNum(v.hiIncome);
  items.push(qItem("注册成立1年以上",
    regYears === null ? "unknown" : regYears >= 1 ? "pass" : "fail",
    regYears === null ? "未填注册成立年数" : "注册成立 " + regYears + " 年，要求 ≥1 年",
    "注册满1年后可申报；不满1年先按高新条件培育知识产权和研发归集。"));
  let ipOwnStatus, ipOwnDetail;
  if (ip1 === null && ip2 === null) { ipOwnStatus = "unknown"; ipOwnDetail = "未填知识产权件数"; }
  else if ((ip1 !== null && ip1 >= 1) || (ip2 !== null && ip2 >= 5)) {
    ipOwnStatus = "pass";
    ipOwnDetail = "Ⅰ类 " + (ip1 === null ? "未填" : ip1 + " 件") + "、Ⅱ类 " + (ip2 === null ? "未填" : ip2 + " 件") + "，要求Ⅰ类 ≥1 件或Ⅱ类 ≥5 件";
  } else if (ip1 !== null && ip2 !== null) {
    ipOwnStatus = "fail";
    ipOwnDetail = "Ⅰ类 " + ip1 + " 件、Ⅱ类 " + ip2 + " 件，要求Ⅰ类 ≥1 件或Ⅱ类 ≥5 件";
  } else { ipOwnStatus = "unknown"; ipOwnDetail = "知识产权只填了一类，另一类补上才能判定"; }
  items.push(qItem("拥有核心知识产权", ipOwnStatus, ipOwnDetail,
    "优先自主申请发明专利；Ⅱ类知识产权在高新申报中仅限使用一次，受让的要留变更证明。"));
  items.push(qItem("技术属于国家重点支持领域",
    v.field === "yes" ? "pass" : v.field === "no" ? "fail" : "unknown",
    v.field === "yes" ? "主要产品技术属于《国家重点支持的高新技术领域》" : v.field === "no" ? "主要产品技术不属于重点支持领域" : "未确认技术领域归属",
    "对照《国家重点支持的高新技术领域》目录核对主要产品技术归属，申报时要写清对应领域。"));
  let techStatus = "unknown", techDetail = "未填职工总数或科技人员数";
  if (staff !== null && tech !== null && staff > 0) {
    const r = tech / staff * 100;
    techStatus = r >= 10 ? "pass" : "fail";
    techDetail = "科技人员 " + tech + " 人 / 职工 " + staff + " 人 = " + qPct(r) + "，要求 ≥10%";
  }
  items.push(qItem("科技人员占比≥10%", techStatus, techDetail,
    "科技人员须累计实际工作183天以上；占比不足可通过招聘或规范研发人员认定口径补齐。"));
  let rdStatus = "unknown", rdDetail = "未填上年度销售收入或近三年研发费用总额";
  if (sales !== null && rd3y !== null && sales > 0) {
    const ratio = (rd3y / 3) / sales * 100;
    const line = sales <= 5000 ? 5 : sales <= 20000 ? 4 : 3;
    rdStatus = ratio >= line ? "pass" : "fail";
    rdDetail = "年均研发费用约 " + Math.round(rd3y / 3) + " 万元 / 上年度销售收入 " + sales + " 万元 = " + qPct(ratio) +
      "，销售收入" + (sales <= 5000 ? "≤5000万" : sales <= 20000 ? "5000万–2亿" : ">2亿") + "档要求 ≥" + line + "%（按年均估算，正式申报按近三年汇总口径）";
  }
  items.push(qItem("研发费用占比达标", rdStatus, rdDetail,
    "研发费用要按专项审计口径归集；占比差一点的，先核对人员人工、直接投入等可归集科目有没有漏。"));
  items.push(qItem("境内研发占比≥60%",
    domestic === null ? "unknown" : domestic >= 60 ? "pass" : "fail",
    domestic === null ? "未填境内研发占比" : "境内研发占比 " + domestic + "%，要求 ≥60%",
    "委托境外研发的费用要控制在总研发费用的40%以内。"));
  let hiStatus = "unknown", hiDetail = "未填高新技术产品收入或销售收入";
  if (hiIncome !== null && sales !== null && sales > 0) {
    const r = hiIncome / sales * 100;
    hiStatus = r >= 60 ? "pass" : "fail";
    hiDetail = "高新技术产品收入 " + hiIncome + " 万元 / 销售收入 " + sales + " 万元 = " + qPct(r) + "，要求 ≥60%（正式申报以同期总收入为分母）";
  }
  items.push(qItem("高新技术产品收入占比≥60%", hiStatus, hiDetail,
    "高新产品收入要能对应到知识产权和主要产品，收入归类口径提前和审计机构对齐。"));
  items.push(qItem("无重大事故或严重环境违法",
    v.accident === "none" ? "pass" : v.accident === "yes" ? "fail" : "unknown",
    v.accident === "none" ? "申请认定前一年内未发生重大安全、重大质量事故或严重环境违法" :
      v.accident === "yes" ? "申请认定前一年内发生过重大安全、重大质量事故或严重环境违法" : "未确认事故与环境违法情况",
    "发生过重大事故或严重环境违法的，须满一年后再申报。"));
  /* 创新能力评价（工作指引评分表，档位取区间中上值） */
  const ipAdvance = qSelectScore(v.ipAdvance, { high: 8, higher: 6, mid: 4, low: 2, none: 0 }, 8);
  const ipSupport = qSelectScore(v.ipSupport, { strong: 8, stronger: 6, mid: 4, weak: 2, none: 0 }, 8);
  let ipCount;
  if (ip1 === null && ip2 === null) ipCount = { floor: 0, ceil: 8 };
  else {
    const f = (ip1 !== null && ip1 >= 1) ? 8 : (ip2 !== null && ip2 >= 5) ? 6 : (ip2 !== null && ip2 >= 3) ? 4 : (ip2 !== null && ip2 >= 1) ? 2 : 0;
    let c = f;
    if (ip1 === null) c = 8;
    else if (ip1 < 1 && ip2 === null) c = Math.max(c, 6);
    ipCount = { floor: f, ceil: c };
  }
  const ipObtain = qSelectScore(v.ipObtain, { self: 6, mix: 4, transfer: 3, none: 0 }, 6);
  const stdBonus = qSelectScore(v.stdParticipate, { yes: 2, no: 0 }, 2);
  const ipRaw = qSumComps([ipAdvance, ipSupport, ipCount, ipObtain, stdBonus]);
  const ipScore = { floor: Math.min(30, ipRaw.floor), ceil: Math.min(30, ipRaw.ceil) };
  const transformCount = qNum(v.transformCount);
  const transform = transformCount === null ? { floor: 0, ceil: 30 }
    : qBand(transformCount / 3, [[5, 28], [4, 22], [3, 16], [2, 10], [1, 4], [0.01, 2]], 30);
  const ORG_W = { system: 6, institute: 6, incentive: 4, talent: 4 };
  let org;
  if (!Array.isArray(v.orgMgmt)) org = { floor: 0, ceil: 20 };
  else { const s = v.orgMgmt.reduce((sum, k) => sum + (ORG_W[k] || 0), 0); org = { floor: s, ceil: s }; }
  const growthBands = [[35, 10], [25, 8], [15, 6], [5, 4], [0.01, 2]];
  const growthOf = (val) => {
    if (!qFilled(val)) return { floor: 0, ceil: 10 };
    const map = { g35: 10, g25: 8, g15: 6, g5: 4, g0: 2, gneg: 0 };
    return val in map ? { floor: map[val], ceil: map[val] } : { floor: 0, ceil: 10 };
  };
  const growth = qSumComps([growthOf(v.netAssetGrowth), growthOf(v.salesGrowth)]);
  const total = qSumComps([ipScore, transform, org, growth]);
  items.push(qItem("创新能力评价≥71分", qScoreStatus(total.floor, total.ceil, 71),
    "知识产权 " + ipScore.floor + "/30、成果转化 " + transform.floor + "/30、组织管理 " + org.floor + "/20、成长性 " + growth.floor + "/20，合计 " + total.floor + " 分" +
      (total.ceil > total.floor ? "（未填项补齐后最高 " + total.ceil + " 分）" : "") + "，要求 ≥71 分",
    "短板先补成果转化项数和组织管理制度材料，这两项是申报材料里最容易做实的。"));
  return { items: items, score: { label: "创新能力评价", floor: total.floor, ceil: total.ceil, max: 100, threshold: 71 } };
}

/* ---------- 专精特新中小企业（企业〔2026〕2号附件1六项） ---------- */
function evalZhuanjing(v) {
  const items = [];
  const nicheYears = qNum(v.nicheYears), revenue = qNum(v.revenue), equity = qNum(v.equityFinancing);
  const mainRatio = qNum(v.mainRatio), debtRatio = qNum(v.debtRatio);
  const revenuePrev = qNum(v.revenuePrev), rd = qNum(v.rd), rdPrev = qNum(v.rdPrev);
  const ip1 = qNum(v.ip1);
  /* ① 称号 + 细分市场年限 */
  const titleStatus = (t) => t === "yes" ? "pass" : t === "no" ? "fail" : "unknown";
  const nicheStatus = nicheYears === null ? "unknown" : nicheYears >= 3 ? "pass" : "fail";
  items.push(qItem("称号与细分市场年限",
    qCombine([titleStatus(v.titleTech), titleStatus(v.titleInnov), nicheStatus]),
    "科技型中小企业称号：" + (v.titleTech === "yes" ? "已获" : v.titleTech === "no" ? "未获" : "未确认") +
      "；创新型中小企业称号：" + (v.titleInnov === "yes" ? "已获" : v.titleInnov === "no" ? "未获" : "未确认") +
      "；从事特定细分市场 " + (nicheYears === null ? "未填" : nicheYears + " 年") + "，要求两称号齐备且年限 ≥3 年",
    "称号没齐的先补科技型、创新型评价；细分市场年限按截至上年末算，不满3年等年限到了再报。"));
  /* ② 营收/融资 + 主营占比 + 负债率 */
  let revStatus, revDetail;
  if (revenue !== null && revenue >= 1500) { revStatus = "pass"; revDetail = "上年度营业收入 " + revenue + " 万元 ≥1500 万元"; }
  else if (equity !== null && equity >= 2000) { revStatus = "pass"; revDetail = "近两年新增股权融资实缴 " + equity + " 万元 ≥2000 万元（营收替代通道）"; }
  else if (revenue !== null && equity !== null) { revStatus = "fail"; revDetail = "营收 " + revenue + " 万元、股权融资实缴 " + equity + " 万元，均未达1500万/2000万线"; }
  else if (revenue !== null) { revStatus = "unknown"; revDetail = "营收 " + revenue + " 万元未达1500万元，股权融资实缴未填，替代通道待确认"; }
  else { revStatus = "unknown"; revDetail = "未填营业收入"; }
  const mainStatus = mainRatio === null ? "unknown" : mainRatio >= 80 ? "pass" : "fail";
  const debtStatus = debtRatio === null ? "unknown" : debtRatio <= 80 ? "pass" : "fail";
  items.push(qItem("营收、主营占比与资产负债率",
    qCombine([revStatus, mainStatus, debtStatus]),
    revDetail + "；主营业务收入占比 " + (mainRatio === null ? "未填" : mainRatio + "%") + "，要求 ≥80%" +
      "；资产负债率 " + (debtRatio === null ? "未填" : debtRatio + "%") + "，要求 ≤80%",
    "主营占比和负债率是硬线，申报前一年就要注意收入结构和负债水平。"));
  /* ③ 近两年研发 */
  const rdYear = (rdAmt, revAmt, label) => {
    if (rdAmt === null || revAmt === null || revAmt <= 0) return { status: "unknown", detail: label + "研发费用或营收未填" };
    const r = rdAmt / revAmt * 100;
    const ok = rdAmt >= 100 && r >= 3;
    return { status: ok ? "pass" : "fail", detail: label + "研发费用 " + rdAmt + " 万元、占营收 " + qPct(r) + "，要求每年 ≥100 万元且占比 ≥3%" };
  };
  const rdY1 = rdYear(rd, revenue, "上年度"), rdY2 = rdYear(rdPrev, revenuePrev, "前年");
  items.push(qItem("近两年研发投入", qCombine([rdY1.status, rdY2.status]),
    rdY1.detail + "；" + rdY2.detail,
    "两年都要达标，研发费用归集口径提前与审计对齐，差一年就顺延一年申报。"));
  /* ④ 知识产权 */
  let ipStatus, ipDetail;
  if (qFilled(v.ipExempt) && v.ipExempt !== "none") {
    ipStatus = "unknown";
    ipDetail = "已选择豁免情形，该项不按常规考察，需核对豁免材料" +
      (v.ipExempt === "standard" ? "（主导制定标准是否在2026版豁免范围内，请向认定部门核对）" : "");
  } else if (ip1 === null) { ipStatus = "unknown"; ipDetail = "未填与主导产品相关的Ⅰ类知识产权件数"; }
  else if (ip1 < 1) { ipStatus = "fail"; ipDetail = "Ⅰ类知识产权 " + ip1 + " 项，要求 ≥1 项（不含转入、权利人排名前三）"; }
  else if (v.ipApplied === "yes") { ipStatus = "pass"; ipDetail = "Ⅰ类知识产权 " + ip1 + " 项且已实际应用并产生经济效益"; }
  else if (v.ipApplied === "no") { ipStatus = "fail"; ipDetail = "Ⅰ类知识产权 " + ip1 + " 项，但尚未实际应用产生经济效益"; }
  else { ipStatus = "unknown"; ipDetail = "Ⅰ类知识产权 " + ip1 + " 项，是否已实际应用未确认"; }
  items.push(qItem("Ⅰ类知识产权与实际应用", ipStatus, ipDetail,
    "转入的Ⅰ类知识产权不算、权利人须排名前三；没有的优先自主申请发明专利，或走省部级科技奖励、研发机构豁免。"));
  /* ⑤ 市占率 */
  const shareMap = { leading: "pass", front: "pass", mid: "unknown", low: "fail" };
  items.push(qItem("主导产品市场占有率与知名度",
    shareMap[v.marketShare] || "unknown",
    v.marketShare === "leading" ? "主导产品市占率领先且知名度高" :
      v.marketShare === "front" ? "主导产品市占率较为靠前、有知名度影响力" :
      v.marketShare === "mid" ? "市占率中等，是否达到「较为靠前」需佐证材料支撑" :
      v.marketShare === "low" ? "市占率偏低" : "未填市场占有率情况",
    "市占率可用行业协会证明、第三方报告或龙头企业配套合同佐证，提前准备。"));
  /* ⑥ 评价得分（指标体系逐项算分） */
  const mainGrowth = qNum(v.mainGrowth), netMargin = qNum(v.netMargin);
  const staffTotal = qNum(v.staffTotal), rdStaff = qNum(v.rdStaff);
  const prof = qSumComps([
    qBand(mainRatio, [[80, 5], [70, 3], [60, 1]], 5),
    qBand(mainGrowth, [[10, 10], [8, 8], [6, 6], [4, 4], [0, 2]], 10),
    nicheYears === null ? { floor: 0, ceil: 5 } : { floor: Math.min(5, Math.floor(nicheYears / 2)), ceil: Math.min(5, Math.floor(nicheYears / 2)) },
    qSelectScore(v.fieldType, { breakthrough: 5, sixbase: 3, none: 0 }, 5),
  ]);
  let quality;
  if (!Array.isArray(v.qualityMgmt)) quality = { floor: 0, ceil: 5 };
  else { const s = Math.min(5, v.qualityMgmt.length * 3); quality = { floor: s, ceil: s }; }
  const refined = qSumComps([
    qSelectScore(v.digitalLevel, { l3: 5, l2: 3, l1: 0 }, 5),
    quality,
    qBand(netMargin, [[10, 10], [8, 8], [6, 6], [4, 4], [2, 2]], 10),
    debtRatio === null ? { floor: 0, ceil: 5 }
      : { floor: debtRatio <= 50 ? 5 : debtRatio <= 60 ? 3 : debtRatio <= 70 ? 1 : 0,
          ceil: debtRatio <= 50 ? 5 : debtRatio <= 60 ? 3 : debtRatio <= 70 ? 1 : 0 },
  ]);
  const feature = qSumComps([
    qSelectScore(v.featureListing, { listed: 5, accepted: 4, neeq: 3, signed: 2, board: 1, none: 0 }, 5),
    qSelectScore(v.featureTransform, { good: 5, mid: 3, weak: 1, none: 0 }, 5),
    qSelectScore(v.featureContest, { good: 5, mid: 3, weak: 1, none: 0 }, 5),
  ]);
  let rdInvest;
  if (rd === null) rdInvest = { floor: 0, ceil: 10 };
  else {
    const amtScore = rd >= 500 ? 10 : rd >= 400 ? 8 : rd >= 300 ? 6 : rd >= 200 ? 4 : rd >= 100 ? 2 : 0;
    if (revenue !== null && revenue > 0) {
      const r = rd / revenue * 100;
      const ratioScore = r >= 10 ? 10 : r >= 8 ? 8 : r >= 6 ? 6 : r >= 4 ? 4 : r >= 3 ? 2 : 0;
      const s = Math.max(amtScore, ratioScore);
      rdInvest = { floor: s, ceil: s };
    } else rdInvest = { floor: amtScore, ceil: 10 };
  }
  let rdStaffRatio;
  if (rdStaff === null || staffTotal === null || staffTotal <= 0) rdStaffRatio = { floor: 0, ceil: 5 };
  else {
    const r = rdStaff / staffTotal * 100;
    const s = r >= 20 ? 5 : r >= 10 ? 3 : r >= 5 ? 1 : 0;
    rdStaffRatio = { floor: s, ceil: s };
  }
  const innovation = qSumComps([
    qSelectScore(v.ipLevel, { highValue: 10, selfIp1: 8, ip1: 6, ip2: 2, none: 0 }, 10),
    rdInvest,
    rdStaffRatio,
    qSelectScore(v.rdOrgLevel, { national: 10, provincial: 8, city: 4, below: 2, none: 0 }, 10),
  ]);
  const total = qSumComps([prof, refined, feature, innovation]);
  items.push(qItem("评价得分≥50分", qScoreStatus(total.floor, total.ceil, 50),
    "专业化 " + prof.floor + "/25、精细化 " + refined.floor + "/25、特色化 " + feature.floor + "/15、创新能力 " + innovation.floor + "/35，合计 " + total.floor + " 分" +
      (total.ceil > total.floor ? "（未填指标补齐后最高 " + total.ceil + " 分）" : "") + "，要求 ≥50 分",
    "评价分靠逐项指标累积，先看哪类指标丢分最多，数字化水平、质量管理认证、研发机构级别是常见补分项。"));
  return { items: items, score: { label: "评价得分", floor: total.floor, ceil: total.ceil, max: 100, threshold: 50 } };
}

/* ---------- 科技型中小企业 ---------- */
function evalKexiao(v) {
  const items = [];
  const staff = qNum(v.staffTotal), sales = qNum(v.sales), assets = qNum(v.assets);
  const tech = qNum(v.techStaff), rd = qNum(v.rd), cost = qNum(v.cost);
  const ip1 = qNum(v.ip1), ip2 = qNum(v.ip2);
  const capItem = (name, val, cap, unit) => qItem(name,
    val === null ? "unknown" : val <= cap ? "pass" : "fail",
    val === null ? "未填" : val + " " + unit + "，要求 ≤" + cap + " " + unit,
    "超过规模上限的不能按科技型中小企业评价，可转看高新、专精特新梯度。");
  items.push(capItem("职工总数≤500人", staff, 500, "人"));
  items.push(capItem("年销售收入≤2亿元", sales, 20000, "万元"));
  items.push(capItem("资产总额≤2亿元", assets, 20000, "万元"));
  items.push(qItem("不属禁止、限制或淘汰类",
    v.forbidden === "no" ? "pass" : v.forbidden === "yes" ? "fail" : "unknown",
    v.forbidden === "no" ? "产品（服务）不属于禁止、限制或淘汰类" :
      v.forbidden === "yes" ? "产品（服务）属于禁止、限制或淘汰类" : "未确认行业类别",
    "对照产业结构调整指导目录核对主营业务是否在禁止、限制、淘汰类。"));
  items.push(qItem("无重大事故、严重违法或严重失信",
    v.accident === "none" ? "pass" : v.accident === "yes" ? "fail" : "unknown",
    v.accident === "none" ? "申请评价前一年内未发生重大安全、重大质量事故、严重环境违法或严重失信" :
      v.accident === "yes" ? "申请评价前一年内发生过重大事故、严重环境违法或严重失信" : "未确认事故与失信情况",
    "发生过重大事故或严重失信的，须满一年后再评价入库。"));
  /* 三项积分 */
  let techScore;
  if (tech === null || staff === null || staff <= 0) techScore = { floor: 0, ceil: 20, known: false };
  else {
    const r = tech / staff * 100;
    const s = r >= 30 ? 20 : r >= 25 ? 16 : r >= 20 ? 12 : r >= 15 ? 8 : r >= 10 ? 4 : 0;
    techScore = { floor: s, ceil: s, known: true };
  }
  let rdScore;
  const rdBandSales = (r) => r >= 6 ? 50 : r >= 5 ? 40 : r >= 4 ? 30 : r >= 3 ? 20 : r >= 2 ? 10 : 0;
  const rdBandCost = (r) => r >= 30 ? 50 : r >= 25 ? 40 : r >= 20 ? 30 : r >= 15 ? 20 : r >= 10 ? 10 : 0;
  if (rd === null) rdScore = { floor: 0, ceil: 50 };
  else {
    const parts = [];
    if (sales !== null && sales > 0) parts.push(rdBandSales(rd / sales * 100));
    if (cost !== null && cost > 0) parts.push(rdBandCost(rd / cost * 100));
    if (!parts.length) rdScore = { floor: 0, ceil: 50 };
    else {
      const f = Math.max.apply(null, parts);
      const bothKnown = sales !== null && cost !== null;
      rdScore = { floor: f, ceil: bothKnown ? f : 50 };
    }
  }
  let ipScore;
  if (ip1 === null && ip2 === null) ipScore = { floor: 0, ceil: 30 };
  else {
    const f = (ip1 !== null && ip1 >= 1) ? 30 : (ip2 !== null && ip2 >= 4) ? 24 : (ip2 !== null && ip2 >= 3) ? 18 :
      (ip2 !== null && ip2 >= 2) ? 12 : (ip2 !== null && ip2 >= 1) ? 6 : 0;
    let c = f;
    if (ip1 === null) c = 30;
    else if (ip1 < 1 && ip2 === null) c = Math.max(c, 24);
    ipScore = { floor: f, ceil: c };
  }
  const total = qSumComps([techScore, rdScore, ipScore]);
  const fastOk = qFilled(v.fastTrack) && v.fastTrack !== "none";
  if (fastOk) {
    items.push(qItem("直通车条件", "pass",
      "满足直通车条件（" + ({ gaoxin: "有效期内高新技术企业证书", award: "近五年国家级科技奖励前三", institute: "省部级以上研发机构", standard: "近五年主导制定国际、国家或行业标准" }[v.fastTrack] || "") +
        "），规模与合规硬线全过即可直接确认，不受综合分限制",
      ""));
  }
  let scoreStatus;
  if (fastOk) scoreStatus = "pass";
  else if (techScore.known && techScore.floor === 0) scoreStatus = "fail";
  else if (total.floor >= 60 && techScore.known && techScore.floor > 0) scoreStatus = "pass";
  else if (total.ceil < 60) scoreStatus = "fail";
  else scoreStatus = "unknown";
  items.push(qItem("综合评价≥60分且科技人员分不为0", scoreStatus,
    "科技人员 " + techScore.floor + "/20、研发投入 " + rdScore.floor + "/50、科技成果 " + ipScore.floor + "/30，合计 " + total.floor + " 分" +
      (total.ceil > total.floor ? "（未填项补齐后最高 " + total.ceil + " 分）" : "") +
      (fastOk ? "；已满足直通车，分数不作限制" : "，要求 ≥60 分且科技人员分不为0"),
    "科技人员占比低于10%该项为0分、直接不通过；研发投入占销售收入6%或占成本费用30%可拿满50分。"));
  return { items: items, score: { label: "综合评价得分", floor: total.floor, ceil: total.ceil, max: 100, threshold: 60 } };
}

/* ---------- 创新型中小企业（企业〔2026〕2号第30条过渡口径） ---------- */
function evalChuangxin(v) {
  const items = [];
  const revenue = qNum(v.revenue), rd = qNum(v.rd);
  const mainGrowth = qNum(v.mainGrowth), debtRatio = qNum(v.debtRatio);
  const mainRatio = qNum(v.mainRatio), equity3y = qNum(v.equity3y);
  const yesStatus = (x) => x === "yes" ? "pass" : x === "no" ? "fail" : "unknown";
  const noneStatus = (x) => x === "none" ? "pass" : x === "yes" ? "fail" : "unknown";
  const basicStatus = qCombine([
    yesStatus(v.smeEligible), noneStatus(v.creditStatus),
    v.forbidden === "no" ? "pass" : v.forbidden === "yes" ? "fail" : "unknown",
    noneStatus(v.complianceAccident),
  ]);
  items.push(qItem("基本申报条件", basicStatus,
    "中小企业划型与独立法人资格：" + (v.smeEligible === "yes" ? "符合" : v.smeEligible === "no" ? "不符合" : "未确认") +
      "；经营异常名录/严重失信主体名单：" + (v.creditStatus === "none" ? "未被列入" : v.creditStatus === "yes" ? "已被列入" : "未确认") +
      "；产品（服务）类别：" + (v.forbidden === "no" ? "不属于禁止、限制或淘汰类" : v.forbidden === "yes" ? "属于禁止、限制或淘汰类" : "未确认") +
      "；近三年重大合规事项：" + (v.complianceAccident === "none" ? "未发生" : v.complianceAccident === "yes" ? "发生过" : "未确认"),
    "先核对中小企业划型、经营异常与严重失信状态；产品（服务）属禁止、限制或淘汰类，或近三年有重大合规事项的，不能按创新型中小企业评价。"));

  const ipScore = qSelectScore(v.ipLevel,
    { highValue: 20, selfIp1: 15, ip1: 10, ip2: 5, none: 0 }, 20);
  let rdRatio = null, rdScore;
  if (revenue !== null && revenue > 0 && rd !== null) {
    rdRatio = rd / revenue * 100;
    rdScore = qBand(rdRatio, [[5, 20], [3, 15], [2, 10], [1, 5]], 20);
  } else rdScore = { floor: 0, ceil: 20 };
  const innovation = qSumComps([ipScore, rdScore]);

  const growthScore = qBand(mainGrowth, [[15, 20], [10, 15], [5, 10], [0, 5]], 20);
  let debtScore;
  if (debtRatio === null) debtScore = { floor: 0, ceil: 10 };
  else {
    const score = debtRatio <= 55 ? 10 : debtRatio <= 75 ? 5 : 0;
    debtScore = { floor: score, ceil: score };
  }
  const growth = qSumComps([growthScore, debtScore]);

  let fieldScore;
  if (v.strategicField === "strategic") fieldScore = { floor: 10, ceil: 10 };
  else if (v.strategicField === "other") fieldScore = { floor: 5, ceil: 5 };
  else fieldScore = { floor: 5, ceil: 10 };
  const mainScore = qBand(mainRatio, [[70, 20], [60, 15], [55, 10], [50, 5]], 20);
  const professional = qSumComps([fieldScore, mainScore]);
  const total = qSumComps([innovation, growth, professional]);

  let directStatus, directDetail;
  const directLabels = {
    award: "近三年内获得过国家级或省级科技奖励",
    honor: "拥有有效期内的高新技术企业、国家级技术创新示范企业、知识产权优势企业或知识产权示范企业荣誉",
    institute: "拥有经认定的省部级以上研发机构",
  };
  if (directLabels[v.directCondition]) {
    directStatus = "pass";
    directDetail = "满足直接公告条件：" + directLabels[v.directCondition];
  } else if (v.directCondition === "equity") {
    if (equity3y === null) {
      directStatus = "unknown";
      directDetail = "选择了股权融资直接条件，但近三年新增股权融资实缴额未填，要求 ≥500 万元";
    } else if (equity3y >= 500) {
      directStatus = "pass";
      directDetail = "满足直接公告条件：近三年新增股权融资实缴 " + equity3y + " 万元 ≥500 万元";
    } else {
      directStatus = "fail";
      directDetail = "近三年新增股权融资实缴 " + equity3y + " 万元，未达直接公告条件要求的 500 万元";
    }
  } else if (v.directCondition === "none") {
    directStatus = "fail";
    directDetail = "不满足四项直接公告条件，按评价得分判定";
  } else {
    directStatus = "unknown";
    directDetail = "直接公告条件未确认";
  }

  const scoreRoutePass = total.floor >= 60 && innovation.floor >= 20 &&
    growth.floor >= 15 && professional.floor >= 15;
  const scoreRouteFail = total.ceil < 60 || innovation.ceil < 20 ||
    growth.ceil < 15 || professional.ceil < 15;
  const announcementStatus = directStatus === "pass" || scoreRoutePass ? "pass" :
    directStatus === "fail" && scoreRouteFail ? "fail" : "unknown";
  const categoryStatus = (comp, threshold) => {
    if (directStatus === "pass") return "pass";
    const status = qScoreStatus(comp.floor, comp.ceil, threshold);
    return status === "fail" && directStatus === "unknown" ? "unknown" : status;
  };
  const directNote = directStatus === "pass" ? "；已满足直接公告条件，本类分数不作限制" :
    directStatus === "unknown" ? "；直接公告条件未确认，分数不足时仍待确认" : "";

  items.push(qItem("创新能力指标≥20分", categoryStatus(innovation, 20),
    "知识产权 " + ipScore.floor + "/20、研发费用占比 " + rdScore.floor + "/20，合计 " +
      innovation.floor + "/40" +
      (innovation.ceil > innovation.floor ? "（补齐未填项最高 " + innovation.ceil + " 分）" : "") +
      "，要求 ≥20 分；研发费用占比 " + (rdRatio === null ? "未算出" : qPct(rdRatio)) + directNote,
    "创新能力先看知识产权档位和研发占比：Ⅰ类高价值20分、自主研发Ⅰ类15分、Ⅰ类10分、Ⅱ类5分；研发占比5%以上20分，3%以上15分。"));
  items.push(qItem("成长性指标≥15分", categoryStatus(growth, 15),
    "主营业务收入增长率 " + growthScore.floor + "/20、资产负债率 " + debtScore.floor +
      "/10，合计 " + growth.floor + "/30" +
      (growth.ceil > growth.floor ? "（补齐未填项最高 " + growth.ceil + " 分）" : "") +
      "，要求 ≥15 分；主营增长率 " + (mainGrowth === null ? "未填" : qPct(mainGrowth)) +
      "，资产负债率 " + (debtRatio === null ? "未填" : qPct(debtRatio)) + directNote,
    "成长性靠主营增长率和负债率两项：增长率15%以上20分、10%以上15分；资产负债率55%及以下10分、75%及以下5分。"));
  items.push(qItem("专业化指标≥15分", categoryStatus(professional, 15),
    "主导产品所属领域 " + fieldScore.floor + "/10、主营业务收入占比 " + mainScore.floor +
      "/20，合计 " + professional.floor + "/30" +
      (professional.ceil > professional.floor ? "（补齐未填项最高 " + professional.ceil + " 分）" : "") +
      "，要求 ≥15 分；所属领域 " +
      (v.strategicField === "strategic" ? "属于《战略性新兴产业分类》" :
        v.strategicField === "other" ? "属于其他领域" : "未确认") +
      "，主营占比 " + (mainRatio === null ? "未填" : qPct(mainRatio)) + directNote,
    "专业化先核对主导产品是否属于《战略性新兴产业分类》，再看主营占比：70%以上20分、60%以上15分、55%以上10分、50%以上5分。"));
  items.push(qItem("公告条件（总分与三类门槛，或直接条件）", announcementStatus,
    "评价总分 " + total.floor + "/100" +
      (total.ceil > total.floor ? "（补齐未填项最高 " + total.ceil + " 分）" : "") +
      "，要求总分 ≥60 分且创新能力 ≥20 分、成长性 ≥15 分、专业化 ≥15 分；" + directDetail,
    "总分和三类门槛要同时达到；有科技奖励、有效期内相关荣誉、省部级以上研发机构，或近三年股权融资实缴500万元以上的，可走直接公告条件。"));
  return { items: items, score: { label: "评价得分", floor: total.floor, ceil: total.ceil, max: 100, threshold: 60 } };
}
/*QUAL-LOGIC-END*/

/* ---------- 字段定义（prefill 从企业档案带入，writeBack 回存同名字段） ---------- */
const Q_YNU = [
  { value: "", label: "请选择" }, { value: "yes", label: "是" },
  { value: "no", label: "否" }, { value: "unknown", label: "不确定" },
];
const Q_GROWTH_OPTS = [
  { value: "", label: "请选择" }, { value: "g35", label: "≥35%" },
  { value: "g25", label: "25%–35%" }, { value: "g15", label: "15%–25%" },
  { value: "g5", label: "5%–15%" }, { value: "g0", label: "0–5%" },
  { value: "gneg", label: "负增长" },
];
const qPf = {
  employees: (p) => p.employees,
  revenue: (p) => p.revenue,
  rdExpense: (p) => p.rdExpense,
  rdStaff: (p) => p.rdStaff,
  invention: (p) => p.inventionPatents,
  ip2est: (p) => (p.totalPatents != null || p.softwareCopyrights != null)
    ? Math.max(0, (p.totalPatents || 0) - (p.inventionPatents || 0)) + (p.softwareCopyrights || 0) : null,
  regYears: (p) => p.foundedYear ? Math.max(0, Number(shanghaiToday().slice(0, 4)) - p.foundedYear) : null,
  qual: (name) => (p) => (p.qualifications || []).indexOf(name) > -1 ? "yes" : null,
  ipLevelInnov: (p) => {
    if (p.inventionPatents != null && p.inventionPatents >= 1) return "ip1";
    const ip2 = qPf.ip2est(p);
    if (ip2 != null && ip2 >= 1) return "ip2";
    if (p.inventionPatents != null && ip2 != null) return "none";
    return null;
  },
  directInnov: (p) => (p.qualifications || []).indexOf("高新技术企业") > -1 ? "honor" : null,
};
const QUAL_DEFS = {
  gaoxin: {
    label: "高新技术企业",
    basis: "《高新技术企业认定管理办法》（国科发火〔2016〕32号）及工作指引",
    minFilled: 8,
    evaluate: evalGaoxin,
    fields: [
      { key: "regYears", label: "注册成立年数（年）", type: "num", hint: "要求注册成立1年以上", prefill: qPf.regYears },
      { key: "ip1", label: "Ⅰ类知识产权件数（件）", type: "num", hint: "发明专利等；已按档案「已授权发明专利」预填，可改", prefill: qPf.invention },
      { key: "ip2", label: "Ⅱ类知识产权件数（件）", type: "num", hint: "实用新型、外观、软件著作权（不含商标），仅限使用一次；已按档案估算预填，可改", prefill: qPf.ip2est },
      { key: "field", label: "主要产品技术是否属于国家重点支持的高新技术领域", type: "select", options: Q_YNU },
      { key: "staffTotal", label: "职工总数（人）", type: "num", prefill: qPf.employees, writeBack: "employees" },
      { key: "techStaff", label: "科技人员数（人）", type: "num", hint: "要求占职工总数 ≥10%；已按档案「研发人员」预填，科技人员口径更宽，请核对", prefill: qPf.rdStaff },
      { key: "sales", label: "上年度销售收入（万元）", type: "num", prefill: qPf.revenue, writeBack: "revenue" },
      { key: "rd3y", label: "近三年研发费用总额（万元）", type: "num", hint: "占比按年均研发费用与上年度销售收入估算；分档线 5%/4%/3%" },
      { key: "rdDomesticPct", label: "研发费用中境内发生占比（%）", type: "num", hint: "要求 ≥60%" },
      { key: "hiIncome", label: "上年度高新技术产品（服务）收入（万元）", type: "num", hint: "要求占同期总收入 ≥60%" },
      { key: "transformCount", label: "近三年科技成果转化项数（项）", type: "num", hint: "按年平均数评分：年均≥5项25–30分，逐档递减" },
      { key: "ipAdvance", label: "知识产权技术的先进程度", type: "select", options: [
        { value: "", label: "请选择" }, { value: "high", label: "高" }, { value: "higher", label: "较高" },
        { value: "mid", label: "一般" }, { value: "low", label: "较低" }, { value: "none", label: "无" } ] },
      { key: "ipSupport", label: "知识产权对主要产品的核心支持作用", type: "select", options: [
        { value: "", label: "请选择" }, { value: "strong", label: "强" }, { value: "stronger", label: "较强" },
        { value: "mid", label: "一般" }, { value: "weak", label: "较弱" }, { value: "none", label: "无" } ] },
      { key: "ipObtain", label: "知识产权获得方式", type: "select", options: [
        { value: "", label: "请选择" }, { value: "self", label: "以自主研发为主" },
        { value: "mix", label: "自主研发与受让结合" }, { value: "transfer", label: "以受让、受赠、并购为主" },
        { value: "none", label: "暂无知识产权" } ] },
      { key: "stdParticipate", label: "是否参与编制国家标准、行业标准、检测方法或技术规范", type: "select", hint: "知识产权加分项，最高 +2 分", options: [
        { value: "", label: "请选择" }, { value: "yes", label: "是" }, { value: "no", label: "否" } ] },
      { key: "orgMgmt", label: "研究开发组织管理水平（勾选已建立的）", type: "checks", options: [
        { value: "system", label: "研发组织管理制度、研发投入核算体系、研发费用辅助账" },
        { value: "institute", label: "内部研发机构及科研条件、产学研合作" },
        { value: "incentive", label: "科技成果转化组织实施与激励奖励制度、开放式创新创业平台" },
        { value: "talent", label: "科技人员培养进修、职工技能培训、优秀人才引进、人才绩效评价奖励制度" } ] },
      { key: "netAssetGrowth", label: "净资产增长率", type: "select", options: Q_GROWTH_OPTS },
      { key: "salesGrowth", label: "销售收入增长率", type: "select", options: Q_GROWTH_OPTS },
      { key: "accident", label: "申请认定前一年内是否发生重大安全、重大质量事故或严重环境违法", type: "select", options: [
        { value: "", label: "请选择" }, { value: "none", label: "没有" },
        { value: "yes", label: "有" }, { value: "unknown", label: "不确定" } ] },
    ],
  },
  zhuanjing: {
    label: "专精特新中小企业",
    basis: "工信部《优质中小企业梯度培育管理办法》（企业〔2026〕2号）附件1认定标准",
    note: "评价指标体系暂按企业〔2022〕63号附件2十三项逐项测算，2026版评价表如有调整以新表为准；特色化三项为北京口径。",
    minFilled: 8,
    evaluate: evalZhuanjing,
    fields: [
      { key: "titleTech", label: "是否已获科技型中小企业称号（有效期内）", type: "select", options: Q_YNU, prefill: qPf.qual("科技型中小企业") },
      { key: "titleInnov", label: "是否已获创新型中小企业称号（有效期内）", type: "select", options: Q_YNU, prefill: qPf.qual("创新型中小企业") },
      { key: "nicheYears", label: "截至上年末从事特定细分市场年限（年）", type: "num", hint: "要求 ≥3 年" },
      { key: "revenue", label: "上年度营业收入（万元）", type: "num", hint: "要求 ≥1500 万元（或近两年股权融资实缴 ≥2000 万元）", prefill: qPf.revenue, writeBack: "revenue" },
      { key: "equityFinancing", label: "近两年新增股权融资实缴额（万元，选填）", type: "num", hint: "合格机构投资者实缴；营收不足1500万时可用此项替代" },
      { key: "mainRatio", label: "上年度主营业务收入占比（%）", type: "num", hint: "要求 ≥80%" },
      { key: "debtRatio", label: "上年度资产负债率（%）", type: "num", hint: "要求 ≤80%" },
      { key: "revenuePrev", label: "前年营业收入（万元）", type: "num" },
      { key: "rd", label: "上年度研发费用（万元）", type: "num", hint: "近两年每年 ≥100 万元且占营收 ≥3%", prefill: qPf.rdExpense, writeBack: "rdExpense" },
      { key: "rdPrev", label: "前年研发费用（万元）", type: "num" },
      { key: "ip1", label: "与主导产品相关的Ⅰ类知识产权件数（项）", type: "num", hint: "要求 ≥1 项，不含转入、权利人排名前三；已按档案「已授权发明专利」预填，可改", prefill: qPf.invention },
      { key: "ipApplied", label: "上述知识产权是否已实际应用并产生经济效益", type: "select", options: Q_YNU },
      { key: "ipExempt", label: "知识产权豁免情形", type: "select", options: [
        { value: "", label: "请选择" }, { value: "none", label: "不适用豁免" },
        { value: "institute", label: "拥有省部级以上研发机构" },
        { value: "award", label: "近三年获省部级以上科技奖励（排名前三）" },
        { value: "standard", label: "近三年主导制定标准（需向认定部门核对）" } ] },
      { key: "marketShare", label: "主导产品市场占有率与知名度", type: "select", options: [
        { value: "", label: "请选择" }, { value: "leading", label: "领先且知名度高" },
        { value: "front", label: "较为靠前、有知名度影响力" }, { value: "mid", label: "中等" },
        { value: "low", label: "偏低" } ] },
      { key: "mainGrowth", label: "近2年主营业务收入平均增长率（%）", type: "num", section: "评价指标补充", hint: "评价指标，满分10分" },
      { key: "fieldType", label: "主导产品所属领域情况", type: "select", section: "评价指标补充", options: [
        { value: "", label: "请选择" },
        { value: "breakthrough", label: "在产业链关键环节补短板、锻长板、填空白取得实际成效" },
        { value: "sixbase", label: "属于工业「六基」领域、中华老字号名录或服务关键产业链龙头企业" },
        { value: "none", label: "不属于以上情况" } ] },
      { key: "digitalLevel", label: "数字化水平", type: "select", section: "评价指标补充", hint: "在优质中小企业梯度培育平台自测", options: [
        { value: "", label: "请选择" }, { value: "l3", label: "三级以上" },
        { value: "l2", label: "二级" }, { value: "l1", label: "一级" } ] },
      { key: "qualityMgmt", label: "质量管理水平（勾选已具备的）", type: "checks", section: "评价指标补充", options: [
        { value: "award", label: "获得省级以上质量奖荣誉" },
        { value: "iso", label: "建立质量管理体系，获得ISO9001等认证" },
        { value: "brand", label: "拥有自主品牌" },
        { value: "standard", label: "参与制修订标准" } ] },
      { key: "netMargin", label: "上年度净利润率（%）", type: "num", section: "评价指标补充", hint: "评价指标，满分10分" },
      { key: "staffTotal", label: "职工总数（人）", type: "num", section: "评价指标补充", prefill: qPf.employees, writeBack: "employees" },
      { key: "rdStaff", label: "上年度研发人员数（人）", type: "num", section: "评价指标补充", hint: "已按档案「研发人员」预填，可改", prefill: qPf.rdStaff },
      { key: "rdOrgLevel", label: "建立研发机构级别", type: "select", section: "评价指标补充", options: [
        { value: "", label: "请选择" }, { value: "national", label: "国家级" },
        { value: "provincial", label: "省级" }, { value: "city", label: "市级" },
        { value: "below", label: "市级以下" }, { value: "none", label: "未建立研发机构" } ] },
      { key: "ipLevel", label: "与主导产品相关的有效知识产权情况", type: "select", section: "评价指标补充", options: [
        { value: "", label: "请选择" }, { value: "highValue", label: "Ⅰ类高价值知识产权1项以上" },
        { value: "selfIp1", label: "自主研发Ⅰ类知识产权1项以上" }, { value: "ip1", label: "Ⅰ类知识产权1项以上" },
        { value: "ip2", label: "Ⅱ类知识产权1项以上" }, { value: "none", label: "无" } ] },
      { key: "featureListing", label: "特色化：企业上市挂牌情况（北京口径）", type: "select", section: "评价指标补充", options: [
        { value: "", label: "请选择" }, { value: "listed", label: "已上市（不含新三板挂牌）" },
        { value: "accepted", label: "上市申请已受理或已申报辅导备案" },
        { value: "neeq", label: "已在新三板挂牌或挂牌申请已受理" },
        { value: "signed", label: "已启动上市挂牌并签约保荐机构或挂牌券商" },
        { value: "board", label: "已进入北京「专精特新」专板" },
        { value: "none", label: "不符合上述情况" } ] },
      { key: "featureTransform", label: "特色化：创新技术研发转化及海外市场拓展情况（北京口径）", type: "select", section: "评价指标补充", options: [
        { value: "", label: "请选择" }, { value: "good", label: "较好" },
        { value: "mid", label: "一般" }, { value: "weak", label: "较弱" }, { value: "none", label: "无" } ] },
      { key: "featureContest", label: "特色化：近2年参与创新创业类赛事或者项目情况（北京口径）", type: "select", section: "评价指标补充", options: [
        { value: "", label: "请选择" }, { value: "good", label: "较好" },
        { value: "mid", label: "一般" }, { value: "weak", label: "较弱" }, { value: "none", label: "无" } ] },
    ],
  },
  chuangxin: {
    label: "创新型中小企业",
    basis: "工信部《优质中小企业梯度培育管理办法》（企业〔2026〕2号）第30条及原《优质中小企业梯度培育管理暂行办法》（企业〔2022〕63号）附件1",
    note: "2026版未单列创新型评价附件，第30条明确相关新文件发布前继续按原标准开展；本页评价指标按63号附件1逐项测算，通用申报要求按2026版第11条核对。",
    minFilled: 6,
    evaluate: evalChuangxin,
    fields: [
      { key: "smeEligible", label: "是否在境内依法设立、具有独立法人资格且符合中小企业划型", type: "select", options: Q_YNU },
      { key: "creditStatus", label: "是否被列入经营异常名录或严重失信主体名单", type: "select", options: [
        { value: "", label: "请选择" }, { value: "none", label: "未被列入" },
        { value: "yes", label: "已被列入" }, { value: "unknown", label: "不确定" } ] },
      { key: "forbidden", label: "产品（服务）是否属于国家禁止、限制或淘汰类", type: "select", options: [
        { value: "", label: "请选择" }, { value: "no", label: "不属于" },
        { value: "yes", label: "属于" }, { value: "unknown", label: "不确定" } ] },
      { key: "complianceAccident", label: "近三年是否发生较大生产安全事故、重大网络和数据安全事件、重大环境违法、严重质量问题或严重违反行业管理规定", type: "select", options: [
        { value: "", label: "请选择" }, { value: "none", label: "没有" },
        { value: "yes", label: "有" }, { value: "unknown", label: "不确定" } ] },
      { key: "ipLevel", label: "与主导产品相关的有效知识产权情况", type: "select",
        hint: "Ⅰ类高价值20分、自主研发Ⅰ类15分、Ⅰ类10分、Ⅱ类5分；已按档案专利数预填档位，请核对类型",
        prefill: qPf.ipLevelInnov, options: [
          { value: "", label: "请选择" }, { value: "highValue", label: "Ⅰ类高价值知识产权1项以上" },
          { value: "selfIp1", label: "自主研发的Ⅰ类知识产权1项以上" },
          { value: "ip1", label: "Ⅰ类知识产权1项以上" },
          { value: "ip2", label: "Ⅱ类知识产权1项以上" }, { value: "none", label: "无" } ] },
      { key: "revenue", label: "上年度营业收入（万元）", type: "num", prefill: qPf.revenue, writeBack: "revenue" },
      { key: "rd", label: "上年度研发费用（万元）", type: "num",
        hint: "与营业收入算研发占比：5%以上20分、3%以上15分、2%以上10分、1%以上5分",
        prefill: qPf.rdExpense, writeBack: "rdExpense" },
      { key: "mainGrowth", label: "上年度主营业务收入增长率（%）", type: "num",
        hint: "15%以上20分、10%以上15分、5%以上10分、0%以上5分" },
      { key: "debtRatio", label: "上年度资产负债率（%）", type: "num",
        hint: "55%及以下10分、75%及以下5分、75%以上0分" },
      { key: "strategicField", label: "主导产品所属领域情况", type: "select", options: [
        { value: "", label: "请选择" },
        { value: "strategic", label: "属于《战略性新兴产业分类》" },
        { value: "other", label: "属于其他领域" },
        { value: "unknown", label: "不确定" } ] },
      { key: "mainRatio", label: "上年度主营业务收入占比（%）", type: "num",
        hint: "70%以上20分、60%以上15分、55%以上10分、50%以上5分" },
      { key: "directCondition", label: "直接公告条件", type: "select",
        hint: "满足任一项可直接公告，不受评价得分限制",
        prefill: qPf.directInnov, options: [
          { value: "", label: "请选择" }, { value: "none", label: "不满足直接公告条件" },
          { value: "award", label: "近三年内获得过国家级或省级科技奖励" },
          { value: "honor", label: "拥有有效期内的高新技术企业、国家级技术创新示范企业、知识产权优势企业或知识产权示范企业荣誉" },
          { value: "institute", label: "拥有经认定的省部级以上研发机构" },
          { value: "equity", label: "近三年新增股权融资实缴500万元以上" },
          { value: "unknown", label: "不确定" } ] },
      { key: "equity3y", label: "近三年新增股权融资实缴额（万元，选填）", type: "num",
        hint: "合格机构投资者实缴；选择股权融资直接条件时要求 ≥500 万元" },
    ],
  },
  kexiao: {
    label: "科技型中小企业",
    basis: "《科技型中小企业评价办法》（国科发政〔2017〕115号）",
    minFilled: 6,
    evaluate: evalKexiao,
    fields: [
      { key: "staffTotal", label: "职工总数（人）", type: "num", hint: "要求 ≤500 人", prefill: qPf.employees, writeBack: "employees" },
      { key: "sales", label: "年销售收入（万元）", type: "num", hint: "要求 ≤2 亿元", prefill: qPf.revenue, writeBack: "revenue" },
      { key: "assets", label: "资产总额（万元）", type: "num", hint: "要求 ≤2 亿元" },
      { key: "techStaff", label: "科技人员数（人）", type: "num", hint: "占比 ≥30% 该项满分，低于10% 为0分且直接不通过；已按档案「研发人员」预填，请核对", prefill: qPf.rdStaff },
      { key: "rd", label: "研发费用总额（万元）", type: "num", hint: "上年度；占销售收入 ≥6% 或占成本费用 ≥30% 该项满分", prefill: qPf.rdExpense, writeBack: "rdExpense" },
      { key: "cost", label: "成本费用支出总额（万元，选填）", type: "num", hint: "与占销售收入口径取较高分" },
      { key: "ip1", label: "Ⅰ类知识产权件数（项）", type: "num", hint: "1项以上科技成果指标满分；已按档案「已授权发明专利」预填，可改", prefill: qPf.invention },
      { key: "ip2", label: "Ⅱ类知识产权件数（项，不含商标）", type: "num", hint: "已按档案估算预填，可改", prefill: qPf.ip2est },
      { key: "forbidden", label: "产品（服务）是否属于禁止、限制或淘汰类", type: "select", options: [
        { value: "", label: "请选择" }, { value: "no", label: "不属于" },
        { value: "yes", label: "属于" }, { value: "unknown", label: "不确定" } ] },
      { key: "accident", label: "申请评价前一年内是否有重大安全、重大质量事故、严重环境违法或严重失信", type: "select", options: [
        { value: "", label: "请选择" }, { value: "none", label: "没有" },
        { value: "yes", label: "有" }, { value: "unknown", label: "不确定" } ] },
      { key: "fastTrack", label: "直通车条件", type: "select", hint: "满足任一项且规模合规硬线全过，可直接确认，不受综合分限制",
        prefill: (p) => (p.qualifications || []).indexOf("高新技术企业") > -1 ? "gaoxin" : null,
        options: [
          { value: "", label: "请选择" }, { value: "none", label: "不满足直通车条件" },
          { value: "gaoxin", label: "拥有有效期内高新技术企业证书" },
          { value: "award", label: "近五年获得国家级科技奖励（排名前三）" },
          { value: "institute", label: "拥有省部级以上研发机构" },
          { value: "standard", label: "近五年主导制定国际、国家或行业标准" } ] },
    ],
  },
};
const QUAL_TABS = [
  { key: "kexiao", label: "科技型中小企业" },
  { key: "chuangxin", label: "创新型中小企业" },
  { key: "zhuanjing", label: "专精特新中小企业" },
  { key: "gaoxin", label: "高新技术企业" },
];

function qualModeToggle() {
  const wrap = el('<div class="level-chips" role="group" aria-label="自评方式" style="margin-top:0"></div>');
  [["qual", "按资质自评"], ["policy", "在申报政策"]].forEach(([v, label]) => {
    const b = el('<button type="button" aria-pressed="' + (qualState.mode === v) + '" class="' +
      (qualState.mode === v ? "active" : "") + '">' + esc(label) + "</button>");
    b.addEventListener("click", () => {
      qualState.mode = v;
      if (v === "policy") evalState.selected = null;
      renderSelfEval(document.getElementById("view"));
    });
    wrap.appendChild(b);
  });
  return wrap;
}

/* 表单分组（仅呈现顺序，不影响字段与判定） */
const QUAL_SECTIONS = {
  gaoxin: [
    ["基本情况", ["regYears", "field"]],
    ["知识产权", ["ip1", "ip2", "ipAdvance", "ipSupport", "ipObtain", "stdParticipate"]],
    ["人员、收入与研发", ["staffTotal", "techStaff", "sales", "rd3y", "rdDomesticPct", "hiIncome"]],
    ["创新能力与成长性", ["transformCount", "orgMgmt", "netAssetGrowth", "salesGrowth"]],
    ["合规确认", ["accident"]],
  ],
  zhuanjing: [
    ["称号与细分市场", ["titleTech", "titleInnov", "nicheYears"]],
    ["营收与财务", ["revenue", "equityFinancing", "mainRatio", "debtRatio", "revenuePrev"]],
    ["研发投入", ["rd", "rdPrev"]],
    ["知识产权与市场", ["ip1", "ipApplied", "ipExempt", "marketShare"]],
    ["评价指标补充", ["mainGrowth", "fieldType", "digitalLevel", "qualityMgmt", "netMargin",
      "staffTotal", "rdStaff", "rdOrgLevel", "ipLevel", "featureListing", "featureTransform", "featureContest"]],
  ],
  chuangxin: [
    ["基本申报条件", ["smeEligible", "creditStatus", "forbidden", "complianceAccident"]],
    ["创新能力", ["ipLevel", "revenue", "rd"]],
    ["成长性", ["mainGrowth", "debtRatio"]],
    ["专业化", ["strategicField", "mainRatio"]],
    ["直接公告条件", ["directCondition", "equity3y"]],
  ],
  kexiao: [
    ["规模情况", ["staffTotal", "sales", "assets"]],
    ["科技人员与研发", ["techStaff", "rd", "cost"]],
    ["知识产权", ["ip1", "ip2"]],
    ["合规与直通车", ["forbidden", "accident", "fastTrack"]],
  ],
};
/* 短选项下拉改分段选择（选项值不变，再点一次已选可清空回未填） */
function segInput(f, value, onChange) {
  const opts = f.options.filter((o) => o.value !== "");
  if (opts.length < 2 || opts.length > 6 || opts.some((o) => o.label.length > 7)) return null;
  const box = el('<div class="seg" role="group" aria-label="' + esc(f.label) + '"></div>');
  opts.forEach((o) => {
    const b = el('<button type="button" aria-pressed="' + (value === o.value) + '" class="' +
      (value === o.value ? "active" : "") + '">' + esc(o.label) + "</button>");
    b.addEventListener("click", () => {
      const next = value === o.value ? "" : o.value;
      value = next;
      box.querySelectorAll("button").forEach((x, i) => {
        const on = opts[i].value === next;
        x.classList.toggle("active", on);
        x.setAttribute("aria-pressed", String(on));
      });
      onChange(next);
    });
    box.appendChild(b);
  });
  return box;
}
/* 数字字段宽度档位（按单位） */
function numWidth(label) {
  if (label.indexOf("（年）") > -1) return 150;
  if (label.indexOf("（%）") > -1 || label.indexOf("（件）") > -1 || label.indexOf("（项") > -1) return 176;
  if (label.indexOf("（人）") > -1) return 196;
  return 236;
}

function renderQualEval(root) {
  const def = QUAL_DEFS[qualState.tab];
  const values = qualState.values[qualState.tab];
  /* 档案预填：只补从未填过的字段 */
  def.fields.forEach((f) => {
    if (values[f.key] === undefined && f.prefill) {
      const pv = f.prefill(S.profile);
      if (pv !== null && pv !== undefined) values[f.key] = pv;
    }
  });
  root.innerHTML = pageTitle("资质自评", "按资质逐项自评：选一个资质，填它要求的条件，右边实时出结论。留空不计分，待确认不算达标。");
  root.appendChild(qualModeToggle());
  const tabs = el('<div class="stepnav qual-tabs" role="group" aria-label="选择资质"></div>');
  QUAL_TABS.forEach((t) => {
    const b = el('<button type="button" aria-pressed="' + (qualState.tab === t.key) + '" class="' +
      (qualState.tab === t.key ? "active" : "") + '">' + esc(t.label) + "</button>");
    b.addEventListener("click", () => { qualState.tab = t.key; renderQualEval(root); });
    tabs.appendChild(b);
  });
  const clearQualBtn = el('<button type="button" class="btn-small" style="margin-left:auto">清空自评数据</button>');
  clearQualBtn.addEventListener("click", () => {
    if (!window.confirm("清空四个资质的自评填写数据？清掉后不能恢复。智能匹配里填过的企业信息还会自动带过来。")) return;
    qualState.values = { gaoxin: {}, zhuanjing: {}, kexiao: {}, chuangxin: {} };
    saveQualValues();
    renderQualEval(root);
  });
  tabs.appendChild(clearQualBtn);
  root.appendChild(tabs);
  const meta = el('<p class="dim qual-meta"></p>');
  meta.textContent = "依据：" + def.basis + "。共 " + def.fields.length + " 个填写项，至少填 " + def.minFilled +
    " 项出结论。已在智能匹配填过的信息会自动带过来，可改。" + (def.note ? def.note : "");
  root.appendChild(meta);
  const layout = el('<div class="qual-layout"></div>');
  const formBox = el('<div class="qual-form"></div>');
  const resultBox = el('<div class="qual-result" aria-live="polite"></div>');
  layout.appendChild(formBox);
  layout.appendChild(resultBox);
  root.appendChild(layout);

  const progress = el('<p class="dim" style="margin:16px 0 0"></p>');
  function paintResult() {
    const filled = def.fields.filter((f) => qFilled(values[f.key])).length;
    progress.textContent = "已填 " + filled + "/" + def.fields.length + " 项（" +
      Math.round(filled / def.fields.length * 100) + "%）";
    const res = def.evaluate(values);
    const c = qConclude(res.items, filled, def.minFilled);
    const tagText = { pass: "达标", fail: "不达标", unknown: "待确认" };
    let h = '<p class="qual-conclusion ' + c.kind + '">' + esc(c.headline) + "</p>";
    h += '<p class="dim" style="margin:6px 0 0">' + esc(c.reason) + "</p>";
    h += '<p style="margin:12px 0 0">条件达标 ' + c.hardPass + "/" + c.hardTotal + " 项";
    if (res.score) {
      h += " · " + esc(res.score.label) + " " + res.score.floor + "/" + res.score.max + " 分" +
        (res.score.ceil > res.score.floor ? "（补齐未填项最高 " + res.score.ceil + " 分）" : "");
    }
    h += "</p>";
    h += '<ul class="cond-list">';
    res.items.forEach((i) => {
      h += '<li><span class="cond-tag ' + i.status + '">' + tagText[i.status] + "</span> " +
        "<strong>" + esc(i.name) + "</strong>" +
        (i.detail ? '<div class="small dim" style="margin-top:2px">' + esc(i.detail) + "</div>" : "") + "</li>";
    });
    h += "</ul>";
    const suggestions = [];
    res.items.forEach((i) => {
      if (i.status !== "pass" && i.suggestion && suggestions.indexOf(i.suggestion) === -1) suggestions.push(i.suggestion);
    });
    if (suggestions.length) {
      h += '<h3 style="font-size:14px;margin:16px 0 6px">下一步建议</h3><ol style="margin:0;padding-left:20px">';
      suggestions.forEach((s) => { h += "<li>" + esc(s) + "</li>"; });
      h += "</ol>";
    } else if (c.kind === "pass") {
      h += '<p style="margin:16px 0 0">下一步：按申报通知准备材料，留意当年申报窗口和材料清单。</p>';
    }
    h += '<p class="small dim" style="margin:16px 0 0">自评为粗筛测算，不构成认定结论；正式申报以认定部门审核和当年通知为准。待确认不算达标。</p>';
    resultBox.innerHTML = h;
  }
  function onFieldChange(f, val, badge) {
    values[f.key] = val;
    saveQualValues();
    if (f.writeBack && qNum(val) !== null) setProfile({ [f.writeBack]: qNum(val) });
    const filledNow = qFilled(val);
    badge.textContent = filledNow ? "已填" : "未填";
    badge.classList.toggle("on", filledNow);
    paintResult();
  }
  const byKey = {};
  def.fields.forEach((f) => { byKey[f.key] = f; });
  const displayFields = [];
  (QUAL_SECTIONS[qualState.tab] || []).forEach(([section, keys]) => {
    keys.forEach((k) => { if (byKey[k]) displayFields.push({ f: byKey[k], section: section }); });
  });
  def.fields.forEach((f) => {
    if (!displayFields.some((d) => d.f === f)) displayFields.push({ f: f, section: f.section || "" });
  });
  let currentSection = null;
  let grid = null;
  displayFields.forEach(({ f, section }) => {
    if (section !== currentSection) {
      currentSection = section;
      if (section) formBox.appendChild(el('<h2 class="section-h">' + esc(section) + "</h2>"));
      grid = el('<div class="qual-grid"></div>');
      formBox.appendChild(grid);
    }
    const wide = f.type === "checks" || f.label.length > 28 ||
      (f.options || []).some((o) => o.label.length > 20);
    const wrap = el('<div class="field qual-field' + (wide ? " qual-wide" : "") + '"></div>');
    const labelRow = el('<span class="flabel"></span>');
    labelRow.appendChild(document.createTextNode(f.label));
    const badge = el('<span class="fill-badge' + (qFilled(values[f.key]) ? " on" : "") + '">' +
      (qFilled(values[f.key]) ? "已填" : "未填") + "</span>");
    labelRow.appendChild(badge);
    wrap.appendChild(labelRow);
    if (f.type === "num") {
      const input = numInput(values[f.key], f.label, (v) => onFieldChange(f, v, badge));
      input.style.width = numWidth(f.label) + "px";
      wrap.appendChild(input);
    } else if (f.type === "select") {
      const seg = segInput(f, values[f.key] || "", (v) => onFieldChange(f, v, badge));
      if (seg) wrap.appendChild(seg);
      else {
        const sel = selectInput(values[f.key] || "", f.label, f.options, (v) => onFieldChange(f, v, badge));
        sel.style.width = wide ? "min(100%, 560px)" : "min(100%, 330px)";
        wrap.appendChild(sel);
      }
    } else if (f.type === "checks") {
      const box = el('<div class="checks"></div>');
      const current = Array.isArray(values[f.key]) ? values[f.key].slice() : null;
      f.options.forEach((o) => {
        const lab = el('<label><input type="checkbox" value="' + esc(o.value) + '"><span>' + esc(o.label) + "</span></label>");
        const cb = lab.querySelector("input");
        cb.checked = !!(current && current.indexOf(o.value) > -1);
        cb.addEventListener("change", () => {
          const list = Array.isArray(values[f.key]) ? values[f.key].slice() : [];
          const i = list.indexOf(o.value);
          if (cb.checked && i === -1) list.push(o.value);
          if (!cb.checked && i > -1) list.splice(i, 1);
          onFieldChange(f, list, badge);
        });
        box.appendChild(lab);
      });
      wrap.appendChild(box);
    }
    wrap.appendChild(el('<span class="hint">' + esc(f.hint || "") + "</span>"));
    grid.appendChild(wrap);
  });
  formBox.appendChild(progress);
  const clearBtn = el('<button type="button" class="btn-plain" style="margin-top:12px">清空重填</button>');
  clearBtn.addEventListener("click", () => {
    def.fields.forEach((f) => { values[f.key] = f.type === "checks" ? null : (f.type === "num" ? null : ""); });
    saveQualValues();
    renderQualEval(root);
  });
  formBox.appendChild(clearBtn);
  paintResult();
}


/* ================= 申报周期 ================= */
const CYCLE_ITEMS = [{"name": "北京市企业技术中心梯度培育", "cat": "资质梯队", "dept": "市经信局", "window": "常态化申报", "months": ["常", "常", "常", "常", "常", "常", "常", "常", "常", "常", "常", "常"]}, {"name": "首都科技创新券", "cat": "资金奖励", "dept": "市科委", "window": "常态化分期发放", "months": ["常", "常", "常", "常", "常", "常", "常", "常", "常", "常", "常", "常"]}, {"name": "固投备案", "cat": "服务类", "dept": "发改部门", "window": "常态化办理", "months": ["常", "常", "常", "常", "常", "常", "常", "常", "常", "常", "常", "常"]}, {"name": "创新型中小企业", "cat": "资质梯队", "dept": "市经信局", "window": "全年敞口，月度评价", "months": ["常", "常", "常", "常", "常", "常", "常", "常", "常", "常", "常", "常"]}, {"name": "中关村高新", "cat": "资质梯队", "dept": "市科委/中关村管委会", "window": "常态化申报", "months": ["常", "常", "常", "常", "常", "常", "常", "常", "常", "常", "常", "常"]}, {"name": "中试平台和共性中试平台", "cat": "资金奖励", "dept": "市发改委/经信局/科委", "window": "随有随报，定期联审", "months": ["常", "常", "常", "常", "常", "常", "常", "常", "常", "常", "常", "常"]}, {"name": "入驻服务机构智慧地图", "cat": "服务类", "dept": "工信部", "window": "常态化申报", "months": ["常", "常", "常", "常", "常", "常", "常", "常", "常", "常", "常", "常"]}, {"name": "大创版", "cat": "服务类", "dept": "北京股权交易中心", "window": "常态化入板申请，以当年通知为准", "months": ["常", "常", "常", "常", "常", "常", "常", "常", "常", "常", "常", "常"]}, {"name": "职称咨询", "cat": "服务类", "dept": "人社部门", "window": "常态化咨询", "months": ["常", "常", "常", "常", "常", "常", "常", "常", "常", "常", "常", "常"]}, {"name": "顺义区中小企业数字化转型诊转项目", "cat": "区级项目", "dept": "顺义区经信局", "window": "全年敞口申报，6月、8月、10月、12月末分批审核", "months": ["常", "常", "常", "常", "常", "常", "常", "常", "常", "常", "常", "常"]}, {"name": "三新·新技术新产品新服务", "cat": "资质梯队", "dept": "市科委", "window": "第一批1月15日至2月4日，第二批10月12日至10月30日", "months": ["报", "报·2/4", "", "", "", "", "", "", "备", "报·10/30", "", ""]}, {"name": "国债两新-设备更新项目", "cat": "资金奖励", "dept": "发改委", "window": "储备入库9—10月（部分设备更新更早），集中申报11—12月，审核补正次年1—2月，分批下达次年3—7月、全年推进", "months": ["", "", "", "", "", "", "", "", "备", "备", "报", "报"]}, {"name": "专精特新中小企业", "cat": "资质梯队", "dept": "市经信局", "window": "约2批：1—2月、7—8月", "months": ["报", "报·2/28", "", "", "", "备", "报", "报·8/31", "", "", "", ""]}, {"name": "制造业单项冠军", "cat": "资质梯队", "dept": "工信部", "window": "12月—次年1月", "months": ["报·1/29", "", "", "", "", "", "", "", "备", "备", "备", "报"]}, {"name": "丰台区智能机器人项目", "cat": "区级项目", "dept": "丰台区", "window": "12月—1月", "months": ["报·1/30", "", "", "", "", "", "", "", "", "备", "备", "报"]}, {"name": "北京市自然科学基金", "cat": "资金奖励", "dept": "市科委", "window": "1至2月、8至9月、10月分批申请", "months": ["报", "报·2/26", "", "", "", "", "备", "报", "报·9/11", "报·10/26", "", ""]}, {"name": "顺义区一企一档", "cat": "区级项目", "dept": "顺义区", "window": "以当年通知为准", "months": ["", "", "", "", "", "", "", "", "", "", "", ""]}, {"name": "重点“小巨人”企业高质量发展", "cat": "资质梯队", "dept": "工信部/财政部", "window": "2—3月", "months": ["备", "报", "报·3/25", "", "", "", "", "", "", "", "", ""]}, {"name": "电力创新奖", "cat": "资金奖励", "dept": "行业协会", "window": "2月2日至4月1日网上申报", "months": ["备", "报", "报", "报·4/1", "", "", "", "", "", "", "", ""]}, {"name": "科技服务业专项企业效能提升项目", "cat": "资金奖励", "dept": "市科委", "window": "第一批2月3日至3月20日，第二批9月1日至9月23日", "months": ["备", "报", "报·3/20", "", "", "", "备", "备", "报·9/23", "", "", ""]}, {"name": "智能工厂", "cat": "资质梯队", "dept": "市经信局", "window": "先进级三批，参考3月13日、7月3日、11月6日截止", "months": ["", "备", "报·3/13", "", "", "备", "报·7/3", "", "", "备", "报·11/6", ""]}, {"name": "专精特新服务站", "cat": "服务类", "dept": "市经信局", "window": "3月报名，积分全年做", "months": ["备", "备", "报·3/31", "", "", "", "", "", "", "", "", ""]}, {"name": "老旧厂房改造", "cat": "资金奖励", "dept": "市经信局", "window": "3—4月", "months": ["备", "备", "报", "报·4/15", "", "", "", "", "", "", "", ""]}, {"name": "北京市高精尖产业发展", "cat": "资金奖励", "dept": "市经信局", "window": "第一批指南3月4日起申报，软件智能化方向6月30日截止", "months": ["备", "备", "报", "报", "报", "报·6/30", "", "", "", "", "", ""]}, {"name": "平台赋能数字化转型奖励", "cat": "资金奖励", "dept": "市经信局", "window": "3月4日至6月15日", "months": ["备", "备", "报", "报", "报", "报·6/15", "", "", "", "", "", ""]}, {"name": "创客北京", "cat": "资金奖励", "dept": "市经信局", "window": "4—6月", "months": ["", "", "备", "报", "报", "报·6/30", "", "", "", "", "", ""]}, {"name": "专精特新年度信息更新", "cat": "资质梯队", "dept": "市经信局", "window": "5月31日前", "months": ["", "", "备", "报", "报·5/31", "", "", "", "", "", "", ""]}, {"name": "国家专精特新“小巨人”企业", "cat": "资质梯队", "dept": "工信部", "window": "4—5月", "months": ["备", "备", "备", "报", "报·5/25", "", "", "", "", "", "", ""]}, {"name": "高新技术企业", "cat": "资质梯队", "dept": "市科委", "window": "4—9月，三批截止", "months": ["备", "备", "备", "报", "报·5/15", "报", "报·7/17", "报", "报·9/24", "", "", ""]}, {"name": "国家企业技术中心", "cat": "资质梯队", "dept": "国家发改委", "window": "原则上每两年一次，以当年通知为准", "months": ["", "", "", "", "", "", "", "", "", "", "", ""]}, {"name": "亦城人才", "cat": "区级项目", "dept": "经开区", "window": "4—12月", "months": ["", "备", "备", "报", "报", "报", "报", "报", "报", "报", "报", "报·12/20"]}, {"name": "科技型中小企业", "cat": "资质梯队", "dept": "市科委", "window": "6—8月，2026年6月1日—8月31日", "months": ["", "", "", "备", "备", "报", "报", "报·8/31", "", "", "", ""]}, {"name": "北京市知识产权优势企业", "cat": "资质梯队", "dept": "市知识产权局", "window": "6—7月", "months": ["", "", "", "备", "备", "报", "报·7/31", "", "", "", "", ""]}, {"name": "新技术新产品首次进入市场", "cat": "资金奖励", "dept": "市科委", "window": "以当年通知为准", "months": ["", "", "", "", "", "", "", "", "", "", "", ""]}, {"name": "通州区科技计划", "cat": "区级项目", "dept": "通州区科委", "window": "以当年通知为准", "months": ["", "", "", "", "", "", "", "", "", "", "", ""]}, {"name": "通州区高精尖项目", "cat": "区级项目", "dept": "通州区经信局", "window": "8月31日至10月8日", "months": ["", "", "", "", "", "", "备", "备", "报", "报·10/8", "", ""]}, {"name": "通州区数字经济高质量发展", "cat": "区级项目", "dept": "通州区经信局", "window": "9—10月", "months": ["", "", "", "", "", "", "备", "备", "报", "报·10/8", "", ""]}, {"name": "中小企业合规服务产品", "cat": "服务类", "dept": "中国中小企业发展促进中心", "window": "11月征集，11月30日前报送", "months": ["", "", "", "", "", "", "", "", "", "备", "报·11/30", ""]}, {"name": "专利密集型产品备案", "cat": "资质梯队", "dept": "市知识产权局", "window": "备案全年可做；认定11—12月", "months": ["", "", "", "", "", "", "", "", "备", "备", "报", "报·12/31"]}, {"name": "筑基扩容", "cat": "资金奖励", "dept": "市经信局", "window": "以当年通知为准", "months": ["", "", "", "", "", "", "", "", "", "", "", ""]}, {"name": "北京市科技计划项目验收", "cat": "服务类", "dept": "市科委", "window": "按项目任务书到期验收", "months": ["", "", "", "", "", "", "", "", "", "", "", ""]}];
const cycleState = { month: "all", cat: "all", q: "", alwaysOpen: false };
function cycleKind(v) { return !v ? "" : (v.indexOf("报") === 0 ? "open" : (v === "备" ? "prep" : "always")); }
function cycleSegments(it) {
  const segs = [];
  let i = 0;
  while (i < 12) {
    const k = cycleKind(it.months[i]);
    if (!k) { i++; continue; }
    let j = i;
    const dates = [];
    while (j < 12 && cycleKind(it.months[j]) === k) {
      const d = it.months[j].indexOf("·");
      if (d > 0) dates.push({ month: j, date: it.months[j].slice(d + 1) });
      j++;
    }
    segs.push({ kind: k, start: i, end: j - 1, dates: dates });
    i = j;
  }
  return segs;
}
function cycleGroup(it) {
  if (it.months.every((m) => !m)) return 2;
  if (it.months.every((m) => m === "常")) return 0;
  return 1;
}
function cycleSortKey(it) {
  let firstOpen = 99, firstAny = 99;
  it.months.forEach((m, i) => {
    const k = cycleKind(m);
    if (k && firstAny === 99) firstAny = i;
    if (k === "open" && firstOpen === 99) firstOpen = i;
  });
  return [cycleGroup(it), firstOpen === 99 ? firstAny : firstOpen, firstAny, it.name];
}
function cycleWindow(w) {
  return esc(w).replace(/(\d{1,2}月\d{1,2}日(?:前)?|以当年通知为准)/g, "<b>$1</b>");
}
function cycleTrack(it, nowM) {
  let h = '<div class="cy-track">';
  cycleSegments(it).forEach((s) => {
    const left = s.start * 100 / 12, w = (s.end - s.start + 1) * 100 / 12;
    const label = s.kind === "always" ? "常态化可报" : (s.kind === "prep" ? (s.end > s.start ? "准备" : "") : (s.end - s.start >= 2 ? "申报" : ""));
    h += '<span class="cy-seg cy-seg-' + s.kind + '" style="left:calc(' + left + '% + 1px);width:calc(' + w + '% - 2px)">' + label + "</span>";
    s.dates.forEach((d) => { h += '<span class="cy-date" style="left:' + ((d.month + 1) * 100 / 12) + '%">' + esc(d.date) + "</span>"; });
  });
  h += '</div><div class="cy-axis">' + [1,2,3,4,5,6,7,8,9,10,11,12].map((m) =>
    "<span>" + m + "月</span>").join("") + "</div>";
  return h;
}
function renderCycle(root) {
  const nowM = Number(shanghaiToday().slice(5, 7));
  const cats = ["all", "资质梯队", "资金奖励", "区级项目", "服务类"];
  const monthOpts = [{ value: "all", label: "全部月份" }]
    .concat([1,2,3,4,5,6,7,8,9,10,11,12].map((m) => ({ value: String(m), label: m + "月" })))
    .concat([{ value: "always", label: "常态化" }, { value: "pending", label: "以当年通知为准" }]);
  root.innerHTML = pageTitle("申报周期", "按申报开始月份排，横条就是周期：深绿申报、浅绿准备、浅棕常态化，条上日期为参考截止日。申报窗口参考往年实际时间，具体以当年主管单位通知为准。") +
    '<div class="cy-legend">' +
    '<span class="cy-swatch cy-seg-open"></span><span>申报期</span>' +
    '<span class="cy-swatch cy-seg-prep"></span><span>提前准备期</span>' +
    '<span class="cy-swatch cy-seg-always"></span><span>常态化可报</span></div>' +
    '<div class="cy-toolbar"><div id="cy-cats" class="level-chips"></div>' +
    '<div class="cy-tools"><span id="cy-month"></span>' +
    '<input id="cy-q" class="input search-input" aria-label="搜索申报周期" placeholder="搜索项目、归口"></div></div>' +
    '<div class="cy-head"><span>项目</span><span>类别</span><span>归口</span><span>申报窗口</span><span class="cy-months">' +
    [1,2,3,4,5,6,7,8,9,10,11,12].map((m) => '<span class="cy-m">' + m + "月</span>").join("") + "</span></div>" +
    '<div id="cy-list"></div>';
  const catBox = root.querySelector("#cy-cats");
  cats.forEach((c) => {
    const b = el('<button type="button" class="' + (cycleState.cat === c ? "active" : "") + '">' + (c === "all" ? "全部类别" : esc(c)) + "</button>");
    b.addEventListener("click", () => { cycleState.cat = c; renderCycle(root); });
    catBox.appendChild(b);
  });
  root.querySelector("#cy-month").appendChild(selectInput(cycleState.month, "按月份筛选", monthOpts, (v) => { cycleState.month = v; cycleState.alwaysOpen = false; paintCycle(root, nowM); }));
  const q = root.querySelector("#cy-q");
  q.value = cycleState.q;
  q.addEventListener("input", () => { cycleState.q = q.value; paintCycle(root, nowM); });
  paintCycle(root, nowM);
}
function paintCycle(root, nowM) {
  const list = root.querySelector("#cy-list");
  const q = cycleState.q.trim();
  const rows = CYCLE_ITEMS.filter((it) => {
    if (cycleState.cat !== "all" && it.cat !== cycleState.cat) return false;
    if (q && (it.name + it.dept + it.cat).indexOf(q) < 0) return false;
    if (cycleState.month === "always") return it.months.indexOf("常") >= 0;
    if (cycleState.month === "pending") return it.months.every((m) => !m);
    if (cycleState.month !== "all") return !!it.months[Number(cycleState.month) - 1];
    return true;
  });
  if (!rows.length) { list.innerHTML = '<p class="dim" style="padding:24px 0">没有符合条件的项目。</p>'; return; }
  const byCycle = (a, b) => {
    const ka = cycleSortKey(a), kb = cycleSortKey(b);
    for (let i = 0; i < 3; i++) if (ka[i] !== kb[i]) return ka[i] - kb[i];
    return ka[3] < kb[3] ? -1 : 1;
  };
  const rowHtml = (it) => {
    const cur = cycleKind(it.months[nowM - 1]);
    const status = cur === "open" ? '<span class="cy-status cy-st-open">正在申报</span>' : (cur === "prep" ? '<span class="cy-status cy-st-prep">该准备了</span>' : "");
    return '<div class="cy-row"><div class="cy-name">' + esc(it.name) + status + "</div>" +
      '<div class="cy-meta">' + esc(it.cat) + "</div>" +
      '<div class="cy-meta">' + esc(it.dept) + "</div>" +
      '<div class="cy-window">' + cycleWindow(it.window) + "</div>" +
      '<div class="cy-months">' + cycleTrack(it, nowM) + "</div></div>";
  };
  const selM = Number(cycleState.month);
  if (selM >= 1 && selM <= 12) {
    const openRows = rows.filter((it) => cycleKind(it.months[selM - 1]) === "open").sort(byCycle);
    const prepRows = rows.filter((it) => cycleKind(it.months[selM - 1]) === "prep").sort(byCycle);
    const alwaysRows = rows.filter((it) => cycleKind(it.months[selM - 1]) === "always").sort(byCycle);
    let h = "";
    if (alwaysRows.length) {
      h += '<button type="button" class="cy-fold" id="cy-always-toggle" aria-expanded="' + cycleState.alwaysOpen + '">' +
        '<span class="cy-fold-title">常态化申报·全年可报</span>' +
        '<span class="cy-fold-action">' + (cycleState.alwaysOpen ? "收起" : "展开看") +
        '<svg class="cy-fold-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
        (cycleState.alwaysOpen ? "M6 15l6-6 6 6" : "M6 9l6 6 6-6") + '"/></svg></span></button>';
      if (cycleState.alwaysOpen) h += alwaysRows.map(rowHtml).join("");
    }
    if (openRows.length) h += '<div class="cy-group">' + selM + "月申报</div>" + openRows.map(rowHtml).join("");
    if (prepRows.length) h += '<div class="cy-group">' + selM + "月准备</div>" + prepRows.map(rowHtml).join("");
    list.innerHTML = h;
    const toggle = list.querySelector("#cy-always-toggle");
    if (toggle) toggle.addEventListener("click", () => { cycleState.alwaysOpen = !cycleState.alwaysOpen; paintCycle(root, nowM); });
    return;
  }
  rows.sort(byCycle);
  const groupTitles = ["常态化申报 · 全年可报", "按申报开始月份", "以当年通知为准"];
  let lastGroup = -1;
  list.innerHTML = rows.map((it) => {
    const g = cycleGroup(it);
    let h = "";
    if (g !== lastGroup) { h += '<div class="cy-group">' + groupTitles[g] + "</div>"; lastGroup = g; }
    return h + rowHtml(it);
  }).join("");
}

/* ================= nav & boot ================= */
const NAV = [
  { key: "monitor", label: "今日动态", icon: '<path d="M3 12h4l2.5-6 4 12L16 12h5"/>' },
  { key: "match", label: "智能匹配", icon: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5"/>' },
  { key: "library", label: "政策库", icon: '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11"/>' },
  { key: "cycle", label: "申报周期", icon: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8 3v4M16 3v4"/>' },
  { key: "news", label: "新闻与数据", icon: '<path d="M4 5h13v14H6a2 2 0 0 1-2-2z"/><path d="M17 8h2a1 1 0 0 1 1 1v8a2 2 0 0 1-2 2"/><path d="M7 9h7M7 13h7M7 17h4"/>' },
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
  if (S.view === "cycle") { renderCycle(root); return; }
  if (!S.data) {
    root.innerHTML = S.dataError
      ? '<p class="err" style="padding:40px 0">数据加载失败：' + esc(S.dataError) + "</p>"
      : '<p class="loading">加载中…</p>';
    return;
  }
  if (S.view === "monitor") renderMonitor(root);
  else if (S.view === "library") renderLibrary(root);
  else if (S.view === "news") renderNews(root);
  else if (S.view === "match") renderMatch(root);
  else if (S.view === "selfeval") renderSelfEval(root);
}
renderNav();
renderView();
fetch("../data.json")
  .then((r) => { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
  .then((d) => { S.data = { articles: d.articles || [], sources: d.sources || [] }; renderView(); })
  .catch((e) => { S.dataError = e.message || String(e); renderView(); });
