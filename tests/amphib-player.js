// Desembarque do JOGADOR em praia inimiga (abre a batalha 3D, resolvida no automático): vitória conquista a província; derrota devolve as tropas aos transportes.
// Uso: CDN_DIR=<pasta com node_modules> node tests/amphib-player.js
const {chromium}=require('playwright'),path=require('path');
const D=process.env.CDN_DIR||'./cdn';
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
let bad=0; const ok=(n,c,x)=>{ console.log((c?'✔ ':'✘ FALHA ')+n+(x!==undefined?' ['+x+']':'')); if(!c) bad++; };
for(const [nome,forca,defesa,venceEsperado] of [['vitória',12,2,true],['derrota',3,20,false]]){
  const p=await b.newPage({viewport:{width:1400,height:800}}); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.route(/cdn\.jsdelivr\.net\/npm\//,r=>{const u=r.request().url().replace(/.*\/npm\//,'').replace(/@[\d.]+/,'');r.fulfill({path:path.join(D,'node_modules',u)});});
  await p.goto('file://'+path.resolve(__dirname,'..','index.html')); await p.waitForTimeout(1500);
  await p.evaluate(([forca,defesa])=>{ document.getElementById('splash').style.display='none'; try{cineEnd();}catch(e){} initWorld(); newGame('UK'); closeModal&&closeModal(); S.wars.add(key('UK','ITA'));
    const port=owned('UK').filter(q=>q.sea!==undefined).sort((a,b)=>(b.port||0)-(a.port||0))[0]; const alvo=P.find(q=>q.owner==='ITA'&&q.sea!==undefined&&!q.cap);
    S.fleets=S.fleets.filter(f=>f.owner!=='UK'||f.z!==port.sea); const f={id:S.fid++,owner:'UK',z:port.sea,home:port.sea,ships:[{t:'trn',hp:8},{t:'trn',hp:8},{t:'trn',hp:8},{t:'dd',hp:5}],mp:1}; S.fleets.push(f);
    const a=addArmy('UK',port.id,[...Array(forca)].map(()=>'inf')); a.mp=3; embark(a,f); f.z=alvo.sea; S.armies=S.armies.filter(x=>x.prov!==alvo.id); addArmy('ITA',alvo.id,[...Array(defesa)].map(()=>'inf'));
    window.__f=f; window.__alvo=alvo.id; window.__total=ECO.troopTotal('UK'); selFleet=f.id; sel=null; render(); clickProv(alvo.id); },[forca,defesa]);
  await p.waitForTimeout(2500);
  const abriu=await p.evaluate(()=>!document.getElementById('tac').hidden); ok(nome+': a batalha 3D abriu',abriu);
  await p.evaluate(()=>{ const b=[...document.querySelectorAll('#tac button')].find(x=>/Resolver autom/.test(x.textContent)); if(b) b.click(); }); for(let i=0;i<8;i++){ await p.waitForTimeout(1500); const clicou=await p.evaluate(()=>{ const b=[...document.querySelectorAll('#tac button, #modal button, .modal button')].find(x=>/Continuar|OK|Fechar|Voltar|Concluir/i.test(x.textContent)); if(b){ b.click(); return true; } return false; }); if(clicou){ await p.waitForTimeout(1200); break; } } // fecha o relatório da batalha
  const r=await p.evaluate(()=>{ const f=window.__f,id=window.__alvo; return {fechada:document.getElementById('tac').hidden, terra:S.armies.filter(a=>a.owner==='UK'&&a.prov===id).reduce((n,a)=>n+a.divs.length,0), bordo:cargoSize(f), dono:P[id].owner, soltos:S.armies.filter(a=>a.owner==='UK'&&P[a.prov].owner==='ITA'&&P[a.prov].sea!==undefined&&a.prov!==id).length}; });
  ok(nome+': tela de batalha fecha',r.fechada);
  if(venceEsperado){ ok(nome+': província conquistada',r.dono==='UK',r.dono); ok(nome+': 8 divisões em terra (praia) e o resto a bordo',r.terra===8&&r.bordo===4,`terra=${r.terra} bordo=${r.bordo}`); }
  else { ok(nome+': província continua inimiga',r.dono==='ITA',r.dono); ok(nome+': tropas não ficam soltas no mapa',r.soltos===0&&r.terra===0,`terra=${r.terra} soltos=${r.soltos}`); ok(nome+': sobreviventes voltam aos transportes ou morreram',r.bordo<=3,r.bordo); }
  ok(nome+': sem erros de página',errs.length===0,errs[0]); await p.close(); }
console.log(bad?`\n${bad} FALHA(S)`:'\nTUDO OK'); await b.close(); process.exit(bad?1:0);})();
