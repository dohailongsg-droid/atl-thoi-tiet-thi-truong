"""gia_nguon.py — lấy giá ngày của 1 mã: DNSE > VPS > VNDirect > Vietcap (Vietcap cuối vì hay chậm/chặn máy GitHub).

Lý do: máy GitHub thỉnh thoảng bị Vietcap hạn chế (tải 400 mã mất hàng chục phút, thiếu mã). Ba nguồn dự phòng
(VNDirect, DNSE/Entrade, VPS) đều dùng chuẩn TradingView, đã đối chiếu với Vietcap trên HPG/FPT/VNM 328 phiên:
giá đóng cửa lệch tối đa 0,08%, khối lượng khớp 1,00 (giá đã điều chỉnh như Vietcap).

Giao diện trả về giống phần tử Vietcap: dict(t=[epoch 00:00 UTC của ngày VN], o, h, l, c, v), giá đơn vị VND.
Chỉ số (CHI_SO) tính bằng điểm, không nhân 1000.

Biến môi trường GIA_NGUON (kiểm thử): vietcap | vndirect | dnse | vps, ép dùng đúng nguồn đó.
"""
import csv, datetime, json, os, sys, threading, time, urllib.request

UA = {"User-Agent": "Mozilla/5.0"}
VH = {**UA, "Referer": "https://trading.vietcap.com.vn/", "Origin": "https://trading.vietcap.com.vn",
      "Content-Type": "application/json"}
VC = "https://trading.vietcap.com.vn/api"


def _get(url, body=None, h=UA, to=12):
    r = urllib.request.Request(url, data=None if body is None else json.dumps(body).encode(), headers=h,
                               method="GET" if body is None else "POST")
    return json.loads(urllib.request.urlopen(r, timeout=to).read().decode("utf-8", "replace"))


def _log(*a):
    print(*a, file=sys.stderr, flush=True)


def _chuan(j, k, n):
    """UDF (t,o,h,l,c,v; giá nghìn đồng) -> định dạng Vietcap, cắt n phiên cuối, ngày theo giờ VN."""
    if not isinstance(j, dict) or "t" not in j or "c" not in j or (j.get("s") not in (None, "ok")):
        raise ValueError("phan hoi khong hop le")
    g = lambda f: j.get(f) or j["c"]
    rows = {}
    for t, o, h, l, c, v in zip(j["t"], g("o"), g("h"), g("l"), j["c"], j.get("v") or [0] * len(j["t"])):
        if c is None or t is None:
            continue
        d = datetime.datetime.fromtimestamp(int(t) + 25200, datetime.timezone.utc).date()
        t0 = int(datetime.datetime(d.year, d.month, d.day, tzinfo=datetime.timezone.utc).timestamp())
        f = lambda x: float(c if x is None else x) * k
        rows[t0] = (f(o), f(h), f(l), float(c) * k, float(v or 0))
    ts = sorted(rows)[-n:]
    if not ts:
        raise ValueError("khong co phien nao")
    return {"t": ts, **{key: [rows[t][i] for t in ts] for i, key in enumerate("ohlcv")}}


CHI_SO = {"VNINDEX", "VN30", "VNMID", "VNMIDCAP", "VNSML", "VNSMALLCAP", "VNSI", "VN100", "VNALL"}      # tính bằng điểm, không nhân 1000


def _nguon(src, sym, n, to):
    N = int(time.time()); F = N - int(n * 1.6 + 45) * 86400
    if src == "vietcap":
        j = _get(VC + "/chart/OHLCChart/gap-chart", {"timeFrame": "ONE_DAY", "symbols": [sym], "to": N + 86400, "countBack": n}, VH, to)
        if not j:
            raise ValueError("rong")
        it = j[0]
        return {"t": [int(x) for x in it["t"]], "o": it["o"], "h": it["h"], "l": it["l"], "c": it["c"], "v": it["v"]}
    k = 1 if sym in CHI_SO else 1000
    if src == "vndirect":
        url = "https://dchart-api.vndirect.com.vn/dchart/history?resolution=D&symbol=%s&from=%d&to=%d" % (sym, F, N)
    elif src == "dnse":
        url = "https://services.entrade.com.vn/chart-api/v2/ohlcs/%s?from=%d&to=%d&symbol=%s&resolution=1D" % (
            "index" if sym == "VNINDEX" else "stock", F, N, sym)
    elif src == "vps":
        url = "https://histdatafeed.vps.com.vn/tradingview/history?symbol=%s&resolution=1D&from=%d&to=%d" % (sym, F, N)
    else:
        raise ValueError(src)
    return _chuan(_get(url, to=to), k, n)


