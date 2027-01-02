# -*- coding: utf-8 -*-
"""
政策监测数据源抓取模块 (与线上监测站同一批 14 个来源、同一套口径)
仅使用 Python 标准库。供 mcp_server.py 调用: collect_all() -> (items, report)
item 字段: org / column / title / url / publish_date / declare_status /
           region / gov / start / end / amount / doc_no
本模块由 feishu-sync 的 sync.py 抓取部分抽取而来 (已实测与正式站条数吻合)。
"""
import json
import os
import re
import ssl
import sys
import time
import datetime
import urllib.request
import urllib.parse
import urllib.error
from html import unescape as html_unescape

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
CONFIG_PATH = os.path.join(BASE_DIR, "config.json")
STATE_PATH = os.path.join(BASE_DIR, "state.json")
LOG_DIR = os.path.join(BASE_DIR, "logs")

UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36")
TODAY = datetime.date.today()
TODAY_S = TODAY.isoformat()

LOG_LINES = []


def log(msg):
    line = "[%s] %s" % (datetime.datetime.now().strftime("%H:%M:%S"), msg)
    LOG_LINES.append(line)
    try:
        print(line)
    except Exception:
        pass


def flush_log():
    try:
        os.makedirs(LOG_DIR, exist_ok=True)
        path = os.path.join(LOG_DIR, "sync-%s.log" % TODAY_S)
        with open(path, "a", encoding="utf-8") as f:
            f.write("\n".join(LOG_LINES) + "\n")
    except Exception:
        pass


# ---------------- 通用 HTTP ----------------

def http_get(url, headers=None, timeout=30, retries=3, allow_partial=True):
    import http.client
    last = None
    for i in range(retries + 1):
        try:
            h = {"User-Agent": UA, "Accept-Encoding": "identity", "Connection": "close"}
            if headers:
                h.update(headers)
            req = urllib.request.Request(url, headers=h)
            with urllib.request.urlopen(req, timeout=timeout) as r:
                enc = r.headers.get_content_charset()
                try:
                    raw = r.read()
                except http.client.IncompleteRead as e:
                    # 连接中途断开: HTML 栏目页可用已收到的部分; JSON 接口必须整包, 继续重试
                    if not allow_partial or len(e.partial) < 3000:
                        raise
                    raw = e.partial
            for enc_try in ([enc] if enc else []) + ["utf-8", "gb18030"]:
                try:
                    return raw.decode(enc_try)
                except Exception:
                    continue
            return raw.decode("utf-8", "replace")
        except Exception as e:
            last = e
            if i < retries:
                time.sleep(2)
    # urllib 多次失败时用系统自带 curl 兜底 (Windows 10/11 自带 curl.exe)
    text = _curl_get(url, headers, timeout)
    if text is not None:
        return text
    raise last


def _curl_get(url, headers=None, timeout=30):
    import shutil
    import subprocess
    exe = shutil.which("curl") or shutil.which("curl.exe")
    if not exe:
        return None
    cmd = [exe, "-sL", "--max-time", str(timeout), "-A", UA,
           "-H", "Accept-Encoding: identity", "-H", "Connection: close"]
    if headers:
        for k, v in headers.items():
            cmd += ["-H", "%s: %s" % (k, v)]
    cmd.append(url)
    for _ in range(2):
        try:
            p = subprocess.run(cmd, capture_output=True, timeout=timeout + 10)
            raw = p.stdout
            if p.returncode == 0 and len(raw) > 0:
                for enc_try in ("utf-8", "gb18030"):
                    try:
                        return raw.decode(enc_try)
                    except Exception:
                        continue
                return raw.decode("utf-8", "replace")
        except Exception:
            pass
        time.sleep(2)
    return None


def http_post_json(url, body, headers=None, timeout=30):
    h = {"User-Agent": UA, "Content-Type": "application/json; charset=utf-8"}
    if headers:
        h.update(headers)
    data = json.dumps(body, ensure_ascii=False).encode("utf-8")
    req = urllib.request.Request(url, data=data, headers=h, method="POST")
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.loads(r.read().decode("utf-8", "replace"))


def http_post_form(url, params, headers=None, timeout=30):
    h = {"User-Agent": UA}
    if headers:
        h.update(headers)
    data = urllib.parse.urlencode(params).encode("utf-8")
    req = urllib.request.Request(url, data=data, headers=h, method="POST")
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read().decode("utf-8", "replace")


def date_to_ms(d):
    """'2026-11-04' -> 毫秒时间戳 (飞书日期字段格式); 非法返回 None"""
    if not d:
        return None
    m = re.match(r"^(\d{4})-(\d{2})-(\d{2})", str(d))
    if not m:
        return None
    try:
        dt = datetime.datetime(int(m.group(1)), int(m.group(2)), int(m.group(3)))
        return int(dt.timestamp() * 1000)
    except Exception:
        return None


def parse_date(s):
    """从各种文本里抽出 yyyy-MM-dd, 抽不到返回 None"""
    if not s:
        return None
    m = re.search(r"(20\d{2})[-/](\d{1,2})[-/](\d{1,2})", str(s))
    if m:
        return "%04d-%02d-%02d" % (int(m.group(1)), int(m.group(2)), int(m.group(3)))
    m = re.search(r"(20\d{2})(\d{2})(\d{2})", str(s))
    if m:
        return "%s-%s-%s" % (m.group(1), m.group(2), m.group(3))
    return None


# ---------------- 抓取: 通用栏目页解析 ----------------

def clean_text(s):
    s = re.sub(r"<[^>]+>", "", s or "")
    s = html_unescape(s)
    return re.sub(r"\s+", " ", s).strip()


