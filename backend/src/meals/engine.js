// Vegetarian meal engine. Data lives in database/seed/meals.json,
// logic lives here — like a real product.
const MEALS = require('../../../database/seed/meals.json');
function mealIdeas(goal='balanced',lang='en-IN'){let list=[...MEALS];
 if(goal==='muscle')list.sort((a,b)=>b.protein-a.protein);
 if(goal==='fatloss')list.sort((a,b)=>(b.protein/b.kcal)-(a.protein/a.kcal));
 const day=new Date().getDate();list=list.slice(day%3).concat(list.slice(0,day%3));
 return list.slice(0,4).map(m=>({...m,display:lang==='hi-IN'?m.hi:lang==='mr-IN'?m.mr:m.name}));}

module.exports = { MEALS, mealIdeas };
