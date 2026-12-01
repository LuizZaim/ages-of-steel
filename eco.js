// População e fábricas por província. Lê os globais P, S, C, UNITS em tempo de chamada.
(function(){
const KEY={
 'Brandemburgo':'grande','Renânia do Norte-Vestfália':'grande','Hamburgo':'grande','Baviera':'grande','Moscovo':'grande','São Petersburgo':'grande',
 'Kiev':'grande','Kharkiv':'grande','Níjni Novgorod':'grande','Istambul':'grande','Essex':'grande','Bocas do Ródano':'grande','Norte':'grande',
 'Silésia':'grande','Voivodia de Łódź':'grande','Attica':'grande','Estocolmo':'grande',
 'Hesse':'media','Turíngia':'media','Baixa Saxônia':'media','Baixa Áustria':'media','Leningrado':'media','Rostov':'media','Donetsk':'media','Odessa':'media',
 'Saratov':'media','Volgogrado':'media','Zaporíjia':'media','Voronej':'media','Tula':'media','Lviv':'media','Cluj':'media','Ancara':'media','Esmirna':'media',
 'Sena Marítimo':'media','Gironda':'media','Pádua':'media','Bari':'media','Holanda do Sul':'media','Hainaut':'media','Liège':'media','Uusimaa':'media','Sófia':'media','Bratislava':'media'};
const rand=(id,salt)=>{ const x=Math.sin(id*12.9898+salt*78.233)*43758.5453; return x-Math.floor(x); };
function initProvinces(){
  for(const p of P){
    if(p.orig===undefined) p.orig=p.name;
    const k=p.cap?'grande':KEY[p.orig]||(p.tier==='peq'?undefined:p.tier);
    const r=rand(p.id,1);
    if(k==='grande'){ p.pop=Math.round(600+r*400); p.slots=7; }
    else if(k==='media'){ p.pop=Math.round(300+r*300); p.slots=5; }
    else { p.pop=Math.round(40+r*80); p.slots=2; }
    if(p.cap) p.slots+=1;
    if(p.col&&!p.cap){ p.pop=Math.round(p.pop*.5); p.slots=Math.min(p.slots,2); } // colônias: metade da população e poucas vagas de fábrica
    p.popBase=Math.round(p.pop*1.3); p.popCap=p.popBase; p.port=p.sea===undefined?0:p.cap?2:k==='grande'?1:0; p.civ=0; p.mil=0; p.air=0; p.ins=0; p.dep=0; p.idle=0; p.infra=p.cap?2:k==='grande'?1:0;
  }
}
const milOf=p=>p.mil+(p.cap&&C[p.owner]&&C[p.owner].capProv===p.id?1:0);
const COST={civ:120,mil:150};
const owned=t=>P.filter(p=>p.owner===t);
function growMonth(t){
  for(const p of owned(t)){
    const cap=p.popBase*(1+0.3*p.civ+0.08*(p.infra||0)); p.popCap=cap; // cada nível de infraestrutura: +8% de teto e +12% de crescimento de homens
    p.pop=Math.min(cap,p.pop+p.pop*0.004*(1+0.5*p.civ)*(1+0.12*(p.infra||0)));
    if(p.idle>0) p.idle--;
  }
}
const pending=provId=>S.builds.filter(b=>b.prov===provId&&(b.kind==='civ'||b.kind==='mil')).length;
function canBuild(t,provId,kind){ const p=P[provId]; if(p&&p.col&&kind==='mil') return false; // colônia não tem fábrica militar
  
  return !!p&&p.owner===t&&p.civ+p.mil+pending(provId)<p.slots&&S.ctry[t].money>=COST[kind]; }
function startBuild(t,provId,kind){ if(!canBuild(t,provId,kind)) return false;
  S.ctry[t].money-=COST[kind]; S.builds.push({t,prov:provId,kind,left:3}); return true; }
// Instalações da cidade (estilo World Conqueror): Aeroporto (apoio aéreo), Instituto (pesquisa), Depósito de Suprimentos (cura). Não usam vagas de fábrica.
const FAC={air:{n:'Aeroporto',c:160,d:'+6% ataque/defesa das tropas na cidade por nível'},ins:{n:'Instituto',c:140,d:'+3 pesquisa/mês por nível (a cada 24 pontos: +2% de ataque e defesa em todo o país, até 10)'},dep:{n:'Depósito de Suprimentos',c:90,d:'+3% de cura de vida e +3 de organização por turno por nível'}};
const facMax=p=>p.slots>=7?3:p.slots>=5?2:1, facLvl=(p,k)=>p[k]||0;
const pendingFac=(provId,k)=>S.builds.some(b=>b.prov===provId&&b.kind===k);
const facCost=(p,k)=>FAC[k].c*(facLvl(p,k)+1);
function canFac(t,provId,k){ const p=P[provId]; return !!p&&!!FAC[k]&&p.owner===t&&facLvl(p,k)<facMax(p)&&!pendingFac(provId,k)&&S.ctry[t].money>=facCost(p,k); }
function startFac(t,provId,k){ if(!canFac(t,provId,k)) return false; S.ctry[t].money-=facCost(P[provId],k); S.builds.push({t,prov:provId,kind:k,left:3}); return true; }
const techLvl=t=>Math.min(10,Math.floor(((S.ctry[t]&&S.ctry[t].tech)||0)/24));
function techTick(t){ let n=0; for(const p of owned(t)) n+=3*facLvl(p,'ins'); if(n) S.ctry[t].tech=(S.ctry[t].tech||0)+n; }
// Portos (nível 1-4) nas províncias costeiras: renda e estaleiro de navios
const PORT_COST=[0,150,230,330,460], PORT_TIME=[0,3,3,4,4], PORT_MAX=4;
const SHIPS={sub:{n:'Submarino',s:'SUB',atk:3,def:1.5,hp:8,cost:70,time:2,req:1},dd:{n:'Destróier',s:'DD',atk:3.5,def:3,hp:10,cost:90,time:2,req:1},
 trn:{n:'Transporte',s:'TRP',atk:.5,def:1,hp:8,cost:55,time:1,req:1},
 cru:{n:'Cruzador',s:'CA',atk:5.5,def:4,hp:16,cost:150,time:3,req:2},car:{n:'Porta-aviões',s:'CV',atk:4.5,def:3,hp:22,cost:230,time:4,req:3},bb:{n:'Encouraçado',s:'BB',atk:9,def:6,hp:30,cost:340,time:5,req:4}};
const portLvl=p=>p.port||0;
// bloqueio: frota inimiga na zona do porto, sem frota amiga: o porto não rende nem constrói navios
const blockaded=p=>p.sea!==undefined&&S.fleets.some(f=>f.z===p.sea&&f.ships.length&&atWar(f.owner,p.owner))&&!S.fleets.some(f=>f.z===p.sea&&f.ships.length&&(f.owner===p.owner||allied(f.owner,p.owner)));
function canPort(t,provId){ const p=P[provId]; return !!p&&p.sea!==undefined&&p.owner===t&&portLvl(p)<PORT_MAX&&!S.builds.some(b=>b.prov===provId&&b.kind==='port')&&S.ctry[t].money>=PORT_COST[portLvl(p)+1]; }
function startPort(t,provId){ if(!canPort(t,provId)) return false; const n=portLvl(P[provId])+1; S.ctry[t].money-=PORT_COST[n]; S.builds.push({t,prov:provId,kind:'port',left:PORT_TIME[n]}); return true; }
const shipCost=(provId,k)=>Math.ceil(SHIPS[k].cost*(1-.05*Math.min(4,portLvl(P[provId]))));
const SHIP_CAP=25; // limite de navios por país (frotas + fila de produção)
const shipTotal=t=>S.fleets.filter(f=>f.owner===t).reduce((n,f)=>n+f.ships.length,0)+S.queue.filter(q=>q.t===t&&q.ship).length;
function canShip(t,provId,k){ const p=P[provId]; return !!p&&shipTotal(t)<SHIP_CAP&&p.sea!==undefined&&p.owner===t&&p.idle===0&&!blockaded(p)&&portLvl(p)>=SHIPS[k].req&&S.ctry[t].money>=shipCost(provId,k); }
function startShip(t,provId,k){ if(!canShip(t,provId,k)) return false; S.ctry[t].money-=shipCost(provId,k); S.queue.push({t,u:k,left:Math.max(1,SHIPS[k].time-(portLvl(P[provId])>=3?1:0)),prov:provId,ship:1}); return true; }
// Infraestrutura: nível 1 = estrada (custo de movimento 0,5), nível 2 = ferrovia (0,25). Vale entre duas províncias vizinhas amigas.
// Infraestrutura por cidade, nível 0 a 5 (estilo World Conqueror): renda, crescimento de homens, recrutamento e movimento
const INFRA_MAX=5, INFRA_COST=[0,90,140,200,280,380], INFRA_TIME=[0,2,2,3,3,4], INFRA_NAME=['Sem infraestrutura','Estradas de terra','Estradas pavimentadas','Ferrovia','Ferrovia dupla','Complexo logístico'];
const moveStep=l=>l>=3?.05:l>=1?.34:1; // nível 1+: estrada (⅓: 3 saltos por turno) · nível 3+: ferrovia (quase grátis)
const infraLvl=p=>p.infra||0;
const pendingInfra=provId=>S.builds.some(b=>b.prov===provId&&b.kind==='infra');
function canInfra(t,provId){ const p=P[provId]; return !!p&&p.owner===t&&infraLvl(p)<INFRA_MAX&&!pendingInfra(provId)&&S.ctry[t].money>=INFRA_COST[infraLvl(p)+1]; }
function startInfra(t,provId){ if(!canInfra(t,provId)) return false; const n=infraLvl(P[provId])+1;
  S.ctry[t].money-=INFRA_COST[n]; S.builds.push({t,prov:provId,kind:'infra',left:INFRA_TIME[n]}); return true; }
// custo em pontos de movimento para ir de uma província a outra vizinha (1 = normal)
function moveCost(owner,fromId,toId){ const a=P[fromId], b=P[toId], ok=q=>q.owner===owner||(globalThis.allied&&allied(owner,q.owner));
  if(!ok(a)||!ok(b)) return 1; return moveStep(Math.min(infraLvl(a),infraLvl(b))); }
function tickBuilds(){
  for(const b of [...S.builds]){ if(--b.left>0) continue; S.builds.splice(S.builds.indexOf(b),1);
    const p=P[b.prov]; if(p.owner===b.t){ if(b.kind==='infra') p.infra=infraLvl(p)+1; else p[b.kind]++; } }
}
function ecoIncome(t){ let n=0; for(const p of owned(t)) if(p.idle===0){ if(p.civ>0) n+=p.civ*(4+p.pop/300); n+=(p.infra||0)*(1.2+p.pop/500)+(blockaded(p)?0:(p.port||0)*3); } return Math.round(n); } // fábrica civil: 4 + pop/300 · cada nível de infraestrutura: 1,2 + pop/500 // cada fábrica civil rende 4 + pop/300
function onConquer(p,newOwner){ p.idle=3; S.builds=S.builds.filter(b=>b.prov!==p.id); } // a infraestrutura (estradas e ferrovias) fica na província e passa para quem a conquistou
const menCost=u=>Math.ceil(UNITS[u].cost/4);
// Fábricas militares da província: -10% de custo por fábrica (até -40%), -1 mês a partir de 2, blindados exigem 2, e tropas novas saem experientes
const REQ={inf:1,at:1,art:1,mot:1,tank:2};
const unitCost=(provId,u)=>Math.ceil(UNITS[u].cost*(1-.1*Math.min(4,milOf(P[provId]))));
const recruitTime=(provId,u)=>Math.max(1,UNITS[u].time-(milOf(P[provId])>=2?1:0)-((P[provId].infra||0)>=3?1:0));
// Modernização de tropas: nível 1-3 por tipo (ex.: Blindados nível 2). Cada nível: +12% de ataque e defesa em todas as divisões do tipo. Exige pesquisa (Instituto).
const UL_MAX=3, ulCost=(k,l)=>UNITS[k].cost*3*(l-1), ulNeed=l=>l<=2?1:3;
const unitLvl=(t,k)=>(S.ctry[t]&&S.ctry[t].ul&&S.ctry[t].ul[k])||1, ulMul=(t,k)=>1+.12*(unitLvl(t,k)-1);
function canUpg(t,k){ const l=unitLvl(t,k)+1; return l<=UL_MAX&&S.ctry[t].money>=ulCost(k,l)&&techLvl(t)>=ulNeed(l); }
function upgrade(t,k){ if(!canUpg(t,k)) return false; const l=unitLvl(t,k)+1; S.ctry[t].money-=ulCost(k,l); (S.ctry[t].ul=S.ctry[t].ul||{})[k]=l; return true; }
// Limites de tropas: 130 divisões por país (contando as em produção) e 30 por província
const TROOP_CAP=130, PROV_CAP=30;
const troopTotal=t=>S.armies.filter(a=>a.owner===t).reduce((n,a)=>n+a.divs.length,0)+S.fleets.filter(f=>f.owner===t).reduce((n,f)=>n+(f.cargo||[]).reduce((m,c)=>m+(c.k==='a'?c.u.divs.length:0),0),0)+S.queue.filter(q=>q.t===t&&!q.ship).length;
const provTroops=(t,id)=>S.armies.filter(a=>a.owner===t&&a.prov===id).reduce((n,a)=>n+a.divs.length,0)+S.queue.filter(q=>q.t===t&&!q.ship&&q.prov===id).length;
const startXp=provId=>{ const m=milOf(P[provId]); return m>=5?5:m>=3?2:0; };
function canRecruit(t,provId,u){ const p=P[provId];
  return !!p&&p.owner===t&&milOf(p)>=(REQ[u]||1)&&p.idle===0&&troopTotal(t)<TROOP_CAP&&provTroops(t,provId)<PROV_CAP&&p.pop>=menCost(u)&&S.ctry[t].money>=unitCost(provId,u); }
function recruit(t,provId,u){ if(!canRecruit(t,provId,u)) return false;
  S.ctry[t].money-=unitCost(provId,u); P[provId].pop-=menCost(u);
  S.queue.push({t,u,left:recruitTime(provId,u),prov:provId}); return true; }
globalThis.ECO={SHIP_CAP,shipTotal,blockaded,UL_MAX,ulCost,ulNeed,unitLvl,ulMul,canUpg,upgrade,TROOP_CAP,PROV_CAP,troopTotal,provTroops,SHIPS,PORT_COST,PORT_MAX,portLvl,canPort,startPort,shipCost,canShip,startShip,FAC,facMax,facLvl,facCost,canFac,startFac,techLvl,techTick,KEY,COST,initProvinces,milOf,growMonth,canBuild,startBuild,tickBuilds,ecoIncome,onConquer,menCost,recruitTime,canRecruit,recruit,REQ,unitCost,startXp,INFRA_COST,INFRA_NAME,INFRA_MAX,infraLvl,canInfra,startInfra,moveCost};
})();
