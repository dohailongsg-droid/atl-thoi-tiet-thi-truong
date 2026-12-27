"""so_forward.py — SỔ FORWARD-TEST ĐÓNG BĂNG cho các danh mục mô phỏng (ATL, Long đầu, Dragon Code, VN Timing, Định giá rẻ, MET, GMMA, Ichimoku, Keltner).

Vì sao cần: các file mo_phong*.json được tính lại từ đầu mỗi ngày bằng quy tắc và dữ liệu hiện tại, nên nếu sửa quy tắc hoặc dữ liệu giá
được điều chỉnh thì cả lịch sử lệnh đổi theo. Sổ này chỉ GHI THÊM (state/so_forward.jsonl), không bao giờ sửa dòng cũ:
  - mỗi lệnh khi lần đầu xuất hiện trong danh mục: 1 dòng "mo" (giá vào, cắt lỗ, tỷ trọng, ngày ghi, mã phiên bản quy tắc);
  - khi lệnh đóng: 1 dòng "dong" (ngày thoát, lý do, lãi/lỗ % chốt tại thời điểm ghi).
Lần chạy đầu ghi bổ sung các lệnh đã có từ 20/10/2026 (đánh dấu bo_sung=true, vì lúc đó chưa có sổ); từ đó về sau là ghi trực tiếp.
Chỉ ghi khi phiên đã đóng cửa (sau 15:10 giờ VN hoặc cuối tuần) để không đóng băng số liệu dở dang.
Sổ ghi bản không trần (cách xem mặc định của tab Danh mục).
Đầu ra: site/data/forward_mo_phong.json (tóm tắt theo danh mục).
Lỗi không làm dừng pipeline. Chạy hai lần mỗi lượt: trong run_all.sh, và ở cuối met_lenh.js khi đã có site/data/cb (Định giá rẻ, MET); không ghi trùng."""
import json, os, datetime, statistics as st

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.environ.get("ATL_SITE") or os.path.join(HERE, "..", "site")
STATE = os.environ.get("ATL_STATE") or os.path.join(HERE, "state")
LOG = os.path.join(STATE, "so_forward.jsonl")
OUT = os.path.join(SITE, "data", "forward_mo_phong.json")
PHIEN_BAN = "2026-12-v181"          # đổi mã này mỗi khi sửa quy tắc mô phỏng, để biết lệnh nào sinh ra từ quy tắc nào
DANH_MUC = [("atl", "ATL (Bollinger + RS, Vé số, Trứng rồng)", "mo_phong.json"),
            ("long_dau", "Long đầu", "mo_phong_long_dau.json"),
            ("dragon", "Dragon Code", "mo_phong_dragon.json"),
            ("vnt", "VN Timing", "mo_phong_vnt.json"),
            ("dgr", "Định giá rẻ", "cb/_mo_phong_dgr.json"),
            ("met", "Macromoku Effective Trend", "cb/_mo_phong_met.json"),
            ("mcd", "Macdra System", "cb/_mo_phong_mcd.json"),
            ("gmma", "GMMA", "mo_phong_gmma.json"),
            ("ichimoku", "Ichimoku", "mo_phong_ichimoku.json"),
            ("keltner", "Keltner Channel", "mo_phong_keltner.json"),
            ("rhq", "Rẻ + Hiệu quả", "cb/_mo_phong_rhq.json"),
            ("atr", "ATR", "mo_phong_atr.json")]
# số backtest kỳ vọng MỖI LỆNH của từng danh mục; để None khi chưa có số riêng (không tự bịa). Điền {"lai_tb": %, "thang": %, "ghi_chu": "..."} khi có.
# (24/12/2026: chạy đúng luật mo_phong_cb.js trên HOSE 1/2020–27/10/2026, mỗi mã một lệnh một lúc, đã trừ phí)
BT_KY_VONG = {"atl": None, "long_dau": None,
              "dragon": {"lai_tb": 2.8, "thang": 34, "ghi_chu": "từ 7/2023: +1,5%"},
              "vnt": {"lai_tb": 1.4, "thang": 36, "ghi_chu": "từ 7/2023: +0,2%"},
              "dgr": {"lai_tb": 9.5, "thang": 32, "ghi_chu": "từ 7/2023: +5,7%"},
              "met": {"lai_tb": 10.6, "thang": 35, "ghi_chu": "từ 7/2023: +0,7%"},
              "mcd": {"lai_tb": 4.5, "thang": 37, "ghi_chu": "từ 7/2023: +0,8%"},
              "gmma": {"lai_tb": 2.4, "thang": 28, "ghi_chu": "từ 7/2023: +1,0%"},
              "ichimoku": {"lai_tb": 3.2, "thang": 33, "ghi_chu": "từ 7/2023: +0,9%"},
              "keltner": {"lai_tb": 1.3, "thang": 34, "ghi_chu": "từ 7/2023: +0,4%"},
              "rhq": {"lai_tb": 28.2, "thang": 78, "ghi_chu": "từ 7/2023: +17,9%"},
              "atr": {"lai_tb": 2.3, "thang": 41, "ghi_chu": "từ 7/2023: +1,1%"}}
