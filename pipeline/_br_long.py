import json, time, sys, csv, urllib.request, statistics as st
from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0, "pipeline")
def get(url, to=30):
    return json.loads(urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"}), timeout=to).read())
F, N = 1136073600, int(time.time())  # tu 2006
def one(s):
    for src in ("https://histdatafeed.vps.com.vn/tradingview/history?symbol=%s&resolution=1D&from=%d&to=%d",):
        for k in range(3):
            try:
                j = get(src % (s, F, N))
                if j.get("t"):
                    return s, {time.strftime("%Y-%m-%d", time.gmtime(int(t) + 25200)): float(c) for t, c in zip(j["t"], j["c"]) if c}
                break
            except Exception:
                time.sleep(2)
    return s, {}
syms = [r["symbol"] for r in csv.DictReader(open("pipeline/hose_sectors.csv", encoding="utf8"))]
with ThreadPoolExecutor(6) as ex:
    P = dict(ex.map(one, syms))
_, V = one("VNINDEX")
D = sorted(V); n = len(D); X = [V[d] for d in D]; ix = {d: i for i, d in enumerate(D)}
print("VNINDEX", D[0], D[-1], n, "| ma co du lieu", sum(bool(v) for v in P.values()), "/", len(syms))
W = (20, 50, 100, 200); R = (30, 25, 20)
cnt = {w: [[0, 0] for _ in range(n)] for w in W}; rc = {r: [0] * n for r in R}; rt = [0] * n; fw = [[] for _ in range(n)]
for s, pr in P.items():
    ds = sorted(d for d in pr if d in ix)
    c = [pr[d] for d in ds]
    if len(c) < 30: continue
    acc = [0.0]
    for x in c: acc.append(acc[-1] + x)
    ag = al = 0.0
    for j, d in enumerate(ds):
        i = ix[d]
        for w in W:
            if j >= w - 1:
                cnt[w][i][1] += 1; cnt[w][i][0] += c[j] > (acc[j + 1] - acc[j + 1 - w]) / w
        if j:
            u = max(c[j] - c[j - 1], 0); dn = max(c[j - 1] - c[j], 0)
            if j <= 14: ag += u / 14; al += dn / 14
            else: ag = (ag * 13 + u) / 14; al = (al * 13 + dn) / 14
            if j >= 30:
                rsi = 100.0 if al == 0 else 100 - 100 / (1 + ag / al)
                rt[i] += 1
                for r in R: rc[r][i] += rsi < r
        if j + 11 < len(c) and c[j + 1] > 0:
            fw[i].append(c[j + 11] / c[j + 1] - 1)
MIN = 50
M = {w: [100 * a / b if b >= MIN else None for a, b in cnt[w]] for w in W}
Q = {r: [100 * rc[r][i] / rt[i] if rt[i] >= MIN else None for i in range(n)] for r in R}
med = [100 * st.median(f) if len(f) >= MIN else None for f in fw]
f10 = [100 * (X[i + 11] / X[i + 1] - 1) if i + 11 < n else None for i in range(n)]
dip = [100 * (min(X[i + 2:i + 12]) / X[i + 1] - 1) if i + 11 < n else None for i in range(n)]
start = next(i for i in range(n) if M[50][i] is not None)
print("bat dau tinh tu", D[start])
base = [i for i in range(start, n) if f10[i] is not None and med[i] is not None]
def summ(I):
    a = [f10[i] for i in I]; b = [med[i] for i in I]; q = [dip[i] for i in I]
    return "n=%3d | VNI10 tb %+5.1f%% lai %3.0f%% xau nhat %+6.1f | ma giua %+5.1f%% lai %3.0f%% | sut them tb %+5.1f" % (
        len(I), st.mean(a), 100 * sum(x > 0 for x in a) / len(a), min(a), st.mean(b), 100 * sum(x > 0 for x in b) / len(b), st.mean(q))
print("NEN (moi phien)", summ(base))
def events(cond, exit_=False, gap=10):
    I = []; prev = False; last = -999
    for i in range(start, n):
        c = cond(i)
        if c is None: continue
        hit = (prev and not c) if exit_ else (c and not prev)
        prev = c
        if hit and i - last >= gap:
            last = i
            if f10[i] is not None and med[i] is not None: I.append(i)
    return I
def lt(S, v): return lambda i: None if S[i] is None else S[i] < v
def ge(S, v): return lambda i: None if S[i] is None else S[i] >= v
def both(a, b): return lambda i: None if a(i) is None or b(i) is None else (a(i) and b(i))
tests = []
for r in R:
    for v in (5, 10, 15, 20, 30, 40, 50):
        tests.append(("RSI<%d >= %d%% ma" % (r, v), ge(Q[r], v)))
for w in W:
    for v in (5, 10, 15, 20):
        tests.append(("%%tren MA%d < %d" % (w, v), lt(M[w], v)))
for v, a, b in ((30, 10, 10), (30, 20, 20), (20, 10, 10), (20, 20, 20), (15, 20, 20)):
    tests.append(("RSI<30>=%d & MA50<%d & MA200<%d" % (v, a, b), both(ge(Q[30], v), both(lt(M[50], a), lt(M[200], b)))))
for name, c in tests:
    for tag, ex in (("vao vung", False), ("ra khoi vung", True)):
        I = events(c, ex)
        if len(I) < 4: continue
        xa = [i for i in I if D[i] < "2017-01-01"]; old = [i for i in I if "2017-01-01" <= D[i] < "2023-07-01"]; new = [i for i in I if D[i] >= "2023-07-01"]
        ok = lambda J: "%d/%d" % (sum(f10[i] > 0 for i in J), len(J))
        print("%-34s %-12s %s | VNI lai 2007-16 %s, 2017-6/23 %s, tu7/23 %s" % (name, tag, summ(I), ok(xa), ok(old), ok(new)))
print("\n=== CAC DOT GIAM >=15% (dinh -> day) ===")
def stat(a, b):
    out = []
    for w in (20, 50, 200):
        z = [(M[w][i], D[i]) for i in range(a, b + 1) if M[w][i] is not None]
        out.append("MA%d min %s" % (w, "%.0f%%" % min(z)[0] if z else "-"))
    for r in (30, 20):
        z = [Q[r][i] for i in range(a, b + 1) if Q[r][i] is not None]
        out.append("RSI<%d max %s" % (r, "%.0f%%" % max(z) if z else "-"))
    return " ".join(out)
pk = tr = 0; i = 1; inn = False
def emit(p, t):
    dd = 100 * (X[t] / X[p] - 1); m = t - p
    at = "tai day: MA50 %s MA200 %s RSI<30 %s" % tuple("-" if v is None else "%.0f%%" % v for v in (M[50][t], M[200][t], Q[30][t]))
    w20 = 100 * min(X[k] / X[max(k - 20, 0)] - 1 for k in range(p, t + 1))
    fwd = 100 * (X[min(t + 10, n - 1)] / X[t] - 1)
    print("%s -> %s | %+.0f%% trong %3d phien | 20 phien xau nhat %+.0f%% | %s | %s | 10p sau day %+.1f%%" % (D[p], D[t], dd, m, w20, at, stat(p, min(t + 5, n - 1)), fwd))
while i < n:
    if not inn:
        if X[i] > X[pk]: pk = i
        elif X[i] <= X[pk] * 0.85: inn = True; tr = i
    else:
        if X[i] < X[tr]: tr = i
        elif X[i] >= X[tr] * 1.15: emit(pk, tr); inn = False; pk = i
    i += 1
if inn: emit(pk, tr)
print("\nHien tai", D[-1], "MA20 %.0f MA50 %.0f MA200 %.0f | RSI<30 %.1f <25 %.1f <20 %.1f" % (M[20][-1], M[50][-1], M[200][-1], Q[30][-1], Q[25][-1], Q[20][-1]))

print("\n=== QUA BAN TOAN SAN ===")
for r in (30,):
    for v in (60, 70, 80, 90):
        days = [i for i in range(start, n) if Q[r][i] is not None and Q[r][i] >= v]
        eps = []
        for i in days:
            if eps and i - eps[-1][-1] <= 10: eps[-1].append(i)
            else: eps.append([i])
        print("RSI<%d >= %d%%: %d phien, %d dot" % (r, v, len(days), len(eps)))
        for e in eps:
            a = e[0]; pk_ = max(e, key=lambda i: Q[r][i])
            def fwd(i, h): return "%+.1f%%" % (100 * (X[i + h] / X[i] - 1)) if i + h < n else "-"
            low = min(X[a:min(a + 61, n)])
            print("   %s..%s dinh %.0f%% | tu phien dau: VNI10 %s VNI20 %s VNI60 %s | con giam them %.0f%%" % (D[a], D[e[-1]], Q[r][pk_], fwd(a, 10), fwd(a, 20), fwd(a, 60), 100 * (low / X[a] - 1)))
