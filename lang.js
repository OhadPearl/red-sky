// The language of the app. Loaded in the head of every page, before anything is drawn.
// Whoever chose one in the menu gets it (?lang=en in the address chooses too). Else the first language of the phone or browser, if the app
// has it; Hebrew also for those who know Hebrew at all, and in Israel, where many keep their phones in English; and English for the rest.
// The texts are written in Hebrew and in English side by side, and lang/<language>.js holds the others by their English.
const LANGS = {he: 'עברית', en: 'English', es: 'Español', fr: 'Français', de: 'Deutsch', it: 'Italiano', pt: 'Português', ru: 'Русский'};
const LANG = (() => {
  const KEY = 'redsky.lang', asked = /[?&]lang=([a-z]{2})\b/.exec(location.search), has = x => Object.keys(LANGS).includes(x); let l = asked && has(asked[1]) && asked[1];
  try{ if(l) localStorage.setItem(KEY, JSON.stringify(l)); else l = JSON.parse(localStorage.getItem(KEY)); }catch(e){}
  if(has(l)) return l;
  const mine = (navigator.languages || [navigator.language]).map(x => String(x).slice(0, 2).toLowerCase().replace('iw', 'he'));
  return mine[0] !== 'en' && has(mine[0]) ? mine[0] : mine.includes('he') || /^Asia\/(Jerusalem|Tel_Aviv)$/.test(Intl.DateTimeFormat().resolvedOptions().timeZone) ? 'he' : 'en';
})();
// EN: every language but Hebrew. The page runs from left to right, and the names of places are the English ones.
const EN = LANG !== 'he', LOCALE = {he: 'he-IL', en: 'en-GB', es: 'es-ES', fr: 'fr-FR', de: 'de-DE', it: 'it-IT', pt: 'pt-BR', ru: 'ru-RU'}[LANG];
const HEADING = LANG === 'he' || LANG === 'en' ? 'Shmul' : 'Ohad Heading';      // the font of the big headings: Shmul has no accents
Object.assign(document.documentElement, {lang: LANG, dir: EN ? 'ltr' : 'rtl'});
let TEXTS = {}, forms = null;      // lang/<language>.js fills it: English, with {0} {1}… where something is put in: the same in the language
if(LANG !== 'he' && LANG !== 'en') document.write(`<script src="lang/${LANG}.js${/\?.*|$/.exec(document.currentScript ? document.currentScript.src : '')[0]}"></scr` + 'ipt>');
const said = new Map();
function translate(en){
  if(typeof en !== 'string' || !en) return en; const t = TEXTS[en]; if(t != null) return t; if(said.has(en)) return said.get(en);
  // a text with something put in: found by what is around it, the longest first
  forms = forms || Object.entries(TEXTS).filter(([k]) => /\{\d\}/.test(k)).sort((a, b) => b[0].replace(/\{\d\}/g, '').length - a[0].replace(/\{\d\}/g, '').length)
    .map(([k, v]) => [new RegExp('^' + k.split(/\{\d\}/).map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('([^]*?)') + '$'), v]);
  let out = en; for(const [r, v] of forms){ const m = r.exec(en); if(m){ out = v.replace(/\{(\d)\}/g, (_, i) => m[+i + 1]); break; } }
  if(said.size > 400) said.clear(); said.set(en, out); return out;
}
const tr = (he, en) => LANG === 'he' ? he : LANG === 'en' ? en : translate(en);      // what is written by code: Hebrew and English side by side
const cap = s => s && s[0].toLocaleUpperCase(LOCALE) + s.slice(1).replace(/-feira$/, '');      // days of the week begin with a small letter in many languages; segunda-feira is segunda
// to another language, from the menu
const toLang = l => { try{ localStorage.setItem('redsky.lang', JSON.stringify(l)); }catch(e){} const u = new URL(location.href); u.searchParams.delete('lang'); if(u.href !== location.href) location.replace(u.href); else location.reload(); };
function chooseLang(){
  const d = document.createElement('dialog'); d.className = 'langs'; d.setAttribute('aria-label', tr('שפה', 'Language'));
  d.innerHTML = `<style>.langs{width:min(340px,calc(100vw - 40px));max-height:min(560px,calc(100dvh - 60px));padding:10px;border:0;border-radius:28px;background:#182540;color:#fff6ea;box-sizing:border-box;overflow:auto}.langs::backdrop{background:rgba(6,12,24,.6)}
    .langs button{display:flex;align-items:center;width:100%;min-height:48px;padding:0 16px;border:0;border-radius:18px;background:none;color:inherit;font:500 18px/1.2 "Ohad Square",system-ui,sans-serif;text-align:start;cursor:pointer}.langs button[aria-current]{background:#fff6ea;color:#0a1424}</style>`
    + Object.entries(LANGS).map(([k, n]) => `<button data-l="${k}" lang="${k}" dir="${k === 'he' ? 'rtl' : 'ltr'}"${k === LANG ? ' aria-current="true"' : ''}>${n}</button>`).join('');
  document.body.append(d); d.onclick = e => { const b = e.target.closest('button'); if(b && b.dataset.l !== LANG) toLang(b.dataset.l); else if(b || e.target === d) d.close(); }; d.onclose = () => d.remove(); d.showModal();
}
// What is written in the pages themselves: every text and label is looked up by its Hebrew
const PAGE_EN = !EN ? null : {
  "סובבו את הטלפון לאורך": "Turn your phone upright",
  "התצוגה בנויה למסך עומד": "The app is made for an upright screen",
  "שמיים אדומים": "Red Sky",
  "טוען את התחזית…": "Loading the forecast…",
  "חיפוש מקום": "Search for a place",
  "כלים": "Tools",
  "המקומות שלי": "My places",
  "התחזית איפה שאני": "The forecast where I am",
  "איפה שאני": "Where I am",
  "God Mode, המפה המלאה": "God Mode, the full map",
  "תמיכה בפרויקט": "Support the project",
  "שליחת צילום של השמיים": "Send a photo of the sky",
  "לשלוח צילום של השמיים": "Send a photo of the sky",
  "עוזר לנו לשפר את התחזית": "Helps us improve the forecast",
  "תמיכה": "Support",
  "תפריט": "Menu",
  "שיתוף התחזית": "Share the forecast",
  "זריחה": "Sunrise",
  "שקיעה": "Sunset",
  "מקום": "Place",
  "חזרה": "Back",
  "הוספת מקום": "Add a place",
  "התראות": "Alerts",
  "מה רואים כאן": "What you see here",
  "סיור באפליקציה": "A tour of the app",
  "שיתוף האפליקציה": "Share the app",
  "התקנה בטלפון": "Install on your phone",
  "יצירת קשר": "Contact us",
  "לפתוח במסך הזה": "Open on this screen",
  "עכשיו האפליקציה נפתחת ב־God Mode": "The app now opens in God Mode",
  "עוזרת לנו להחזיק את האפליקציה": "Helps us keep the app running",
  "פרטיות": "Privacy",
  "תנאי שימוש": "Terms of use",
  "הבנתי": "Got it",
  "סיום": "Done",
  "עיר, יישוב או מקום": "City, town or place",
  "ביטול": "Cancel",
  "סגירה": "Close",
  "איזו שקיעה או זריחה צפויה. בוחרים למטה זריחה או שקיעה ויום, ולמעלה מופיעים השעה שלה והסיכוי לעננים שנצבעים באדום. החץ ליד שם המקום מציג גם את הסיכוי לראות את השמש נוגעת באופק, ונגיעה בשם פותחת את כל הימים שלו, עם השעות שכדאי להיות שם. אפשר להזיז את המפה, להתרחק ולהתקרב בשתי אצבעות ולבחור בה מקום.": "What kind of sunset or sunrise to expect. Choose sunrise or sunset and a day below, and at the top you see its time and the chance of clouds turning red. The arrow beside the name of the place also shows the chance to see the sun meet the horizon, and a tap on the name opens all its days, with the best times to be there. You can drag the map, pinch it to zoom out or in, and tap a place on it.",
  "במפה, ככל שאזור כתום ואדום יותר, הסיכוי שם לעננים אדומים גבוה יותר. הסיכוי לראות את השמש עצמה מופיע רק במספרים.": "On the map, the more orange and red an area is, the higher the chance of red clouds there. The chance to see the sun itself is given only in numbers.",
  "הסיכוי לעננים אדומים הוא הגבוה ביותר עד 20 ק״מ מהמקום. הסיכוי לראות את השמש הוא במקום עצמו, לפי העננים בכיוון השמש. הוא לא מביא בחשבון אובך, אבק ובניינים.": "The chance of red clouds is the highest within 20 km of the place. The chance to see the sun is at the place itself, by the clouds towards the sun. It doesn't take haze, dust or buildings into account.",
  "הכוכב שומר מקום ב״מקומות שלי״, ונגיעה בכוכב מלא מסירה אותו. שם אפשר לשנות את הסדר: לוחצים לחיצה ארוכה על מקום וגוררים אותו.": "The star saves a place to “My places”, and tapping a full star removes it. You can change the order there: press and hold a place, then drag it.",
  "כדי שהשמיים ייצבעו צריך גם עננים וגם דרך פנויה לקרני השמש אל הצד התחתון שלהם. בשמיים נקיים לגמרי אין עננים שייצבעו, אבל רואים את השמש עד האופק.": "A red sky needs both clouds and a clear path for the sunlight to their undersides. In a perfectly clear sky there are no clouds to colour, but the sun is seen down to the horizon.",
  "הצבע החזק נמשך לפעמים רק כמה דקות. בישראל השיא שלו מגיע עד כ־10 דקות אחרי השקיעה או לפני הזריחה, וככל שמתרחקים מקו המשווה הפער גדל.": "The strong colour sometimes lasts only a few minutes. In Israel it peaks up to about 10 minutes after sunset or before sunrise, and the gap grows further from the equator.",
  "זו הערכה לפי תחזיות העננים של ECMWF ו־DWD ‏(CC BY 4.0) ומפת גבהים של Mapterhorn, לא הבטחה. ככל שהיום רחוק יותר, היא עוד יכולה להשתנות.": "This is an estimate based on the cloud forecasts of ECMWF and DWD (CC BY 4.0) and the Mapterhorn elevation map, not a promise. The further away the day, the more it can still change.",
  "God Mode · שמיים אדומים": "God Mode · Red Sky",
  "ניסיון נוסף": "Try again",
  "לפתוח תמיד ב־": "Always open in ",
  "גלובוס": "Globe",
  "טוען תחזית לכל העולם": "Loading the forecast for the whole world",
  "נתוני הנקודה": "Details of this spot",
  "שמירה במקומות שלי": "Save to My places",
  "ניקוי": "Clear",
  "צפון למעלה": "North up",
  "סוג מפה": "Map type",
  "שכבות מידע": "Layers",
  "איך משתמשים": "How to use",
  "סיור מודרך": "Guided tour",
  "עזרה": "Help",
  "בחירת נקודה ותנועה במפה": "Choosing a spot and moving the map",
  "הקשה על המפה מראה שם וגובה, והסיכה האדומה שלידם בוחרת את הנקודה. אפשר גם ללחוץ לחיצה ארוכה, לחפש מקום בזכוכית המגדלת שלמעלה, או להקיש על כפתור המיקום.": "Tap the map to see a name and height; the red pin beside them chooses the spot. You can also press and hold, search with the magnifying glass above, or tap the location button.",
  "כל עוד לא בחרתם מקום, התחזית היא למיקום שלכם. הקשה על כפתור המיקום מבטלת את הבחירה ומחזירה אליו.": "Until you choose a place, the forecast is for your location. Tap the location button to clear your choice and return to it.",
  "בזמן שמזיזים את המפה הטקסט והכלים נעלמים, וחוזרים כשעוצרים. הקשה על שם המקום פותחת את הסיכוי והפרטים שלו.": "While you move the map the text and tools disappear, and they return when you stop. Tap the name of the place to open its chance and details.",
  "הקשה כפולה מתקרבת. כדי להתרחק באגודל אחד, הקישו פעמיים, השאירו את האצבע על המסך וגררו.": "Double-tap to zoom in. To zoom out with one thumb, double-tap, keep your finger on the screen and drag.",
  "כשהמפה מסובבת מופיע מצפן. הקשה עליו מחזירה את הצפון למעלה.": "When the map is rotated a compass appears. Tap it to turn north up again.",
  "המקומות שלי ושיתוף": "My places and sharing",
  "הכוכב שליד שם המקום שומר את הנקודה, והיא מסומנת בכוכב על המפה. הקשה על הכוכב מראה את התחזית שם. נקודה על כפתור הכוכב שבצד אומרת שיש סיכוי גבוה באחד מהמקומות ששמרתם.": "The star beside the name of the place saves the spot, and it gets a star on the map. Tap that star to see its forecast. A dot on the star button at the side says that one of your saved places has a high chance.",
  "להסרת מקום, נוגעים בכוכב המלא שלו.": "To remove a place, tap its full star.",
  "כפתור השיתוף בנתוני הנקודה יוצר תמונה של התחזית עם קישור ניווט.": "The share button in the details of a spot makes a picture of the forecast with a navigation link.",
  "שדה ראייה, הרים ונקודות תצפית": "Field of view, mountains and viewpoints",
  "כפתור העין מחשיך את כל מה שלא רואים מהנקודה שבחרתם. בזמן החישוב רואים סריקה סביב הנקודה.": "The eye button darkens everything that can't be seen from the spot you chose. While it works, a sweep runs around the spot.",
  "בזום קרוב רואים את צל ההרים, והקווים המקווקווים מראים איפה השמש והירח בשעה שעל הסרגל. הקו של הירח מופיע כשהוא מעל האופק. הקווים המלאים נשארים כל היום, ומראים איפה השמש והירח עולים ויורדים באופק באותו יום. בנתוני הנקודה כתוב מתי השמש באמת נעלמת מאחורי הרכס.": "When you zoom in you see the shadows of the mountains, and the dashed lines show where the sun and the moon are at the time on the bar. The moon's line appears while it is above the horizon. The solid lines stay all day, and show where the sun and the moon rise and set on the horizon that day. The details of the spot say when the sun really disappears behind the ridge.",
  "הנקודות הירוקות הן נקודות תצפית. כתומה או אדומה: רואים ממנה שמיים אדומים. סגולה: רואים ממנה עננים אדומים בצד שמול השמש.": "The green dots are viewpoints. Orange or red: a red sky can be seen from it. Purple: red clouds can be seen on the side opposite the sun.",
  "מה אומרים הצבעים": "What the colours mean",
  "ככל שהצבע על העננים אטום יותר, הסיכוי לשמיים אדומים גבוה יותר. סיכוי של 36% נצבע באטימות של 36%.": "The more solid the colour on the clouds, the higher the chance of a red sky. A 36% chance is painted at 36% opacity.",
  "המספר של מקום הוא הסיכוי הגבוה ביותר עד 20 ק״מ ממנו, ולכן הוא יכול להיות גבוה מהצבע שבדיוק מעליו.": "The number of a place is the highest chance within 20 km of it, so it can be higher than the colour right above it.",
  "הגוון הוא לפי גובה השמש: צהוב כ־20 דקות לפני השקיעה, כתום בשקיעה, אדום מעט אחריה ומג׳נטה בסוף. עננים גבוהים נשארים צבועים זמן רב יותר.": "The shade follows the height of the sun: yellow about 20 minutes before sunset, orange at sunset, red a little after it and magenta at the end. High clouds stay coloured longer.",
  "כשמתקרבים, העננים נעלמים והצבע נשאר כהילה בשולי המסך, כדי לא להסתיר את הקרקע.": "When you zoom in, the clouds disappear and the colour stays as a halo at the edges of the screen, so it doesn't hide the ground.",
  "שכבות העננים: נמוכים עד 2 ק״מ, בינוניים עד 3 ק״מ, וגבוהים מעל זה. בחלון השכבות אפשר להציג או להסתיר כל גובה בנפרד, יחד עם הצבעים שלו.": "Cloud layers: low up to 2 km, middle up to 3 km, and high above that. In the layers window you can show or hide each height separately, together with its colours.",
  "סרגל הזמן נפתח על 48 השעות הקרובות, כדי לחסוך בגלישה. החץ שבסוף הסרגל טוען את שאר התחזית.": "The time bar opens on the next 48 hours, to save data. The arrow at its end loads the rest of the forecast.",
  "איך מחושב הסיכוי": "How the chance is calculated",
  "עננים נצבעים באדום כשהשמש כבר מתחת לאופק, והקרניים שלה עדיין מגיעות אליהם מלמטה.": "Clouds turn red when the sun is already below the horizon and its rays still reach them from below.",
  "לכל נקודה נבדק אם יש מעליה עננים שיכולים להיצבע, ואם הדרך של הקרניים אליהם פנויה, לאורך מאות קילומטרים לכיוון השמש.": "For each spot we check whether there are clouds above it that can take the colour, and whether the path of the rays to them is clear, for hundreds of kilometres towards the sun.",
  "עננים נמוכים מסתירים את השמיים שמעליהם רק כשהם מכסים 90% ומעלה.": "Low clouds hide the sky above them only when they cover 90% or more.",
  "אורות הצפון": "Northern lights",
  "הזוהר הירוק והאדום סביב הקטבים מופיע רק בחושך, ומצויר בגובה האמיתי שלו, מעל העננים.": "The green and red glow around the poles appears only in the dark, and is drawn at its real height, above the clouds.",
  "בשעה הקרובה הוא לפי מפת NOAA, ובהמשך הערכה לפי תחזית Kp לשלושה ימים. בנתוני הנקודה מופיע הסיכוי לראות אותו, ואם עננים מסתירים אותו.": "For the next hour it follows the NOAA map, and after that it is an estimate from the three-day Kp forecast. The details of a spot give the chance of seeing it, and whether clouds hide it.",
  "מקורות, תנאים ויצירת קשר": "Sources, terms and contact",
  "הדגמה.": "Demo.",
  "תחזית עננים: ECMWF ו־Deutscher Wetterdienst ‏(נתונים פתוחים, CC BY 4.0), בעיבוד שלנו. אורות הצפון: NOAA SWPC (OVATION ותחזית Kp). מפות: Mapbox, OpenFreeMap, OpenMapTiles, OpenStreetMap. גבהים: Mapterhorn (לפי המקורות שלו). שמות מקומות: GeoNames (CC BY 4.0) ו־OpenStreetMap (ODbL). נקודות תצפית: OpenStreetMap (ODbL).": "Cloud forecast: ECMWF and Deutscher Wetterdienst (open data, CC BY 4.0), processed by us. Northern lights: NOAA SWPC (OVATION and the Kp forecast). Maps: Mapbox, OpenFreeMap, OpenMapTiles, OpenStreetMap. Heights: Mapterhorn (from its sources). Place names: GeoNames (CC BY 4.0) and OpenStreetMap (ODbL). Viewpoints: OpenStreetMap (ODbL).",
  "זו הערכה מבוססת תחזית, לא הבטחה.": "This is an estimate based on a forecast, not a promise.",
  "מדיניות פרטיות": "Privacy policy",
  "כרטיס התחזית לשיתוף": "The forecast card to share",
  "מאיפה": "From where",
  "שם המקום": "Name of the place",
  "שיתוף": "Share",
  "העתקת טקסט": "Copy text",
  "שמירת תמונה": "Save picture",
  "חזרה לתצוגה הפשוטה": "Back to the simple view",
  "המיקום שלי": "My location",
  "שדה הראייה מהנקודה": "Field of view from this spot",
  "מסך מלא": "Full screen",
  "מבט מהקרקע": "View from the ground",
  "חזרה למפה": "Back to the map",
  "טוען את הנוף…": "Loading the view…",
  "שמש": "Sun",
  "ירח": "Moon",
  "הכפתור עם הדמות מראה את הנוף מהנקודה, מגובה 2 מטרים מעל הקרקע: גוררים כדי להסתכל לכל הכיוונים, ומקרבים בשתי אצבעות. במקום שבו אתם נמצאים הנוף זז עם הטלפון, והכפתור בפינה מחליף בין תנועה לגרירה. השמש והירח נמצאים בדיוק במקום שבו יהיו בשעה שעל הסרגל, והנקודות מראות את המסלול שלהם, עם נקודה גדולה בכל שעה עגולה. טבעת ריקה אומרת שהם מאחורי הר או מתחת לאופק. העננים הם לפי התחזית: הכמות, הגובה והצבע מחושבים, והצורות עצמן להמחשה בלבד. שמש או ירח שמאחורי ענן נראים חיוורים. מבנים ועצים לא מופיעים.": "The button with the figure shows the view from the spot, 2 metres above the ground: drag to look in every direction, and pinch to come closer. Where you are yourself, the view moves with your phone, and the button in the corner switches between moving and dragging. The sun and the moon are exactly where they will be at the time on the bar, and the dots show their path, with a larger dot on every full hour. An empty ring means they are behind a mountain or below the horizon. The clouds follow the forecast: how many there are, how high and in what colour is calculated, and their shapes are only an illustration. A sun or moon behind a cloud looks pale. Buildings and trees are not shown.",
  "תנועה עם הטלפון": "Move with the phone",
  "הרימו את הטלפון מול העיניים": "Raise your phone to eye level",
  "שכבות": "Layers",
  "זריחות ושקיעות בנקודה שנבחרה": "Sunrises and sunsets at the chosen spot",
  "זמן": "Time",
  "הפעלה": "Play",
  "הקשה: הפעלה או עצירה · גרירה: מעבר בזמן · החזקה: גרירה מדויקת": "Tap: play or stop · Drag: move in time · Hold: fine drag"
};
function trPage(root = document.body){
  if(!EN) return;
  const say = s => { const k = s.trim().replace(/\s+/g, ' '), v = LANG === 'en' || PAGE_EN[k] == null ? PAGE_EN[k] : translate(PAGE_EN[k]); if(v == null){ if(/[א-ת]/.test(k)) console.warn('no English for: ' + k); return s; } return s.replace(s.trim(), () => v); };
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, n => /^(script|style)$/i.test(n.nodeName) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT);
  for(let n = w.currentNode; n; n = w.nextNode()){
    if(n.nodeType === 3){ if(/[א-ת]/.test(n.data)) n.data = say(n.data); continue; }
    for(const a of ['aria-label', 'title', 'placeholder']) if(n.hasAttribute(a) && /[א-ת]/.test(n.getAttribute(a))) n.setAttribute(a, say(n.getAttribute(a)));
  }
  if(/[א-ת]/.test(document.title)) document.title = say(document.title);
  const app = document.querySelector('meta[name="apple-mobile-web-app-title"]'), m = document.querySelector('link[rel=manifest]');      // for the icon on the home screen
  if(app) app.content = 'Red Sky'; if(m) m.href = 'manifest-en.webmanifest';
}
