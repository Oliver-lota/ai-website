#!/usr/bin/env python3
"""Safnar bjórverði af vefsíðum bara - ókeypis, án AI, bara Python staðalsafn.

Notkun (úr rót verkefnisins):
    py tools/collect.py                 # allir barir í tools/sources.json
    py tools/collect.py "American Bar"  # einn bar (hluti af nafni)

Fyrir hvern bar sækir skriptan síðurnar sem eru skráðar í sources.json (og
fylgir hlekkjum sem líta út eins og matseðill/drykkir, eitt skref), hreinsar
HTML í texta og leitar að línum þar sem bjór kemur fyrir ásamt verði í kr.

Skriptan breytir EKKI bars.js. Hún skrifar tillögur í tools/out/candidates.json
og prentar þær; maður (eða Claude) fer yfir og færir staðfest verð í bars.js.
Þetta er viljandi: heuristic getur rekist á kokteila, vín og happy hour.
"""
import html
import json
import re
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent
UA = "ai-website-learning-project (price check; contact via repo owner)"
DELAY = 1.0  # sekúndur milli beiðna - kurteisi við vefþjóna

BEER_WORDS = re.compile(
    r"\b(gull|tuborg|viking|boli|carlsberg|kaldi|thule|einst[öo]k|bjór|beer|draft|draught|tap|krana|"
    r"lager|pils|pilsner|ipa|ale|stout|guinness|heineken|corona|erdinger)\b",
    re.I,
)
SKIP_WORDS = re.compile(r"\b(cocktail|kokteil|wine|vín|martini|spritz|mule|whisk|vodka|gin|rum|shot)\b", re.I)
HAPPY = re.compile(r"happy\s*hour|gleðistund|glaðastund", re.I)
PRICE = re.compile(r"(?<![\d.,])(\d{1,2}[.,]\d{3}|\d{3,4})\s*(?:kr\.?|isk|,-|\.-)(?![a-zA-Z])", re.I)
PRICE_ONLY = re.compile(r"^\s*(\d{1,2}[.,]\d{3}|\d{3,4})\s*(?:kr\.?|isk|,-|\.-)?\s*$", re.I)
MENU_LINK = re.compile(r"menu|matse|drink|drykk|bj[oó]r|beer|bar|food|krana|tap", re.I)


def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept-Language": "is,en;q=0.8"})
    with urllib.request.urlopen(req, timeout=20) as r:
        ctype = r.headers.get("Content-Type", "")
        raw = r.read(3_000_000)
        enc = re.search(r"charset=([\w-]+)", ctype)
        return raw.decode(enc.group(1) if enc else "utf-8", errors="replace"), r.geturl(), ctype


def clean(page):
    page = re.sub(r"(?is)<(script|style|noscript|svg)[^>]*>.*?</\1>", " ", page)
    links = re.findall(r'(?is)<a[^>]+href="([^"]+)"[^>]*>(.*?)</a>', page)
    text = html.unescape(re.sub(r"(?s)<[^>]+>", "\n", page))
    lines = [re.sub(r"\s+", " ", l).strip() for l in text.split("\n")]
    return [l for l in lines if l], links


def to_int(s):
    return int(re.sub(r"[.,]", "", s))


def candidates(lines):
    """Finnur (samhengi, verð). Verð má vera á sömu línu eða línu á eftir nafni."""
    out = []
    for i, line in enumerate(lines):
        m = PRICE.search(line)
        ctx = line
        if not m and PRICE_ONLY.match(line) and i > 0:
            m = PRICE_ONLY.match(line)
            ctx = " / ".join(lines[max(0, i - 2) : i]) + " / " + line
        if not m:
            continue
        price = to_int(m.group(1))
        if not 500 <= price <= 4000:
            continue
        window = ctx if ctx != line else " ".join(lines[max(0, i - 1) : i + 1])
        if not BEER_WORDS.search(window):
            continue
        out.append({"price": price, "context": window[:160], "skip": bool(SKIP_WORDS.search(window)) and not re.search(r"beer|bjór|krana|draft", window, re.I)})
    # happy hour-samhengi: leitum að nálægri fyrirsögn
    happy_idx = [i for i, l in enumerate(lines) if HAPPY.search(l)]
    for c in out:
        c["near_happy_hour"] = any(c["context"][:30] in " ".join(lines[max(0, h - 1) : h + 12]) for h in happy_idx)
    return out


def scan_bar(bar):
    seen, results, notes = set(), [], []
    queue = [(u, 0) for u in bar["urls"]]
    while queue:
        url, depth = queue.pop(0)
        if url in seen:
            continue
        seen.add(url)
        try:
            time.sleep(DELAY)
            page, final, ctype = fetch(url)
        except Exception as e:  # noqa: BLE001 - viljandi vítt, við viljum halda áfram
            notes.append(f"{url}: villa {type(e).__name__}: {str(e)[:60]}")
            continue
        if "pdf" in ctype.lower():
            notes.append(f"{final}: PDF - þarf að lesa handvirkt")
            continue
        lines, links = clean(page)
        found = candidates(lines)
        notes.append(f"{final}: {len(lines)} textalínur, {len(found)} verðtillögur")
        for c in found:
            c["url"] = final
        results += found
        if len(lines) < 25:
            notes.append(f"  (fáar textalínur - síðan er líklega teiknuð með JavaScript)")
        if depth == 0:
            for href, label in links:
                label = re.sub(r"<[^>]+>", "", label)
                full = urllib.parse.urljoin(final, html.unescape(href))
                same = urllib.parse.urlparse(full).netloc.replace("www.", "") == urllib.parse.urlparse(final).netloc.replace("www.", "")
                if same and MENU_LINK.search(href + " " + label) and full not in seen and not full.endswith((".jpg", ".png", ".webp")):
                    if full.lower().endswith(".pdf"):
                        notes.append(f"{full}: PDF-matseðill - þarf að lesa handvirkt")
                    elif len(queue) < 8:
                        queue.append((full, 1))
    return results, notes


def main():
    sources = json.loads((ROOT / "sources.json").read_text(encoding="utf-8"))
    only = sys.argv[1].lower() if len(sys.argv) > 1 else None
    report = {}
    for bar in sources:
        if only and only not in bar["name"].lower():
            continue
        print(f"\n=== {bar['name']} ===")
        res, notes = scan_bar(bar)
        for n in notes:
            print("  ·", n)
        seen_ctx = set()
        for c in res:
            key = (c["context"], c["price"])
            if key in seen_ctx or c["skip"]:
                continue
            seen_ctx.add(key)
            tag = " [HAPPY HOUR?]" if c["near_happy_hour"] else ""
            print(f"  {c['price']:>5} kr  {c['context'][:100]}{tag}")
        report[bar["name"]] = {"candidates": res, "notes": notes}
    out = ROOT / "out"
    out.mkdir(exist_ok=True)
    (out / "candidates.json").write_text(json.dumps(report, ensure_ascii=False, indent=1), encoding="utf-8")
    print("\nSkrifaði tools/out/candidates.json (tillögur - fara yfir áður en bars.js er breytt).")


if __name__ == "__main__":
    main()