def parse_list_page(html, page_url, limit=25):
    """从政府网站栏目列表页抽文章: 返回 [{title,url,publish_date}] 按页面顺序"""
    out, seen = [], set()
    matches = list(re.finditer(r"<a\b[^>]*href=[\"']([^\"']+)[\"'][^>]*>(.*?)</a>", html, re.S | re.I))
    for i, m in enumerate(matches):
        href, inner = m.group(1).strip(), m.group(2)
        if not href or href.startswith(("javascript:", "#", "mailto:")):
            continue
        url = urllib.parse.urljoin(page_url, href)
        if url.rstrip("/") == page_url.rstrip("/"):
            continue
        path = urllib.parse.urlparse(url).path
        # 文章页特征: 路径里带日期或 art 段, 且以 .html/.shtml/.htm 结尾
        # 2026-12-15 扩各区新闻源时补四种区站文章形态: /YYYYMM/ 段 (门头沟)、
        # 数字id目录/index.html (顺义/大兴/平谷)、32位hex文件名 (朝阳/门头沟)、
        # 字母+长数字文件名 (西城 pnidpvNNNN)
        if not re.search(r"\.(s?html?|htm)$", path):
            continue
        if not re.search(r"(20\d{6}|/art/|/20\d{2}/|t20\d{6}|/20\d{4}/"
                         r"|/\d{5,}/index\.s?html?$|/[0-9a-f]{32}\.s?html?$"
                         r"|/[a-z]+\d{6,}\.s?html?$)", path):
            continue
        title_m = re.search(r"title=[\"']([^\"']+)[\"']", m.group(0))
        title = clean_text(title_m.group(1)) if title_m else clean_text(inner)
        # 个别区站标题内嵌行尾日期 (丰台), 剥掉避免标题带日期
        title = re.sub(r"\s*20\d{2}-\d{1,2}-\d{1,2}\s*$", "", title)
        if len(title) < 8:
            continue
        if url in seen:
            continue
        seen.add(url)
        # 日期只认本条自己的, 绝不取邻条的 (2026-11-13 修正): 旧逻辑在链接前后
        # ±200/400 字窗口里取第一个日期, 列表按时间倒序时上一条的日期正好落在
        # 窗口前段, 会把上一条 (更新) 的日期错配给本条, 且随文章在列表里下沉
        # 逐日漂移 (实例: 发改委节能降碳征集通知 11-06 被漂成 11-11、11-12)。
        # 取序: ①链接之后、下一条链接之前的行尾 (本条日期通常在此)
        #       ②链接所在的 <li>/<tr> 整行 (日期在标题前面的版式)
        #       ③URL 自带日期 (政府 CMS 的 tYYYYMMDD 即文章生成日)
        pub = None
        nxt = matches[i + 1].start() if i + 1 < len(matches) else m.end() + 400
        seg = html[m.end(): min(nxt, m.end() + 400)]
        # 日期在标题前面的版式 (朝阳 [日期] 标题): 下一条的 <li> 之后是下一条的
        # 日期, 截断在此, 免得把下一条日期错配给本条
        seg = re.split(r"<(?:li|tr)\b", seg, flags=re.I)[0]
        pub = parse_date(seg)
        if not pub:
            li_s = max(html.rfind("<li", 0, m.start()), html.rfind("<tr", 0, m.start()))
            li_e = len(html)
            for closer in ("</li>", "</tr>"):
                p = html.find(closer, m.end())
                if p >= 0:
                    li_e = min(li_e, p)
            if li_s >= 0 and li_e - li_s < 1500:
                pub = parse_date(html[li_s:li_e])
        if not pub:
            pub = parse_date(url)
        if not pub:
            # 西城版式: 日期拆成「日」与「年-月」两个 div 放在标题前面
            pre = html[max(0, m.start() - 500):m.start()]
            dm = list(re.finditer(
                r">\s*(\d{1,2})\s*</div>\s*<div[^>]*>\s*(20\d{2})-(\d{1,2})\s*</div>", pre))
            if dm:
                d = dm[-1]
                if 1 <= int(d.group(1)) <= 31:
                    pub = "%s-%02d-%02d" % (d.group(2), int(d.group(3)), int(d.group(1)))
        out.append({"title": title, "url": url, "publish_date": pub})
        if len(out) >= limit:
            break
    return out


