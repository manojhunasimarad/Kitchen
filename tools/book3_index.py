"""Build an index of Book 3 (660 Curries, Raghavan Iyer, Workman 2008) from your own copy of the PDF.

The book is a published, copyrighted cookbook, so the app does NOT store its recipes. This script keeps only
what you need to find a dish in your copy: the title and subtitle, the Indian name, the chapter, the page in
the PDF, the yield, and tags worked out from the ingredient list (diet, main ingredients as pantry keys,
oven/overnight/grill flags, and which of the book's own base recipes it uses). No ingredient lines,
quantities, method or headnotes are written out.

Dishes that need beef, pork, alcohol or gelatine are left out, following the app's food rules.

Usage: python tools/book3_index.py [path/to/660-curries.pdf]   (default: books/660_Curries.pdf, not committed)
Writes data/b3_index.json.
"""
import json
import re
import sys
from pathlib import Path

import pdfplumber

ROOT = Path(__file__).resolve().parent.parent
PDF = sys.argv[1] if len(sys.argv) > 1 else str(ROOT / "books" / "660_Curries.pdf")

BOOK = {"id": 3, "title": "660 Curries", "author": "Raghavan Iyer", "publisher": "Workman Publishing, 2008",
        "note": "A gift. Page numbers are pages of the PDF copy, as shown in a PDF viewer."}

# Chapter openers (PDF page, name). Beef, pork and the beef/lamb/pork opener are skipped entirely.
CHAPTERS = [(21, "Spice blends and pastes"), (98, "Appetizer curries"), (266, "Poultry, game and egg curries"),
            (384, None), (387, None), (419, "Lamb curries (cook with mutton)"), (500, None),
            (538, "Fish and seafood curries"), (657, "Paneer curries"), (718, "Legume curries"),
            (1061, "Vegetable curries"), (1516, "Contemporary curries"), (1607, "Biryani curries"),
            (1649, "Curry cohorts: breads, rice, raitas and sweets"), (1766, None)]

BANNED = re.compile(r"\b(beef|pork|bacon|ham|lard|sausages?|salami|pepperoni|prosciutto|pancetta|chorizo|veal|"
                    r"gelatine?|wine|beer|rum|brandy|whisky|whiskey|vodka|sake|mirin|liqueur|sherry|cognac|"
                    r"tequila|gin)\b", re.I)

# pantry key -> words that show the ingredient in the book's (American) wording
MAIN = {
    "chicken": r"chicken", "mutton": r"\b(lamb|mutton|goat)\b", "mince": r"ground (lamb|chicken|turkey)",
    "fish": r"\b(fish|salmon(?![-‑]\w)|carp|bluefish|pompano|hilsa|tilapia|halibut|cod|catfish|trout|tuna|swordfish|pomfret|mackerel|sardines?|"
            r"snapper|sea bass|flounder|sole)\b",
    "prawns": r"\b(shrimp|prawns?)\b", "eggs": r"\beggs?\b", "paneer": r"\bpaneer\b",
    "potato": r"\bpotato(es)?\b", "cauliflower": r"cauliflower", "spinach": r"spinach", "peas": r"\bpeas\b(?! ?\()",
    "bhindi": r"\bokra\b", "brinjal": r"eggplant", "cabbage": r"cabbage", "carrot": r"carrots?",
    "mushrooms": r"mushrooms?", "capsicum": r"bell peppers?", "beans": r"green beans", "lauki": r"bottle gourd",
    "bittergourd": r"bitter melon", "methi": r"fenugreek leaves", "cucumber": r"cucumbers?",
    "toor": r"pigeon peas|toovar|toor", "moongdal": r"yellow split mung|split hulled green lentils|moong dal",
    "wmoong": r"whole green lentils|mung beans", "chanadal": r"yellow split peas|chana dal",
    "masoor": r"red lentils|masoor", "uraddal": r"white lentils|split hulled black lentils|urad",
    "wurad": r"whole black lentils", "rajma": r"kidney beans", "kchana": r"chickpeas|garbanzo",
    "lobia": r"black-eyed peas", "kalachana": r"black chickpeas|kala chana",
    "coconut": r"shredded (fresh|dried) coconut|coconut \(", "coconutmilk": r"coconut milk",
    "curd": r"yogurt", "cream": r"heavy \(whipping\) cream|half-and-half", "tamarind": r"tamarind",
    "curryleaves": r"curry leaves", "basmati": r"basmati", "rice": r"\brice\b(?!.*basmati)",
    "atta": r"whole wheat flour|chapati flour", "besan": r"chickpea flour", "rava": r"semolina|cream of wheat",
    "tomato": r"tomato", "onion": r"\bonions?\b", "peanuts": r"peanuts", "cashews": r"cashew",
    "sweetcorn": r"\bcorn\b", "saffron": r"saffron", "mustardoil": r"mustard oil", "jaggery": r"jaggery",
}
MAIN = {k: re.compile(v, re.I) for k, v in MAIN.items()}
MEAT = {"chicken", "mutton", "mince", "fish", "prawns"}
VEG_CHAPTERS = {"Spice blends and pastes", "Paneer curries", "Legume curries", "Vegetable curries"}
MEAT_CHAPTERS = {"Poultry, game and egg curries", "Lamb curries (cook with mutton)", "Fish and seafood curries"}
OTHER_NONVEG = re.compile(r"\b(duck|hens?|poultry|crabs?|crabmeat|mussels?|scallops?|lobsters?|clams?|squid|"
                          r"oysters?|turkey|quail|goat|venison|rabbit|anchov(y|ies)|fish sauce)\b", re.I)


