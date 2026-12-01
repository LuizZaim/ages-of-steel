const {chromium}=require('playwright'), path=require('path');
(async()=>{
  const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1366,height:768}});
  const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{if(m.type()==='error'&&!/net::|Failed to load resource/.test(m.text()))errs.push(m.text())});
  const CDN=process.env.CDN_DIR; // pasta com node_modules (d3-array, d3-geo, three) quando a CDN está bloqueada
  if(CDN) await p.route(/cdn\.jsdelivr\.net\/npm\//,r=>{ const u=r.request().url().replace(/.*\/npm\//,'').replace(/@[\d.]+/,''); r.fulfill({path:path.join(CDN,'node_modules',u)}); });
  await p.goto('file://'+path.resolve(__dirname,'../index.html')); await p.waitForTimeout(1500);
  const ok=await p.evaluate(()=>typeof d3!=='undefined'&&typeof ECO!=='undefined'&&typeof initWorld==='function');
  if(!ok){console.log('FAIL libs não carregaram',errs);process.exit(1);}
  const pk=await p.evaluate(()=>{ enterPick(); return document.getElementById('labels').innerHTML.length; }); // tela de escolha do país precisa mostrar bandeiras e nomes
  if(pk<500){console.log('FAIL tela de escolha sem bandeiras',errs);process.exit(1);}
  const r=await p.evaluate(()=>{
    initWorld(); newGame('GER');
    const t=S.me, cap=C[t].capProv;
    ECO.startBuild(t,cap,'mil'); S.ctry[t].money=5000;
    for(let i=0;i<3;i++) endTurnRest();
    const out={milCap:P[cap].mil, builds:S.builds.length};
    // recrutar na capital
    const q0=S.queue.length; out.rec=ECO.recruit(t,cap,'inf'); out.q=S.queue.length-q0;
    for(let i=0;i<24;i++){ for(const k in C) if(k!==S.me&&alive(k)) aiTurn(k); endTurnRest(); }
    out.aiFact=Object.keys(C).filter(k=>k!==t&&alive(k)).some(k=>owned(k).some(p=>p.civ+p.mil>0));
    out.badPop=P.some(p=>!(p.pop>=0));
    for(const tb of ['prov','eco','prod','pol','dip']){ tab=tb; selProv=cap; render(); out['len_'+tb]=document.getElementById('pane').innerHTML.length; }
    return out; });
  const w=await p.evaluate(()=>{ initWorld(); newGame('GER'); closeModal&&closeModal();
    const others=Object.keys(C).filter(k=>k!=='GER'&&alive(k)); declareWar('GER','POL'); capitulate('POL','GER'); checkWin(); const afterOne=!!S.won;
    others.forEach(k=>{ if(alive(k)) S.dead.add(k); }); checkWin(); return {afterOne,final:!!S.won,left:others.length}; });
  const sp=await p.evaluate(()=>{ initWorld(); newGame('GER'); S.wars.clear();
    const a=S.armies.find(x=>x.owner==='GER'&&x.divs.length>=3); const from=a.prov;
    const nbs=P[from].nb.filter(j=>P[j].owner==='GER'); if(nbs.length<2) return {skip:true};
    a.mp=3; const before=a.divs.length;
    sel={k:'a',id:a.id}; toggleDiv(a.id,0); clickProv(nbs[0]);
    const inA=S.armies.filter(x=>x.owner==='GER'&&x.prov===nbs[0]&&x.divs.length===1).length>=1;
    const left=a.divs.length; clickProv(nbs[1]);
    return {inA,left,before,movedRest:a.prov===nbs[1]}; });
  const sv=await p.evaluate(async()=>{ initWorld(); newGame('GER'); declareWar('GER','POL'); const cap=C.GER.capProv; ECO.startBuild('GER',cap,'civ'); S.ctry.GER.money=777;
    const before={war:atWar('GER','POL'),money:S.ctry.GER.money,builds:S.builds.length,pop:P[cap].pop,armies:S.armies.length};
    await saveGame('2'); S.wars.clear(); S.ctry.GER.money=1; S.builds=[]; P[cap].pop=1; S.armies=[]; window.__X=Object.keys(C).find(t=>t!=='GER'&&!S.dead.has(t)); S.dead.add(window.__X);
    await loadGame('2');
    return {before,after:{war:atWar('GER','POL'),money:S.ctry.GER.money,builds:S.builds.length,pop:P[cap].pop,armies:S.armies.length,fra:S.dead.has(window.__X)}}; });
  console.log(JSON.stringify(sv)); if(JSON.stringify(sv.before)!==JSON.stringify(sv.after)&&!(sv.after.fra===false&&sv.before.war===sv.after.war&&sv.before.money===sv.after.money&&sv.before.builds===sv.after.builds&&sv.before.pop===sv.after.pop&&sv.before.armies===sv.after.armies)){console.log('FAIL save/load',sv);process.exit(1);}
  const ap=await p.evaluate(()=>{ endTurnRest(); return !!SAVE.local.get('auto'); }); if(!ap){console.log('FAIL autosave');process.exit(1);}
  await p.reload(); await p.waitForTimeout(1500);
  const bt=await p.evaluate(()=>{ initWorld(); newGame('GER');
    declareWar('GER','POL'); const a=S.armies.find(x=>x.owner==='GER'); let n=null;
    for(const q of P.filter(q=>q.owner==='POL')){ const m=q.nb.find(j=>P[j].owner==='GER'); if(m!==undefined){ n=q.id; a.prov=m; break; } }
    if(n===null) return {err:'sem fronteira GER-POL'};
    if(!armiesAt(n).some(x=>x.owner==='POL')) addArmy('POL',n,['inf','tank','at','art']);
    a.mp=3; move(a,n); if(!T) return {err:'sem batalha'};
    const enemies=T.us.filter(u=>u.side!==T.me), mineU=T.us.filter(u=>u.side===T.me&&u.t!=='gen');
    const fogStart=enemies.every(v=>!seen(T.me,v)); const hudHidden=/avistadas/.test(document.getElementById('bsd').innerHTML)||/avistadas/.test(document.getElementById('bsa').innerHTML);
    const v=enemies.find(u=>u.t!=='gen'), me0=mineU[0];
    T.terrain.forest.push({x:v.x,y:v.y,r:60}); v.ambush=true; v.spd=0; v.reveal=0; v.spotted=0;
    me0.x=Math.max(20,v.x-100); me0.y=v.y; updateVis(); const hid100=!seen(T.me,v);
    me0.x=Math.max(20,v.x-30); updateVis(); const seen30=seen(T.me,v);
    const foesHid=(()=>{ me0.x=Math.max(20,v.x-100); updateVis(); return foes(me0).includes(v); })();
    bAuto(); return {fogStart,hudHidden,hid100,seen30,foesHid,over:!!T.over,ambushIA:T.us.some(u=>u.wasAmbush)}; });
  console.log(JSON.stringify(bt)); if(bt.err||!bt.fogStart||!bt.hudHidden||!bt.hid100||!bt.seen30||bt.foesHid||!bt.over||!bt.ambushIA){console.log('FAIL batalha',bt);process.exit(1);}
  await p.reload(); await p.waitForTimeout(1500);
  const ai=await p.evaluate(()=>{ initWorld(); newGame('SUI'); let decl=0; const d0=declareWar; window.declareWar=function(a,b){ const had=atWar(a,b); d0(a,b); if(!had&&atWar(a,b)) decl++; };
    let zero=0; for(let i=0;i<48;i++){ for(const k in C) if(k!==S.me&&alive(k)) aiTurn(k); endTurnRest(); if(S.wars.size===0) zero++; }
    const g=GEN.cap('GER'); S.gens=S.gens.filter(x=>x.owner!=='GER'); let n=0; while(freeGen('GER')){ addGen('GER',freeGen('GER'),0); n++; if(n>99) break; }
    return {decl,zero,genCapOk:n===g&&freeGen('GER')===null}; });
  console.log(JSON.stringify(ai)); if(ai.decl<6||ai.zero>6||!ai.genCapOk){console.log('FAIL IA/generais',ai);process.exit(1);}
  console.log(JSON.stringify(sp)); if(!sp.skip&&(!sp.inA||sp.left!==sp.before-1||!sp.movedRest)){console.log('FAIL split',sp);process.exit(1);}
  console.log(JSON.stringify(w)); if(w.afterOne||!w.final){console.log('FAIL vitória',w);process.exit(1);}
  console.log(JSON.stringify(r)); 
  await p.evaluate(()=>{tab='eco';render();}); await p.screenshot({path:process.env.SHOT||'/tmp/smoke.png'});
  if(errs.length||r.milCap<1||!r.rec||r.q!==1||!r.aiFact||r.badPop){console.log('FAIL',errs,r);process.exit(1);} console.log('OK'); await b.close();
})();
