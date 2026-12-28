// Vegetarian meal engine. Data lives in database/seed/meals.json,
// logic lives here — like a real product.
const MEALS = require('../../../database/seed/meals.json');
// The plate should fit the clock (IST): breakfast in the morning, dinner at
// night — a rotating list that serves chilla at 9pm reads as a demo, not a saathi.
function slotFor(now = new Date()) {
  const h = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata',
    hour: 'numeric', hourCycle: 'h23' }).format(now));
  return h < 11 ? 'Breakfast' : h < 16 ? 'Lunch' : h < 19 ? 'Snack' : 'Dinner';
}
// What the person actually asked for beats the default plate: protein/muscle
// talk gets the protein ranking, weight-loss talk gets protein-per-kcal.
function goalFromText(text = '') { const m = String(text).toLowerCase();
  if (/protein|muscle|प्रोटीन|मसल|स्नायू/.test(m)) return 'muscle';
  if (/fat ?loss|weight ?loss|lose weight|वजन कम|वजन घट|पेट कम|चरबी/.test(m)) return 'fatloss';
  return 'balanced'; }
function mealIdeas(goal='balanced',lang='en-IN',now=new Date()){let list=[...MEALS];
 if(goal==='muscle')list.sort((a,b)=>b.protein-a.protein);
 else if(goal==='fatloss')list.sort((a,b)=>(b.protein/b.kcal)-(a.protein/a.kcal));
 else { const slot=slotFor(now), day=Number(new Intl.DateTimeFormat('en-GB',
    {timeZone:'Asia/Kolkata',day:'numeric'}).format(now));
   const inSlot=list.filter(m=>m.time===slot), rest=list.filter(m=>m.time!==slot);
   const rot=a=>a.length?a.slice(day%a.length).concat(a.slice(0,day%a.length)):a;
   list=rot(inSlot).concat(rot(rest)); }
 return list.slice(0,4).map(m=>({...m,display:lang==='hi-IN'?m.hi:lang==='mr-IN'?m.mr:m.name}));}

module.exports = { MEALS, mealIdeas, goalFromText, slotFor };
