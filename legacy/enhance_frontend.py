from pathlib import Path

path = Path("index.html")
html = path.read_text(encoding="utf-8-sig")

css_marker = "/* Motion primitives inspired by 21st.dev:"
if css_marker in html:
    start = html.index(css_marker)
    end = html.index("</style>", start)
    html = html[:start] + html[end:]
js_marker = "/* Motion primitives: progressive enhancement"
if js_marker in html:
    start = html.index(js_marker)
    end = html.index("document.getElementById('search').addEventListener", start)
    html = html[:start] + html[end:]

html = html.replace(
    "@import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&family=Manrope:wght@400;500;600;700;800&display=swap');",
    "@import url('https://fonts.googleapis.com/css2?family=Alexandria:wght@400;500;600;700;800&family=DM+Sans:wght@400;500;600;700;800&display=swap');",
)

motion_css = r"""
/* Motion primitives inspired by 21st.dev: staged reveal, tilt, image drift and tactile feedback. */
:root{--ease-out:cubic-bezier(.16,1,.3,1);--ease-smooth:cubic-bezier(.22,1,.36,1);--ease-travel:cubic-bezier(.76,0,.24,1);--type-ar:"Alexandria","IBM Plex Sans Arabic",Tahoma,sans-serif;--type-latin:"DM Sans",Manrope,sans-serif;--navy:#062b4c;--cyan:#45c7df;--leaf:#91c92b}
body{font-family:var(--type-ar)}
.brand-name,.brand-sub,.hero h1,.product h3,.price,.page-tag,.expiry b,.results,.sort,.lang,.count{font-family:var(--type-latin)}
.brand-name{font-weight:800;letter-spacing:-.8px}.brand-sub{letter-spacing:1.7px;font-size:10px}
.hero{isolation:isolate;background:radial-gradient(ellipse at 77% 108%,#0c73a755 0,transparent 43%),linear-gradient(112deg,#04243f 0%,#073c67 55%,#075f87 100%);transition:box-shadow .4s var(--ease-out)}
.hero:before{background:radial-gradient(ellipse at 92% 18%,#60d9e517,transparent 34%),linear-gradient(125deg,transparent 55%,#ffffff09 55.1%,transparent 72%)}
.hero:after{content:"";position:absolute;width:330px;height:330px;border:1px solid #a6efff28;border-radius:50%;inset-inline-end:7%;top:50%;transform:translateY(-50%);box-shadow:0 0 0 1px #a6efff0a,0 0 0 32px #a6efff08,0 0 0 65px #a6efff05;pointer-events:none;z-index:-1}
.hero-art{transform:perspective(1100px) rotateX(var(--tilt-y,0deg)) rotateY(var(--tilt-x,0deg));transform-style:preserve-3d;transition:transform .42s var(--ease-out)}
.hero-art .orb{border-color:#adf5ff38;animation:halo-turn 34s linear infinite}
.hero-art img{filter:drop-shadow(0 24px 34px #00182c7a);animation:pack-float 6.5s ease-in-out infinite;transform:translateZ(28px)}
.hero h1{letter-spacing:-1.8px;line-height:1.18}.hero h1 span{color:#73d6e6;text-shadow:0 10px 35px #2cb6d333}
.cta,.subcta,.lang,.chip,.fav,.sort{transition:transform .24s var(--ease-out),background-color .2s ease,color .2s ease,border-color .2s ease,box-shadow .24s var(--ease-out)}
.cta:hover{transform:translateY(-3px);box-shadow:0 14px 30px #9cd63848}.cta:active,.subcta:active,.lang:active,.chip:active,.sort:active{transform:scale(.965)}
.subcta:hover{background:#ffffff20;transform:translateY(-2px)}.searchbox{transition:border-color .2s,box-shadow .25s var(--ease-out),transform .25s var(--ease-out)}.searchbox:focus-within{border-color:#43bcd2;box-shadow:0 0 0 4px #43bcd21d,0 12px 26px #0b527515;transform:translateY(-2px)}
.chip:hover{transform:translateY(-2px)}.chip.on{box-shadow:0 6px 18px #062b4c1b}
.product{transform:translateY(0) scale(1);transition:transform .4s var(--ease-out),box-shadow .35s var(--ease-out),border-color .24s ease;will-change:transform}
.product:hover{transform:translateY(-7px) scale(1.012);box-shadow:0 23px 42px #062d4b1d;border-color:#91cada}
.product-image{isolation:isolate}.product-image:after{content:"";position:absolute;inset:0;z-index:0;pointer-events:none;background:linear-gradient(145deg,#fff0 50%,#061e3224);opacity:0;transition:opacity .35s ease}.product:hover .product-image:after{opacity:1}
.product-image:before{content:"";position:absolute;inset:0;z-index:1;pointer-events:none;background:radial-gradient(175px circle at var(--spot-x,50%) var(--spot-y,42%),#ffffff8c,transparent 70%);opacity:0;transition:opacity .3s ease}.product:hover .product-image:before{opacity:.78}
.product-image img{transition:transform .65s var(--ease-out),filter .45s var(--ease-out);transform:scale(1.001)}.product:hover .product-image img{transform:scale(1.075);filter:saturate(1.08)}
.fav{box-shadow:0 3px 10px #102d4317}.fav:hover{transform:scale(1.12);color:#e64f74}.fav.saved{animation:heart-mark .38s var(--ease-out)}
.product h3{font-size:14px;letter-spacing:-.24px;line-height:1.45}.product-ar{font-size:12px;line-height:1.6}.product-cat{font-size:10px}.dose{font-size:10px;line-height:1.5}.expiry{font-size:10px}.price{font-size:20px;font-variant-numeric:tabular-nums}
.feature{transition:transform .35s var(--ease-out),background-color .25s ease,border-color .25s ease}.feature:hover{transform:translateY(-4px);border-color:#b6dce7;background:#fbfeff}.feature em{transition:transform .5s var(--ease-out),color .25s ease}.feature:hover em{transform:rotate(-14deg) scale(1.12);color:#70af23}
.modal-backdrop.open{animation:veil-in .24s ease both}.modal{transform-origin:center;animation:sheet-in .42s var(--ease-out) both}.modal-close:hover{transform:rotate(90deg);transition:transform .24s var(--ease-out)}.modal-contact{transition:transform .22s var(--ease-out),background-color .22s}.modal-contact:hover{transform:translateY(-2px);background:#dff0d7}
.motion-stage{opacity:0;transform:translateY(22px);clip-path:inset(0 0 100% 0);transition:opacity .8s var(--ease-out),transform .8s var(--ease-out),clip-path .9s var(--ease-out)}.motion-stage.motion-visible{opacity:1;transform:none;clip-path:inset(0 0 0 0)}
.motion-pending{opacity:0;transform:translateY(18px) scale(.985);clip-path:inset(0 0 12% 0)}.motion-in{animation:product-open .72s var(--ease-out) both;animation-delay:calc(min(var(--card-order,0),8)*48ms)}
@keyframes hero-copy-open{0%{opacity:.25;clip-path:inset(0 0 100% 0);transform:translateY(12px)}100%{opacity:1;clip-path:inset(0 0 0 0);transform:translateY(0)}}
@keyframes hero-note-enter{0%{opacity:0;transform:translateY(18px)}100%{opacity:1;transform:translateY(0)}}
@keyframes art-aperture{0%{opacity:0;clip-path:circle(0 at 52% 48%);transform:scale(.9)}100%{opacity:1;clip-path:circle(72% at 52% 48%);transform:scale(1)}}
@keyframes halo-turn{to{transform:rotate(1turn)}}
@keyframes pack-float{0%,100%{translate:0 0}50%{translate:0 -8px}}
@keyframes product-open{0%{opacity:0;transform:translateY(22px) scale(.98);clip-path:inset(0 0 14% 0)}100%{opacity:1;transform:translateY(0) scale(1);clip-path:inset(0 0 0 0)}}
@keyframes heart-mark{0%{scale:.72}55%{scale:1.18}100%{scale:1}}
@keyframes veil-in{from{opacity:0}to{opacity:1}}
@keyframes sheet-in{0%{opacity:0;transform:translateY(18px) scale(.97);clip-path:inset(5% 0 95% 0 round 22px)}100%{opacity:1;transform:translateY(0) scale(1);clip-path:inset(0 0 0 0 round 22px)}}
@media(prefers-reduced-motion:no-preference){.hero-copy .eyebrow{animation:hero-note-enter .7s var(--ease-out) .08s both}.hero-copy h1{animation:hero-copy-open .95s var(--ease-out) .16s both}.hero-copy p{animation:hero-note-enter .72s var(--ease-out) .34s both}.hero-actions{animation:hero-note-enter .72s var(--ease-out) .48s both}.hero-art{animation:art-aperture 1.15s var(--ease-out) .18s both}.hero-stats{animation:hero-note-enter .8s var(--ease-out) .56s both}.brand{animation:hero-note-enter .65s var(--ease-out) both}}
@media(max-width:700px){.hero:after{width:245px;height:245px;inset-inline-end:50%;top:48%;transform:translate(50%,-50%)}.product:hover{transform:translateY(-3px) scale(1.005)}.hero-art img{animation-duration:8s}.hero h1{letter-spacing:-1.15px}}
@media(prefers-reduced-motion:reduce){*,*::before,*::after{scroll-behavior:auto!important;animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important}.hero-art,.product:hover,.product:hover img,.cta:hover,.subcta:hover,.feature:hover,.feature:hover em,.chip:hover,.modal-contact:hover{transform:none!important;translate:none!important;scale:none!important}.hero-art img{translate:none!important}.hero-art .orb{animation:none!important}.motion-stage{opacity:1;transform:none;clip-path:none}.motion-pending{opacity:1;transform:none;clip-path:none}}
"""
html = html.replace("</style>", motion_css + "</style>", 1)