ICT = datetime.timezone(datetime.timedelta(hours=7))
_PEERS = []                      # các nguồn phụ ngang hàng (cùng có nến mới nhất): chia đều mã cho chúng
_LOI = {}                        # nguồn -> (số lần lỗi liên tiếp, thời điểm hết nghỉ)
_LK = threading.Lock()


def _ghi(src, ok):
    """Nguồn lỗi 4 lần liên tiếp thì nghỉ 15s, 30s, 60s... (tối đa 120s) để khỏi chờ timeout từng mã."""
    with _LK:
        n = 0 if ok else _LOI.get(src, (0, 0))[0] + 1
        _LOI[src] = (n, 0 if n < 4 else time.time() + min(120, 15 * 2 ** (n - 4)))


def _nghi(src):
    with _LK:
        return time.time() < _LOI.get(src, (0, 0))[1]

THU_TU = ["dnse", "vps", "vndirect", "vietcap"]     # Vietcap đứng cuối: hay chậm/chặn máy GitHub


def chon_nguon():
    """Thứ tự nguồn cho cả lượt chạy. Mặc định DNSE > VPS > VNDirect > Vietcap.
    Sau 15:20 ngày thường (lượt chốt phiên): nguồn nào đã có nến hôm nay thì xếp trước (nguồn phụ đôi khi chậm vài phút).
    Nếu không nguồn nào có nến hôm nay (ngày lễ) thì giữ thứ tự mặc định."""
    ep = os.environ.get("GIA_NGUON", "").strip().lower()
    if ep:
        _log("nguon gia ep dung:", ep); _PEERS[:] = [ep]; return [ep]
    now = datetime.datetime.now(ICT)
    can_hom_nay = now.weekday() < 5 and now.hour * 60 + now.minute >= 15 * 60 + 20
    ngay = {}
    for src in THU_TU:
        try:
            it = _nguon(src, "VNINDEX", 5, 8)
            ngay[src] = datetime.datetime.fromtimestamp(it["t"][-1], datetime.timezone.utc).date()
        except Exception:
            ngay[src] = None
    song = [s for s in THU_TU if ngay[s]]
    order = list(song)
    if can_hom_nay and any(ngay[s] == now.date() for s in song):
        order = [s for s in song if ngay[s] == now.date()] + [s for s in song if ngay[s] != now.date()]
    order += [s for s in THU_TU if s not in order]
    moi = max([ngay[s] for s in song if s != "vietcap"] or [None], key=lambda d: d or datetime.date.min)
    _PEERS[:] = [s for s in order if s != "vietcap" and ngay[s] and ngay[s] == moi]
    _log("kiem tra nguon (VNINDEX phien cuoi): %s -> thu tu: %s" % (
        ", ".join("%s=%s" % (s, ngay[s] or "loi") for s in THU_TU), " > ".join(order)))
    return order


def lay(sym, n, order, deadline=None):
    """Giá ngày n phiên của 1 mã. Mã được chia đều cho các nguồn phụ ngang hàng (xoay vòng theo tên mã), nguồn nào
    đang nghỉ (lỗi liên tiếp) thì bỏ qua; lỗi thì chuyển nguồn kế. Tối đa 2 vòng. None nếu thất bại."""
    ngang = [s for s in order if s in _PEERS]
    if len(ngang) > 1:
        k = sum(map(ord, sym)) % len(ngang)
        ngang = ngang[k:] + ngang[:k]
    thu = ngang + [s for s in order if s not in ngang]
    for vong in range(2):
        khoe = [s for s in thu if not _nghi(s)] or thu
        for src in khoe:
            if deadline is not None and time.time() > deadline:
                return None
            try:
                it = _nguon(src, sym, n, 12)
                _ghi(src, True)
                return _va_ngay_nghi(sym, it)
            except Exception:
                _ghi(src, False)
                time.sleep(0.2)
        time.sleep(1 + vong)
    return None


NGAY_HOSE = "2026-12-28"      # 299 mã HNX bắt đầu giao dịch trên HOSE
NGHI = ("2026-12-24", "2026-12-25")      # hai phiên các mã này ngừng giao dịch để chuyển sàn


