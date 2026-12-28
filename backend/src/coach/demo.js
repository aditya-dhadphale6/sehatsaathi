// Demo coach: intent-aware replies so the product never breaks in front of
// judges when Sarvam is unreachable or no key is configured. Full packs for
// Hindi/Marathi/English; a native-script default + follow-up for the other
// eight languages, so demo mode never speaks English text in a Tamil voice.
const DEMO = {
 'hi-IN': {
  tired:'थकान असली है, बहाना नहीं। आज भारी वर्कआउट छोड़ो — 10 मिनट हल्की वॉक, एक गिलास पानी, और जल्दी सोना। रिकवरी भी ट्रेनिंग है। कल फिर चेक-इन करो।',
  meal:'आज का आसान शाकाहारी प्लेट: दाल + चावल या रोटी + एक कटोरी सब्ज़ी + दही। प्रोटीन के लिए पनीर, सोया या चना जोड़ो। खाना छोटा नहीं, संतुलित रखो।',
  workout:'आज 20 मिनट काफी हैं: 5 मिनट वॉर्म-अप, फिर स्क्वाट, पुश-अप और प्लैंक के 3 राउंड। फॉर्म पहले, रफ़्तार बाद में। दर्द हो तो रुक जाओ।',
  sleep:'सोने से 30 मिनट पहले फोन दूर, कमरा ठंडा और अंधेरा। कल सुबह की ऊर्जा आज रात बनती है। एक ही समय पर सोने की आदत सबसे मज़बूत है।',
  water:'अभी एक गिलास पानी पियो और बोतल सामने रखो। दिन भर में छोटे-छोटे घूंट, एक साथ ज़्यादा नहीं। प्यास लगने का इंतज़ार मत करो।',
  weekly:'इस हफ़्ते की रिपोर्ट: निरंतरता ही जीत है। जो दिन छूटा, उसे भूलो — आज का एक छोटा लक्ष्य पूरा करो और स्ट्रीक फिर से बनाओ।',
  default:'बहुत बढ़िया! आज का लक्ष्य छोटा रखो — 20 मिनट वॉक, 2 लीटर पानी, और सोने से पहले फोन दूर। निरंतरता ही असली ताकत है। कल फिर चेक-इन करो, मैं तुम्हारे साथ हूँ।' },
 'mr-IN': {
  tired:'थकवा खरा आहे, बहाणा नाही. आज जड वर्कआउट सोड — 10 मिनिटं हलकं चालणं, एक ग्लास पाणी आणि लवकर झोप. रिकव्हरी हाही ट्रेनिंगचाच भाग आहे.',
  meal:'आजची सोपी शाकाहारी थाळी: डाळ + भात किंवा पोळी + एक वाटी भाजी + दही. प्रोटीनसाठी पनीर, सोया किंवा हरभरे घाल. जेवण छोटं नाही, संतुलित ठेव.',
  workout:'आज 20 मिनिटं पुरेत: 5 मिनिटं वॉर्म-अप, मग स्क्वाट, पुश-अप आणि प्लँकचे 3 राउंड. फॉर्म आधी, वेग नंतर. दुखलं तर थांब.',
  sleep:'झोपण्याच्या 30 मिनिटं आधी फोन दूर, खोली थंड आणि अंधारी. उद्याची ऊर्जा आज रात्री तयार होते.',
  water:'आत्ता एक ग्लास पाणी पी आणि बाटली समोर ठेव. दिवसभर छोटे घोट घे, एकदम जास्त नाही.',
  weekly:'या आठवड्याचा अहवाल: सातत्य हीच जीत. जो दिवस चुकला तो विसर — आजचं एक छोटं लक्ष्य पूर्ण कर आणि स्ट्रीक पुन्हा बनव.',
  default:'खूप छान! आजचं लक्ष्य छोटं ठेव — 20 मिनिटं चालणं, 2 लिटर पाणी, आणि झोपण्याआधी फोन दूर. सातत्य हीच खरी ताकद आहे. उद्या पुन्हा चेक-इन कर, मी तुझ्यासोबत आहे.' },
 'en-IN': {
  tired:'Tired is real, not an excuse. Skip the heavy workout today — a 10-minute easy walk, a glass of water, and an early night. Recovery is training too. Check in tomorrow.',
  meal:'Today\'s simple vegetarian plate: dal + rice or roti + a bowl of sabzi + curd. Add paneer, soya or chana for protein. Keep it balanced, not small.',
  workout:'20 minutes is enough today: 5-minute warm-up, then 3 rounds of squats, push-ups and plank. Form first, speed later. Stop if anything hurts.',
  sleep:'Phone away 30 minutes before bed, room cool and dark. Tomorrow\'s energy is built tonight. A fixed sleep time is the strongest habit.',
  water:'Drink a glass of water now and keep the bottle in sight. Small sips all day beat one big gulp. Don\'t wait to feel thirsty.',
  weekly:'Your week in one line: consistency is the win. Forget the missed day — finish one small goal today and rebuild the streak.',
  default:'Great start! Keep today small and winnable — a 20-minute walk, 2 litres of water, phone away before bed. Consistency beats intensity. Check in tomorrow, I am with you.' },
 'ta-IN': { default:'வணக்கம்! இன்று சிறிய இலக்கு வைத்துக்கொள்ளுங்கள் — 20 நிமிடம் நடை, போதுமான தண்ணீர், சீக்கிரம் தூக்கம். தொடர்ச்சிதான் உண்மையான பலம்.' },
 'te-IN': { default:'బాగుంది! ఈరోజు చిన్న లక్ష్యం పెట్టుకోండి — 20 నిమిషాలు నడక, సరిపడా నీరు, త్వరగా నిద్ర. కొనసాగింపే నిజమైన బలం.' },
 'bn-IN': { default:'খুব ভালো! আজ ছোট লক্ষ্য রাখুন — 20 মিনিট হাঁটা, পর্যাপ্ত জল, তাড়াতাড়ি ঘুম। ধারাবাহিকতাই আসল শক্তি।' },
 'kn-IN': { default:'ತುಂಬಾ ಒಳ್ಳೆಯದು! ಇಂದು ಚಿಕ್ಕ ಗುರಿ ಇಟ್ಟುಕೊಳ್ಳಿ — 20 ನಿಮಿಷ ನಡಿಗೆ, ಸಾಕಷ್ಟು ನೀರು, ಬೇಗ ನಿದ್ರೆ. ನಿರಂತರತೆಯೇ ನಿಜವಾದ ಶಕ್ತಿ.' },
 'ml-IN': { default:'വളരെ നല്ലത്! ഇന്ന് ചെറിയ ലക്ഷ്യം വെക്കൂ — 20 മിനിറ്റ് നടത്തം, ആവശ്യത്തിന് വെള്ളം, നേരത്തെ ഉറക്കം. തുടർച്ചയാണ് യഥാർത്ഥ ശക്തി.' },
 'gu-IN': { default:'ખૂબ સરસ! આજે નાનું લક્ષ્ય રાખો — 20 મિનિટ ચાલવું, પૂરતું પાણી, વહેલી ઊંઘ. સાતત્ય જ સાચી શક્તિ છે.' },
 'pa-IN': { default:'ਬਹੁਤ ਵਧੀਆ! ਅੱਜ ਛੋਟਾ ਟੀਚਾ ਰੱਖੋ — 20 ਮਿੰਟ ਸੈਰ, ਕਾਫ਼ੀ ਪਾਣੀ, ਜਲਦੀ ਨੀਂਦ। ਨਿਰੰਤਰਤਾ ਹੀ ਅਸਲ ਤਾਕਤ ਹੈ।' },
 'od-IN': { default:'ବହୁତ ଭଲ! ଆଜି ଛୋଟ ଲକ୍ଷ୍ୟ ରଖନ୍ତୁ — 20 ମିନିଟ୍ ଚାଲିବା, ଯଥେଷ୍ଟ ପାଣି, ଶୀଘ୍ର ଶୋଇବା। ନିୟମିତତା ହିଁ ପ୍ରକୃତ ଶକ୍ତି।' }
};
function intentOf(msg = '') { const m = msg.toLowerCase();
  if (/meal|food|eat|diet|protein|खाना|भोजन|जेवण|आहार/.test(m)) return 'meal';
  if (/tired|thak|थक|थकलो|exhaust/.test(m)) return 'tired';
  if (/workout|exercise|gym|push|व्यायाम|वर्कआउट/.test(m)) return 'workout';
  if (/sleep|नींद|सोना|झोप/.test(m)) return 'sleep';
  if (/water|पानी|पाणी|hydrate/.test(m)) return 'water';
  if (/week|report|हफ़्त|आठवड|सप्ताह/.test(m)) return 'weekly';
  return 'default'; }