motion_js = r"""
/* Motion primitives: progressive enhancement with reduced-motion and no-observer fallbacks. */
let cardObserver=null;
function watchProductCards(){if(!cardObserver)return;document.querySelectorAll('.product:not([data-motion-watched])').forEach((card,index)=>{card.dataset.motionWatched='1';card.style.setProperty('--card-order',String(index%9));card.classList.add('motion-pending');cardObserver.observe(card)})}
function startMotion(){const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;if(reduced||!('IntersectionObserver'in window))return;document.documentElement.classList.add('motion-ready');const stageObserver=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('motion-visible');stageObserver.unobserve(entry.target)}}),{threshold:.12,rootMargin:'0px 0px -5% 0px'});document.querySelectorAll('.controls,.featured,.toolbar').forEach(el=>{el.classList.add('motion-stage');stageObserver.observe(el)});cardObserver=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.remove('motion-pending');entry.target.classList.add('motion-in');cardObserver.unobserve(entry.target)}}),{threshold:.08,rootMargin:'0px 0px -3% 0px'});watchProductCards();document.getElementById('products').addEventListener('pointermove',event=>{const image=event.target.closest('.product-image');if(!image)return;const r=image.getBoundingClientRect();image.style.setProperty('--spot-x',`${event.clientX-r.left}px`);image.style.setProperty('--spot-y',`${event.clientY-r.top}px`)});const stage=document.querySelector('.hero'),art=document.querySelector('.hero-art');if(stage&&art&&window.matchMedia('(pointer:fine)').matches){stage.addEventListener('pointermove',event=>{const r=stage.getBoundingClientRect(),x=(event.clientX-r.left)/r.width-.5,y=(event.clientY-r.top)/r.height-.5;art.style.setProperty('--tilt-x',`${x*3.4}deg`);art.style.setProperty('--tilt-y',`${-y*2.7}deg`)});stage.addEventListener('pointerleave',()=>{art.style.setProperty('--tilt-x','0deg');art.style.setProperty('--tilt-y','0deg')})}}
"""
html = html.replace("document.getElementById('search').addEventListener", motion_js + "\ndocument.getElementById('search').addEventListener", 1)
html = html.replace("})});document.querySelectorAll('[data-fav]')", "})});watchProductCards();document.querySelectorAll('[data-fav]')", 1)
html = html.replace(";translate();\n</script>", ";translate();startMotion();\n</script>", 1)

path.write_text(html, encoding="utf-8")
print("Applied the typography and motion pass.")
