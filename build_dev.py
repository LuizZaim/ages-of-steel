"""Gera dev.html (laboratório de batalhas) a partir de index.html. Rode de novo sempre que o jogo mudar."""
import os
here = os.path.dirname(os.path.abspath(__file__))
s = open(os.path.join(here, 'index.html'), encoding='utf-8').read()
LAB = r'''
<style>
#lab{position:fixed;inset:0;z-index:7;background:radial-gradient(ellipse at top,#2a2618,#0d0c08);color:#efe3c2;font:14px system-ui;overflow:auto;display:flex;justify-content:center;padding:30px 16px}
#lab[hidden]{display:none}
#lab .box{max-width:980px;width:100%}
#lab h1{font:700 30px Georgia;letter-spacing:3px;color:#ffe27a;margin:0}#lab .sub{color:#b9a880;margin:4px 0 22px}
#lab .cols{display:grid;grid-template-columns:1fr 1fr;gap:18px}@media(max-width:700px){#lab .cols{grid-template-columns:1fr}}
#lab .side{background:#1a170fdd;border:1px solid #8a6d2a;border-radius:8px;padding:16px}
#lab .side h2{font:700 18px Georgia;margin:0 0 12px;display:flex;gap:10px;align-items:center}
#lab select{background:#2c2516;color:#efe3c2;border:1px solid #a8863a;border-radius:4px;padding:7px;font-size:14px;width:100%;margin-bottom:12px}
#lab .row{display:flex;align-items:center;justify-content:space-between;padding:6px 0;border-bottom:1px solid #ffffff10}
#lab .row b{font-weight:600}#lab .row small{color:#b9a880}
#lab .num{display:flex;align-items:center;gap:8px}#lab .num span{min-width:22px;text-align:center;font:700 16px Georgia;color:#ffe27a}
#lab button{background:linear-gradient(#4a3f26,#2c2516);color:#f3e6bf;border:1px solid #a8863a;border-radius:4px;padding:6px 12px;cursor:pointer;font-weight:600}
#lab button:hover{border-color:#ffe27a}
#lab .go{background:linear-gradient(#b8902f,#7d5f1c);color:#1a140a;font:800 17px system-ui;padding:13px 40px;letter-spacing:1px}
#lab .bar{display:flex;gap:10px;justify-content:center;margin-top:22px;flex-wrap:wrap}
#lab .hist{margin-top:20px;color:#b9a880;font-size:13px}
</style>
<div id="lab" hidden><div class="box">
  <h1>⚔ LABORATÓRIO DE BATALHAS</h1><div class="sub">Modo dev: monte os dois exércitos, escolha o terreno e lute quantas vezes quiser.</div>
  <div class="cols"><div class="side" id="labA"></div><div class="side" id="labD"></div></div>
  <div class="side" style="margin-top:18px;display:flex;gap:16px;align-items:center;flex-wrap:wrap">
    <label>Você controla: <select id="labMe" style="width:auto;margin:0"><option value="a">Atacante</option><option value="d">Defensor</option></select></label>
    <label>Campo (semente): <select id="labSeed" style="width:auto;margin:0"></select></label>
    <label><input type="checkbox" id="labCap"> Capital (cidade + moral do defensor)</label>
  </div>
  <div class="bar"><button onclick="labRandom()">🎲 Aleatório</button><button class="go" onclick="labFight()">⚔ LUTAR</button></div>
  <div class="hist" id="labHist"></div>
</div></div>
<script>
const LAB={a:{t:'GER',u:{inf:3,mot:1,tank:2,at:1,art:1},g:'Guderian'},d:{t:'POL',u:{inf:4,mot:0,tank:0,at:1,art:1},g:'Rydz-Śmigły'},hist:[]};
function labSide(s){ const L=LAB[s], el=document.getElementById(s==='a'?'labA':'labD');
  el.innerHTML=`<h2>${flag(L.t,36,24)} ${s==='a'?'Atacante':'Defensor'}</h2>
  <select onchange="LAB.${s}.t=this.value;LAB.${s}.g=C[this.value].g[0]||'';labDraw()">${Object.keys(C).map(t=>`<option value="${t}" ${t===L.t?'selected':''}>${C[t].n}</option>`).join('')}</select>
  ${Object.keys(UNITS).map(k=>`<div class="row"><div><b>${UNITS[k].n}</b><br><small>ATQ ${UNITS[k].atk} · DEF ${UNITS[k].def} · PV ${UNITS[k].hp}</small></div>
    <div class="num"><button onclick="labAdd('${s}','${k}',-1)">−</button><span>${L.u[k]}</span><button onclick="labAdd('${s}','${k}',1)">+</button></div></div>`).join('')}
  <div class="row"><b>General</b><select style="width:auto;margin:0" onchange="LAB.${s}.g=this.value"><option value="">— nenhum —</option>${C[L.t].g.map(g=>`<option ${g===L.g?'selected':''}>${g}</option>`).join('')}</select></div>`; }
function labAdd(s,k,d){ LAB[s].u[k]=Math.max(0,Math.min(10,LAB[s].u[k]+d)); labDraw(); }
function labDraw(){ labSide('a'); labSide('d'); const sd=document.getElementById('labSeed'); if(!sd.options.length) sd.innerHTML=P.map((p,i)=>i%9?'':`<option value="${p.id}">${p.name}</option>`).join('');
  document.getElementById('labHist').innerHTML=LAB.hist.length?'<b>Resultados:</b><br>'+LAB.hist.slice(-8).reverse().join('<br>'):''; }
function labRandom(){ const ts=Object.keys(C); for(const s of ['a','d']){ const t=ts[Math.floor(Math.random()*ts.length)]; LAB[s].t=t; LAB[s].g=C[t].g[0]||''; for(const k in UNITS) LAB[s].u[k]=Math.floor(Math.random()*4); LAB[s].u.inf+=1; }
  if(LAB.a.t===LAB.d.t) LAB.d.t=LAB.a.t==='POL'?'GER':'POL'; labDraw(); }
function labFight(){
  const A=LAB.a, D=LAB.d; if(A.t===D.t) return alert('Escolha países diferentes.');
  initWorld(); S.armies=[]; S.gens=[]; S.dead.clear(); S.wars.add(key(A.t,D.t)); S.me=LAB.me=document.getElementById('labMe').value==='a'?A.t:D.t; mode='play';
  const base=P[+document.getElementById('labSeed').value]||P[0]; const to=base.id; base.cap=document.getElementById('labCap').checked;
  const divs=L=>Object.entries(L.u).flatMap(([k,n])=>Array(n).fill(k));
  if(!divs(A).length||!divs(D).length) return alert('Cada lado precisa de pelo menos uma divisão.');
  const aa=addArmy(A.t,to,divs(A)), da=addArmy(D.t,to,divs(D));
  const ag=A.g?addGen(A.t,A.g,to):null, dg=D.g?addGen(D.t,D.g,to):null;
  document.getElementById('lab').hidden=true; document.getElementById('game').hidden=true; document.getElementById('start').hidden=true;
  startTactical([aa],ag?[ag]:[],to,to,win=>{ LAB.hist.push(`${win?'✅':'❌'} ${C[A.t].n} (${divs(A).length}) × ${C[D.t].n} (${divs(D).length}) — ${win?'atacante venceu':'defensor venceu'}`);
    document.getElementById('game').hidden=true; document.getElementById('lab').hidden=false; labDraw(); });
}
addEventListener('load',()=>{ const go=()=>{ if(!P.length) return setTimeout(go,200); document.getElementById('start').hidden=true; initWorld(); document.getElementById('lab').hidden=false; labDraw(); }; go(); });
</script>
'''
s = s.replace('<title>', '<title>Lab · ', 1).replace('</body>', LAB + '</body>', 1)
open(os.path.join(here, 'dev.html'), 'w', encoding='utf-8').write(s)
print('dev.html gerado')
