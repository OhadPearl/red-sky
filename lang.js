// The language of the app, Hebrew or English. Loaded in the head of every page, before anything is drawn.
// Whoever chose one in the menu gets it (?lang=en or ?lang=he in the address chooses too). Else Hebrew for those whose phone or browser
// knows Hebrew, and in Israel, where many keep their phones in English; and English for the rest.
const LANG = (() => {
  const KEY = 'redsky.lang', asked = /[?&]lang=(he|en)\b/.exec(location.search); let l = asked && asked[1];
  try{ if(l) localStorage.setItem(KEY, JSON.stringify(l)); else l = JSON.parse(localStorage.getItem(KEY)); }catch(e){}
  if(l !== 'he' && l !== 'en') l = (navigator.languages || [navigator.language]).some(x => /^(he|iw)\b/i.test(x)) || /^Asia\/(Jerusalem|Tel_Aviv)$/.test(Intl.DateTimeFormat().resolvedOptions().timeZone) ? 'he' : 'en';
  return l;
})(), EN = LANG === 'en', LOCALE = EN ? 'en-GB' : 'he-IL';
Object.assign(document.documentElement, {lang: LANG, dir: EN ? 'ltr' : 'rtl'});
const tr = (he, en) => EN ? en : he;      // what is written by code: both languages side by side
// to the other language, from the menu
const otherLang = () => { try{ localStorage.setItem('redsky.lang', JSON.stringify(EN ? 'he' : 'en')); }catch(e){} const u = new URL(location.href); u.searchParams.delete('lang'); if(u.href !== location.href) location.replace(u.href); else location.reload(); };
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
  "צילום": "Photo",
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
  "איזו שקיעה או זריחה צפויה, ומתי כדאי להיות שם. יש שתי תחזיות: הסיכוי לראות את השמש נוגעת באופק, והסיכוי לעננים שנצבעים באדום. לכל אחת שעה משלה. בוחרים למטה זריחה או שקיעה ויום, ונגיעה במקום פותחת את כל הימים שלו.": "What kind of sunset or sunrise to expect, and when to be there. There are two forecasts: the chance to see the sun meet the horizon, and the chance of clouds turning red. Each has its own time. Choose sunrise or sunset and a day below; tap a place to open all its days.",
  "במפה, אדום הוא עננים אדומים וכתום הוא שמש שרואים עד האופק. כחול הוא מקום שבו לא צפוי לא זה ולא זה, או שההרים בו מסתירים את השמש.": "On the map, red means red clouds and orange means the sun is seen down to the horizon. Blue means neither is expected, or hills there hide the sun.",
  "הסיכוי לעננים אדומים הוא הגבוה ביותר עד 20 ק״מ מהמקום. הסיכוי לראות את השמש הוא במקום עצמו, לפי העננים בכיוון השמש. הוא לא מביא בחשבון אובך, אבק ובניינים.": "The chance of red clouds is the highest within 20 km of the place. The chance to see the sun is at the place itself, by the clouds towards the sun. It doesn't take haze, dust or buildings into account.",
  "הכוכב שומר מקום ב״מקומות שלי״, ונגיעה בכוכב מלא מסירה אותו. שם אפשר לשנות את הסדר: לוחצים לחיצה ארוכה על מקום וגוררים אותו.": "The star saves a place to “My places”, and tapping a full star removes it. You can change the order there: press and hold a place, then drag it.",
  "כדי שהשמיים ייצבעו צריך גם עננים וגם דרך פנויה לקרני השמש אל הצד התחתון שלהם. בשמיים נקיים לגמרי אין עננים שייצבעו, אבל רואים את השמש עד האופק.": "A red sky needs both clouds and a clear path for the sunlight to their undersides. In a perfectly clear sky there are no clouds to colour, but the sun is seen down to the horizon.",
  "הצבע החזק נמשך לפעמים רק כמה דקות. בישראל השיא שלו מגיע עד כ־10 דקות אחרי השקיעה או לפני הזריחה, וככל שמתרחקים מקו המשווה הפער גדל.": "The strong colour sometimes lasts only a few minutes. In Israel it peaks up to about 10 minutes after sunset or before sunrise, and the gap grows further from the equator.",
  "זו הערכה לפי תחזיות העננים של ECMWF ו־DWD ‏(CC BY 4.0) ומפת גבהים של Mapterhorn, לא הבטחה. ככל שהיום רחוק יותר, היא עוד יכולה להשתנות.": "This is an estimate based on the cloud forecasts of ECMWF and DWD (CC BY 4.0) and the Mapterhorn elevation map, not a promise. The further away the day, the more it can still change.",
  "God Mode · שמיים אדומים": "God Mode · Red Sky",
  "סיבוב סביב כדור הארץ, לפתיחת God Mode": "Circle the globe to open God Mode",
  "סובבו את האצבע סביב כדור הארץ": "Circle the globe with your finger",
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
  "הכוכב שליד שם המקום שומר את הנקודה, והיא מסומנת בכוכב על המפה. הקשה על הכוכב מראה את התחזית שם. בכל פתיחה נבדקים המקומות ששמרתם, ומופיעה הודעה כשיש סיכוי גבוה באחד מהם.": "The star beside the name of the place saves the spot, and it gets a star on the map. Tap that star to see its forecast. Each time the app opens it checks your saved places, and tells you when one of them has a high chance.",
  "להסרת מקום, נוגעים בכוכב המלא שלו.": "To remove a place, tap its full star.",
  "כפתור השיתוף בנתוני הנקודה יוצר תמונה של התחזית עם קישור ניווט.": "The share button in the details of a spot makes a picture of the forecast with a navigation link.",
  "שדה ראייה, הרים ונקודות תצפית": "Field of view, mountains and viewpoints",
  "כפתור העין מחשיך את כל מה שלא רואים מהנקודה שבחרתם. בזמן החישוב רואים סריקה סביב הנקודה.": "The eye button darkens everything that can't be seen from the spot you chose. While it works, a sweep runs around the spot.",
  "בזום קרוב רואים את צל ההרים, והקו המקווקו מראה את כיוון השמש בזריחה או בשקיעה. בנתוני הנקודה כתוב מתי השמש באמת נעלמת מאחורי הרכס.": "When you zoom in you see the shadows of the mountains, and the dashed line shows the direction of the sun at sunrise or sunset. The details of the spot say when the sun really disappears behind the ridge.",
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
  "שכבות": "Layers",
  "זריחות ושקיעות בנקודה שנבחרה": "Sunrises and sunsets at the chosen spot",
  "זמן": "Time",
  "הפעלה": "Play",
  "הקשה: הפעלה או עצירה · גרירה: מעבר בזמן · החזקה: גרירה מדויקת": "Tap: play or stop · Drag: move in time · Hold: fine drag"
};
function trPage(root = document.body){
  if(!EN) return;
  const say = s => { const k = s.trim().replace(/\s+/g, ' '), v = PAGE_EN[k]; if(v == null){ if(/[א-ת]/.test(k)) console.warn('no English for: ' + k); return s; } return s.replace(s.trim(), () => v); };
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, n => /^(script|style)$/i.test(n.nodeName) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT);
  for(let n = w.currentNode; n; n = w.nextNode()){
    if(n.nodeType === 3){ if(/[א-ת]/.test(n.data)) n.data = say(n.data); continue; }
    for(const a of ['aria-label', 'title', 'placeholder']) if(n.hasAttribute(a) && /[א-ת]/.test(n.getAttribute(a))) n.setAttribute(a, say(n.getAttribute(a)));
  }
  if(/[א-ת]/.test(document.title)) document.title = say(document.title);
  const app = document.querySelector('meta[name="apple-mobile-web-app-title"]'), m = document.querySelector('link[rel=manifest]');      // for the icon on the home screen
  if(app) app.content = 'Red Sky'; if(m) m.href = 'manifest-en.webmanifest';
}
