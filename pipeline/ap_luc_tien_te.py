"""ap_luc_tien_te.py — "Áp lực tiền tệ trong nước" (0–100%) -> dash_out/ap_luc_tien_te.json   (v123)

Bốn chỉ báo, mỗi chỉ báo có TIẾN ĐỘ 0–1 (đạt ngưỡng = 1), điểm = bình quân × 100:
  lai  : max( Liên ngân hàng 3 tháng tăng trong 13 tuần / 1,0 điểm ,  (qua đêm TB 4 tuần − TB 26 tuần) / 1,0 điểm )
  y10  : TPCP 10 năm tăng trong 26 tuần / 0,5 điểm
  vq   : (vòng quay tiền chờ mua − 5) / 2,5      (quý, công bố trễ 35 ngày)
  tien : −(tiền nhà đầu tư tại CTCK so với quý trước) / 10%   (quý, trễ 35 ngày)
Bảng lịch sử: các tuần từ 6/2018 chia theo điểm, VN-Index 26 tuần (130 phiên) sau, sụt tối đa trong 26 tuần, xác suất sụt >= 10%.
Điểm là ĐỒNG HỒ ÁP LỰC TIỀN TỆ, không phải tín hiệu đỉnh/đáy (điểm cao cũng xuất hiện ở đáy 11/2022, 3/2026).
Nguồn: state/lai_suat.csv, site/data/lai_suat.json (y10), dash_out/tien_cho.json, VN-Index (vi_mo_du_bao.n_vni).
Biến môi trường thử: ATL_VNI_FILE (CSV date,c). Lỗi VN-Index: giữ bảng lịch sử của lượt trước.
Log: ap_luc_tien_te: điểm p% · lai a% y10 b% vq c% tien d%"""
import datetime as dt, json, os, sys
import numpy as np, pandas as pd

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
OUT = os.path.join(HERE, "dash_out", "ap_luc_tien_te.json")
VUNG = [(0, 40, "Thấp"), (40, 60, "Trung bình"), (60, 80, "Cao"), (80, 101, "Rất cao")]
LOI = {
    "Thấp": "Nền tiền tệ chưa gây áp lực. Có thể giữ tỷ trọng theo nhiệt kế.",
    "Trung bình": "Áp lực tiền tệ đang hình thành. Chưa cần phòng thủ, nhưng không tăng margin.",
    "Cao": "Giảm margin, không đuổi giá.",
    "Rất cao": "Không dùng margin, hạ tỷ trọng, chỉ giữ mã mạnh.",
}


def f(x, d=2, dau=False):
    t = ("%." + str(d) + "f") % abs(x)
    t = t.replace(".", ",")
    return ("+" if x > 0 else "−" if x < 0 else "") + t if dau else ("−" if x < 0 else "") + t


def nhan(d):
    for a, b, t in VUNG:
        if a <= d < b:
            return t
    return "Rất cao"


def quy_end(s):
    y, k = int(s[:4]), int(s[-1])
    return pd.Timestamp(y, 3 * k, 1) + pd.offsets.MonthEnd(0)


def tuan():
    ls = pd.read_csv(os.path.join(HERE, "state", "lai_suat.csv"), parse_dates=["date"]).set_index("date").sort_index()
    j = json.load(open(os.path.join(HERE, "..", "site", "data", "lai_suat.json"), encoding="utf8"))
    y = pd.Series({pd.Timestamp(r["d"]): r["y10"] for r in j["tuan"] if r.get("y10") is not None}).sort_index()
    W = ls.copy()
    W["y10"] = y.reindex(W.index, method="nearest", tolerance=pd.Timedelta(days=6))
    W["pA"] = ((W.m3 - W.m3.shift(13)) / 1.0).clip(0, 1)
    W["pB"] = ((W.on.rolling(4).mean() - W.on.rolling(26).mean()) / 1.0).clip(0, 1)
    W["p_lai"] = W[["pA", "pB"]].max(axis=1)
    W["d_y10"] = W.y10 - W.y10.shift(26)
    W["p_y10"] = (W.d_y10 / 0.5).clip(0, 1)
    T = json.load(open(os.path.join(HERE, "dash_out", "tien_cho.json"), encoding="utf8"))
    Q = pd.DataFrame({"quy": T["quy"], "tien": T["tien"], "vq": T["vq"]})
    Q["pub"] = Q.quy.map(quy_end) + pd.Timedelta(days=35)
    Q["d_tien"] = Q.tien / Q.tien.shift(1) - 1
    Q["p_vq"] = ((Q.vq - 5) / 2.5).clip(0, 1)
    Q["p_tien"] = (-Q.d_tien / 0.10).clip(0, 1)
    Qi = Q.set_index("pub")
    for c in ["quy", "tien", "vq", "d_tien", "p_vq", "p_tien"]:
        W[c] = Qi[c].reindex(W.index, method="ffill")
    W = W[W.index >= "2018-06-01"].dropna(subset=["p_lai", "p_y10", "p_vq", "p_tien"]).copy()
    W["score"] = W[["p_lai", "p_y10", "p_vq", "p_tien"]].mean(axis=1) * 100
    return W, j


