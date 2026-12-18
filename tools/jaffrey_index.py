"""Build an index of Madhur Jaffrey's Indian Cookery (40th anniversary edition, Bloomsbury 2023) from your own PDF.

Works like tools/book3_index.py does for 660 Curries. The book is a published, copyrighted cookbook, so nothing
from it is stored except what you need to find a dish in your copy and filter by it: the page in the PDF, the main
pantry items and oven/grill/overnight flags worked out from the ingredient list and method, and which of the
book's own base recipes a dish relies on (Garam masala, Ghee, Tandoori-style chicken). No ingredient lines,
quantities, method or headnotes are written out. The library already lists the book's dishes from the recipe zips;
tools/merge_shelf.py folds this index into those entries.

Dishes that need beef or pork are left out, following the app's food rules.

Needs pdftotext (poppler-utils): calibre made this PDF, and most PDF libraries lose its 'fi', 'ft' and 'Th'
ligatures, so words like "often" and "This" come out broken. pdftotext reads them.

Usage: python tools/jaffrey_index.py [path/to/Indian_Cookery.pdf]   (default: books/Indian_Cookery.pdf, not committed)
Writes data/jaffrey_index.json.
"""
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PDF = sys.argv[1] if len(sys.argv) > 1 else str(ROOT / "books" / "Indian_Cookery.pdf")

BOOK = {"code": "jaffrey", "title": "Indian Cookery", "author": "Madhur Jaffrey",
        "edition": "40th anniversary edition, Bloomsbury 2023 (eBook ISBN 978-1-5266-5902-6)", "pages": 357,
        "note": "Page numbers are pages of the owner's PDF copy, as shown in a PDF viewer."}

# Chapter openers in the PDF (page, name). Front matter before page 30 holds the spice notes and techniques.
CHAPTERS = [(13, "Spices, seasoning & flavourings"), (23, "Techniques"), (28, None),
            (30, "Chapter 1: Soups, snacks & savouries"), (61, "Chapter 2: Meat"),
            (110, "Chapter 3: Poultry & eggs"), (155, "Chapter 4: Fish"), (179, "Chapter 5: Vegetables"),
            (228, "Chapter 6: Pulses"), (255, "Chapter 7: Breads"), (272, "Chapter 8: Rice"),
            (307, "Chapter 9: Relishes, chutneys & pickles"), (329, "Chapter 10: Sweets"), (341, None)]

# Base recipes that sit inside the spice notes and techniques pages rather than on a page of their own.
BASES = [{"title": "Garam Masala", "alt": "", "page": 18, "type": "spice-blends-basics", "yield": "Makes about 3 tablespoons"},
         {"title": "Clarified Butter", "alt": "Ghee", "page": 23, "type": "spice-blends-basics", "yield": ""}]

BANNED = re.compile(r"\b(beef|pork|bacon|ham|lard|sausages?|chipolatas?|salami|veal|gelatine?|wine|beer|rum|"
                    r"brandy|whisky|vodka|sherry|liqueur)\b", re.I)

