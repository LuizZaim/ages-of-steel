const test=require('node:test'), assert=require('node:assert');
const store={}; globalThis.localStorage={getItem:k=>k in store?store[k]:null,setItem:(k,v)=>{store[k]=String(v)},removeItem:k=>{delete store[k]}};
require('../save.js');
const mk=()=>({S:{me:'GER',month:2,year:1940,turn:6,wars:new Set(['GER|POL']),dead:new Set(['POL']),armies:[{id:1,owner:'GER',prov:0,divs:[{t:'inf',hp:10}]}],gens:[],queue:[{t:'GER',u:'inf',left:2,prov:0}],builds:[],ctry:{GER:{money:50},UK:{money:1}},fx:[],axisActive:true},
  P:[{id:0,owner:'GER',pop:100,popCap:200,popBase:200,civ:1,mil:2,idle:0},{id:1,owner:'UK',pop:5,popCap:9,popBase:9,civ:0,mil:0,idle:3}],
  C:{GER:{fac:'Eixo'},UK:{fac:'Aliados'}}});
test('pack/unpack preserva Sets, províncias e facção',()=>{
  const a=mk(), json=JSON.stringify(SAVE.pack(a.S,a.P,a.C,7));
  const b=mk(); b.P.forEach(p=>{p.owner='X';p.pop=0;p.civ=9}); b.C.GER.fac=null;
  const out=SAVE.unpack(JSON.parse(json),b.P,b.C);
  assert.ok(out.S.wars instanceof Set&&out.S.wars.has('GER|POL')); assert.ok(out.S.dead.has('POL'));
  assert.equal(b.P[0].owner,'GER'); assert.equal(b.P[0].pop,100); assert.equal(b.P[0].mil,2); assert.equal(b.P[1].idle,3);
  assert.equal(b.C.GER.fac,'Eixo'); assert.equal(out.nextId,7); assert.equal(out.S.armies[0].divs[0].t,'inf');
});
test('unpack recusa versão desconhecida',()=>{ const a=mk(); assert.throws(()=>SAVE.unpack({v:99},a.P,a.C)); });
test('meta conta países que faltam',()=>{
  const a=mk(); a.S.dead=new Set(['POL']); globalThis.C={GER:{n:'Alemanha'},UK:{},POL:{},FRA:{}};
  const m=SAVE.meta(a.S,globalThis.C); assert.equal(m.me,'GER'); assert.equal(m.left,2); assert.equal(m.year,1940);
});
test('local put/get/list e slot inválido',()=>{
  const a=mk(); const o=SAVE.pack(a.S,a.P,a.C,1); globalThis.C={GER:{},UK:{}};
  assert.equal(SAVE.local.put('1',o),true); assert.ok(SAVE.local.get('1').S);
  assert.equal(SAVE.local.get('2'),null); assert.equal(SAVE.local.put('x',o),false);
  const l=SAVE.local.list(); assert.equal(l['1'].me,'GER'); SAVE.local.put('3',o,{GER:{},UK:{},A:{},B:{}}); assert.equal(SAVE.local.list()['3'].left,3); assert.equal(l['2'],undefined);
});
test('código de jogador: formato, estável e troca',()=>{
  const c=SAVE.cloud.code(); assert.match(c,/^[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/); assert.equal(SAVE.cloud.code(),c);
  assert.equal(SAVE.cloud.setCode('ab12-cd34-ef56'),false); assert.equal(SAVE.cloud.setCode('ABCD-2345-WXYZ'),true); assert.equal(SAVE.cloud.code(),'ABCD-2345-WXYZ');
});
test('cloud sem URL desativado; com URL usa fetch e nunca lança',async()=>{
  SAVE.cloud.url=''; assert.equal(await SAVE.cloud.put('1',{v:1}),false); assert.equal(await SAVE.cloud.list(),null);
  SAVE.cloud.url='https://x.test'; const calls=[];
  globalThis.fetch=async(u,o)=>{calls.push([u,o&&o.method]); return {ok:true,json:async()=>({'1':{me:'GER'}})}};
  assert.equal(await SAVE.cloud.put('1',{v:1}),true); assert.match(calls[0][0],/\/save\/ABCD-2345-WXYZ\/1$/); assert.equal(calls[0][1],'PUT');
  assert.equal((await SAVE.cloud.list())['1'].me,'GER');
  globalThis.fetch=async()=>{throw new Error('offline')}; assert.equal(await SAVE.cloud.put('1',{v:1}),false); assert.equal(await SAVE.cloud.get('1'),null);
});