def extract_links_loose(html, page_url):
    """宽松抽取 (兜底补漏用): 列表页上全部「像文章」的链接, 不要求标题长度达标、
    不要求标题附近有日期。与 parse_list_page 的差集就是主解析静默漏掉的链接。
    借鉴开源网站变更监测 (changedetection.io / urlwatch) 的快照对比思路:
    不迷信单一解析规则, 用第二套独立口径全量对照, 漏掉的当场补入或告警。
    返回 [{title,url,publish_date}] (publish_date 只能从 URL 里抽, 抽不到为 None;
    title 可能短于 8 字甚至为空, 由调用方决定补入还是告警)"""
    out, seen = [], set()
    base_dir = page_url if page_url.endswith("/") else page_url.rsplit("/", 1)[0] + "/"
    page_host = urllib.parse.urlparse(page_url).netloc
    for m in re.finditer(r"<a\b[^>]*href=[\"']([^\"']+)[\"'][^>]*>(.*?)</a>", html, re.S | re.I):
        href, inner = m.group(1).strip(), m.group(2)
        if not href or href.startswith(("javascript:", "#", "mailto:")):
            continue
        url = urllib.parse.urljoin(page_url, href)
        if url.rstrip("/") == page_url.rstrip("/"):
            continue
        # 只认本站链接: 跨站链接是页眉页脚的站群家具 (如 beijing.gov.cn 机构职能页), 不是本栏目文章
        if urllib.parse.urlparse(url).netloc != page_host:
            continue
        path = urllib.parse.urlparse(url).path
        fname = path.rsplit("/", 1)[-1]
        if re.match(r"^index(_\d+)?\.s?html?$", fname) \
                and not re.search(r"/\d{5,}/index\.s?html?$", path):
            continue  # 分页页/栏目页本身 (数字id目录/index.html 是区站文章页, 除外)
        if not re.search(r"\.(s?html?|htm)$", path):
            continue
        # 文章特征 (比 parse_list_page 宽一档): t日期_编号 / /年份/ 段 /
        # 就在本栏目目录下且文件名带数字 (文章页文件名必含日期或编号, 导航页一般没有)
        if not (re.search(r"t20\d{6}_\d+", path) or re.search(r"/20\d{2}/", path)
                or re.search(r"/20\d{4}/", path)
                or re.search(r"/\d{5,}/index\.s?html?$", path)
                or re.search(r"/[0-9a-f]{32}\.s?html?$", path)
                or re.search(r"/[a-z]+\d{6,}\.s?html?$", path)
                or (url.startswith(base_dir) and re.search(r"\d", fname))):
            continue
        if url in seen:
            continue
        seen.add(url)
        title_m = re.search(r"title=[\"']([^\"']+)[\"']", m.group(0))
        title = clean_text(title_m.group(1)) if title_m else clean_text(inner)
        out.append({"title": title, "url": url, "publish_date": parse_date(url)})
    return out


HTML_SOURCES = [
    # (机构, 栏目, 列表页)
    ("北京市经济和信息化局", "通知公告", "https://jxj.beijing.gov.cn/jxdt/tzgg/"),
    ("北京市经济和信息化局", "政策文件", "https://jxj.beijing.gov.cn/zwgk/2024zcwj/"),
    ("北京市经济和信息化局", "办事通知", "https://jxj.beijing.gov.cn/bsfw/bstz/"),
    ("北京市科学技术委员会", "通知公告", "https://kw.beijing.gov.cn/zwgk/tzgg/"),
    ("北京市科学技术委员会", "政策文件", "https://kw.beijing.gov.cn/zwgk/zcwj/"),
    ("北京市发展和改革委员会", "通知通告", "https://fgw.beijing.gov.cn/gzdt/tztg/"),
    ("北京市发展和改革委员会", "政策文件", "https://fgw.beijing.gov.cn/fgwzwgk/2024zcwj/"),
    ("北京经济技术开发区管理委员会", "通知公告", "https://kfqgw.beijing.gov.cn/zwgkkfq/tzgg/"),
    ("北京经济技术开发区管理委员会", "政策文件", "https://kfqgw.beijing.gov.cn/zwgkkfq/2024zcwj/"),
    ("通州区人民政府", "要闻动态", "https://www.bjtzh.gov.cn/bjtz/ywdt/index.shtml"),
    # 工信部文件公示: 官网列表页本身是壳, 抓不到时自动跳过 (该来源量极少)
    ("工业和信息化部", "文件公示", "https://www.miit.gov.cn/zwgk/wjgs/index.html"),
]


def scrape_html_source(org, column, page_url):
    html = http_get(page_url)
    items = parse_list_page(html, page_url)
    return [dict(it, org=org, column=column, kind="article") for it in items]


# ---------------- 抓取: 政策兑现专区 (全量) ----------------

REGION_MAP = {
    "110101": "东城区", "110102": "西城区", "110105": "朝阳区", "110106": "丰台区",
    "110107": "石景山区", "110108": "海淀区", "110109": "门头沟区", "110111": "房山区",
    "110112": "通州区", "110113": "顺义区", "110114": "昌平区", "110115": "大兴区",
    "110116": "怀柔区", "110117": "平谷区", "110118": "密云区", "110119": "延庆区",
    "110120": "北京经济技术开发区", "110000": "北京市", "11": "北京市",
}


def declare_status(start_s, end_s):
    if end_s and TODAY_S > end_s:
        return "已截止"
    if start_s and TODAY_S < start_s:
        return "未开始"
    return "申报中"


def scrape_declare(max_items=None):
    """兑现专区 unifySearch 接口: GET 分页全量, type=themeType"""
    base = "https://zhengce.beijing.gov.cn/lron/v2/bones/th/search/unifySearch"
    headers = {"server-origin": "https://zhengce.beijing.gov.cn",
               "Referer": "https://zhengce.beijing.gov.cn/"}
    items, page, page_size = [], 1, 20
    total = None
    while True:
        q = urllib.parse.urlencode({"type": "themeType", "page": page, "pageSize": page_size})
        raw = http_get(base + "?" + q, headers=headers, allow_partial=False)
        d = json.loads(raw)
        if d.get("code") != 0:
            raise RuntimeError("兑现专区接口返回异常: %s" % d.get("message"))
        data = d["data"]
        if total is None:
            total = data["pagination"]["total"]
        for it in data["list"]:
            tid = it.get("id")
            title = (it.get("title") or "").strip()
            if not tid or not title:
                continue
            url = "https://zhengce.beijing.gov.cn/#/themeTypeDetail?themeTypeId=%s" % tid
            start_s = it.get("startDateDeclare") or parse_date(it.get("startDate"))
            end_s = it.get("endDateDeclare") or parse_date(it.get("endDate"))
            money = ""
            if it.get("moneyMin") is not None or it.get("moneyMax") is not None:
                money = "%s-%s 万元" % (it.get("moneyMin"), it.get("moneyMax"))
            # publishDate 在该系统里等于申报截止日, 不是真实发布日期; 未来的直接置空
            pub = it.get("publishDate")
            if pub and (pub == end_s or pub > TODAY_S):
                pub = None
            items.append({
                "title": title, "url": url, "org": "北京市人民政府", "column": "政策兑现专区",
                "kind": "declare", "publish_date": pub,
                "region": REGION_MAP.get(str(it.get("region") or ""), ""),
                "gov": it.get("govName") or "",
                "start": start_s, "end": end_s, "money": money,
                "status": declare_status(start_s, end_s),
            })
            if max_items and len(items) >= max_items:
                return items
        if page * page_size >= (total or 0):
            break
        page += 1
        time.sleep(0.3)
    return items