# pantry key -> the book's (British) wording
MAIN = {
    "chickenbl": r"boned(?:,? skinned)? chicken|chicken (?:breasts?|thighs?)(?:,? boned)?|boneless chicken",
    "chicken": r"\bchicken\b(?! stock| breasts?| thighs?)", "mutton": r"\b(lamb|mutton|goat|kid)\b(?! stock)",
    "mince": r"\bmince\b|minced (lamb|meat|chicken)",
    "fish": r"\b(fish|plaice|cod|haddock|halibut|salmon|mackerel|sole|trout|pomfret|sardines?|monkfish)\b(?! stock)",
    "prawns": r"\bprawns?\b|\bshrimps?\b", "eggs": r"\beggs?\b", "paneer": r"\bpaneer\b",
    "potato": r"\bpotato(es)?\b", "cauliflower": r"cauliflower", "spinach": r"spinach", "peas": r"\bpeas\b",
    "bhindi": r"\bokra\b", "brinjal": r"aubergines?", "cabbage": r"cabbage", "carrot": r"carrots?",
    "mushrooms": r"mushrooms?", "capsicum": r"\b(red|green|yellow|sweet) peppers?\b", "beans": r"green beans|french beans",
    "methi": r"(fresh|dried) fenugreek leaves|fenugreek greens", "cucumber": r"cucumbers?",
    "toor": r"toovar|toor|arhar|pigeon peas", "moongdal": r"moong dal|hulled,? split mung|split mung",
    "wmoong": r"whole green lentils|whole moong|sabut moong", "chanadal": r"chana dal|yellow split peas",
    "masoor": r"red split lentils|red lentils|masoor", "uraddal": r"urad dal", "wurad": r"whole urad|sabut urad",
    "rajma": r"kidney beans", "kchana": r"chickpeas|chick peas", "lobia": r"black-eyed (beans|peas)",
    "coconut": r"coconut(?! milk)", "coconutmilk": r"coconut milk", "curd": r"yogh?urt", "milk": r"\bmilk\b(?! powder)",
    "cream": r"(single|double|whipping) cream", "paneer2": r"fresh indian cheese", "tamarind": r"tamarind",
    "curryleaves": r"curry leaves", "basmati": r"basmati", "ricefl": r"rice flour", "rice": r"\brice\b(?! flour)", "atta": r"chapati flour|wholemeal flour|\batta\b|\bata\b",
    "maida": r"plain (white )?flour", "besan": r"gram flour|chickpea flour|\bbesan\b", "rava": r"semolina",
    "shavige": r"vermicelli", "peanuts": r"peanuts", "cashews": r"cashew", "almonds": r"almonds?",
    "raisins": r"raisins|sultanas", "sweetcorn": r"sweetcorn", "saffron": r"saffron", "mustardoil": r"mustard oil",
    "jaggery": r"jaggery", "sesame": r"sesame seeds", "poppy": r"poppy seeds", "mint": r"\bmint\b", "lemon": r"lemon|lime",
    "ghee": r"\bghee\b", "butter": r"\bbutter\b",
}
MAIN = {k: re.compile(v, re.I) for k, v in MAIN.items()}
MEAT = {"chicken", "chickenbl", "mutton", "mince", "fish", "prawns"}
OTHER_NONVEG = re.compile(r"\b(mussels?|crabs?|squid|lobsters?|clams?|scallops?|oysters?|duck|turkey|quail|anchov(y|ies))\b", re.I)
# stock that makes a dish non-veg unless the book offers water or vegetable stock instead
MEAT_STOCK = re.compile(r"(?<!water, or )(?<!water or )\b(chicken|meat|lamb|fish) stock\b(?![^.;]*?\bor (water|vegetable stock)\b)", re.I)
# an oven, grill or bake step the book offers only as an alternative ("If you prefer, you could put the pan in an oven")
OPTIONAL = re.compile(r"\b(if you prefer|could also|could put|could be|may also|alternatively|keep(s)? warm|to warm|re-?heat(ed)?)\b", re.I)
# Checked against the book: steps the regexes read wrongly. Poppadums can be fried, grilled or microwaved; the grill
# in Mughlai chicken only toasts the almond garnish (a dry pan does the same).
FLAGS_FIX = {"POPPADUMS": [], "MUGHLAI CHICKEN WITH ALMONDS & SULTANAS": []}


def pages_of(pdf):
    txt = subprocess.run(["pdftotext", "-enc", "UTF-8", pdf, "-"], check=True, capture_output=True, text=True).stdout
    return [""] + txt.split("\f")  # pages[n] is PDF page n


def key(s):
    return re.sub(r"[^a-z0-9]", "", s.lower().replace("&", "and"))


def heading(page):
    """The upper-case title at the top of a recipe page. A title can run over two lines, and the Indian name or the
    first words of the headnote sometimes share its last line ("SEMOLINA HALVA Sooji ka halva")."""
    ls = [l.strip() for l in page.splitlines() if l.strip()]
    h = []
    for l in ls:
        if re.match(r"^[\d½¼¾⅓⅔⅛]", l):
            break
        words = l.split()
        caps = 0
        while caps < len(words) and words[caps] == words[caps].upper() and (re.search("[A-Z]", words[caps]) or words[caps] in "&,–-"):
            caps += 1
        if caps:
            h.append(" ".join(words[:caps]))
        if caps < len(words):
            break
    return " ".join(h)


