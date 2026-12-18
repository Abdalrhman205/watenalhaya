from pathlib import Path

path = Path("orbit_template.html")
html = path.read_text(encoding="utf-8")

replacements = [
    ("--bw:clamp(104px,9vw,142px);", "--bw:clamp(146px,11.6vw,176px);"),
    (".hero-copy{position:absolute;z-index:22;top:50%;left:50%;width:min(630px,calc(100% - 30px));", ".hero-copy{position:absolute;z-index:22;top:49%;left:50%;width:min(535px,calc(100% - 30px));"),
    ("background:radial-gradient(ellipse,#f5fbfdeb 0%,#f5fbfdec 57%,#f5fbfdad 76%,transparent 100%);", "background:radial-gradient(ellipse,#f5fbfde5 0%,#f5fbfdce 49%,#f5fbfd86 70%,transparent 100%);"),
    (".orbit-item{position:absolute;left:50%;top:50%;width:var(--bw);height:var(--bh);margin-left:calc(var(--bw)/-2);margin-top:calc(var(--bh)/-2);", ".orbit-item{position:absolute;left:0;top:0;width:var(--bw);height:var(--bh);margin:0;"),
    ("const FEATURED_IDS=['biotin','vitamin-b12','omega-3','magnesium-complex','vitamin-d3-k2','turmeric','probiotic','vitamin-c-effervescent','kids-melatonin','ashwagandha-black-pepper','zinc','coq10'];", "const FEATURED_IDS=['biotin','vitamin-b12','omega-3','magnesium-complex','vitamin-d3-k2','turmeric','probiotic','vitamin-c-effervescent','kids-melatonin','ashwagandha-black-pepper','zinc','coq10','calcium','spirulina','ginkgo-60','ultra-omega-3'];"),
    ("return include.slice(0,12)}", "return include.slice(0,16)}"),
    ("const rx0=Math.min(w*(w<650?.48:.425),w/2-bw*.45),ry0=Math.min(h*(w<650?.40:.39),h*.48);", "const rx0=Math.min(w*(w<650?.48:.46),w/2-bw*.52),ry0=Math.min(h*(w<650?.40:.40),h*.46);"),
    ("phase+=.035*dt+phaseV*dt;", "phase+=.18*dt+phaseV*dt;"),
    ("--bw:clamp(94px,12vw,126px);", "--bw:clamp(116px,14vw,150px);"),
    (".stage.grid-mode{height:calc(100svh - 72px);min-height:760px}", ".stage.grid-mode{height:auto;min-height:980px;max-height:none}"),
    (".stage.grid-mode{min-height:1000px;height:auto}", ".stage.grid-mode{min-height:1280px;height:auto}"),
    (".stage.grid-mode{min-height:960px}", ".stage.grid-mode{min-height:1220px}"),
]
for old, new in replacements:
    count = html.count(old)
    if count != 1:
        raise SystemExit(f"Expected one match for {old[:75]!r}; found {count}")
    html = html.replace(old, new, 1)

path.write_text(html, encoding="utf-8")
print("Expanded the orbit and corrected its stage coordinates.")
