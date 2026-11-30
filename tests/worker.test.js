const test=require('node:test'), assert=require('node:assert');
const kv=()=>{ const m=new Map(); return {m,get:async k=>m.has(k)?m.get(k):null,put:async(k,v)=>{m.set(k,v)},list:async()=>({keys:[]})}; };
let W; test.before(async()=>{ W=(await import('../worker/index.js')).default; });
const env=()=>({SAVES:kv(),ORIGIN:'https://luizzaim.github.io'});
const req=(m,p,b,h={})=>new Request('https://w.test'+p,{method:m,headers:Object.assign({origin:'https://luizzaim.github.io','content-type':'application/json'},h),body:b===undefined?undefined:JSON.stringify(b)});
const CODE='ABCD-2345-WXYZ';
test('PUT guarda e GET devolve o save; list devolve metas',async()=>{
  const e=env(); let r=await W.fetch(req('PUT',`/save/${CODE}/1`,{m:{me:'GER',year:1940},o:{v:1,S:{}}}),e); assert.equal(r.status,200);
  r=await W.fetch(req('GET',`/save/${CODE}/1`),e); assert.deepEqual(await r.json(),{v:1,S:{}});
  r=await W.fetch(req('GET',`/save/${CODE}`),e); assert.equal((await r.json())['1'].me,'GER');
  assert.equal((await W.fetch(req('GET',`/save/${CODE}/2`),e)).status,404);
});
test('rejeita código/slot inválido, método e save grande',async()=>{
  const e=env();
  assert.equal((await W.fetch(req('GET','/save/abc/1'),e)).status,400);
  assert.equal((await W.fetch(req('GET',`/save/${CODE}/9`),e)).status,400);
  assert.equal((await W.fetch(req('DELETE',`/save/${CODE}/1`),e)).status,405);
  const big={m:{},o:{x:'a'.repeat(900*1024)}};
  assert.equal((await W.fetch(req('PUT',`/save/${CODE}/1`,big),e)).status,413);
  assert.equal((await W.fetch(req('PUT',`/save/${CODE}/1`,{foo:1}),e)).status,400);
});
test('CORS: só a origem do jogo; OPTIONS ok',async()=>{
  const e=env(); let r=await W.fetch(req('OPTIONS',`/save/${CODE}/1`),e);
  assert.equal(r.status,204); assert.equal(r.headers.get('access-control-allow-origin'),'https://luizzaim.github.io');
  r=await W.fetch(req('GET',`/save/${CODE}`,undefined,{origin:'https://evil.test'}),e); assert.equal(r.status,403);
});
test('mínimo de 3s entre gravações do mesmo slot (poupa o limite grátis)',async()=>{
  const e=env(); let last; for(let i=0;i<2;i++) last=await W.fetch(req('PUT',`/save/${CODE}/auto`,{m:{},o:{v:1}}),e);
  assert.equal(last.status,429);
});
