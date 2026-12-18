from pathlib import Path

path = Path("orbit_template.html")
html = path.read_text(encoding="utf-8")

old = "@media(prefers-reduced-motion:reduce){*,*::before,*::after{scroll-behavior:auto!important;animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important}.orbit-item,.book3d,.hero-copy,.primary-cta,.product-card,.product-photo img,.shelf-button{transform:none!important}.stage.grid-mode .hero-copy{transform:translate(-50%,-50%)!important}}"
new = "@media(prefers-reduced-motion:reduce){*,*::before,*::after{scroll-behavior:auto!important;animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important}.product-card,.product-photo img,.shelf-button,.mini-pack{transform:none!important}.stage.grid-mode .hero-copy{transform:translate(-50%,-50%) translateY(-24vh) scale(.58)!important}}"
if html.count(old) != 1:
    raise SystemExit("Reduced-motion rule did not match exactly once")
html = html.replace(old, new, 1)

old = "if(s.hover){z+=56;scale*=1.08;rz*=.45;ry+=4}"
if html.count(old) != 1:
    raise SystemExit("Hover target did not match exactly once")
html = html.replace(old, "if(s.hover&&!motionReduced){z+=56;scale*=1.08;rz*=.45;ry+=4}", 1)

old = "function flyToShelf(source){const rect=source?.getBoundingClientRect();"
if html.count(old) != 1:
    raise SystemExit("Shelf flight did not match exactly once")
html = html.replace(old, "function flyToShelf(source){if(motionReduced)return;const rect=source?.getBoundingClientRect();", 1)

old = "if(shuffle){phase+=.27;if(!motionReduced)phaseV+=.65;showToast('تغيّر ترتيب المنتجات حولك.')}"
if html.count(old) != 1:
    raise SystemExit("Mini shuffle did not match exactly once")
html = html.replace(old, "if(shuffle){if(!motionReduced){phase+=.27;phaseV+=.65}showToast('تغيّر ترتيب المنتجات حولك.')}", 1)

path.write_text(html, encoding="utf-8")
print("Kept reduced-motion layouts usable and static.")
