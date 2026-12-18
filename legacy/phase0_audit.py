import io, json, os, re

htmls = ['index.html', 'pharmacy-visits.html', 'stock-visit.html', 'orbit_template.html']
cat = json.load(io.open('catalog.json', encoding='utf-8'))
print('CATALOG items:', len(cat), '| unique ids:', len({p['id'] for p in cat}))
print('CATALOG categories:', sorted({p['category'] for p in cat}))
print('CATALOG empty expiry:', sum(1 for p in cat if not p.get('expiry')))
print('CATALOG images referenced:', len({p['image'] for p in cat}))
missing = [p['image'] for p in cat if not os.path.exists(os.path.join('assets', p['image'] + '.jpg'))]
print('CATALOG missing image files:', missing)

for f in htmls:
    s = io.open(f, encoding='utf-8').read()
    sizes = {n: len(re.findall(r'font-size:%dpx' % n, s)) for n in (8, 9, 10)}
    print(f, '| PRODUCTS block:', bool(re.search(r'const (PRODUCTS|CATALOG)=', s)),
          '| 8/9/10px:', sizes,
          '| expiry mentions:', s.count('expiry'),
          '| page badge:', 'product-page' in s)

words = ['لم أتمكن من الوصول', 'الريل الذي أرسلته', 'ملف الكتالوج المرفق', 'صفحة المصدر',
         'تاريخ الانتهاء الظاهر', 'السعر في الكتالوج', 'وضع التجربة']
for f in htmls:
    s = io.open(f, encoding='utf-8').read()
    hits = {w: s.count(w) for w in words if w in s}
    if hits:
        print('INTERNAL TEXT', f, hits)

expected = ['login.html', 'manager.html', 'auth.js', 'apps-script.gs', 'config.js',
            'assets/css/tokens.css', 'assets/js/api.js', 'manifest.webmanifest',
            'service-worker.js', 'README.md', 'package.json', 'tests']
print('MISSING expected files:', [x for x in expected if not os.path.exists(x)])

total = 0
big = []
for root, _, files in os.walk('assets'):
    for name in files:
        p = os.path.join(root, name)
        n = os.path.getsize(p)
        total += n
        if n > 120 * 1024:
            big.append((name, round(n / 1024)))
print('ASSETS total KB:', round(total / 1024), '| files:', sum(len(f) for _, _, f in os.walk('assets')))
print('ASSETS >120KB:', len(big))
print('ASSETS formats:', sorted({os.path.splitext(x)[1] for x in os.listdir('assets')}))
