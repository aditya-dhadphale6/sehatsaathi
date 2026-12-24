const {server}=require('../server');server.listen(0,async()=>{const p=server.address().port;
const h=await(await fetch(`http://localhost:${p}/api/health`)).json();console.assert(h.ok,'health');
const c=await(await fetch(`http://localhost:${p}/api/coach`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({message:'tired',language:'mr-IN'})})).json();
console.assert(c.reply&&c.reply.length>10,'coach reply');const home=await(await fetch(`http://localhost:${p}/`)).text();
console.assert(home.includes('SehatSaathi'),'home');console.log('SMOKE PASS',h.mode,c.mode);server.close();});