# ---------------- 抓取: 工信部政策文件库 (站群搜索接口) ----------------

def scrape_miit_search(max_items=300):
    base = "https://wap.miit.gov.cn/search-front-server/api/search/info"
    items, page, page_size = [], 1, 100
    while len(items) < max_items:
        q = urllib.parse.urlencode({"websiteid": "110000000000000", "cateid": 196,
                                    "page": page, "pagesize": page_size})
        raw = http_get(base + "?" + q, headers={"Referer": "https://wap.miit.gov.cn/search/zcwjk.html"},
                       allow_partial=False)
        d = json.loads(raw)
        results = d["data"]["searchResult"]["dataResults"]
        if not results:
            break
        for r in results:
            dd = r.get("data") or {}
            title = (dd.get("title") or "").strip()
            rel = dd.get("url") or ""
            if not title or not rel:
                continue
            url = rel if rel.startswith("http") else "https://www.miit.gov.cn" + rel
            items.append({
                "title": title, "url": url, "org": "工业和信息化部", "column": "政策文件库",
                "kind": "article", "publish_date": dd.get("jsearch_date") or parse_date(rel),
                "doc_no": dd.get("filenumbername") or "",
            })
            if len(items) >= max_items:
                break
        page += 1
        time.sleep(0.3)
    return items


# ---------------- 抓取: 优质中小企业梯度培育平台 (部级公告, 尽力) ----------------

def scrape_zjtx():
    """该站分页接口参数较特殊: 先预热会话再按其分页插件的约定 POST; 失败抛错由主流程记录"""
    import http.cookiejar
    ctx = ssl.create_default_context()
    ctx.check_hostname = False
    ctx.verify_mode = ssl.CERT_NONE
    cj = http.cookiejar.CookieJar()
    opener = urllib.request.build_opener(
        urllib.request.HTTPCookieProcessor(cj), urllib.request.HTTPSHandler(context=ctx))
    warm = urllib.request.Request("https://zjtx.miit.gov.cn/zxqySy/tzggMore",
                                  headers={"User-Agent": UA})
    with opener.open(warm, timeout=30) as r:
        r.read()
    headers = {"User-Agent": UA, "Referer": "https://zjtx.miit.gov.cn/zxqySy/tzggMore",
               "X-Requested-With": "XMLHttpRequest"}
    # 该站分页参数约定未完全公开: 依次尝试几组常见组合, 第一组返回 JSON 的为准
    raw = None
    last_err = None
    for params in ({"pageNo": 1, "pageSize": 20, "title": "", "lx": ""},
                   {"page": 1, "pageSize": 20, "title": "", "lx": ""},
                   {"currPage": 1, "pageSize": 20, "title": "", "lx": ""},
                   {"pageIndex": 1, "pageSize": 20, "title": "", "lx": ""},
                   {"pageNum": 1, "pageSize": 20, "title": "", "lx": ""}):
        try:
            body = urllib.parse.urlencode(params).encode("utf-8")
            req = urllib.request.Request("https://zjtx.miit.gov.cn/zxqySy/tzggPagination",
                                         data=body, headers=headers, method="POST")
            with opener.open(req, timeout=30) as r:
                cand = r.read().decode("utf-8", "replace")
            json.loads(cand)  # 能解析成 JSON 才算命中
            raw = cand
            break
        except Exception as e:
            last_err = e
    if raw is None:
        raise RuntimeError("梯度培育平台分页接口未命中参数组合: %s" % str(last_err)[:100])
    d = json.loads(raw)
    rows = d.get("pageContent") or d.get("list") or []
    items = []
    for it in rows:
        title = (it.get("title") or it.get("bt") or "").strip()
        rid = it.get("id")
        if not title or rid is None:
            continue
        items.append({
            "title": title,
            "url": "https://zjtx.miit.gov.cn/zxqySy/tzggView?id=%s" % rid,
            "org": "工业和信息化部", "column": "优质中小企业梯度培育平台",
            "kind": "article",
            "publish_date": parse_date(it.get("createTime") or it.get("fbsj") or it.get("publishDate") or ""),
        })
    if not items:
        raise RuntimeError("梯度培育平台接口未返回条目 (返回片段: %s)" % raw[:120])
    return items


