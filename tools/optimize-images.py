"""Convert the 30 catalog images to optimized WebP (max 700px, target <=120KB).

Originals stay untouched in assets/*.jpg.
Usage: python -X utf8 tools/optimize-images.py
"""
import io
import json
import os

from PIL import Image

CATALOG = os.path.join('data', 'catalog.json')
ASSETS = 'assets'
LIMIT = 120 * 1024


def main():
    products = json.load(io.open(CATALOG, encoding='utf-8'))
    images = sorted({p['image'] for p in products if p.get('image')})
    total = 0
    for name in images:
        src = os.path.join(ASSETS, name + '.jpg')
        dst = os.path.join(ASSETS, name + '.webp')
        if not os.path.exists(src):
            print('MISSING', src)
            continue
        image = Image.open(src).convert('RGB')
        width = min(700, image.width)
        height = round(image.height * width / image.width)
        image = image.resize((width, height), Image.LANCZOS)
        best = None
        for quality in (84, 78, 72, 66):
            buffer = io.BytesIO()
            image.save(buffer, 'WEBP', quality=quality, method=6)
            data = buffer.getvalue()
            best = data
            if len(data) <= LIMIT:
                break
        io.open(dst, 'wb').write(best)
        total += len(best)
        flag = 'OK ' if len(best) <= LIMIT else 'BIG'
        print(flag, name, width, 'x', height, round(len(best) / 1024), 'KB')
    print('TOTAL', round(total / 1024), 'KB for', len(images), 'images')


if __name__ == '__main__':
    main()