def lich_su(W):
    from vi_mo_du_bao import n_vni
    v = n_vni().dropna()
    v.index = pd.to_datetime(v.index)
    v = v.sort_index()
    idx = v.index

    def f(d):
        i = idx.searchsorted(d, side="right") - 1
        j = i + 130
        if i < 0 or j >= len(v):
            return np.nan, np.nan
        return v.iloc[j] / v.iloc[i] - 1, v.iloc[i + 1:j + 1].min() / v.iloc[i] - 1
    r = [f(d) for d in W.index]
    W["f26"] = [a for a, _ in r]
    W["m26"] = [b for _, b in r]
    X = W.dropna(subset=["f26"])
    nen = float(X.f26.mean())
    rows = []
    for a, b, t in VUNG:
        S = X[(X.score >= a) & (X.score < b)]
        rows.append({"vung": "%d–%d%%" % (a, min(b, 100)), "a": a, "b": min(b, 100), "n": int(len(S)),
                     "f26": round(float(S.f26.mean()) * 100, 1) if len(S) else None,
                     "mdd": round(float(S.m26.mean()) * 100, 1) if len(S) else None,
                     "p10": round(float((S.m26 <= -0.10).mean()) * 100) if len(S) else None})
    return rows, round(nen * 100, 1), int(len(X))


def main():
    W, j = tuan()
    L = W.iloc[-1]
    diem = int(round(float(L.score)))
    cu = False
    try:
        bang, nen, n_tuan = lich_su(W)
    except Exception as e:
        print("ap_luc_tien_te: VN-Index lỗi (%s), giữ bảng cũ" % str(e)[:80])
        old = json.load(open(OUT, encoding="utf8")) if os.path.exists(OUT) else {}
        bang, nen, n_tuan, cu = old.get("bang") or [], old.get("nen_f26"), old.get("n_tuan"), True
    vung = nhan(diem)
    for r in bang:
        r["hien_tai"] = r["a"] <= diem < r["b"] or (r["b"] == 100 and diem == 100)
    zr = next((r for r in bang if r.get("hien_tai")), None)
    d = lambda x: x.strftime("%Y-%m-%d")
    use_a = float(L.pA) >= float(L.pB)
    ky_q = str(L.quy)
    cb = [
        {"ma": "lai", "ten": "Lãi suất liên ngân hàng",
         "mo_ta": "Căng khi 3 tháng tăng ≥ 1,0 điểm/13 tuần hoặc qua đêm cao hơn TB 6 tháng ≥ 1,0",
         "gt": f(float(L.m3 - W.m3.iloc[-14]) if use_a else float(W.on.iloc[-4:].mean() - W.on.iloc[-26:].mean()), 2, True) + " / 1,0 điểm",
         "ky": d(W.index[-1]), "td": round(float(L.p_lai), 2)},
        {"ma": "y10", "ten": "TPCP 10 năm", "mo_ta": "Tăng ≥ 0,5 điểm trong 26 tuần",
         "gt": f(float(L.d_y10), 2, True) + " / 0,5 điểm · " + f(float(L.y10), 2) + "%", "ky": d(W.index[-1]), "td": round(float(L.p_y10), 2)},
        {"ma": "vq", "ten": "Vòng quay tiền chờ mua", "mo_ta": "Nóng khi từ 7,5 lần; lạnh dưới 5",
         "gt": f(float(L.vq), 1) + " lần", "ky": ky_q, "td": round(float(L.p_vq), 2)},
        {"ma": "tien", "ten": "Tiền nhà đầu tư tại CTCK", "mo_ta": "Xấu khi giảm so với quý trước (đủ khi giảm ≥ 10%)",
         "gt": f(float(L.d_tien) * 100, 0, True) + "% · " + f(float(L.tien) / 1000, 1) + "k tỷ", "ky": ky_q, "td": round(float(L.p_tien), 2)},
    ]
    for c in cb:
        c["mau"] = "xanh" if c["td"] < 0.3 else ("vang" if c["td"] < 0.7 else "do")
    kl = "Áp lực tiền tệ trong nước %d%%." % diem
    if zr and zr.get("f26") is not None and nen is not None:
        kl += " Vùng %s: 26 tuần sau VN-Index trung bình %s%% (nền %s%%), sụt tối đa trung bình %s%%. %s" % (
            zr["vung"], f(zr["f26"], 1, True), f(nen, 1, True), f(zr["mdd"], 1), LOI[vung])
    else:
        kl += " " + LOI[vung]
    out = {"cap_nhat": dt.date.today().isoformat(), "ngay": d(W.index[-1]), "diem": diem, "vung": vung,
           "phu": {"Thấp": "Vùng thấp · nền tiền tệ dễ thở", "Trung bình": "Vùng trung bình · chưa phải tín hiệu bán",
                   "Cao": "Vùng cao · chưa phải tín hiệu bán", "Rất cao": "Vùng rất cao · phòng thủ"}[vung],
           "chi_bao": cb, "bang": bang, "nen_f26": nen, "n_tuan": n_tuan, "ket_luan": kl, "cu": cu,
           "ghi_chu": "Điểm cao cũng xuất hiện ở các đáy (11/2022, 3/2026): đây là áp lực tiền tệ, không báo đỉnh. Mẫu ~4–5 đợt, chỉ để tham khảo."}
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    json.dump(out, open(OUT, "w", encoding="utf8"), ensure_ascii=False)
    print("ap_luc_tien_te: điểm %d%% · lai %d%% y10 %d%% vq %d%% tien %d%%" % (diem, *[round(c["td"] * 100) for c in cb]))


if __name__ == "__main__":
    main()