const FOLLOWUP = { 'hi-IN':' और बताइए, कल रात नींद कैसी रही?', 'mr-IN':' आणि सांगा, काल रात्री झोप कशी झाली?',
 'en-IN':' Tell me, how did you sleep last night?', 'ta-IN':' நேற்று இரவு தூக்கம் எப்படி இருந்தது?',
 'te-IN':' నిన్న రాత్రి నిద్ర ఎలా ఉంది?', 'bn-IN':' গত রাতে ঘুম কেমন হয়েছে?',
 'kn-IN':' ನಿನ್ನೆ ರಾತ್ರಿ ನಿದ್ರೆ ಹೇಗಿತ್ತು?', 'ml-IN':' ഇന്നലെ രാത്രി ഉറക്കം എങ്ങനെയായിരുന്നു?',
 'gu-IN':' ગઈ રાત્રે ઊંઘ કેવી રહી?', 'pa-IN':' ਕੱਲ ਰਾਤ ਨੀਂਦ ਕਿਵੇਂ ਰਹੀ?', 'od-IN':' ଗତରାତି ନିଦ କେମିତି ହେଲା?' };
// Weekly report with the user's real numbers when we have them.
function weeklyReply(lang, s) {
  if (!s || !s.total) return null;
  const sleep = s.sleepAvg7 != null ? {
    'hi-IN': ` औसत नींद ${s.sleepAvg7} घंटे रही।`,
    'mr-IN': ` सरासरी झोप ${s.sleepAvg7} तास झाली.`,
    'en-IN': ` Average sleep was ${s.sleepAvg7} hours.` }[lang] || '' : '';
  const moved = s.workoutDays7 ? {
    'hi-IN': ` ${s.workoutDays7} दिन शरीर हिला${s.activityMin7 ? `, कुल ${s.activityMin7} मिनट` : ''}।`,
    'mr-IN': ` ${s.workoutDays7} दिवस शरीर हललं${s.activityMin7 ? `, एकूण ${s.activityMin7} मिनिटं` : ''}.`,
    'en-IN': ` You moved on ${s.workoutDays7} days${s.activityMin7 ? `, ${s.activityMin7} minutes in all` : ''}.` }[lang] || '' : '';
  const water = s.waterAvg7 != null ? {
    'hi-IN': ` रोज़ औसत ${s.waterAvg7} गिलास पानी।`,
    'mr-IN': ` रोज सरासरी ${s.waterAvg7} ग्लास पाणी.`,
    'en-IN': ` Water averaged ${s.waterAvg7} glasses a day.` }[lang] || '' : '';
  if (lang === 'mr-IN') return `या आठवड्यात ${s.activeDays7} दिवसांत ${s.last7} चेक-इन, आणि तुमची स्ट्रीक ${s.streak} दिवसांची आहे. सातत्य हीच जीत — आजचं एक छोटं लक्ष्य पूर्ण करा.${sleep}${moved}${water}`;
  if (lang === 'en-IN') return `This week: ${s.last7} check-ins across ${s.activeDays7} days, and your streak is ${s.streak} days. Consistency is the win — finish one small goal today.${sleep}${moved}${water}`;
  if (lang === 'hi-IN') return `इस हफ़्ते ${s.activeDays7} दिनों में ${s.last7} चेक-इन, और आपकी स्ट्रीक ${s.streak} दिन की है। निरंतरता ही जीत है — आज का एक छोटा लक्ष्य पूरा कीजिए।${sleep}${moved}${water}`;
  return null; }
