// Demo coach: intent-aware replies so the product never breaks in front of
// judges when Sarvam is unreachable or no key is configured.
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
  default:'Great start! Keep today small and winnable — a 20-minute walk, 2 litres of water, phone away before bed. Consistency beats intensity. Check in tomorrow, I am with you.' }
};
function intentOf(msg=''){ const m = msg.toLowerCase();
  if (/meal|food|eat|diet|protein|खाना|भोजन|जेवण|आहार/.test(m)) return 'meal';
  if (/tired|thak|थक|थकलो|थकल|exhaust/.test(m)) return 'tired';
  if (/workout|exercise|gym|push|व्यायाम|वर्कआउट/.test(m)) return 'workout';
  if (/sleep|नींद|सोना|झोप/.test(m)) return 'sleep';
  if (/water|पानी|पाणी|hydrate/.test(m)) return 'water';
  if (/week|report|हफ़्त|आठवड|सप्ताह/.test(m)) return 'weekly';
  return 'default'; }
const FOLLOWUP={'hi-IN':' और बताइए, कल रात नींद कैसी रही?','mr-IN':' आणि सांगा, काल रात्री झोप कशी झाली?','en-IN':' Tell me, how did you sleep last night?'};
function demoReply(lang, msg){ const pack = DEMO[lang] || DEMO['en-IN']; return (pack[intentOf(msg)] || pack.default) + (FOLLOWUP[lang]||FOLLOWUP['en-IN']); }


module.exports = { DEMO, intentOf, demoReply };