try:   # các bộ mô phỏng cùng luật với Backtest: lấy số mua_pf.js vừa tính theo luật chung (10 tỷ, cắt lỗ 8%), không có file thì giữ số trên
    with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "site", "data", "mua_pf.json"), encoding="utf8") as _f:
        _t = json.load(_f)["tom"]
    for _k in ("met", "mcd", "dgr", "rhq", "atr"):
        _q = _t.get(_k)
        if _q and _q.get("a23") is not None:
            BT_KY_VONG[_k] = {"lai_tb": round(_q["a"], 1), "thang": round(_q["w"]), "ghi_chu": ("từ 7/2023: %+.1f%%" % _q["a23"]).replace(".", ",").replace("-", "−")}
except Exception as _e:
    print("so_forward: chưa có mua_pf.json,", type(_e).__name__)
MAU_NHO = 20


def da_dong_cua():
    now = datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(hours=7)
    return now.weekday() >= 5 or now.hour * 100 + now.minute >= 1510


def lenh_cua(d):
    """sổ ghi bản KHÔNG TRẦN (cách xem mặc định của tab Danh mục); thiếu thì dùng bản có giới hạn tỷ trọng"""
    kt = (d or {}).get("khong_tran") or {}
    return kt.get("lenh") if kt.get("lenh") is not None else (d or {}).get("lenh") or []


def doc_log():
    rows = []
    if os.path.exists(LOG):
        for ln in open(LOG, encoding="utf8"):
            ln = ln.strip()
            if ln:
                try:
                    rows.append(json.loads(ln))
                except Exception:
                    pass
    return rows


def main():
    today = (datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(hours=7)).date().isoformat()
    log = doc_log()
    seen = {(r["dm"], r["ma"], r["ngay_mua"], r["ev"]) for r in log}
    da_co = {r["dm"] for r in log}      # danh mục lần đầu vào sổ: các lệnh cũ là ghi bổ sung
    files = {}
    for key, ten, fn in DANH_MUC:
        try:
            files[key] = json.load(open(os.path.join(SITE, "data", fn), encoding="utf8"))
        except Exception:
            files[key] = None
    new = []
    cu = (datetime.date.fromisoformat(today) - datetime.timedelta(days=7)).isoformat()      # lệnh mua đã lâu mới hiện ra (đổi luật): cũng là ghi bổ sung
    if da_dong_cua():
        for key, ten, fn in DANH_MUC:
            d = files[key]
            if not d or d.get("trang_thai") != "ok":
                continue
            for l in lenh_cua(d):
                if not l.get("ngay_mua") or not l.get("ma"):
                    continue
                k1 = (key, l["ma"], l["ngay_mua"], "mo")
                if k1 not in seen:
                    new.append({"ngay_ghi": today, "ev": "mo", "dm": key, "ma": l["ma"], "loai": l.get("loai"), "ngay_tin_hieu": l.get("ngay_tin_hieu"),
                                "ngay_mua": l["ngay_mua"], "gia_mua": l.get("gia_mua"), "ty_nav": l.get("ty_nav"), "cat_lo": l.get("cat_lo"),
                                "phien_ban": PHIEN_BAN, "bo_sung": key not in da_co or l["ngay_mua"] < cu})
                    seen.add(k1)
                if str(l.get("trang_thai", "")).lower().startswith("đã") or l.get("ngay_thoat"):
                    k2 = (key, l["ma"], l["ngay_mua"], "dong")
                    if k2 not in seen and l.get("ngay_thoat"):
                        new.append({"ngay_ghi": today, "ev": "dong", "dm": key, "ma": l["ma"], "ngay_mua": l["ngay_mua"], "ngay_thoat": l["ngay_thoat"],
                                    "ly_do": l.get("ly_do"), "lai_pct": l.get("lai_pct"), "phien_ban": PHIEN_BAN, "bo_sung": key not in da_co or l["ngay_thoat"] < cu})
                        seen.add(k2)
        if new:
            os.makedirs(STATE, exist_ok=True)
            with open(LOG, "a", encoding="utf8") as f:
                for r in new:
                    f.write(json.dumps(r, ensure_ascii=False, separators=(",", ":")) + "\n")
            log += new
    out = {"cap_nhat": today, "phien_ban": PHIEN_BAN, "danh_muc": []}
    for key, ten, fn in DANH_MUC:
        d = files[key]
        mo = [r for r in log if r["dm"] == key and r["ev"] == "mo"]
        dong = {(r["ma"], r["ngay_mua"]): r for r in log if r["dm"] == key and r["ev"] == "dong"}
        if not mo:
            out["danh_muc"].append({"key": key, "ten": ten, "n_mo": 0, "ghi_chu": "Chưa có lệnh nào trong sổ"})
            continue
        closed = [dong[(r["ma"], r["ngay_mua"])] for r in mo if (r["ma"], r["ngay_mua"]) in dong]
        q = [c["lai_pct"] for c in closed if c.get("lai_pct") is not None]
        cur = {}
        for l in lenh_cua(d):
            cur[(l.get("ma"), l.get("ngay_mua"))] = l
        giu = [cur[(r["ma"], r["ngay_mua"])].get("lai_pct") for r in mo if (r["ma"], r["ngay_mua"]) not in dong and (r["ma"], r["ngay_mua"]) in cur
               and cur[(r["ma"], r["ngay_mua"])].get("lai_pct") is not None]
        out["danh_muc"].append({
            "key": key, "ten": ten, "ngay_ghi_so": min(r["ngay_ghi"] for r in mo), "ngay_mo_dau": min(r["ngay_mua"] for r in mo),
            "n_mo": len(mo), "n_dong": len(q), "n_dang_giu": len(giu),
            "n_bo_sung": sum(1 for r in mo if r.get("bo_sung")), "n_truc_tiep": sum(1 for r in mo if not r.get("bo_sung")),
            "thang_pct": round(100 * sum(1 for v in q if v > 0) / len(q)) if q else None,
            "lai_tb_dong": round(st.mean(q), 2) if q else None,
            "lai_tb_dang_giu": round(st.mean(giu), 2) if giu else None,
            "mau_nho": len(mo) < MAU_NHO, "bt_ky_vong": BT_KY_VONG.get(key), "phien_ban": sorted({r["phien_ban"] for r in mo})})
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    json.dump(out, open(OUT, "w", encoding="utf8"), ensure_ascii=False, separators=(",", ":"))
    print("so_forward: +%d dòng, tổng %d; đã đóng cửa=%s" % (len(new), len(log), da_dong_cua()))