def chuyen_san():
    """299 mã từ HNX sang HOSE (28/12/2026). Có mặt ở mọi phần như mã HOSE khác, TRỪ nhiệt kế và cấu trúc thị trường
    (kiểm định trên rổ HOSE cũ, sẽ xem lại sau 1-2 tháng)."""
    try:
        with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "hnx_chuyen_san.txt"), encoding="utf-8") as f:
            return {x.strip() for x in f if x.strip() and not x.startswith("#")}
    except Exception:
        return set()


CS = chuyen_san()


def da_chuyen():
    return datetime.datetime.now(ICT).date().isoformat() >= NGAY_HOSE


def cs_thanh_khoan(nguong=2.0):
    """Mã chuyển sàn có GTGD TB20 đủ lớn (theo lượt chạy trước), dùng cho bộ lọc và long đầu để khỏi tải cả 299 mã."""
    st = os.path.join(os.path.dirname(os.path.abspath(__file__)), "state")
    tb = {}
    try:
        for s, v in json.load(open(os.path.join(st, "ma_ngoai.json"), encoding="utf-8"))["ma"].items():
            tb[s] = float(v.get("tb20") or 0)
    except Exception:
        pass
    try:
        tb.update(json.load(open(os.path.join(st, "tb20_ma.json"), encoding="utf-8"))["tb20"])
    except Exception:
        pass
    return sorted(s for s in CS if tb.get(s, 0) >= nguong)


def doc_nganh():
    """[{symbol, nganh, organShortName}] của mã HOSE: hose_sectors.csv + 299 mã chuyển sàn (tên, ngành do ma_ngoai.py lưu ở state/hnx_cu.json)."""
    d = os.path.dirname(os.path.abspath(__file__))
    with open(os.path.join(d, "hose_sectors.csv"), encoding="utf-8") as f:
        out = [dict(r) for r in csv.DictReader(f)]
    try:
        x = json.load(open(os.path.join(d, "state", "hnx_cu.json"), encoding="utf-8"))
    except Exception:
        x = {}
    co = {r["symbol"] for r in out}
    for s in sorted(CS - co):
        v = x.get(s) or ["Khác", s]
        out.append({"symbol": s, "nganh": v[0], "organShortName": v[1] or s})
    return out


def _va_ngay_nghi(sym, it):
    """Mã chuyển sàn thiếu nến 24-25/12: chèn nến đứng giá, khối lượng 0, để MA/Bollinger không bị đứt 20-200 phiên."""
    if sym not in CS or not it or not it.get("t"):
        return it
    ngay = [datetime.datetime.fromtimestamp(int(x), datetime.timezone.utc).date().isoformat() for x in it["t"]]
    if ngay[-1] <= NGHI[-1] or ngay[0] >= NGHI[0]:
        return it
    k = max(i for i, d in enumerate(ngay) if d < NGHI[0])
    them = [d for d in NGHI if d not in ngay]
    if not them:
        return it
    out = {f: list(it[f]) for f in it if isinstance(it[f], (list, tuple)) and len(it[f]) == len(ngay)}
    goc, pv = int(it["t"][k]), datetime.date.fromisoformat(ngay[k])
    c = out["c"][k]
    for n, d in enumerate(them):
        p = k + 1 + n
        for f in out:
            out[f].insert(p, goc + (datetime.date.fromisoformat(d) - pv).days * 86400 if f == "t" else 0 if f == "v" else c)
    return {**it, **out}


def danh_sach_ma(group="HOSE"):
    """Danh sách mã 3 ký tự đang niêm yết. Vietcap trước; lỗi thì dùng danh sách đã lưu (hose_sectors.csv)."""
    for a in range(2):
        try:
            ds = [d["symbol"] for d in _get(VC + "/price/symbols/getByGroup?group=" + group, h=VH, to=10) if len(d["symbol"]) == 3]
            if group != "HOSE":
                return ds
            return [s for s in ds if s not in CS] + (sorted(CS) if da_chuyen() else [])      # mã chuyển sàn luôn đứng cuối
        except Exception:
            time.sleep(1)
    p = os.path.join(os.path.dirname(os.path.abspath(__file__)), "hose_sectors.csv")
    s = [r["symbol"] for r in csv.DictReader(open(p, encoding="utf-8")) if len(r.get("symbol", "")) == 3]
    _log("Vietcap khong tra danh sach ma, dung danh sach luu san: %d ma" % len(s))
    return s + (sorted(CS) if group == "HOSE" and da_chuyen() else [])