// Today's plate comes from the real meal engine, with its protein number,
// so the suggestion changes daily instead of repeating one static line.
function mealReply(lang, meal) {
  if (!meal || !meal.display) return null;
  if (lang === 'mr-IN') return `आजची थाळी: ${meal.display}. यातून सुमारे ${meal.protein} ग्रॅम प्रोटीन मिळेल. जेवण छोटं नाही, संतुलित ठेव.`;
  if (lang === 'en-IN') return `Today's plate: ${meal.display}. That gives about ${meal.protein} grams of protein. Keep it balanced, not small.`;
  if (lang === 'hi-IN') return `आज की प्लेट: ${meal.display}। इससे करीब ${meal.protein} ग्राम प्रोटीन मिलेगा। खाना छोटा नहीं, संतुलित रखो।`;
  return null; }
function demoReply(lang, msg, stats, meal) { const pack = DEMO[lang] || DEMO['en-IN'];
  const intent = intentOf(msg);
  const body = (intent === 'weekly' && weeklyReply(lang, stats))
    || (intent === 'meal' && mealReply(lang, meal)) || pack[intent] || pack.default;
  const ask = { weekly:{'hi-IN':' आज का एक छोटा लक्ष्य क्या रखोगे?','mr-IN':' आजचं एक छोटं लक्ष्य काय ठेवशील?','en-IN':' What is your one small goal for today?'},
    meal:{'hi-IN':' और बताइए, आज पानी कितना पिया?','mr-IN':' आणि सांगा, आज पाणी किती प्यायलास?','en-IN':' And tell me, how much water have you had today?'} }[intent]?.[lang];
  return body + (ask || FOLLOWUP[lang] || FOLLOWUP['en-IN']); }