def slug(s):
    return re.sub(r"[^a-z0-9]+", "-", s.lower().replace("’", "")).strip("-")[:60]


def title_case(h):
    small = {"with", "and", "in", "of", "a", "the", "on", "for", "or"}
    ws = h.title().replace("’S ", "’s ").split()
    return " ".join(w if i == 0 or w.lower() not in small else w.lower() for i, w in enumerate(ws))


def dish_type(ch, title, diet, main):
    """The library's dish type, from the book's chapter and the title (the recipe zips got about 15 of these wrong:
    soups filed as chicken, cauliflower dishes as starters, the lamb biryani as a lamb curry)."""
    t = title.lower()
    m = re.match(r"Chapter (\d+)", ch)
    n = int(m.group(1)) if m else 0
    if "soup" in t:
        return "soups"
    if n == 1:
        if diet != "nonveg":
            return "snacks-starters"
        return "fish-seafood" if {"fish", "prawns"} & set(main) else "chicken-poultry" if {"chicken", "chickenbl"} & set(main) else "lamb-mutton"
    if n == 2:
        return "lamb-mutton"
    if n == 3:
        return "eggs" if re.search(r"\beggs?\b|omelette", t) else "chicken-poultry"
    if n == 4:
        return "fish-seafood"
    if n == 5:
        return "vegetable-curries-sides"
    if n == 6:
        return "rice-biryani" if "khichri" in t else "dal-legumes"
    if n == 7:
        return "breakfast-tiffin" if "pancake" in t else "breads"
    if n == 8:
        return "rice-biryani"
    if n == 9:
        return "spice-blends-basics" if "browned onions" in t else "chutneys-pickles-raitas"
    if n == 10:
        return "drinks" if "chai" in t else "desserts-sweets"
    return "spice-blends-basics"


def chapter_of(pno):
    name = None
    for p, n in CHAPTERS:
        if pno >= p:
            name = n
    return name


def parts(text):
    """Split a recipe's text into the ingredient block and the method (everything from step 1)."""
    m = re.search(r"^\s*1\.\s", text, re.M)
    head, method = (text[:m.start()], text[m.start():]) if m else (text, "")
    y = re.search(r"^(Serves|Makes|Enough|Sufficient|For)\b.*$", head, re.M)
    if y:
        return head[y.end():], method, y.group(0).strip()
    # no yield line: the ingredients are the lines after the headnote's last full sentence
    ls = head.splitlines()
    last = max((i for i, l in enumerate(ls) if re.search(r"[.!?][’”)]?\s*$", l.strip())), default=-1)
    return "\n".join(ls[last + 1:]), method, ""


def tags(ing, method, title):
    flat = " ".join(ing.split())
    plain = re.sub(r"\b(split|eyed) peas\b", "", flat, flags=re.I)  # yellow split peas are chana dal, not green peas
    main = [k for k, rx in MAIN.items() if rx.search(plain)]
    if "paneer2" in main:
        main = [k for k in main if k != "paneer2"] + (["paneer"] if "paneer" not in main else [])
    if "chickenbl" in main and "chicken" in main:
        main.remove("chicken")
    if "basmati" in main and "rice" in main:
        main.remove("rice")
    meat = bool(set(main) & MEAT) or bool(OTHER_NONVEG.search(title + " " + flat)) or bool(MEAT_STOCK.search(flat))
    diet = "nonveg" if meat else ("egg" if "eggs" in main else "veg")
    flags, steps = [], " ".join(method.split())
    sents = re.split(r"(?<=[.!?])\s+", steps)
    def used(rx):
        return any(re.search(rx, s, re.I) and not OPTIONAL.search(s) for s in sents)
    temps = [int(t) for t in re.findall(r"(\d{3})°C", steps)]
    if used(r"(?<!microwave )\boven\b(?! floor)|\bbake[sd]?\b") and (not temps or max(temps) >= 150):
        flags.append("oven")
    if used(r"\bgrill(ed|ing)?\b(?! pan with)|under the grill|heat your grill"):
        flags.append("grill")
    if re.search(r"overnight|\b(8|12|24) hours", steps, re.I):
        flags.append("overnight")
    if re.search(r"pressure cooker", steps, re.I):
        flags.append("cooker")
    # ingredient lines like "½ teaspoon Garam masala (see here)" point at the book's own base recipes
    uses = sorted({re.sub(r"^(homemade|my) ", "", u.strip(), flags=re.I) for u in
                   re.findall(r"((?:homemade |my )?[A-Z][\w'’-]*(?: [\w'’-]+){0,4}?)(?:, [a-z][^,()]{0,25})? \(see here\)", flat)})
    if re.search(r"\bghee \(see here\)", flat, re.I):
        uses.append("Clarified butter")
    return [k for k in main if k not in ("onion", "tomato", "lemon", "ghee", "butter", "mint")][:8], diet, flags, uses


