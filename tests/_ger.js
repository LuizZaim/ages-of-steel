const {chromium}=require('playwright'),path=require('path');
(async()=>{const b=await chromium.launch();const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route(/cdn\.jsdelivr\.net\/npm\//,r=>{const u=r.request().url().replace(/.*\/npm\//,'').replace(/@[\d.]+/,'');r.fulfill({path:path.join('/tmp/claude-0/-home-user-ages-of-steel/89c476f7-3167-4c17-918b-2724879c18dd/scratchpad','cdn','node_modules',u)});});
const res=[];for(let r=0;r<6;r++){ await p.goto('file:///home/user/ages-of-steel/index.html');await p.waitForTimeout(1000);
const o=await p.evaluate(()=>{ const res=[];{ let r=0; initWorld();newGame('SWE');closeModal&&closeModal(); let dead=-1,who='',ur=0;
  for(let i=0;i<40;i++){ for(const k in C) if(k!==S.me&&alive(k)) aiTurn(k); S.pending=[]; const before=P.filter(q=>q.owner==='GER').length; endTurnRest(); if(!alive('GER')&&dead<0){ dead=i; who=P.filter(q=>q.core==='GER').map(q=>q.owner).reduce((m,o)=>(m[o]=(m[o]||0)+1,m),{}); who=JSON.stringify(who);} }
  res.push('GER dead turn '+dead+' '+who+' GERp '+P.filter(q=>q.owner==='GER').length);} return res;}); res.push(...o);}
console.log(res.join('\n'),errs.slice(0,3));await b.close();})();