def lines_of(page):
    out = []
    for w in page.extract_words(extra_attrs=["fontname", "size"]):
        f, s, t = w["fontname"].split("+")[-1], round(w["size"], 1), round(w["top"])
        if out and abs(out[-1]["top"] - t) < 3 and out[-1]["f"] == f and out[-1]["s"] == s:
            out[-1]["txt"] += " " + w["text"]
        else:
            out.append({"top": t, "f": f, "s": s, "txt": w["text"]})
    return out


def chapter_of(pno):
    name = None
    for p, n in CHAPTERS:
        if pno >= p:
            name = n
    return name


def slug(s):
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")[:60]


def main():
    pdf = pdfplumber.open(PDF)
    heads, body = [], {}
    for i, page in enumerate(pdf.pages):
        pno = i + 1
        ls = lines_of(page)
        body[pno] = ls
        big = [l for l in ls if l["f"] == "LiberationSerif-Bold" and l["s"] == 27.5]
        if big and any(l["f"] == "LiberationSans-Bold" and l["s"] == 11.2 for l in ls):
            heads.append(pno)
    stops = sorted(set(heads + [p for p, _ in CHAPTERS]))
    titles = {}
    out, skipped = [], 0
    for pno in heads:
        nxt = next((p for p in stops if p > pno), len(pdf.pages) + 1)
        ls = body[pno]
        title = " ".join(l["txt"] for l in ls if l["f"] == "LiberationSerif-Bold" and l["s"] == 27.5)
        sub = " ".join(l["txt"] for l in ls if l["f"] == "LiberationSerif-Bold" and l["s"] == 16.9 and l["txt"].isupper())
        alt = next((l["txt"] for l in ls if l["f"] == "LiberationSerif-Bold" and l["s"] == 15.0 and l["top"] < 260), "")
        yld = " ".join(l["txt"] for l in ls if l["f"] == "LiberationSans-Bold" and l["s"] == 11.2)
        ch = chapter_of(pno)
        if ch is None:
            skipped += 1
            continue
        ing = " ".join(l["txt"] for p in range(pno, nxt) for l in body[p]
                       if l["f"].startswith("LiberationSans") and "Italic" in l["f"])
        # "chicken or vegetable stock" has a vegetarian choice, so it doesn't make the dish non-veg
        ing = re.sub(r"chicken or vegetable|vegetable or chicken", "vegetable", ing, flags=re.I)
        text = " ".join(l["txt"] for p in range(pno, nxt) for l in body[p])
        if BANNED.search(title + " " + sub + " " + ing):
            skipped += 1
            continue
        main_keys = [k for k, rx in MAIN.items() if rx.search(ing)]
        if ch in VEG_CHAPTERS:  # a lentil described as "salmon-colored" is not fish
            main_keys = [k for k in main_keys if k not in MEAT]
        nonveg = ch in MEAT_CHAPTERS and not (ch.startswith("Poultry") and re.search(r"\beggs?\b", title, re.I))
        nonveg = nonveg or ch not in VEG_CHAPTERS and bool(set(main_keys) & MEAT) or bool(OTHER_NONVEG.search(title + " " + sub + " " + ing))
        diet = "nonveg" if nonveg else ("egg" if "eggs" in main_keys else "veg")
        flags = []
        # an oven only "to keep warm" (about 200 °F) doesn't count; baking, broiling or a hot oven does
        temps = [int(t) for t in re.findall(r"oven to (\d{3})", text)]
        if any(t >= 300 for t in temps) or re.search(r"\b(bake[sd]?|broil\w*)\b", text, re.I):
            flags.append("oven")
        if re.search(r"overnight|\b(8|12|24) hours", text, re.I):
            flags.append("overnight")
        if re.search(r"\bgrill\b", text, re.I):
            flags.append("grill")
        if re.search(r"pressure cooker", text, re.I):
            flags.append("cooker")
        uses = sorted({u.strip() for u in re.findall(r"([A-Z][\w'’-]*(?: [\w'’-]+){0,5}?) \(see recipe\)", ing)})
        m = re.search(r"(SERVES|MAKES) (.+)", yld)
        rec = {"id": "b3-" + slug(title + (" " + sub if sub else "")), "page": pno, "title": title,
               "sub": sub.capitalize() if sub else "", "alt": alt, "chapter": ch,
               "yield": (m.group(1).capitalize() + " " + m.group(2).lower()) if m else "",
               "diet": diet, "main": [k for k in main_keys if k not in ("onion", "tomato")][:8], "flags": flags,
               "usesNames": uses}
        titles[title.lower()] = rec["id"]
        out.append(rec)
    # link "(see recipe)" names to the book's own base recipes where the title matches
    for r in out:
        links = []
        for u in r.pop("usesNames"):
            k = u.lower()
            hit = titles.get(k) or next((v for t, v in titles.items() if t.endswith(k) or k.endswith(t)), None)
            if hit and hit != r["id"]:
                links.append(hit)
        r["uses"] = sorted(set(links))
    seen = {}
    for r in out:
        if r["id"] in seen:
            seen[r["id"]] += 1
            r["id"] += "-" + str(seen[r["id"]])
        else:
            seen[r["id"]] = 1
    data = {"book": BOOK, "chapters": [n for _, n in CHAPTERS if n], "recipes": out, "leftOut": skipped}
    (ROOT / "data" / "b3_index.json").write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n",
                                                 encoding="utf-8", newline="\n")
    print(len(out), "dishes indexed;", skipped, "left out (beef, pork, alcohol or front/back matter)")


if __name__ == "__main__":
    main()
