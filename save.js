// Salvar/carregar partida: local (navegador) + nuvem opcional (Cloudflare Worker em ../worker).
(function(){
const SLOTS=['auto','1','2','3'], VER=12, LS='aos_save_', CODE_KEY='aos_code';
const ok=s=>SLOTS.includes(String(s));
function pack(S,P,C,nextId){
  const s=Object.assign({},S,{wars:[...S.wars],dead:[...S.dead],pending:undefined});
  const fac={}; for(const t in C) fac[t]=C[t].fac===undefined?null:C[t].fac;
  return {v:VER,S:s,P:P.map(p=>({id:p.id,owner:p.owner,pop:p.pop,popCap:p.popCap,popBase:p.popBase,civ:p.civ,mil:p.mil,idle:p.idle,infra:p.infra||0,air:p.air||0,ins:p.ins||0,dep:p.dep||0,port:p.port||0})),fac,nextId};
}
function unpack(o,P,C){
  if(!o||o.v!==VER) throw new Error('save incompatível');
  for(const q of o.P){ const p=P[q.id]; if(p) Object.assign(p,{owner:q.owner,pop:q.pop,popCap:q.popCap,popBase:q.popBase,civ:q.civ,mil:q.mil,idle:q.idle,infra:q.infra||0,air:q.air||0,ins:q.ins||0,dep:q.dep||0,port:q.port||0}); }
  for(const t in o.fac) if(C[t]) C[t].fac=o.fac[t]===null?undefined:o.fac[t];
  const S=Object.assign({},o.S,{wars:new Set(o.S.wars),dead:new Set(o.S.dead)});
  return {S,nextId:o.nextId};
}
function meta(S,C){ const tot=Object.keys(C).length-1; const left=Object.keys(C).filter(t=>t!==S.me&&!S.dead.has(t)).length;
  return {me:S.me,month:S.month,year:S.year,turn:S.turn,left,tot,t:Date.now()}; }
const local={
  put(slot,o,Cobj){ if(!ok(slot)) return false; try{ const m=meta(o.S&&{me:o.S.me,month:o.S.month,year:o.S.year,turn:o.S.turn,dead:new Set(o.S.dead)},Cobj||globalThis.C||{});
      localStorage.setItem(LS+slot,JSON.stringify({m,o})); return true; }catch(e){ return false; } },
  get(slot){ if(!ok(slot)) return null; try{ const r=JSON.parse(localStorage.getItem(LS+slot)); return r?r.o:null; }catch(e){ return null; } },
  list(){ const out={}; for(const s of SLOTS){ try{ const r=JSON.parse(localStorage.getItem(LS+s)); if(r&&r.m) out[s]=r.m; }catch(e){} } return out; }
};
const ALPHA='ABCDEFGHJKLMNPQRSTUVWXYZ23456789', CODE_RE=/^[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/;
const cloud={
  url:'',
  code(){ try{ let c=localStorage.getItem(CODE_KEY); if(c&&CODE_RE.test(c)) return c;
      const a=new Uint32Array(12); (globalThis.crypto||require('crypto').webcrypto).getRandomValues(a);
      const s=[...a].map(n=>ALPHA[n%ALPHA.length]).join(''); c=s.slice(0,4)+'-'+s.slice(4,8)+'-'+s.slice(8); localStorage.setItem(CODE_KEY,c); return c; }catch(e){ return null; } },
  setCode(c){ c=String(c||'').trim().toUpperCase(); if(!CODE_RE.test(c)) return false; try{ localStorage.setItem(CODE_KEY,c); return true; }catch(e){ return false; } },
  async put(slot,o,meta2){ if(!this.url||!ok(slot)) return false; try{ const r=await fetch(`${this.url}/save/${this.code()}/${slot}`,{method:'PUT',headers:{'content-type':'application/json'},body:JSON.stringify({m:meta2||null,o}),keepalive:true}); return !!r.ok; }catch(e){ return false; } },
  async list(){ if(!this.url) return null; try{ const r=await fetch(`${this.url}/save/${this.code()}`); return r.ok?await r.json():null; }catch(e){ return null; } },
  async get(slot){ if(!this.url||!ok(slot)) return null; try{ const r=await fetch(`${this.url}/save/${this.code()}/${slot}`); return r.ok?await r.json():null; }catch(e){ return null; } }
};
globalThis.SAVE={SLOTS,VER,pack,unpack,meta,local,cloud};
})();
