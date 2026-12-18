from pathlib import Path
from PIL import Image

assets = Path("assets")
for page in [1, *range(3, 15)]:
    image = Image.open(assets / f"catalog-page-{page:02}.jpg")
    middle = image.width // 2
    for side, box in (("l", (0, 0, middle, image.height)), ("r", (middle, 0, image.width, image.height))):
        image.crop(box).save(assets / f"p{page:02}-{side}.jpg", quality=91)
page = 2
Image.open(assets / f"catalog-page-{page:02}.jpg").save(assets / f"p{page:02}-full.jpg", quality=91)
image = Image.open(assets / "catalog-page-15.jpg")
third = image.width // 3
for side, start in (("l", 0), ("c", third), ("r", 2 * third)):
    image.crop((start, 0, image.width if side == "r" else start + third, image.height)).save(assets / f"p15-{side}.jpg", quality=91)
print("Created product panels:", len(list(assets.glob("p*.jpg"))))
