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
// ---- Task 2
test('growMonth cresce com civ e respeita teto',()=>{
  setup(); P[1].pop=100; P[1].civ=2; P[1].popCap=1000; P[1].popBase=1000;
  ECO.growMonth('GER'); assert.ok(Math.abs(P[1].pop-100.8)<1e-9);
  P[1].pop=P[1].popBase*(1+0.3*2)-0.1; ECO.growMonth('GER'); assert.ok(P[1].pop<=P[1].popBase*1.6+1e-9);
});
test('startBuild recusa sem espaço ou sem dinheiro e não cobra',()=>{
  setup(); P[1].civ=1; // slots 1, cheia
  assert.equal(ECO.startBuild('GER',1,'civ'),false); assert.equal(S.ctry.GER.money,1000);
  S.ctry.GER.money=100; assert.equal(ECO.startBuild('GER',0,'civ'),false); assert.equal(S.ctry.GER.money,100);
});
test('startBuild cobra, 3 ticks entregam a fábrica',()=>{
  setup(); assert.equal(ECO.startBuild('GER',0,'civ'),true); assert.equal(S.ctry.GER.money,880);
  assert.equal(ECO.startBuild('GER',0,'mil'),true); assert.equal(S.ctry.GER.money,730);
  ECO.tickBuilds();ECO.tickBuilds(); assert.equal(P[0].civ,0); ECO.tickBuilds();
  assert.equal(P[0].civ,1); assert.equal(P[0].mil,1); assert.equal(S.builds.length,0);
});
test('obras pendentes ocupam espaço',()=>{
  setup(); for(let i=0;i<4;i++) assert.equal(ECO.startBuild('GER',0,'civ'),true);
  assert.equal(ECO.startBuild('GER',0,'civ'),false);
});
test('onConquer cancela obras, idle=3 e renda ignora',()=>{
  setup(); P[0].civ=2; S.ctry.GER.money=1000; ECO.startBuild('GER',0,'mil');
  assert.equal(ECO.ecoIncome('GER'),3);
  P[0].owner='UK'; ECO.onConquer(P[0],'UK'); assert.equal(S.builds.length,0); assert.equal(P[0].idle,3);
  P[0].owner='GER'; assert.equal(ECO.ecoIncome('GER'),0);
  ECO.growMonth('GER');ECO.growMonth('GER');ECO.growMonth('GER'); assert.equal(P[0].idle,0); assert.equal(ECO.ecoIncome('GER'),3);
});
test('obra concluída em província perdida é descartada',()=>{
  setup(); ECO.startBuild('GER',0,'civ'); P[0].owner='UK'; ECO.tickBuilds();ECO.tickBuilds();ECO.tickBuilds(); assert.equal(P[0].civ,0);
});
// ---- Task 3
test('menCost e recruitTime',()=>{
  setup(); assert.equal(ECO.menCost('tank'),30); assert.equal(ECO.menCost('inf'),10);
  P[0].mil=3; assert.equal(ECO.recruitTime(0,'tank'),2); assert.equal(ECO.recruitTime(0,'inf'),1);
});
test('canRecruit: fábrica, capital, pop, dono',()=>{
  setup(); assert.equal(ECO.canRecruit('GER',1,'inf'),false);
  assert.equal(ECO.canRecruit('GER',2,'inf'),true);
  P[2].owner='UK'; assert.equal(ECO.canRecruit('GER',2,'inf'),false); P[2].owner='GER';
  P[2].pop=5; assert.equal(ECO.canRecruit('GER',2,'tank'),false);
});
test('recruit cobra dinheiro e homens e enfileira',()=>{
  setup(); P[2].pop=100;
  assert.equal(ECO.recruit('GER',2,'tank'),true);
  assert.equal(P[2].pop,70); assert.equal(S.ctry.GER.money,880);
  assert.deepEqual(S.queue[0],{t:'GER',u:'tank',left:3,prov:2});
  P[2].pop=5; assert.equal(ECO.recruit('GER',2,'tank'),false); assert.equal(P[2].pop,5);
});
test('conquistada (idle) não recruta',()=>{
  setup(); P[2].idle=2; assert.equal(ECO.canRecruit('GER',2,'inf'),false);
});
