from pathlib import Path

path = Path("orbit_template.html")
html = path.read_text(encoding="utf-8")

styles = r"""
/* Company introduction */
.company-intro{padding:88px max(20px,calc((100vw - 1160px)/2));background:#f7fbfc}.company-kicker{font-size:10px;font-weight:700;color:#187b9b}.company-intro h2,.partners h2,.pharmacy-callout h2{color:var(--navy);font-size:clamp(27px,3.4vw,42px);line-height:1.35;letter-spacing:-.7px;margin:10px 0 14px}.company-intro p,.partners p,.pharmacy-callout p{color:#617989;font-size:12px;line-height:2;max-width:560px}.company-layout{display:grid;grid-template-columns:.86fr 1.14fr;gap:clamp(28px,6vw,84px);align-items:center}.company-note{background:linear-gradient(140deg,#062b4c,#0b5a7c);color:#fff;padding:30px;border-radius:22px;position:relative;overflow:hidden;min-height:260px;display:flex;flex-direction:column;justify-content:space-between}.company-note:after{content:"";position:absolute;width:240px;height:240px;border:1px solid #90e4ee33;border-radius:50%;left:-70px;bottom:-130px;box-shadow:0 0 0 28px #90e4ee09,0 0 0 57px #90e4ee07}.company-note strong{font:800 28px var(--type-en);letter-spacing:-1px;position:relative;z-index:1}.company-note span{max-width:255px;font-size:11px;line-height:1.9;color:#cee6ee;position:relative;z-index:1}.company-note i{font-style:normal;color:var(--leaf);font:800 11px var(--type-en);letter-spacing:2px;position:relative;z-index:1}.company-copy h2{max-width:620px}.company-copy p{max-width:640px}.company-values{display:flex;gap:9px;flex-wrap:wrap;margin-top:18px}.company-values span{background:#e5f2f6;color:#2d657b;border-radius:999px;padding:8px 12px;font-size:9px;font-weight:700}.partners{padding:70px max(20px,calc((100vw - 1160px)/2));background:white;border-block:1px solid #e6eff3}.partners-head{display:flex;align-items:end;justify-content:space-between;gap:20px;margin-bottom:24px}.partners-head p{max-width:400px;margin:0}.partner-list{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}.partner-name{min-height:95px;display:flex;align-items:center;justify-content:center;background:#f2f8fa;border-radius:14px;color:#123b56;font:800 clamp(16px,2vw,22px) var(--type-en);letter-spacing:-.5px;transition:background .2s,transform .25s var(--ease-out)}.partner-name:hover{background:#e8f5f8;transform:translateY(-3px)}.partner-name.purelife{color:#087eaa}.pharmacy-callout{padding:70px max(20px,calc((100vw - 1160px)/2));background:#e9f5f8}.callout-panel{display:flex;align-items:center;justify-content:space-between;gap:22px;background:#fff;border-radius:20px;padding:28px 32px;border:1px solid #daeaf0}.callout-panel h2{font-size:26px;margin:6px 0 7px}.callout-panel p{max-width:600px;margin:0}.callout-panel .primary-cta{display:inline-flex;align-items:center;white-space:nowrap}.contact-strip{padding:22px max(20px,calc((100vw - 1160px)/2));background:#06233d;color:#bed4df;display:flex;align-items:center;justify-content:space-between;gap:18px;font-size:10px}.contact-strip strong{color:#fff;font-weight:700}.contact-links{display:flex;gap:16px;flex-wrap:wrap}.contact-links a{color:#bfeaf0}.company-intro,.partners,.pharmacy-callout{scroll-margin-top:18px}
@media(max-width:700px){.company-intro,.partners,.pharmacy-callout{padding:52px 17px}.company-layout{grid-template-columns:1fr;gap:20px}.company-note{min-height:190px;padding:23px}.company-note strong{font-size:24px}.partners-head{align-items:flex-start;flex-direction:column;gap:5px}.partner-list{grid-template-columns:repeat(2,1fr);gap:8px}.partner-name{min-height:76px;font-size:16px}.callout-panel{align-items:flex-start;flex-direction:column;padding:22px}.callout-panel h2{font-size:22px}.contact-strip{align-items:flex-start;flex-direction:column;padding:22px 17px}}
"""
if "/* Company introduction */" not in html:
    html = html.replace("@keyframes title-mask", styles + "\n@keyframes title-mask", 1)

old = '''</section>
<section class="catalog" id="all-products">'''
new = '''</section>
<section class="company-intro" id="about"><div class="company-layout"><div class="company-note"><i>LIBYA · HEALTHCARE</i><strong>Watan<br>Alhaya</strong><span>استيراد الأدوية والمعدات الطبية وتقديم علامات عالمية للسوق الليبي.</span></div><div class="company-copy"><div class="company-kicker">عن وطن الحياة</div><h2>خبرة في الرعاية الصحية، وشراكات تصل إلى السوق الليبي.</h2><p>وطن الحياة شركة ليبية تعمل في مجال استيراد الأدوية والمعدات الطبية. وتسعى، بحسب تعريفها، إلى تقديم منتجات بجودة عالمية ومعايير موثوقة، وتمثّل علامات دولية في السوق الليبي.</p><div class="company-values"><span>استيراد الأدوية</span><span>المعدات الطبية</span><span>التغذية والمكملات</span><span>خدمة السوق الليبي</span></div></div></div></section>
<section class="partners" id="partners"><div class="partners-head"><div><div class="company-kicker">مجموعة من العلامات</div><h2>علامات تمثلها وطن الحياة</h2></div><p>يُظهر تعريف الشركة هذه العلامات ضمن محفظتها. اختر علامة للتعرّف على تشكيلتها، أو تواصل معنا للاستفسار عن التوفر.</p></div><div class="partner-list"><div class="partner-name">BP Serum</div><div class="partner-name">Doppelherz</div><div class="partner-name">Specto</div><div class="partner-name purelife">Purelife Nutrition</div></div></section>
<section class="catalog" id="all-products">'''
if old in html:
    html = html.replace(old, new, 1)
else:
    raise SystemExit("Could not find the hero/catalog boundary")

old = '''</section>
</main>
<footer class="footer">'''
new = '''</section>
<section class="pharmacy-callout" id="pharmacies"><div class="callout-panel"><div><div class="company-kicker">للصيدليات والمهنيين</div><h2>هل تبحث عن تفاصيل المنتجات أو التوفر؟</h2><p>تواصل مع فريق وطن الحياة للاستفسار عن منتجات Purelife Nutrition، الأسعار الحالية، والتوفر لدى الموزع.</p></div><a class="primary-cta" href="https://wa.me/218914371515" target="_blank" rel="noopener">تواصل مع الفريق ↗</a></div></section>
</main>
<div class="contact-strip" id="contact"><strong>تواصل مع وطن الحياة</strong><div class="contact-links"><a href="tel:+218914371515">091 437 1515</a><a href="mailto:pbserumlibya@gmail.com">pbserumlibya@gmail.com</a><span>طرابلس، ليبيا</span></div></div>
<footer class="footer">'''
if old in html:
    html = html.replace(old, new, 1)
else:
    raise SystemExit("Could not find the catalog/footer boundary")

path.write_text(html, encoding="utf-8")
print("Added the company, brands, pharmacy inquiry and contact sections.")
