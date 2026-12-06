"""Build data/library_index.json: an index of the recipes extracted from your own cookbooks.

The site is public and the books are copyrighted, so the index keeps only what you need to find a dish
(title, Indian name, book, chapter, pages, servings, region, dish type, veg or not). No ingredient lines,
quantities, method, notes or photos. The full recipes stay in your zip files and are loaded into the app on
each device (Library -> Add my recipes), where they are kept in the browser's storage and never uploaded.

Usage:
    python tools/library_index.py path/to/Indian_Recipes_3_index_and_reference.zip
    python tools/library_index.py path/to/all_recipes.json
"""
import json
import re
import sys
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "data" / "library_index.json"

BOOKS = {  # code -> (title, author, note)
    "pant": ("India: The Cookbook", "Pushpesh Pant", "Scanned book: text read by OCR, check amounts against the page photo."),
    "iyer": ("660 Curries", "Raghavan Iyer", ""),
    "sodha": ("Made in India", "Meera Sodha", ""),
    "stein": ("Rick Stein's India", "Rick Stein", ""),
    "jaffrey": ("Indian Cookery", "Madhur Jaffrey", ""),
    "thali": ("Thali", "Maunika Gowardhan", ""),
}
TYPES = {
    "vegetable-curries-sides": "Vegetable curries and sides", "dal-legumes": "Dal and legumes", "paneer": "Paneer",
    "rice-biryani": "Rice and biryani", "breads": "Breads", "breakfast-tiffin": "Breakfast and tiffin",
    "snacks-starters": "Snacks and starters", "chutneys-pickles-raitas": "Chutneys, pickles and raitas",
    "desserts-sweets": "Desserts and sweets", "drinks": "Drinks", "soups": "Soups",
    "spice-blends-basics": "Spice blends and basics", "chicken-poultry": "Chicken", "lamb-mutton": "Lamb and mutton",
    "fish-seafood": "Fish and seafood", "eggs": "Eggs", "other-meat": "Other meat (liver, offal, mutton)",
}
# House food rules (no beef, pork or alcohol): the zips already drop beef and pork dishes; these also need
# alcohol, pork or gelatine as a real ingredient (wine/cider *vinegar* is fine), so they're left out too.
EXCLUDE = {
    "nonveg__chicken-poultry__bataer-masaledar-stuffed-quails-in-spicy-sauce",  # red wine
    "nonveg__chicken-poultry__chicken-pulao-with-mustard-leaves",  # rice beer
    "nonveg__chicken-poultry__chicken-with-drumsticks-in-a-spicy-tamarind-flavoured-sauce",  # toddy or beer
    "nonveg__chicken-poultry__chilli-chicken",  # rice wine
    "nonveg__chicken-poultry__cold-curried-chicken",  # gelatine
    "nonveg__chicken-poultry__roast-chicken-with-cinnamon-and-nutmeg-with-a-pork-cardamom",  # pork stuffing
    "nonveg__fish-seafood__crab-curry-with-peanuts",  # feni
    "nonveg__fish-seafood__shellfish-in-onion-masala",  # feni
    "nonveg__lamb-mutton__boneless-pan-fried-lamb",  # rum
    "nonveg__lamb-mutton__whole-roasted-leg-of-lamb",  # rum
    "nonveg__other-meat__lambs-brains",  # brandy or rum
    "nonveg__other-meat__mango-lime-and-passion-fruit-jello",  # gelatin
}
# fields that are allowed on the public site; anything else in the source is dropped
ALLOWED = {"id", "t", "alt", "d", "ty", "b", "ch", "sv", "or", "pg", "ocr", "img", "bp", "tm"}


def load(src: Path):
    if src.suffix == ".zip":
        with zipfile.ZipFile(src) as z:
            return json.loads(z.read("all_recipes.json"))
    return json.loads(src.read_text(encoding="utf-8"))


def tidy(s):
    s = re.sub(r"\s+", " ", (s or "")).strip()
    return s


def serves(s):
    s = tidy(s)
    if not s:
        return ""
    s = re.sub(r"^SERVES\b", "Serves", s)
    s = re.sub(r"^MAKES\b", "Makes", s)
    s = re.sub(r"\s*[–-]\s*", "–", s)
    if re.fullmatch(r"[\d–]+", s):
        s = "Serves " + s
    return s[:40]


def chapter(s):
    s = tidy(re.sub(r"^\d+\.\s*", "", s or ""))
    return s.title() if s.isupper() else s


def main():
    src = Path(sys.argv[1]) if len(sys.argv) > 1 else None
    if not src or not src.exists():
        sys.exit(__doc__)
    rows = load(src)
    out, seen = [], set()
    for r in rows:
        if r["id"] in seen or r["id"] in EXCLUDE:
            continue
        seen.add(r["id"])
        code = r.get("book_code") or next(k for k, v in BOOKS.items() if v[0] == r["book"])
        pg = r.get("source_pages") or []
        tm = " · ".join(x for x in [("Prep " + tidy(r["prep_time"])) if r.get("prep_time") else "",
                                    ("Cook " + tidy(r["cook_time"])) if r.get("cook_time") else ""] if x)
        title = re.sub(r"^[|!.\s]+", "", tidy(r["title"]).replace("\x00uick", "Quick").replace("\x00", ""))  # OCR edge marks
        if r.get("contains_beef_or_pork_option"):  # "Lamb or Beef Korma" -> "Lamb Korma": cook it with lamb or mutton
            title = re.sub(r"\s+or\s+(beef|pork)\b", "", title, flags=re.I)
        o = {"id": r["id"], "t": title, "alt": [tidy(a) for a in (r.get("alt_names") or []) if tidy(a)][:2],
             "d": r["diet"], "ty": r["dish_type"], "b": code, "ch": chapter(r.get("chapter")),
             "sv": serves(r.get("serves")), "or": re.sub(r"[\s:;,.]+$", "", tidy(r.get("origin")))[:40], "pg": [pg[0], pg[-1]] if pg else [],
             "ocr": 1 if r.get("ocr") else 0,
             "img": len(r["images"]) if isinstance(r.get("images"), list) else int(r.get("n_images") or 0),
             "bp": 1 if r.get("contains_beef_or_pork_option") else 0, "tm": tm[:60]}
        o = {k: v for k, v in o.items() if v not in ("", [], 0) or k in ("id", "t", "d", "ty", "b")}
        assert set(o) <= ALLOWED
        assert o["ty"] in TYPES, o["ty"]
        out.append(o)
    order = list(BOOKS)
    out.sort(key=lambda o: (order.index(o["b"]), (o.get("pg") or [0])[0], o["t"]))
    data = {"books": [{"code": k, "title": v[0], "author": v[1], "note": v[2],
                       "n": sum(1 for o in out if o["b"] == k)} for k, v in BOOKS.items()],
            "types": TYPES, "recipes": out}
    OUT.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8", newline="\n")
    print(len(out), "recipes ->", OUT.relative_to(ROOT), round(OUT.stat().st_size / 1024), "KB")


if __name__ == "__main__":
    main()