def collect_all():
    """抓全部来源; 返回 (items, report_lines) —— 单个来源失败不影响其他来源"""
    all_items, report = [], []

    def run(label, fn):
        try:
            items = fn()
            all_items.extend(items)
            report.append("%s: %d 条" % (label, len(items)))
            log("抓取成功 %s: %d 条" % (label, len(items)))
            return items
        except Exception as e:
            report.append("%s: 失败 (%s)" % (label, str(e)[:100]))
            log("抓取失败 %s: %s" % (label, str(e)[:160]))
            return []

    for org, column, url in HTML_SOURCES:
        run("%s-%s" % (org, column), lambda o=org, c=column, u=url: scrape_html_source(o, c, u))
    run("政策兑现专区", scrape_declare)
    run("工信部-政策文件库", scrape_miit_search)
    run("梯度培育平台-部级公告", scrape_zjtx)
    # 去重: 先按链接, 再按 机构+标题+发布日期 (同一通知常同时挂通知公告与
    # 政策文件两栏目, 两条链接不同; 2026-12-25 实测通知公告那条链接 404、
    # 政策文件那条可开, 故同题优先保留政策文件栏目/zwgk 链接)
    def _rank(it):
        score = 0
        if it.get("column") == "政策文件":
            score += 2
        if "/zwgk/" in it.get("url", ""):
            score += 1
        return score
    best = {}
    order = []
    for it in all_items:
        key = (it.get("org", ""), it.get("title", "").strip(),
               it.get("publish_date") or "")
        if key not in best:
            best[key] = it
            order.append(key)
        elif _rank(it) > _rank(best[key]):
            best[key] = it
    dedup, seen_url = [], set()
    for key in order:
        it = best[key]
        if it["url"] in seen_url:
            continue
        seen_url.add(it["url"])
        dedup.append(it)
    log("合计去重后 %d 条" % len(dedup))
    return dedup, report

# manual trigger 2026-12-21 14:37 CST
# manual trigger 2026-12-21 16:47 CST watchdog
# manual trigger 2026-12-21 18:17 CST watchdog
# manual trigger 2026-12-21 19:03 CST watchdog
# manual trigger 2026-12-21 19:47 watchdog
# manual trigger 2026-12-21 20:32:51 watchdog
# manual trigger 2026-12-21 21:17:57 watchdog
# manual trigger 2026-12-21 22:03:08 watchdog
# manual trigger 2026-12-21 22:47:39 CST watchdog
# manual trigger 2026-12-21 23:32:31 watchdog
# manual trigger 2026-12-22 00:17:49 watchdog
# manual trigger 2026-12-22 01:03:31 watchdog
# manual trigger 2026-12-22 01:47:47 CST watchdog
# manual trigger 2026-12-22 02:33:17 watchdog
# manual trigger 2026-12-22 05:32:55 CST watchdog
# manual trigger 2026-12-22 06:17:39 CST watchdog
# manual trigger 2026-12-22 07:02:43 CST watchdog
# manual trigger 2026-12-22 07:48:02 watchdog
# manual trigger 2026-12-22 08:32:39 watchdog
# manual trigger 2026-12-22 10:03:00 watchdog
# manual trigger 2026-12-22 10:48:15 watchdog
# manual trigger 2026-12-22 12:17 watchdog
# manual trigger 2026-12-22 13:02:38 watchdog
# manual trigger 2026-12-22 13:48:04 watchdog
# manual trigger 2026-12-22 14:33:26 watchdog
# manual trigger 2026-12-22 15:17:49 watchdog
# manual trigger 2026-12-22 16:03:45 UTC+08:00 watchdog
# manual trigger 2026-12-22 16:47:47 watchdog
# manual trigger 2026-12-22 19:02 watchdog
# manual trigger 2026-12-22 19:47:39 watchdog
# manual trigger 2026-12-22 21:17 watchdog
# manual trigger 2026-12-22 22:04:34 watchdog
# manual trigger 2026-12-22 22:47:28 watchdog
# manual trigger 2026-12-22 23:33:00 watchdog
# manual trigger 2026-12-23 00:17:51 watchdog
# manual trigger 2026-12-23 01:02:34 watchdog
# manual trigger 2026-12-23 01:47:34 watchdog
# manual trigger 2026-12-23 02:34:04 watchdog
# manual trigger 2026-12-23 03:17 watchdog
# manual trigger 2026-12-23 04:47 watchdog
# manual trigger 2026-12-23 05:32 CST watchdog
# manual trigger 2026-12-23 06:17:25 watchdog
# manual trigger 2026-12-23 07:02:37 watchdog
# manual trigger 2026-12-23 07:47:28 watchdog
# manual trigger 2026-12-23 08:32:29 watchdog
# manual trigger 2026-12-23 09:17 watchdog
# manual trigger 2026-12-23 10:02 watchdog
# manual trigger 2026-12-23 10:48:04 watchdog
# manual trigger 2026-12-23 11:33:04 watchdog
# manual trigger 2026-12-23 12:18:00 watchdog
# manual trigger 2026-12-23 13:02:34 watchdog
# manual trigger 2026-12-23 13:47 watchdog
# manual trigger 2026-12-23 14:32:59 watchdog
# manual trigger 2026-12-23 15:17:52 watchdog
# manual trigger 2026-12-23 16:02:46 watchdog
# manual trigger 2026-12-23 16:47:30 watchdog
# manual trigger 2026-12-23 17:32:33 watchdog
# manual trigger 2026-12-23 19:02:22 watchdog
# manual trigger 2026-12-23 19:47:17 watchdog
# manual trigger 2026-12-23 20:32 watchdog
# manual trigger 2026-12-23 21:17:17 watchdog
# manual trigger 2026-12-23 22:02:20 watchdog
# manual trigger 2026-12-23 22:47:52 watchdog
# manual trigger 2026-12-23 23:32:28 watchdog
# manual trigger 2026-12-24 00:17:39 watchdog
# manual trigger 2026-12-24 01:02:32 watchdog
# manual trigger 2026-12-24 01:47:45 watchdog
# manual trigger 2026-12-24 02:33 watchdog
# manual trigger 2026-12-24 04:47:28 watchdog
# manual trigger 2026-12-24 05:32:31 watchdog
# manual trigger 2026-12-24 06:17:23 watchdog
# manual trigger 2026-12-24 07:03:21 watchdog
# manual trigger 2026-12-24 07:47:33 watchdog
# manual trigger 2026-12-24 08:32:36 watchdog
# manual trigger 2026-12-24 09:17:47 watchdog
# manual trigger 2026-12-24 10:02:59 watchdog
# manual trigger 2026-12-24 10:47:44 watchdog
# manual trigger 2026-12-24 11:32:51 watchdog
# manual trigger 2026-12-24 12:17:38 watchdog
# manual trigger 2026-12-24 13:02:33 watchdog
# manual trigger 2026-12-24 13:47:52 watchdog
# manual trigger 2026-12-24 14:33:03 watchdog
# manual trigger 2026-12-24 15:17:49 watchdog
# manual trigger 2026-12-24 16:03:04 watchdog
# manual trigger 2026-12-24 16:47:37 watchdog
# manual trigger 2026-12-24 18:17:41 watchdog
# manual trigger 2026-12-24 19:02:43 watchdog
# manual trigger 2026-12-24 19:47:42 watchdog
# manual trigger 2026-12-24 20:32:52 watchdog
# manual trigger 2026-12-24 21:17:44 CST watchdog
# manual trigger 2026-12-24 22:02:49 CST watchdog
# manual trigger 2026-12-24 22:47:37 watchdog
# manual trigger 2026-12-24 23:33:13 watchdog
# manual trigger 2026-12-25 00:17:56 watchdog
# manual trigger 2026-12-25 01:03:00 watchdog
# manual trigger 2026-12-25 01:48:12 watchdog
# manual trigger 2026-12-25 02:32:57 watchdog
# manual trigger 2026-12-25 03:17:47 watchdog
# manual trigger 2026-12-25 04:47 watchdog
# manual trigger 2026-12-25 05:32:44 watchdog
# manual trigger 2026-12-25 06:17:52 watchdog
# manual trigger 2026-12-25 07:02 watchdog
# manual trigger 2026-12-25 07:47:44 watchdog
# manual trigger 2026-12-25 09:18:16 watchdog
# manual trigger 2026-12-25 10:02:41 watchdog
# manual trigger 2026-12-25 10:47:36 watchdog
# manual trigger 2026-12-25 11:33:13 watchdog

