import json
from collections import defaultdict
from pathlib import Path

catalog_path = Path("catalog.json")
products = json.loads(catalog_path.read_text(encoding="utf-8-sig"))
by_page = defaultdict(list)
for product in products:
    by_page[product["page"]].append(product)

for page, entries in by_page.items():
    for index, product in enumerate(entries):
        if page == 2:
            side = "full"
        elif page == 15:
            side = ("l", "c", "r")[index]
        else:
            side = ("l", "r")[index]
        product["image"] = f"p{page:02}-{side}"

catalog_path.write_text(json.dumps(products, ensure_ascii=False, indent=2), encoding="utf-8")

html_path = Path("index.html")
html = html_path.read_text(encoding="utf-8-sig")
html = html.replace("rgba(6,43,76,.09)*", "rgba(6,43,76,.09)}*")
html = html.replace("assets/catalog-page-${String(p.page).padStart(2,'0')}.jpg", "assets/${p.image}.jpg")
html = html.replace("<b>30</b>", f"<b>{len(products)}</b>")
html = html.replace("const PRODUCTS=__PRODUCTS__;", "const PRODUCTS=" + json.dumps(products, ensure_ascii=False) + ";")
html_path.write_text(html, encoding="utf-8")
print(f"Built standalone catalog with {len(products)} products and {len(by_page)} source pages.")
