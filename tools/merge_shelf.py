"""Fold the indexes made from the owner's own PDF copies into the cookbook library.

merge(): the old 660 Curries bookshelf (data/b3_index.json, data/b3_lessons.json).
merge_book(): Madhur Jaffrey's Indian Cookery (data/jaffrey_index.json from tools/jaffrey_index.py, and
data/jaffrey_lessons.json).

The library already lists both books from the recipe zips. These indexes add what the zips don't have: the main
pantry items, oven/grill/overnight flags, the book's base recipes a dish relies on, the page in the PDF copy (for
the in-app reader) and "What the book teaches". Dishes the zips missed (Ginger Paste and Ghee in 660 Curries;
Garam Masala, Ghee, Rice with Yellow Split Peas and Crisp, Browned Onions in Indian Cookery) are added as
index-only entries, so nothing is lost.

Still an index only: titles, pages and tags. No ingredient lines, quantities or method.
Called from tools/build_data.py.
"""
import re

CHAPTER_TYPE = {
    "Spice blends and pastes": "spice-blends-basics", "Appetizer curries": "snacks-starters",
    "Poultry, game and egg curries": "chicken-poultry", "Lamb curries (cook with mutton)": "lamb-mutton",
    "Fish and seafood curries": "fish-seafood", "Paneer curries": "paneer", "Legume curries": "dal-legumes",
    "Vegetable curries": "vegetable-curries-sides", "Contemporary curries": "vegetable-curries-sides",
    "Biryani curries": "rice-biryani", "Curry cohorts: breads, rice, raitas and sweets": "rice-biryani",
}


def _key(s):
    return re.sub(r"[^a-z0-9]", "", s.lower())


def _name(b):
    return b["title"] + (" " + b["sub"].lower() if b["sub"] else "")


def _type(b):
    t = _key(b["title"])
    if b["chapter"].startswith("Poultry") and ("egg" in t or b["diet"] == "egg"):
        return "eggs"
    if any(w in t for w in ("rice", "biryani", "pulao")):
        return "rice-biryani"
    return CHAPTER_TYPE.get(b["chapter"], "vegetable-curries-sides")


def merge(library, b3, lessons):
    iyer = {}
    for r in library["recipes"]:
        if r["b"] == "iyer":
            iyer.setdefault(_key(r["t"]), r)
    to_lib, extra = {}, []
    for b in b3["recipes"]:
        r = iyer.get(_key(_name(b))) or iyer.get(_key(b["title"] + b["sub"])) or iyer.get(_key(b["title"]))
        if r is None or r.get("x"):
            r = {"id": b["id"], "t": b["title"] + (" (" + b["sub"] + ")" if b["sub"] else ""), "d": b["diet"], "ty": _type(b), "b": "iyer", "ch": b["chapter"]}
            if b["alt"]:
                r["alt"] = [b["alt"]]
            if b["yield"]:
                r["sv"] = b["yield"]
            extra.append(r)
        to_lib[b["id"]] = r["id"]
        r["x"] = b["id"]          # the old bookshelf id, so Want to try / Cooked marks carry over
        r["pp"] = b["page"]       # page in the PDF copy, for the in-app reader
        if b["main"]:
            r["mi"] = b["main"]
        if b["flags"]:
            r["fl"] = b["flags"]
        r["_uses"] = b["uses"]
    library["recipes"].extend(extra)
    for r in library["recipes"]:
        u = r.pop("_uses", None)
        if u:
            r["us"] = [to_lib[x] for x in u if x in to_lib]
    for bk in library["books"]:
        if bk["code"] == "iyer":
            bk["n"] = sum(1 for r in library["recipes"] if r["b"] == "iyer")
            bk["pdf"] = 1942      # pages in the PDF copy the page numbers were taken from
    library["lessons"] = [{
        "book": "iyer", "title": "What 660 Curries teaches", "intro": lessons["intro"],
        "items": [{**l, "dishes": [to_lib[d] for d in l["dishes"] if d in to_lib]} for l in lessons["lessons"]],
    }]
    return library


def merge_book(library, idx, lessons, title):
    """Fold a book index made from the owner's PDF into that book's library entries (see tools/jaffrey_index.py).

    The index's diet and dish type win over the zips': they were worked out from the book's own ingredient lists
    and chapters, and each change was checked against the book (soups the zips filed as chicken, cauliflower
    dishes filed as starters, a pepper soup the book offers with vegetable stock)."""
    code = idx["book"]["code"]
    by_id = {r["id"]: r for r in library["recipes"] if r["b"] == code}
    for b in idx["recipes"]:
        r = by_id.get(b["id"])
        if r is None:
            r = {"id": b["id"], "t": b["title"], "b": code, "ch": b["chapter"]}
            if b["alt"]:
                r["alt"] = [b["alt"]]
            if b["yield"]:
                r["sv"] = b["yield"]
            library["recipes"].append(r)
            by_id[b["id"]] = r
        r["d"], r["ty"] = b["diet"], b["type"]
        r["pp"] = b["page"]       # page in the owner's PDF copy, for the in-app reader
        for k, v in (("mi", b["main"]), ("fl", b["flags"]), ("us", b["uses"])):
            if v:
                r[k] = v
            else:
                r.pop(k, None)
    for bk in library["books"]:
        if bk["code"] == code:
            bk["n"] = sum(1 for r in library["recipes"] if r["b"] == code)
            bk["pdf"] = idx["book"]["pages"]   # pages in the PDF copy the page numbers were taken from
    ids = {r["id"] for r in library["recipes"]}
    library.setdefault("lessons", []).insert(0, {
        "book": code, "title": title, "intro": lessons["intro"],
        "items": [{**l, "dishes": [d for d in l["dishes"] if d in ids]} for l in lessons["lessons"]],
    })
    return library
