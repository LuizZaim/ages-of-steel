const test=require('node:test'), assert=require('node:assert');
globalThis.window={}; require('../provinces.js');
require('../eco.js');
const mk=(id,name,o={})=>Object.assign({id,name,owner:'GER',cap:false},o);
function setup(){
  globalThis.C={GER:{capProv:2}};
  globalThis.P=[mk(0,'Brandemburgo'),mk(1,'Zzz'),mk(2,'Zzz2',{cap:true})];
  globalThis.S={builds:[],queue:[],ctry:{GER:{money:1000}}};
  globalThis.UNITS={inf:{cost:40,time:1},tank:{cost:120,time:3}};
  ECO.initProvinces();
}
test('chaves existem em provinces.js e são 35-50',()=>{
  const names=new Set(window.PROVINCES.features.map(f=>f.properties.name));
  const k=Object.keys(ECO.KEY);
  assert.ok(k.length>=35&&k.length<=50,'n='+k.length);
  for(const n of k) assert.ok(names.has(n),'falta '+n);
});
test('initProvinces: chave grande, comum e capital',()=>{
  setup();
  assert.ok(P[0].pop>=300&&P[0].pop<=1000); assert.equal(P[0].slots,4);
  assert.ok(P[1].pop>=40&&P[1].pop<=120); assert.equal(P[1].slots,1);
  assert.equal(P[2].slots,5);
  assert.equal(ECO.milOf(P[2]),1); assert.equal(ECO.milOf(P[1]),0);
});
test('capital perdida não dá fábrica militar grátis',()=>{
  setup(); P[2].owner='UK'; globalThis.C.GER.capProv=2;
  assert.equal(ECO.milOf(P[2]),0);
});