def main():
    pages = pages_of(PDF)
    lib = json.loads((ROOT / "data" / "library_index.json").read_text(encoding="utf-8"))
    known = {key(r["t"]): r for r in lib["recipes"] if r["b"] == "jaffrey"}
    starts = []
    for pno in range(30, len(pages)):
        ch = chapter_of(pno)
        h = heading(pages[pno])
        if ch and len(h) > 3:
            starts.append((pno, h))
    stops = sorted({p for p, _ in starts} | {p for p, _ in CHAPTERS})
    out, left_out, unmatched = [], [], []
    for pno, h in starts:
        nxt = next(p for p in stops if p > pno)
        text = "\n".join(pages[p] for p in range(pno, nxt))
        ing, method, yld = parts(text)
        if not yld and not method:
            continue  # a note between recipes (Mangoes), not a recipe
        k = key(re.sub(r" OR (BEEF|PORK)\b", "", h))  # the library lists "Lamb or beef kababs" as Lamb Kababs
        lr = known.get(k) or next((r for kk, r in known.items() if k.startswith(kk) or kk.startswith(k)), None)
        if not lr and BANNED.search(h + " " + " ".join(ing.split())):
            left_out.append(h.title())
            continue
        main_keys, diet, flags, uses = tags(ing, method, h)
        flags = FLAGS_FIX.get(h, flags)
        alt = text.split(h.split()[-1], 1)[1].strip().split("\n")[0] if not lr else ""
        title = lr["t"] if lr else title_case(h)
        rec = {"id": lr["id"] if lr else "jaffrey__" + slug(h), "page": pno, "title": title, "alt": alt,
               "chapter": chapter_of(pno), "yield": yld, "diet": diet, "type": dish_type(chapter_of(pno), title, diet, main_keys),
               "main": main_keys, "flags": flags,
               "usesNames": uses, "inLibrary": bool(lr)}
        if not lr:
            unmatched.append(h)
        out.append(rec)
    for b in BASES:
        out.append({"id": "jaffrey__" + slug(b["title"]), "page": b["page"], "title": b["title"], "alt": b["alt"],
                    "chapter": chapter_of(b["page"]), "yield": b["yield"], "diet": "veg", "type": b["type"], "main": [],
                    "flags": [], "usesNames": [], "inLibrary": False})
    by_title = {key(r["title"]): r["id"] for r in out}
    for r in out:
        links = []
        for u in r.pop("usesNames"):
            k = key(u)
            hit = by_title.get(k) or next((v for t, v in by_title.items() if t.startswith(k) or k.startswith(t)), None)
            if hit and hit != r["id"]:
                links.append(hit)
        r["uses"] = sorted(set(links))
    missing = [r["t"] for r in known.values() if r["id"] not in {o["id"] for o in out}]
    data = {"book": BOOK, "chapters": [n for _, n in CHAPTERS if n], "recipes": out, "leftOut": sorted(left_out)}
    (ROOT / "data" / "jaffrey_index.json").write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n",
                                                      encoding="utf-8", newline="\n")
    print(len(out), "dishes indexed;", len(left_out), "left out (beef or pork):", ", ".join(left_out))
    print("new to the library:", ", ".join(r["title"] for r in out if not r["inLibrary"]))
    if missing:
        print("library dishes not found in the PDF:", ", ".join(missing))


if __name__ == "__main__":
    main()
