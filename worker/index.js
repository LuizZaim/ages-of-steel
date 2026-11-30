// Worker de saves do Ages of Steel. KV: SAVES. Var: ORIGIN (origem permitida do jogo).
const CODE_RE=/^[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/, SLOTS=['auto','1','2','3'], MAX=500*1024, MIN_GAP=3000;
export default {
  async fetch(req,env){
    const origin=req.headers.get('origin')||'';
    const cors={'access-control-allow-origin':env.ORIGIN,'access-control-allow-methods':'GET,PUT,OPTIONS','access-control-allow-headers':'content-type','vary':'origin'};
    const out=(s,b)=>new Response(b===undefined?null:JSON.stringify(b),{status:s,headers:Object.assign({'content-type':'application/json'},cors)});
    if(origin&&origin!==env.ORIGIN) return new Response('{"erro":"origem não permitida"}',{status:403,headers:{'content-type':'application/json'}});
    if(req.method==='OPTIONS') return out(204);
    const [,root,code,slot]=new URL(req.url).pathname.split('/');
    if(root!=='save'||!CODE_RE.test(code||'')||(slot!==undefined&&!SLOTS.includes(slot))) return out(400,{erro:'pedido inválido'});
    if(req.method==='GET'){
      if(slot===undefined){ const metas={}; for(const s of SLOTS){ const r=await env.SAVES.get(`${code}:${s}`); if(r){ const j=JSON.parse(r); if(j.m) metas[s]=j.m; } } return out(200,metas); }
      const r=await env.SAVES.get(`${code}:${slot}`); return r?out(200,JSON.parse(r).o):out(404,{erro:'sem save'});
    }
    if(req.method==='PUT'&&slot!==undefined){
      const txt=await req.text(); if(txt.length>MAX) return out(413,{erro:'save grande demais'});
      let b; try{ b=JSON.parse(txt); }catch(e){ return out(400,{erro:'json inválido'}); }
      if(!b||typeof b.o!=='object'||b.o===null) return out(400,{erro:'falta o'});
      const key=`${code}:${slot}`, prev=await env.SAVES.get(key);
      if(prev){ const t=JSON.parse(prev).ts||0; if(Date.now()-t<MIN_GAP) return out(429,{erro:'devagar'}); }
      await env.SAVES.put(key,JSON.stringify({m:b.m||null,o:b.o,ts:Date.now()}));
      return out(200,{ok:true});
    }
    return out(405,{erro:'método não permitido'});
  }
};