# manual trigger 2026-12-25 12:00 watchdog dedup-fix retry
# manual trigger 2026-12-25 13:02:37 watchdog
# manual trigger 2026-12-25 13:51:01 watchdog
# manual trigger 2026-12-25 14:32:58 watchdog
# manual trigger 2026-12-25 15:17:25 watchdog
# manual trigger 2026-12-25 16:02:49 watchdog
# manual trigger 2026-12-25 16:47 watchdog
# manual trigger 2026-12-25 18:17:33 watchdog
# manual trigger 2026-12-25 19:02 CST watchdog
# manual trigger 2026-12-25 19:47:35 watchdog
# manual trigger 2026-12-25 20:32:30 watchdog
# manual trigger 2026-12-25 21:17:22 watchdog
# manual trigger 2026-12-25 22:47:28 watchdog
# manual trigger 2026-12-25 23:32:41 watchdog
# manual trigger 2026-12-26 00:17:49 watchdog
# manual trigger 2026-12-26 01:02:56 watchdog
# manual trigger 2026-12-26 02:32:31 watchdog
# manual trigger 2026-12-26 03:17:24 watchdog
# manual trigger 2026-12-26 04:02:30 watchdog
# manual trigger 2026-12-26 05:32:50 watchdog
# manual trigger 2026-12-26 06:17:31 watchdog
# manual trigger 2026-12-26 07:02:44 CST watchdog
# manual trigger 2026-12-26 10:02:51 watchdog
# manual trigger 2026-12-26 10:47:32 watchdog
# manual trigger 2026-12-26 11:34:17 watchdog
# manual trigger 2026-12-26 12:17:43 watchdog
# manual trigger 2026-12-26 13:02:38 watchdog
# manual trigger 2026-12-26 13:48:02 watchdog
# manual trigger 2026-12-26 14:41 watchdog
# manual trigger 2026-12-26 15:17:50 watchdog
# manual trigger 2026-12-26 16:47 watchdog
# manual trigger 2026-12-26 17:32:21 watchdog
# manual trigger 2026-12-26 19:03:00 watchdog
# manual trigger 2026-12-26 19:47:45 UTC+08:00 watchdog
# manual trigger 2026-12-26 20:32:24 watchdog
# manual trigger 2026-12-26 21:17:41 watchdog
# manual trigger 2026-12-26 22:02 watchdog
# manual trigger 2026-12-26 22:47:35 watchdog
# manual trigger 2026-12-26 23:33:19 watchdog
# manual trigger 2026-12-27 00:17:28 watchdog
# manual trigger 2026-12-27 02:33:25 watchdog
# manual trigger 2026-12-27 03:18:17 watchdog
# manual trigger 2026-12-27 04:02 watchdog
# manual trigger 2026-12-27 05:33 watchdog
# manual trigger 2026-12-27 06:17:28 watchdog
# manual trigger 2026-12-27 07:03:06 watchdog
# manual trigger 2026-12-27 07:47:36 watchdog
# manual trigger 2026-12-27 08:32:35 watchdog
# manual trigger 2026-12-27 11:32:36 watchdog
# manual trigger 2026-12-27 12:18 watchdog
# manual trigger 2026-12-27 13:02:26 watchdog
# manual trigger 2026-12-27 13:47:34 watchdog
# manual trigger 2026-12-27 14:33:48 watchdog
# manual trigger 2026-12-27 15:17:56 watchdog
# manual trigger 2026-12-27 16:02 watchdog
# manual trigger 2026-12-27 16:48:11 watchdog
# manual trigger 2026-12-27 17:35:50 watchdog
# manual trigger 2026-12-27 19:02 CST watchdog
# manual trigger 2026-12-27 20:32 CST watchdog
# manual trigger 2026-12-27 21:17:48 watchdog
# manual trigger 2026-12-27 22:02:40 watchdog
# manual trigger 2026-12-27 22:47 watchdog
# manual trigger 2026-12-27 23:32:47 watchdog
# manual trigger 2026-12-28 00:18 watchdog
# manual trigger 2026-12-28 01:03:00 watchdog
# manual trigger 2026-12-28 01:47:34 watchdog
# manual trigger 2026-12-28 02:32:50 watchdog
# manual trigger 2026-12-28 04:02 watchdog
# manual trigger 2026-12-28 04:47:41 watchdog
# manual trigger 2026-12-28 05:32:47 watchdog
# manual trigger 2026-12-28 07:02:34 watchdog
# manual trigger 2026-12-28 07:47:53 watchdog
# manual trigger 2026-12-28 08:33:30 watchdog
# manual trigger 2026-12-28 09:17:56 watchdog
# manual trigger 2026-12-28 10:02:45 watchdog
# manual trigger 2026-12-28 10:47:42 watchdog
# manual trigger 2026-12-28 11:32:58 watchdog
# manual trigger 2026-12-28 12:17:41 watchdog
# manual trigger 2026-12-28 13:03 watchdog
# manual trigger 2026-12-28 13:48:23 watchdog
# manual trigger 2026-12-28 15:17:42 watchdog
# manual trigger 2026-12-28 16:10:23 watchdog
# manual trigger 2026-12-28 16:51:12 watchdog
# manual trigger 2026-12-28 17:32:27 watchdog
# manual trigger 2026-12-28 19:02 watchdog
# manual trigger 2026-12-28 19:47:34 watchdog
# manual trigger 2026-12-28 20:32:36 watchdog
# manual trigger 2026-12-28 21:18:03 watchdog
# manual trigger 2026-12-28 22:03:32 watchdog
# manual trigger 2026-12-28 22:49:57 watchdog
# manual trigger 2026-12-28 23:32:42 watchdog
# manual trigger 2026-12-29 00:17:31 watchdog
# manual trigger 2026-12-29 01:02:38 watchdog
# manual trigger 2026-12-29 02:33:03 watchdog
# manual trigger 2026-12-29 03:17:24 watchdog
# manual trigger 2026-12-29 04:02:39 watchdog
# manual trigger 2026-12-29 04:48:35 CST watchdog
# manual trigger 2026-12-29 06:17:37 watchdog
# manual trigger 2026-12-29 07:02:30 CST watchdog
# manual trigger 2026-12-29 07:47:57 CST watchdog
# manual trigger 2026-12-29 08:32:30 watchdog
# manual trigger 2026-12-29 09:17:46 watchdog
# manual trigger 2026-12-29 10:48 watchdog
# manual trigger 2026-12-29 11:32:51 watchdog
# manual trigger 2026-12-29 12:17:38 watchdog
# manual trigger 2026-12-29 13:47:58 watchdog
# manual trigger 2026-12-29 14:32:50 watchdog
# manual trigger 2026-12-29 15:17:40 watchdog
# manual trigger 2026-12-29 16:02:53 watchdog
# manual trigger 2026-12-29 16:47:42 watchdog
# manual trigger 2026-12-29 17:33:02 watchdog
# manual trigger 2026-12-29 18:17:21 watchdog
# manual trigger 2026-12-29 19:47 watchdog
# manual trigger 2026-12-29 20:32:28 watchdog
# manual trigger 2026-12-29 22:48:15 watchdog
# manual trigger 2026-12-30 00:17:26 watchdog
# manual trigger 2026-12-30 01:02:22 watchdog
# manual trigger 2026-12-30 01:49:30 CST watchdog
# manual trigger 2026-12-30 02:32:35 watchdog
# manual trigger 2026-12-30 03:17:45 watchdog
# manual trigger 2026-12-30 04:48:31 watchdog
# manual trigger 2026-12-30 06:17:27 watchdog
# manual trigger 2026-12-30 07:02:34 CST watchdog
# manual trigger 2026-12-30 07:47:28 CST watchdog
# manual trigger 2026-12-30 08:32:56 CST watchdog
# manual trigger 2026-12-30 09:18:03 watchdog
# manual trigger 2026-12-30 10:47 watchdog
# manual trigger 2026-12-30 11:33:05 watchdog
# manual trigger 2026-12-30 12:17:37 watchdog
# manual trigger 2026-12-30 13:02:51 watchdog
# manual trigger 2026-12-30 13:47:59 watchdog
# manual trigger 2026-12-30 14:32:52 watchdog
# manual trigger 2026-12-30 15:17:56 watchdog
# manual trigger 2026-12-30 16:03:57 watchdog
# manual trigger 2026-12-30 16:47:47 watchdog
# manual trigger 2026-12-30 17:32:41 watchdog
# manual trigger 2026-12-30 18:17:35 watchdog
# manual trigger 2026-12-30 19:47:32 watchdog
# manual trigger 2026-12-30 22:02:30 watchdog
# manual trigger 2026-12-30 22:47:23 watchdog
# manual trigger 2026-12-30 23:32:24 watchdog
# manual trigger 2026-12-31 00:17:33 watchdog
# manual trigger 2026-12-31 01:02:55 watchdog
# manual trigger 2026-12-31 01:47:29 Asia/Shanghai watchdog
# manual trigger 2026-12-31 02:33:32 Asia/Shanghai watchdog
# manual trigger 2026-12-31 03:17:28 watchdog
# manual trigger 2026-12-31 04:02:36 CST watchdog
# manual trigger 2026-12-31 05:32 watchdog
# manual trigger 2026-12-31 06:17:21 watchdog
# manual trigger 2026-12-31 07:02:34 watchdog
# manual trigger 2026-12-31 07:47:32 watchdog
# manual trigger 2026-12-31 08:32 watchdog
# manual trigger 2026-12-31 09:17:55 watchdog
# manual trigger 2026-12-31 10:47:52 watchdog
# manual trigger 2026-12-31 11:32:44 watchdog
# manual trigger 2026-12-31 12:17:43 watchdog
# manual trigger 2026-12-31 13:02 watchdog
# manual trigger 2026-12-31 13:47:45 watchdog
# manual trigger 2026-12-31 14:32:52 watchdog
# manual trigger 2026-12-31 15:17:43 watchdog
# manual trigger 2026-12-31 16:02 watchdog
# manual trigger 2026-12-31 16:47:40 watchdog
# manual trigger 2026-12-31 17:32 watchdog
# manual trigger 2026-12-31 18:17:22 watchdog
# manual trigger 2026-12-31 19:47:32 watchdog
# manual trigger 2026-12-31 20:32:22 watchdog
# manual trigger 2026-12-31 21:17:26 watchdog
# manual trigger 2026-12-31 22:02 watchdog
# manual trigger 2026-12-31 22:47:28 watchdog
# manual trigger 2026-12-31 23:32:47 watchdog
# manual trigger 2027-01-01 00:17:39 watchdog
# manual trigger 2027-01-01 01:02:56 watchdog
# manual trigger 2027-01-01 01:47:43 watchdog
# manual trigger 2027-01-01 02:32:50 watchdog
# manual trigger 2027-01-01 03:17:34 watchdog
# manual trigger 2027-01-01 05:32:56 watchdog
# manual trigger 2027-01-01 06:17:26 watchdog
# manual trigger 2027-01-01 07:02:24 watchdog
# manual trigger 2027-01-01 07:48:04 watchdog
# manual trigger 2027-01-01 08:32:31 watchdog
# manual trigger 2027-01-01 09:17:30 watchdog
# manual trigger 2027-01-01 10:47 watchdog
# manual trigger 2027-01-01 13:02:32 watchdog
# manual trigger 2027-01-01 13:47:18 CST watchdog
# manual trigger 2027-01-01 14:32:46 CST watchdog
# manual trigger 2027-01-01 15:18:11 CST watchdog
# manual trigger 2027-01-01 16:03:01 CST watchdog
# manual trigger 2027-01-01 16:48:11 CST watchdog
# manual trigger 2027-01-01 17:32:32 CST watchdog
# manual trigger 2027-01-01 18:17:32 watchdog
# manual trigger 2027-01-01 19:02:27 CST watchdog
# manual trigger 2027-01-01 19:47:22 CST watchdog
# manual trigger 2027-01-01 20:32:42 CST watchdog
# manual trigger 2027-01-01 22:47:18 watchdog
# manual trigger 2027-01-01 23:32:31 CST watchdog
# manual trigger 2027-01-02 00:17:28 watchdog
# manual trigger 2027-01-02 01:02:25 watchdog
# manual trigger 2027-01-02 01:47:39 CST watchdog
# manual trigger 2027-01-02 02:32:50 CST watchdog
# manual trigger 2027-01-02 03:17:27 CST watchdog
# manual trigger 2027-01-02 04:47:29 CST watchdog
# manual trigger 2027-01-02 06:17:45 CST watchdog
# manual trigger 2027-01-02 07:02:35 CST watchdog
# manual trigger 2027-01-02 07:47:27 CST watchdog
# manual trigger 2027-01-02 08:32:35 CST watchdog
# manual trigger 2027-01-02 09:17:31 CST watchdog
# manual trigger 2027-01-02 10:48:06 watchdog
# manual trigger 2027-01-02 11:32:51 CST watchdog
# manual trigger 2027-01-02 12:18:01 CST watchdog
# manual trigger 2027-01-02 13:02:35 watchdog
# manual trigger 2027-01-02 13:47:41 CST watchdog
# manual trigger 2027-01-02 14:32:25 CST watchdog
# manual trigger 2027-01-02 15:17:25 CST watchdog
# manual trigger 2027-01-02 16:02:22 CST watchdog
# manual trigger 2027-01-02 16:47:45 CST watchdog
# manual trigger 2027-01-02 17:32:45 CST watchdog
# manual trigger 2027-01-02 18:17:36 watchdog
# manual trigger 2027-01-02 19:02:35 CST watchdog
# manual trigger 2027-01-02 21:18:06 CST watchdog
# manual trigger 2027-01-02 22:02:43 watchdog
# manual trigger 2027-01-02 22:47:18 watchdog
# manual trigger 2027-01-02 23:34:57 CST watchdog
# manual trigger 2027-01-03 00:17:53 watchdog
# manual trigger 2027-01-03 01:02:37 watchdog
