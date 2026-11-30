const test=require('node:test'), assert=require('node:assert');
require('../vis.js');
const U=(t,x,y,o={})=>Object.assign({t,x,y,side:'a',spd:0},o);
const ctx=(ter,o={})=>Object.assign({ter,t:10,scout:1},o);
test('visão base e mínimo de 45px',()=>{
  assert.equal(VIS.SIGHT.tank,240);
  assert.ok(VIS.range(U('inf',0,0),U('inf',0,0,{ambush:true}),ctx('forest'))>=45);
});
test('tanque em emboscada na floresta: invisível a 100px, visto a 30px',()=>{
  const inf=U('inf',0,0), tk=U('tank',100,0,{side:'d',ambush:true});
  assert.equal(VIS.detects(inf,tk,ctx('forest')),false);
  tk.x=30; assert.equal(VIS.detects(inf,tk,ctx('forest')),true);
});
test('em campo aberto o mesmo tanque é visto de longe; movimento aumenta',()=>{
  const inf=U('inf',0,0), tk=U('tank',120,0,{side:'d'});
  assert.equal(VIS.detects(inf,tk,ctx('plain')),true);
  const far=U('tank',210,0,{side:'d',spd:30}); assert.equal(VIS.detects(inf,far,ctx('plain')),true); // 200*1.25=250
  const stillFar=U('tank',210,0,{side:'d',spd:0}); assert.equal(VIS.detects(inf,stillFar,ctx('plain')),false); // 200*.7=140
});
test('revelado por tiro; reconhecimento dobra a visão',()=>{
  const inf=U('inf',0,0), tk=U('tank',500,0,{side:'d',ambush:true,reveal:12});
  assert.equal(VIS.detects(inf,tk,ctx('forest',{t:10})),true); assert.equal(VIS.detects(inf,tk,ctx('forest',{t:13})),false);
  const t2=U('tank',250,0,{side:'d'}); assert.equal(VIS.detects(inf,t2,ctx('plain')),false); assert.equal(VIS.detects(inf,t2,ctx('plain',{scout:2})),true);
});
test('surpresa só de perto e só se não era visto',()=>{
  assert.equal(VIS.surprise(false,100),1.5); assert.equal(VIS.surprise(false,200),1); assert.equal(VIS.surprise(true,50),1);
});