// Red flags bypass the LLM entirely: fixed, calm, doctor-first guidance.
// A health companion must never improvise around an emergency.
const RED_FLAG = /chest pain|heart attack|can'?t breathe|cannot breathe|breathing (difficulty|problem)|fainted|unconscious|severe bleeding|suicide|kill myself|सीने में दर्द|छाती में दर्द|सांस नहीं|साँस नहीं|बेहोश|आत्महत्या|खून बह|छातीत दुख|श्वास घेता येत नाही|बेशुद्ध/i;
const RED_FLAG_REPLY = {
 'hi-IN':'यह गंभीर हो सकता है, इसे हल्के में मत लीजिए। तुरंत डॉक्टर को दिखाइए या 112 पर कॉल कीजिए। मैं यहाँ हूँ, पहले आपकी सुरक्षा।',
 'mr-IN':'हे गंभीर असू शकतं, हलक्यात घेऊ नका. लगेच डॉक्टरांना दाखवा किंवा 112 वर कॉल करा. मी इथेच आहे, आधी तुमची सुरक्षा.',
 'en-IN':'This could be serious, please do not ignore it. See a doctor immediately or call 112. I am right here, your safety comes first.' };
function redFlagReply(lang, msg) {
  return RED_FLAG.test(msg || '') ? (RED_FLAG_REPLY[lang] || RED_FLAG_REPLY['en-IN']) : null; }
module.exports = { DEMO, intentOf, demoReply, redFlagReply, mealReply };
