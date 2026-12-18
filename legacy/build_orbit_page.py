import json
from pathlib import Path

root = Path(__file__).parent
products = json.loads((root / "catalog.json").read_text(encoding="utf-8-sig"))
template = (root / "orbit_template.html").read_text(encoding="utf-8")
page = template.replace("__PRODUCTS__", json.dumps(products, ensure_ascii=False, separators=(",", ":")))
(root / "index.html").write_text(page, encoding="utf-8")
print(f"Built Purelife orbit showroom: {len(products)} products")
