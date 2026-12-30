// "שמיים אדומים" page for travel-il.com. Tag name: red-sky-page
const FONTS = `@font-face{font-family:RedSkySq;src:url(https://sky.travel-il.com/fonts/ohad-square-regular.woff2);font-weight:400}@font-face{font-family:RedSkySq;src:url(https://sky.travel-il.com/fonts/ohad-square-medium.woff2);font-weight:500}@font-face{font-family:RedSkyShmul;src:url(https://sky.travel-il.com/fonts/shmul.woff2)}`;
const CSS = `:host{--night:#0a1424;--panel:#182540;--orange:#f0642e;--amber:#ffb066;--blue:#93a0cc;--cream:#fff6ea;--red:#c43a1c;--sand:#ffc79c;--logo:#4d69c0;--pad:max(24px,calc(var(--w)/2 - 560px))}
*{box-sizing:border-box}:host{display:block;direction:rtl;text-align:right;background:var(--night);color:var(--cream);font:400 20px/1.55 RedSkySq,sans-serif;overflow:hidden}
h1,h2,h3{font-family:RedSkyShmul;font-weight:400;margin:0;line-height:1.08;text-wrap:balance}p{margin:0}a{color:inherit}img{display:block}.sky{object-fit:cover}
.phone img{width:100%;height:auto}
/* first: a strip and its picture, as a card of the app */
.hero{position:relative;background:var(--orange);color:var(--night)}
.hero .t{padding:72px var(--pad) 54px;min-height:300px}.hero h1{font-size:58px}.hero .t p{font-size:24px;line-height:1.4;max-width:21em;margin-top:14px;text-wrap:balance}
.hero .sky{width:100%;height:470px}.hero .phone{position:absolute;left:calc(var(--pad) + 30px);top:56px;width:330px}
.btns{display:flex;flex-wrap:wrap;gap:12px;margin-top:26px}.btn{display:inline-flex;align-items:center;min-height:56px;padding:0 26px;border-radius:16px;font-weight:500;font-size:20px;text-decoration:none;background:var(--night);color:var(--cream)}.btn.soon{background:none;border:2px solid var(--night);color:var(--night)}
/* what the numbers look like */
.sec{padding:96px var(--pad)}.sec h2{font-size:38px}.sec h3,.row h3{font-size:29px}.sec.in h3{margin-top:26px}.sec .lead{max-width:44em;margin-top:14px;color:var(--sand);text-wrap:balance}.sec.in{padding-bottom:48px}
.three{display:grid;grid-template-columns:repeat(3,1fr);margin-top:0}.three>div>div{display:flex;align-items:center;justify-content:space-between;height:104px;padding:0 26px;color:var(--night)}
.three h3{font-size:24px}.three span{font-size:40px;line-height:1;direction:ltr;letter-spacing:-.03em}.three i{font-style:normal;font-size:.5em;margin-left:3px}.three .sky{width:100%;height:330px}
.lo>div{background:var(--blue)}.md>div{background:var(--amber)}.hi>div{background:var(--orange)}.hi span{background:var(--red);color:var(--cream);border-radius:14px;padding:11px 12px 7px}
/* how it works */
.how{display:grid;grid-template-columns:1fr 1.15fr;gap:64px;align-items:center}.how svg{width:100%;height:auto}.how p{margin-top:16px;color:#dfe4f5}
/* the screens */
.row{display:grid;grid-template-columns:1fr 1fr;align-items:center;padding:0 var(--pad);overflow:hidden}.row .w{padding:70px 0}.row p{font-size:21px;max-width:25em;margin-top:16px}.row .phone{width:320px;margin:64px auto -190px}
.places{background:var(--blue);color:var(--night)}.god{background:var(--panel)}.god .w{order:2}.god p{color:#dfe4f5}
/* last */
.end{background:var(--orange);color:var(--night);padding:70px var(--pad) 62px}.end h2{font-size:34px}.end .btns+.btns{margin-top:12px}
.btn.give{gap:10px;background:var(--logo);color:var(--cream)}
/* how to put it on the home screen */
.put{background:var(--logo);color:var(--cream);padding:64px var(--pad)}.put h2{font-size:34px}.put .two{display:grid;grid-template-columns:1fr 1fr 1fr;gap:44px;margin-top:26px}.put h3{font:500 23px/1.3 RedSkySq,sans-serif;color:var(--amber)}.put ol{margin:8px 0 0;padding:0 1.2em 0 0}.put li{padding:2px 0}.put .two p{margin-top:8px}
.links{display:flex;flex-wrap:wrap;gap:8px 30px;padding:26px var(--pad);font-size:17px;color:var(--sand)}
@media(min-width:801px){.hero .t{height:330px}.end{height:310px}.put{min-height:450px}.sec.in{height:320px}.sec.how{height:520px}.row{height:540px}.links{height:86px}}
@media(min-width:801px) and (max-width:1200px){.hero h1{font-size:52px}.hero .t p{max-width:19em}.hero .phone{left:24px}}
/* on a phone Wix gives at least 5,600 px: what is left over shows more of the two phones */
@media(max-width:800px){:host{font-size:18px;display:flex;flex-direction:column}.row{flex:1 0 auto;align-content:start}
.hero .t{padding:34px 22px 30px;min-height:0}.hero h1{font-size:40px}.hero .t p{font-size:20px}.hero .phone{position:relative;left:auto;top:auto;width:264px;margin:0 auto -470px;z-index:1}.hero .sky{height:520px}.btn{width:100%;justify-content:center}
.sec{padding:60px 22px}.sec h2{font-size:32px}.sec h3,.row h3{font-size:25px}.three{grid-template-columns:1fr}.three>div>div{height:84px;padding:0 22px}.three .sky{height:210px}
.how{grid-template-columns:1fr;gap:34px}.row{grid-template-columns:1fr;padding:0 22px}.row .w{padding:54px 0 0;order:0!important}.row p{font-size:18px}.row .phone{width:264px;margin:34px auto -150px}.end{padding:50px 22px}.end h2{font-size:27px}.put{padding:48px 22px}.put h2{font-size:27px}.put .two{grid-template-columns:1fr;gap:26px}.links{padding:24px 22px}}`;
const PAGE = `<section class="hero"><div class="t"><h1>שמיים אדומים</h1><p>מה הסיכוי לשקיעה או לזריחה אדומה, במקום שבו אתם נמצאים.</p>
</div>
<div class="phone"><img src="https://static.wixstatic.com/media/3361d0_0b867a79bcfb4f26be65e55d96a589ba~mv2.png/v1/fill/w_659,h_1391,al_c,q_88,enc_auto/red-sky.png" alt="מפת ישראל עם הסיכוי לזריחה אדומה בכל אזור"></div><img class="sky" src="https://static.wixstatic.com/media/3361d0_511f6dc3e29e4e47ae0ccfc59a83b1f8~mv2.jpg/v1/fill/w_2880,h_940,al_c,q_88,enc_auto/red-sky.jpg" alt="תל אביב בשקיעה אדומה"></section>
<section class="end"><h2>חינם, בלי הרשמה ובלי פרסומות</h2><div class="btns"><a class="btn" href="https://apps.apple.com/il/app/id6852479050" target="_blank" rel="noopener">להורדה מ־App Store</a><a class="btn" href="https://sky.travel-il.com/" target="_blank" rel="noopener">לפתוח בדפדפן</a><a class="btn give" href="https://pay.grow.link/OTQ5ODc~66db581766da1b5d9f17e2fd050e1c4c-NDQ3OTM3OA" target="_blank" rel="noopener"><svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path fill="#ff8a4c" d="M12 21S2.8 15.4 2.8 8.900A5 5 0 0 1 12 6.200a5 5 0 0 1 9.200 2.700C21.200 15.400 12 21 12 21z"/></svg>תמיכה</a></div><div class="btns"><span class="btn soon">בקרוב בגוגל פליי</span></div></section>
<section class="put"><h2>איך שמים אותה על מסך הבית?</h2><div class="two">
<div><h3>באייפון</h3><ol><li>מורידים את האפליקציה מ־<span style="white-space:nowrap">App Store</span>.</li><li>שומרים מקומות ומפעילים התראות בתפריט.</li><li>מוסיפים את הווידג׳ט למסך הבית.</li></ol></div>
<div><h3>באנדרואיד</h3><ol><li>פותחים ב־Chrome.</li><li>לוחצים על שלוש הנקודות.</li><li>בוחרים ״הוספה למסך הבית״.</li></ol></div>
<div><h3>ואז שומרים מקומות</h3><p>פותחים מהאייקון החדש ושומרים שם. המקומות נשמרים בטלפון, בלי הרשמה.</p><p>התראות וווידג׳ט יש כרגע רק באפליקציה לאייפון. אפליקציה אמיתית גם לאנדרואיד דורשת ממני זמן וכסף. שימו כמה שקלים אם אתם רוצים לתמוך בזה.</p></div></div></section>
<section class="sec in"><h2>איך זה עובד?</h2><h3>לא כל ערב השמיים נדלקים</h3><p class="lead">לכל שקיעה וזריחה יש אחוז. ככה נראית חיפה בשלושה ערבים:</p></section>
<section class="three"><div class="lo"><div><h3>סיכוי נמוך</h3><span>13<i>%</i></span></div><img class="sky" src="https://static.wixstatic.com/media/3361d0_d7a7747557f84aa2b9ac956fd0cc1576~mv2.jpg/v1/fill/w_1280,h_880,al_c,q_88,enc_auto/red-sky.jpg" alt="חיפה בסיכוי נמוך"></div><div class="md"><div><h3>יש סיכוי</h3><span>48<i>%</i></span></div><img class="sky" src="https://static.wixstatic.com/media/3361d0_f3f2f2b6bd3848e2968aa8e89084727b~mv2.jpg/v1/fill/w_1280,h_880,al_c,q_88,enc_auto/red-sky.jpg" alt="חיפה כשיש סיכוי"></div><div class="hi"><div><h3>סיכוי גבוה</h3><span>88<i>%</i></span></div><img class="sky" src="https://static.wixstatic.com/media/3361d0_1aa192a6a6024b48b7885babf8cb471c~mv2.jpg/v1/fill/w_1280,h_880,al_c,q_88,enc_auto/red-sky.jpg" alt="חיפה בסיכוי גבוה"></div></section>
<section class="sec how"><div><h3>למה העננים נצבעים באדום?</h3><p>אחרי השקיעה השמש עדיין מאירה את העננים מלמטה. בדרך הארוכה דרך האוויר נשאר מהאור שלה בעיקר האדום.</p><p>האפליקציה בודקת אם יהיו מעליכם עננים מתאימים, ואם הדרך של האור אליהם פנויה. זה מבוסס על תחזית העננים של ECMWF, המרכז האירופי לתחזיות מזג אוויר, וזו הערכה, לא הבטחה.</p></div>
<svg viewBox="0 0 620 400" role="img" aria-label="השמש מתחת לאופק מאירה את העננים מלמטה"><rect width="620" height="400" rx="26" fill="#2b2350"/><path d="M110 338 306 118H560z" fill="#f0642e" opacity=".6"/>
<path d="M300 100a26 26 0 0 1 26-26h20a40 40 0 0 1 72-14 34 34 0 0 1 58 14h64a24 24 0 0 1 0 48H326a24 24 0 0 1-26-22z" fill="#f0642e"/><path d="M326 122h214a24 24 0 0 0 22-14c-60 8-190 8-260-2 3 9 12 16 24 16z" fill="#ffc79c"/>
<path d="M0 290C150 252 420 252 620 290V374a26 26 0 0 1-26 26H26a26 26 0 0 1-26-26z" fill="#0f1b33"/><circle cx="110" cy="340" r="38" fill="#ffb066"/>
<g fill="#fff6ea"><circle cx="446" cy="232" r="7"/><path d="M438 243h16l3 24h-22z"/></g><g fill="#fff6ea" font-family="RedSkySq" font-size="20"><text x="446" y="300" text-anchor="middle">אתם</text><text x="164" y="347" direction="ltr">השמש</text></g></svg></section>
<section class="row places"><div class="w"><h3>המקומות שלכם</h3><p>שומרים את הבית, את החוף ואת המצפה שאוהבים, ורואים את השקיעה או הזריחה הבאה בכל אחד מהם.</p></div><div class="phone"><img src="https://static.wixstatic.com/media/3361d0_05d05ac1bb604a3d98a11e5d22fe6ac0~mv2.png/v1/fill/w_659,h_1391,al_c,q_88,enc_auto/red-sky.png" alt="המקומות שלי"></div></section>
<section class="row god"><div class="w"><h3><bdi>God Mode</bdi></h3><p>מפת עולם לצלמים ולסקרנים: עננים, אור ולילה, לכל שעה בימים הקרובים.</p><p>רואים מתי השמש נעלמת מאחורי הרכס, מה רואים מכל נקודת תצפית, ומה הסיכוי לאורות הצפון.</p></div><div class="phone"><img src="https://static.wixstatic.com/media/3361d0_8bf083157ba343858d4b7154ca693249~mv2.png/v1/fill/w_659,h_1391,al_c,q_88,enc_auto/red-sky.png" alt="God Mode"></div></section>
<div class="links"><a href="https://sky.travel-il.com/support.html">עזרה ויצירת קשר</a><a href="https://sky.travel-il.com/privacy.html">פרטיות</a><a href="https://sky.travel-il.com/terms.html">תנאי שימוש</a></div>`;

class RedSkyPage extends HTMLElement {
  connectedCallback() {
    if (this.shadowRoot) return;
    // fonts have to be declared in the page itself, not inside the element
    const f = document.createElement('style');
    f.textContent = FONTS;
    document.head.append(f);
    // browser add-ons that darken pages turned our colours into brown: the page asks Dark Reader to leave it as it is
    this.lock = Object.assign(document.createElement('meta'), { name: 'darkreader-lock' });
    document.head.append(this.lock);
    this.attachShadow({ mode: 'open' }).innerHTML = '<style>' + CSS + '</style>' + PAGE;
    // as wide as the window, wherever the element was put in the page
    const fit = () => {
      const w = document.documentElement.clientWidth, s = this.style;
      s.marginLeft = '0px';
      s.width = w + 'px';
      s.marginLeft = -this.getBoundingClientRect().left + 'px';
      s.setProperty('--w', w + 'px');
    };
    fit();
    addEventListener('resize', fit);
    addEventListener('load', fit);
  }
}
if (!customElements.get('red-sky-page')) customElements.define('red-sky-page', RedSkyPage);
