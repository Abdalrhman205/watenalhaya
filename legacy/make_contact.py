from io import BytesIO
from pathlib import Path

from PIL import Image, ImageDraw
from pypdf import PdfReader

source = Path(r"C:\Users\DELL 5510\Documents\ChatGPT\وطن الحياة\Watan alhaya PH.pdf")
pages = PdfReader(source).pages
width, tile_height = 480, 350
tiles = []
for index, page in enumerate(pages, start=1):
    image = Image.open(BytesIO(page.images[0].data)).convert("RGB")
    print(index, image.size)
    image.thumbnail((width, 320))
    tile = Image.new("RGB", (width, tile_height), "white")
    tile.paste(image, ((width - image.width) // 2, 22))
    ImageDraw.Draw(tile).text((8, 4), f"Page {index}", fill="black")
    tiles.append(tile)

sheet = Image.new("RGB", (width * 2, tile_height * ((len(tiles) + 1) // 2)), "#dbe4ea")
for index, tile in enumerate(tiles):
    sheet.paste(tile, ((index % 2) * width, (index // 2) * tile_height))
destination = Path("pdf_contact_sheet.jpg")
sheet.save(destination, quality=90)
print(destination.resolve())
