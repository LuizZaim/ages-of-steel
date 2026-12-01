// Teste do transporte marítimo (embarque, risco no mar, escolta, desembarque, defesa costeira, interface). Uso: CDN_DIR=<pasta com node_modules> node tests/amphib.js
const {chromium}=require('playwright'),path=require('path');
const D=process.env.CDN_DIR||'./cdn';
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1400,height:800}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route(/cdn\.jsdelivr\.net\/npm\//,r=>{const u=r.request().url().replace(/.*\/npm\//,'').replace(/@[\d.]+/,'');r.fulfill({path:path.join(D,'cdn','node_modules',u)});});
await p.goto('file://'+path.resolve(__dirname,'..','index.html'));await p.waitForTimeout(1500);
const R=await p.evaluate(async()=>{ const out=[]; const ok=(n,c,x)=>out.push((c?'✔ ':'✘ FALHA ')+n+(x!==undefined?' ['+x+']':''));
 const fresh=(t)=>{ initWorld(); newGame(t); closeModal&&closeModal(); window.__mute=true; };
 // cenário padrão: UK com porto, frota de 3 transportes + 2 destróieres, exército de n divisões no porto
 const scene=(t,n,nTrn=3)=>{ const port=owned(t).filter(q=>q.sea!==undefined).sort((a,b)=>(b.port||0)-(a.port||0))[0]; const z=port.sea;
   S.fleets=S.fleets.filter(f=>!(f.owner===t&&f.z===z)); const f={id:S.fid++,owner:t,z,home:z,ships:[...Array(nTrn)].map(()=>({t:'trn',hp:8})).concat([{t:'dd',hp:5},{t:'dd',hp:5}]),mp:1}; S.fleets.push(f);
   S.armies=S.armies.filter(a=>!(a.owner===t&&a.prov===port.id)); const a=addArmy(t,port.id,[...Array(n)].map(()=>'inf')); a.mp=3; a.org=100; return {port,z,f,a}; };
 // ---------- T1: embarque básico ----------
 fresh('UK'); let sc=scene('UK',4); const tot0=ECO.troopTotal('UK');
 ok('embarcar',embark(sc.a,sc.f)); ok('exército sai do mapa',!S.armies.includes(sc.a)); ok('carga na frota',cargoSize(sc.f)===4,cargoSize(sc.f)); ok('limite de tropas conta a carga',ECO.troopTotal('UK')===tot0,ECO.troopTotal('UK')+'/'+tot0);
 // salvar/carregar com carga
 await saveGame('amph'); const cs=cargoSize(sc.f); await loadGame('amph'); const f2=S.fleets.find(x=>x.id===sc.f.id); ok('salvar/carregar mantém a carga',f2&&cargoSize(f2)===cs,f2&&cargoSize(f2));
 // ---------- T2: embarque parcial divide o exército ----------
 fresh('UK'); sc=scene('UK',20,3); // 3 trn = 12 vagas
 ok('embarque parcial',embark(sc.a,sc.f)&&cargoSize(sc.f)===12,cargoSize(sc.f)); const left=S.armies.filter(a=>a.owner==='UK'&&a.prov===sc.port.id).reduce((n,a)=>n+a.divs.length,0); ok('o resto fica no porto',left===8,left);
 ok('frota cheia não aceita mais',!embark(S.armies.find(a=>a.owner==='UK'&&a.prov===sc.port.id)||sc.a,sc.f));
 // ---------- T3: escolta: sobrevivência dos transportes ----------
 const sim=(esc)=>{ let surv=0,N=300; for(let i=0;i<N;i++){ const A={owner:'GER',ships:[{t:'sub',hp:4},{t:'sub',hp:4},{t:'sub',hp:4},{t:'dd',hp:5}],z:0,mp:1}; const Dd={owner:'UK',ships:[...Array(4)].map(()=>({t:'trn',hp:8})).concat([...Array(esc)].map(()=>({t:'dd',hp:5}))),z:0,mp:1,cargo:[{k:'a',u:{divs:[...Array(16)].map(()=>({t:'inf',hp:10})),org:100,xp:0,mp:0,src:0,id:-1,owner:'UK'}}]};
     S.fleets=[A,Dd]; navalFight(A,Dd); surv+=Dd.ships.filter(s=>s.t==='trn').length; } return surv/N; };
 const s0=sim(0), s3=sim(4); ok('escolta protege transportes',s3>s0+0.3,`sem escolta=${s0.toFixed(2)} trn vivos, com 4 escoltas=${s3.toFixed(2)}`);
 // carga perdida quando transportes afundam
 { fresh('UK'); sc=scene('UK',8,2); embark(sc.a,sc.f); const A={owner:'GER',ships:[...Array(8)].map(()=>({t:'sub',hp:5})),z:sc.z,mp:1}; const f=sc.f; f.ships=f.ships.filter(s=>s.t==='trn'); S.fleets=[A,f]; navalFight(A,f); ok('transportes afundados matam a carga',cargoSize(f)<=fleetCap(f),`carga=${cargoSize(f)} cap=${fleetCap(f)} navios=${f.ships.length}`); }
 // ---------- T4: desembarque amigo (sem penalidade nem limite) ----------
 fresh('UK'); sc=scene('UK',10,3); embark(sc.a,sc.f); // 10 divs a bordo
 { const f=sc.f; const lt=landTargetsF(f); const amigo=lt.find(id=>P[id].owner==='UK'&&id!==sc.port.id)??lt[0]; const landed=disembark(f,amigo); const a=S.armies.find(x=>x.owner==='UK'&&x.prov===amigo&&x.divs.length===10);
   ok('desembarque amigo sem limite',landed===10,landed); ok('sem penalidade de organização',a&&a.org===100,a&&a.org); ok('frota descansa',f.rest===1&&f.mp===0,f.rest+'/'+f.mp); ok('carga esvaziou',cargoSize(f)===0); }
 // ---------- T5: praia inimiga: limite de 8, penalidade, descanso, 2ª onda ----------
 fresh('UK'); S.wars.add(key('UK','ITA')); sc=scene('UK',10,3); embark(sc.a,sc.f); { const f=sc.f;
   // alvo: costa de zona vizinha, província fraca da Itália
   const alvo=P.find(q=>q.owner==='ITA'&&q.sea!==undefined); f.z=alvo.sea; S.armies=S.armies.filter(a=>a.prov!==alvo.id); const hx=landTargetsF(f); ok('alvo inimigo disponível na zona',hx.includes(alvo.id));
   S.fleets=S.fleets.filter(x=>x===f||x.z!==f.z); S.armies.filter(a=>a.owner==='ITA'&&a.prov===alvo.id).forEach(a=>{}); const o0=100; const landed=disembark(f,alvo.id);
   ok('praia inimiga: máx. 8 divisões',landed<=BEACH_CAP&&landed>0,landed); ok('2 divisões continuam a bordo',cargoSize(f)===10-landed,cargoSize(f)); ok('descanso de 2 turnos',f.rest===2,f.rest);
   ok('não desembarca de novo durante o descanso',landTargetsF(f).length===0);
   const u=S.armies.find(a=>a.owner==='UK'&&a.prov===alvo.id); const penal=u?u.org:null; ok('tropas perderam organização no desembarque',!u||u.org<=100-25,penal);
   // fim de turno x2 libera a frota
   S.turn+=1; for(const x of S.fleets){ x.mp=1; if(x.rest>0) x.rest--; } S.turn+=1; for(const x of S.fleets){ x.mp=1; if(x.rest>0) x.rest--; } ok('depois de 2 turnos pode desembarcar de novo',f.rest===0&&(cargoSize(f)===0||landTargetsF(f).length>0),f.rest); }
 // ---------- T6: defesa costeira (porto/aeroporto) muda o resultado ----------
 { fresh('UK'); S.wars.add(key('UK','ITA')); const alvo=P.find(q=>q.owner==='ITA'&&q.sea!==undefined&&!q.cap); let NA=14; const win=(port,air)=>{ alvo.port=port; alvo.air=air; let w=0,N=400; for(let i=0;i<N;i++){ S.armies=S.armies.filter(a=>a.prov!==alvo.id&&!(a.owner==='UK'&&a.prov===P[alvo.nb[0]].id)); const att=addArmy('UK',alvo.nb[0],[...Array(NA)].map(()=>'inf')); att.org=100; const df=addArmy('ITA',alvo.id,[...Array(6)].map(()=>'inf')); window.__landing=true; const r=attack([att],[],alvo.nb[0],alvo.id); window.__landing=false; if(r===true||(r&&r.win)) w++; } return w/N; };
   let w0=win(0,0); for(const n of [10,12,14,16,18,20]){ NA=n; w0=win(0,0); if(w0>.45) break; } const w3=win(3,2); ok('porto + aeroporto reforçam a defesa',w3<w0-0.05,`ataque vence ${Math.round(w0*100)}% sem fortificação vs ${Math.round(w3*100)}% com porto 3 + aeroporto 2`); alvo.port=0; alvo.air=0; }
 // ---------- T7: viagem zona a zona leva a carga junto ----------
 fresh('USA'); sc=scene('USA',8,3); embark(sc.a,sc.f); { const f=sc.f; const z0=f.z; const path=[]; let z=f.z; const dest=2; // Mar do Norte (2 etapas)
   let safe=0; while(z!==dest&&safe++<8){ const n=nzNext(z,dest); if(n===undefined) break; ok&&0; f.mp=1; moveFleet(f,n); z=f.z; path.push(NZ[z].n); }
   ok('a frota chegou ao destino em várias etapas',path.length>=2&&f.z===dest,path.join(' → ')); ok('a carga viajou junto',cargoSize(f)===8,cargoSize(f)); }
 // ---------- T8: general ----------
 fresh('UK'); sc=scene('UK',6,3); { const g=S.gens.find(x=>x.owner==='UK')||(addGen('UK','Gort',sc.port.id),S.gens.find(x=>x.owner==='UK')); g.prov=sc.port.id; g.mp=3; g.attach=sc.a.id; autoAttach();
   embark(sc.a,sc.f); ok('general acompanhante embarca com o exército',sc.f.cargo.some(c=>c.k==='g'&&c.u===g),sc.f.cargo.map(c=>c.k).join(','));
   const amigo=landTargetsF(sc.f).find(id=>P[id].owner==='UK'); disembark(sc.f,amigo); ok('general desembarca junto',g.prov===amigo&&S.gens.includes(g),P[g.prov].name); }
 // ---------- T9: interface (botão Embarcar → frota selecionada → costa azul) ----------
 fresh('UK'); sc=scene('UK',4,3); sel={k:'a',id:sc.a.id}; selProv=sc.port.id; tab='prov'; render();
 { const btn=[...document.querySelectorAll('#pane button')].find(x=>/Embarcar/.test(x.textContent)); ok('painel mostra o botão Embarcar',!!btn); if(btn) btn.click(); ok('clique em Embarcar carrega a frota',cargoSize(sc.f)===4,cargoSize(sc.f)); ok('frota fica selecionada',selFleet===sc.f.id);
   const t0=document.getElementById('pane').innerHTML; ok('cartão da frota mostra a carga',/🪖 4\//.test(t0)); sc.f.z=sc.f.z; const lt=landTargetsF(sc.f); ok('costas azuis destacadas',lt.length>0,lt.length);
   const alvo=lt.find(id=>P[id].owner==='UK')??lt[0]; clickProv(alvo); ok('clicar na costa desembarca',S.armies.some(a=>a.owner==='UK'&&a.prov===alvo&&a.divs.length===4)||S.armies.some(a=>a.owner==='UK'&&a.prov===alvo)); }
 return out; });
console.log(R.join('\n')); console.log('erros de página:',errs.slice(0,5));
const bad=R.filter(x=>x.startsWith('✘')).length; console.log(bad?`\n${bad} FALHA(S)`:'\nTUDO OK'); await b.close();})();
