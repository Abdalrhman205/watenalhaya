"""One-time migration: legacy catalog -> data/catalog.json (new product schema).

Usage: python -X utf8 tools/import-catalog.py
"""
import io
import json
import os

SRC = os.path.join('legacy', 'catalog.json')
DST = os.path.join('data', 'catalog.json')


def main():
    old = json.load(io.open(SRC, encoding='utf-8'))
    products = []
    for i, p in enumerate(old, start=1):
        products.append({
            'sku': p['id'],
            'name_en': p['name'],
            'name_ar': p['ar'],
            'brand': 'Purelife Nutrition',
            'category': p['category'],
            'size': p.get('qty', ''),
            'flavor': p.get('flavor', ''),
            'dose': '' if p.get('dose') in ('', '—') else p['dose'],
            'usage': p.get('usage', ''),
            'benefits': p.get('benefits', []),
            'price_retail': p['price'],
            'price_wholesale': 0,
            'in_stock': True,
            'image': p['image'],
            'active': True,
            'sort': i,
        })
    os.makedirs('data', exist_ok=True)
    io.open(DST, 'w', encoding='utf-8').write(
        json.dumps(products, ensure_ascii=False, indent=2) + '\n'
    )
    print('Products:', len(products))
    print('Categories:', sorted({p['category'] for p in products}))
    print('Written:', DST)


if __name__ == '__main__':
    main()
