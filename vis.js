// Visão e esconderijo na batalha tática (lógica pura, sem DOM). Usado por index.html e testado em Node.
(function(){
const SIGHT={inf:200,mot:260,tank:240,at:200,art:180,gen:300};
const TST={plain:1,forest:.4,hill:.75,city:.5,river:1};
const MIN=45;
// alcance com que `viewer` detecta `target` (px). o = {ter, t, scout}
function range(viewer,target,o){
  const veh=target.t==='tank'||target.t==='mot'||target.t==='art';
  let r=SIGHT[viewer.t]*(o.scout||1)*(TST[o.ter]||1);
  if((target.spd||0)<3) r*=.7; else if(veh) r*=1.25;
  if(target.ambush) r*=.6;
  return Math.max(MIN,r);
}
function detects(viewer,target,o){
  if((target.reveal||0)>o.t) return true;
  return Math.hypot(viewer.x-target.x,viewer.y-target.y)<=range(viewer,target,o);
}
// multiplicador de dano de surpresa: atirador não visto, a menos de 150 px
const surprise=(wasSeen,dist)=>(!wasSeen&&dist<150)?1.5:1;
globalThis.VIS={SIGHT,TST,MIN,range,detects,surprise};
})();
