import json, time, urllib.request, calendar
def ts(s): return calendar.timegm(time.strptime(s, "%Y-%m-%d"))
for name, u in (("vnd", "https://dchart-api.vndirect.com.vn/dchart/history?resolution=D&symbol=%s&from=%d&to=%d"),
                ("vps", "https://histdatafeed.vps.com.vn/tradingview/history?symbol=%s&resolution=1D&from=%d&to=%d"),
                ("dnse", "https://services.entrade.com.vn/chart-api/v2/ohlcs/stock?symbol=%s&resolution=1D&from=%d&to=%d")):
    for s in ("VNINDEX", "REE", "FPT"):
        uu = u.replace("ohlcs/stock", "ohlcs/index") if s == "VNINDEX" else u
        try:
            j = json.load(urllib.request.urlopen(urllib.request.Request(uu % (s, ts("2006-01-01"), ts("2012-12-31")), headers={"User-Agent": "Mozilla/5.0"}), timeout=20))
            t = j.get("t") or []
            print(name, s, len(t), time.strftime("%F", time.gmtime(int(t[0]))) if t else "-", time.strftime("%F", time.gmtime(int(t[-1]))) if t else "-")
        except Exception as e:
            print(name, s, "LOI", repr(e)[:80])
H = {"User-Agent": "Mozilla/5.0", "Referer": "https://trading.vietcap.com.vn/", "Origin": "https://trading.vietcap.com.vn", "Content-Type": "application/json"}
for s in ("VNINDEX", "REE"):
    try:
        j = json.load(urllib.request.urlopen(urllib.request.Request("https://trading.vietcap.com.vn/api/chart/OHLCChart/gap-chart", data=json.dumps({"timeFrame": "ONE_DAY", "symbols": [s], "to": ts("2012-12-31"), "countBack": 2000}).encode(), headers=H), timeout=30))
        t = j[0]["t"]; print("vietcap", s, len(t), time.strftime("%F", time.gmtime(int(t[0]))), time.strftime("%F", time.gmtime(int(t[-1]))))
    except Exception as e:
        print("vietcap", s, "LOI", repr(e)[:80])
