from pathlib import Path

path = Path("orbit_template.html")
html = path.read_text(encoding="utf-8")

replacements = [
    (
        "<h1>اكتشف مجموعة<br><span>Purelife Nutrition</span></h1>",
        '<h1>اكتشف مجموعة<br><span>Purelife Nutrition</span><button class="mini-pack" id="miniPack" aria-label="اعرض تركيبة أخرى"><img id="miniProductImage" src="assets/p15-r.jpg" alt=""></button></h1>',
    ),
    (
        ".hero-copy p{max-width:510px;",
        ".mini-pack{display:inline-flex;vertical-align:-.17em;width:clamp(31px,3vw,43px);height:clamp(41px,3.8vw,54px);margin-inline-start:8px;padding:0;border:2px solid #fff;border-radius:5px;overflow:hidden;box-shadow:0 7px 15px #062b4c26;background:white;cursor:pointer;transform:perspective(420px) rotateY(-12deg) rotateZ(-7deg);transition:transform .28s var(--ease-out)}.mini-pack:hover{transform:perspective(420px) rotateY(0) rotateZ(0) scale(1.08)}.mini-pack img{width:100%;height:100%;object-fit:cover;display:block}.mini-pack.flipping{animation:mini-switch .58s var(--ease-out)}@keyframes mini-switch{0%{transform:perspective(420px) rotateY(0) rotateZ(-7deg) scale(1)}48%{transform:perspective(420px) rotateY(90deg) rotateZ(0) scale(.78)}100%{transform:perspective(420px) rotateY(0) rotateZ(7deg) scale(1)}}.hero-copy p{max-width:510px;",
    ),
    (
        "function showToast(text){",
        "let miniIndex=FEATURED_IDS.indexOf('vitamin-c-effervescent');function rotateMini(shuffle=true){miniIndex=(miniIndex+1)%FEATURED_IDS.length;const p=PRODUCTS.find(x=>x.id===FEATURED_IDS[miniIndex]);if(!p)return;const mini=$('miniPack');mini.classList.remove('flipping');void mini.offsetWidth;mini.classList.add('flipping');$('miniProductImage').src=asset(p);if(shuffle){phase+=.27;if(!motionReduced)phaseV+=.65;showToast('تغيّر ترتيب المنتجات حولك.')}}\nfunction showToast(text){",
    ),
    (
        "$('modalSave').onclick=()=>toggleShelf(opened.id,$('modalSave'));requestAnimationFrame(frame);",
        "$('modalSave').onclick=()=>toggleShelf(opened.id,$('modalSave'));$('miniPack').onclick=()=>rotateMini(true);if(!motionReduced)setInterval(()=>{if(!document.hidden)rotateMini(false)},3900);requestAnimationFrame(frame);",
    ),
]
for old, new in replacements:
    count = html.count(old)
    if count != 1:
        raise SystemExit(f"Expected one match for {old[:90]!r}; found {count}")
    html = html.replace(old, new, 1)

path.write_text(html, encoding="utf-8")
print("Added the rotating mini product and shuffle interaction.")