def moc_review():
    """Đếm số phiên và số lần MỞ LỆNH MUA của từng danh mục (bản không trần), ghi ngày đầu tiên đạt mốc 100 vào state/moc_review.json.
    Lịch nhắc review hằng tuần đọc file này. Mốc đã đạt thì giữ nguyên ngày, không xoá."""
    if not da_dong_cua():
        return
    fn_moc = os.path.join(STATE, "moc_review.json")
    try:
        cu = json.load(open(fn_moc, encoding="utf8"))
    except Exception:
        cu = {}
    out = {"cap_nhat": (datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(hours=7)).date().isoformat(), "moc": 100, "phien_ban": PHIEN_BAN, "danh_muc": {}}
    cu_dm = cu.get("danh_muc") or {}
    for key, ten, fn in DANH_MUC:
        x = dict(cu_dm.get(key) or {}, ten=ten)
        try:
            d = json.load(open(os.path.join(SITE, "data", fn), encoding="utf8"))
        except Exception:
            d = None
        if d and d.get("trang_thai") == "ok":
            for ban, q in (("khong_tran", d.get("khong_tran") or {}), ("co_tran", d)):
                nav, lenh = q.get("nav") or [], q.get("lenh") or []
                if not nav:
                    continue
                dong = [l for l in lenh if l.get("ngay_thoat") and str(l.get("trang_thai", "")).lower().startswith("đã")]
                lai = [l["lai_pct"] for l in dong if l.get("lai_pct") is not None]
                x[ban] = {"tu": nav[0].get("ngay"), "den": nav[-1].get("ngay"), "so_phien": len(nav), "da_mo": len(lenh), "da_dong": len(dong), "dang_giu": len(lenh) - len(dong),
                          "thang": sum(1 for v in lai if v > 0), "lai_tb_lenh": round(st.mean(lai), 2) if lai else None,
                          "lai_pct": nav[-1].get("nav_pct"), "vni_pct": nav[-1].get("vni_pct"), "sut_max": min([v.get("dd") or 0 for v in nav]),
                          "co_phieu_tb": round(st.mean([v.get("co_phieu_pct") or 0 for v in nav]), 1)}
            k = x.get("khong_tran") or x.get("co_tran")
            if k:
                if k["so_phien"] >= 100 and not x.get("dat_100_phien"):
                    x["dat_100_phien"] = k["den"]
                if k["da_mo"] >= 100 and not x.get("dat_100_lenh_mua"):
                    x["dat_100_lenh_mua"] = k["den"]
        x["bt_ky_vong"] = BT_KY_VONG.get(key)
        out["danh_muc"][key] = x
    os.makedirs(STATE, exist_ok=True)
    json.dump(out, open(fn_moc, "w", encoding="utf8"), ensure_ascii=False, indent=1)
    print("moc_review: " + ", ".join("%s %s phiên/%s lệnh mua" % (v["ten"], (v.get("khong_tran") or {}).get("so_phien"), (v.get("khong_tran") or {}).get("da_mo")) for v in out["danh_muc"].values()))


if __name__ == "__main__":
    main()
    try:
        moc_review()
    except Exception as e:
        print("moc_review lỗi, bỏ qua:", e)
