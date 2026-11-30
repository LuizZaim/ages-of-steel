const test=require('node:test'), assert=require('node:assert');
require('../generals.js');
const C={GER:{g:['Guderian','Rommel']},LUX:{g:[]},XXX:{g:['A']}};
const S0=()=>({gens:[],deadGens:[]});
test('limites históricos existem para todos os países do jogo e são > 0',()=>{
  for(const t of ['GER','UK','FRA','ITA','URS','POL','ESP','POR','IRL','BEL','NED','LUX','SUI','DEN','NOR','SWE','FIN','EST','LAT','LIT','SVK','HUN','ROM','YUG','BUL','GRE','TUR']) assert.ok(GEN.cap(t)>=1,t);
  assert.ok(GEN.cap('URS')>GEN.cap('POL')&&GEN.cap('GER')>GEN.cap('LUX'));
});
test('freeGen: nomeados primeiro, depois nomes históricos/gerados, sem repetir, até o limite',()=>{
  const S=S0(), names=new Set();
  for(let i=0;i<GEN.cap('POL')+3;i++){ const n=GEN.free('POL',S,{POL:{g:['Rydz-Śmigły','Anders']}}); if(!n) break; assert.ok(!names.has(n),'repetido '+n); names.add(n); S.gens.push({owner:'POL',name:n}); }
  assert.equal(S.gens.length,GEN.cap('POL')); assert.equal(GEN.free('POL',S,{POL:{g:['Rydz-Śmigły','Anders']}}),null);
  assert.ok(names.has('Rydz-Śmigły')&&names.has('Anders'));
});
test('general morto abre vaga mas o nome não volta',()=>{
  const S=S0(), CC={LUX:{g:[]}}; const n=GEN.free('LUX',S,CC); S.gens.push({owner:'LUX',name:n}); assert.equal(GEN.free('LUX',S,CC),null);
  S.gens=[]; S.deadGens=[n]; const m=GEN.free('LUX',S,CC); assert.ok(m&&m!==n);
});
test('custo sobe com a quantidade',()=>{ assert.ok(GEN.cost(10)>GEN.cost(2)); assert.equal(GEN.cost(0),200); });
test('país desconhecido usa limite padrão e nomes genéricos',()=>{ const S=S0(); assert.ok(GEN.cap('ZZZ')>=2); assert.ok(GEN.free('ZZZ',S,{ZZZ:{g:[]}})); });
