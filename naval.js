// Batalha naval 3D (Three.js r147): oceano com ondas em shader, navios, artilharia, torpedos, ataque aéreo, fogo e naufrágio.
// API: NAVAL.start({a:{owner,ships:[{t,hp}]}, d:{...}, me:'a'|'d', zone:'nome', seed:n, done:(r)=>{}}) ; r={a:[{t,hp}],d:[{t,hp}],win:'a'|'d'|null,flee:'a'|'d'|null,sunk:{a,d}}
(function(){
const SH={ // atributos de movimento/fogo por classe (ataque/defesa/vida vêm de ECO.SHIPS)
 sub:{spd:16,turn:.5,rng:0,trp:560,rel:3,len:58,beam:6.5,ev:.55},
 trn:{spd:22,turn:.6,rng:0,rel:0,len:76,beam:11,ev:.5},
 dd:{spd:38,turn:.95,rng:620,rel:3.2,len:50,beam:5.6,ev:.82},
 cru:{spd:30,turn:.7,rng:820,rel:4.2,len:74,beam:8,ev:.65},
 car:{spd:26,turn:.5,rng:0,rel:0,len:112,beam:15,ev:.5,air:1},
 bb:{spd:24,turn:.42,rng:1050,rel:6,len:98,beam:12.5,ev:.55}};
const WX={clear:{n:'Céu limpo',top:'#3f7bbd',bot:'#cfe3ea',fog:0xbfd3dc,fd:3600,amp:1,deep:[.02,.17,.26],shal:[.1,.42,.5],sun:[.5,.55,.4],sunc:0xffe9c4,hemi:.72,dl:1.7,acc:1},
 storm:{n:'Tempestade',top:'#323b43',bot:'#7d878d',fog:0x77828a,fd:1700,amp:2.5,deep:[.01,.07,.1],shal:[.07,.2,.24],sun:[.2,.4,.5],sunc:0xb9c4cc,hemi:.55,dl:.55,acc:.8,rain:1},
 fog:{n:'Neblina densa',top:'#9aa6ab',bot:'#cdd5d6',fog:0xc3cccd,fd:2300,amp:.8,deep:[.03,.15,.2],shal:[.12,.3,.34],sun:[.3,.5,.5],sunc:0xe8eceb,hemi:.85,dl:.7,acc:.75},
 dusk:{n:'Pôr do sol',top:'#27385f',bot:'#f2a367',fog:0xd89a76,fd:3000,amp:1.2,deep:[.02,.09,.18],shal:[.22,.25,.33],sun:[.85,.22,.3],sunc:0xffb27a,hemi:.55,dl:1.35,acc:.95}};
let ST=null; const A2=Math.PI*2;
const rnd=(a,b)=>a+Math.random()*(b-a), cl=(v,a,b)=>Math.max(a,Math.min(b,v));
const wv=(x,z,t,amp)=>amp*(Math.sin(x*.012+t*.9)+.8*Math.sin(z*.017-t*1.1+x*.004)+.35*Math.sin((x+z)*.03+t*1.7)+.18*Math.sin((x-z)*.05-t*2.3));
const angd=(a,b)=>{ let d=(b-a)%A2; if(d>Math.PI) d-=A2; if(d<-Math.PI) d+=A2; return d; };
let SOFT=null; const soft=()=>SOFT||(SOFT=(()=>{ const c=document.createElement('canvas'); c.width=c.height=64; const x=c.getContext('2d'), g=x.createRadialGradient(32,32,0,32,32,32); g.addColorStop(0,'rgba(255,255,255,1)'); g.addColorStop(.4,'rgba(255,255,255,.55)'); g.addColorStop(1,'rgba(255,255,255,0)'); x.fillStyle=g; x.fillRect(0,0,64,64); return new THREE.CanvasTexture(c); })());
function boom(vol,low){ try{ const AC=window.AudioContext||window.webkitAudioContext; if(!AC) return; ST.ac=ST.ac||new AC(); const a=ST.ac, n=a.sampleRate*(low?1.1:.55), b=a.createBuffer(1,n,a.sampleRate), d=b.getChannelData(0); let p=0;
    for(let i=0;i<n;i++){ p=p*(low?.96:.8)+(Math.random()*2-1)*(low?.04:.2); d[i]=p*Math.exp(-i/n*(low?4:7))*(low?9:3); }
    const s=a.createBufferSource(); s.buffer=b; const g=a.createGain(); g.gain.value=vol; s.connect(g); g.connect(a.destination); s.start(); }catch(e){} }

// ---------- modelos ----------
function hullGeo(L,B,h,bow){ const s=new THREE.Shape(), b=B/2; s.moveTo(-L/2,-b*.78); s.lineTo(-L/2,b*.78); s.bezierCurveTo(-L*.2,b*1.08,L*.2,b*1.02,L/2,0); s.bezierCurveTo(L*.2,-b*1.02,-L*.2,-b*1.08,-L/2,-b*.78);
  const g=new THREE.ExtrudeGeometry(s,{depth:h,bevelEnabled:false,curveSegments:10}); g.rotateX(-Math.PI/2); return g; }
function mkShip(type,owner){ const d=SH[type], L=d.len, B=d.beam, g=new THREE.Group(), col=(typeof C!=='undefined'&&C[owner]&&C[owner].col)||'#777';
  const M=(c,r=.7,m=.2)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m}), grey=M(0x5d676e,.8,.2), dark=M(0x2c3338,.85,.25), red=M(0x5a2420,.9,0), wood=M(0x8b7a58,.9,0), accent=M(col,.6,.1);
  const T={turrets:[],mz:[]}; const add=(geo,m,x,y,z,p=g)=>{ const o=new THREE.Mesh(geo,m); o.position.set(x,y,z); p.add(o); return o; };
  if(type==='sub'){ const hull=add(new THREE.CylinderGeometry(B/2,B/2,L*.82,14).rotateZ(Math.PI/2),dark,0,0,0); hull.scale.set(1,1,.9); add(new THREE.SphereGeometry(B/2,14,10),dark,L*.41,0,0).scale.set(1.3,1,.9); add(new THREE.SphereGeometry(B/2,14,10),dark,-L*.41,0,0).scale.set(1.7,1,.9);
    add(new THREE.BoxGeometry(L*.14,B*.9,B*.45),dark,L*.08,B*.62,0); add(new THREE.CylinderGeometry(.25,.25,B*.8,6),dark,L*.1,B*1.25,0); add(new THREE.BoxGeometry(L*.07,.2,B*1.5),dark,-L*.28,0,0); add(new THREE.BoxGeometry(L*.07,.2,B*1.2),dark,L*.28,0,0);
    T.top=B*.9; g.userData=T; return g; }
  const hh=type==='car'?7:type==='bb'?8:type==='cru'?6.5:type==='trn'?7:5.2;
  const lo=add(hullGeo(L*.985,B*.985,hh*.45,0),red,0,-hh*.45,0); const hu=add(hullGeo(L,B,hh,0),grey,0,-hh*.0,0); hu.position.y=-hh*.0; lo.position.y=-hh*.5;
  add(new THREE.BoxGeometry(L*.86,.35,B*.55),wood,-L*.02,hh+.1,0); // convés
  add(new THREE.BoxGeometry(L*.2,.5,B*.9),accent,-L*.4,hh+.45,0); // faixa da nação à ré
  const turret=(x,z,sc,tw)=>{ const tg=new THREE.Group(); tg.position.set(x,hh,z); g.add(tg); add(new THREE.CylinderGeometry(2.6*sc,3*sc,1.8*sc,12),dark,0,.9*sc,0,tg);
    const th=new THREE.Group(); th.position.y=1.9*sc; tg.add(th); add(new THREE.BoxGeometry(5*sc,2*sc,4*sc),grey,0,.6*sc,0,th);
    for(let i=0;i<tw;i++){ const zz=(i-(tw-1)/2)*1.4*sc; add(new THREE.CylinderGeometry(.28*sc,.34*sc,8*sc,6).rotateZ(Math.PI/2),dark,5.8*sc,.5*sc,zz,th); } const mz=new THREE.Object3D(); mz.position.set(9.8*sc,.5*sc,0); th.add(mz); T.turrets.push(th); T.mz.push(mz); };
  const stack=(x,r,h)=>{ add(new THREE.CylinderGeometry(r,r*1.1,h,10),dark,x,hh+h/2+.5,0); add(new THREE.CylinderGeometry(r*1.02,r*1.02,h*.12,10),accent,x,hh+h*.95+.5,0); };
  if(type==='dd'){ turret(L*.3,0,.65,2); turret(L*.16,0,.65,2); turret(-L*.28,0,.65,2); add(new THREE.BoxGeometry(L*.14,5,B*.6),grey,L*.0,hh+2.5,0); add(new THREE.BoxGeometry(L*.09,2.4,B*.5),dark,L*.0,hh+6,0); stack(-L*.1,1.5,6); stack(-L*.19,1.5,6); add(new THREE.CylinderGeometry(.15,.15,13,5),dark,L*.02,hh+9,0); }
  if(type==='cru'){ turret(L*.32,0,.85,2); turret(L*.2,0,.85,3); turret(-L*.26,0,.85,3); turret(-L*.36,0,.85,2); add(new THREE.BoxGeometry(L*.17,6.5,B*.65),grey,L*.04,hh+3.2,0); add(new THREE.BoxGeometry(L*.1,3,B*.5),dark,L*.04,hh+8.2,0); stack(-L*.1,2,8); stack(-L*.2,1.9,7); add(new THREE.CylinderGeometry(.2,.2,18,5),dark,L*.04,hh+14,0); }
  if(type==='bb'){ turret(L*.34,0,1.15,3); turret(L*.2,0,1.15,3); turret(-L*.22,0,1.15,3); turret(-L*.35,0,1.15,3); add(new THREE.BoxGeometry(L*.17,9,B*.55),grey,L*.04,hh+4.5,0); add(new THREE.BoxGeometry(L*.11,6,B*.45),grey,L*.04,hh+11,0); add(new THREE.BoxGeometry(L*.07,3,B*.55),dark,L*.04,hh+15.5,0); stack(-L*.1,2.6,9); stack(-L*.19,2.4,8); add(new THREE.CylinderGeometry(.25,.25,26,5),dark,L*.04,hh+22,0); }
  if(type==='trn'){ const cc=[0x6b5a3a,0x4a5a6b,0x7a4a3a,0x4a6a4a]; for(let i=0;i<4;i++) for(let j=0;j<2;j++) add(new THREE.BoxGeometry(L*.14,3.2,B*.38),M(cc[(i+j)%4],.85,.1),L*.3-i*L*.15,hh+1.8,(j?1:-1)*B*.21); add(new THREE.BoxGeometry(L*.14,7,B*.7),grey,-L*.34,hh+3.8,0); add(new THREE.BoxGeometry(L*.08,3,B*.55),dark,-L*.34,hh+8.8,0); stack(-L*.4,1.8,6); add(new THREE.CylinderGeometry(.2,.2,12,5),dark,L*.4,hh+6,0); }
  if(type==='car'){ add(new THREE.BoxGeometry(L*.96,1,B*1.08),M(0x4b5358,.9,.1),0,hh+.8,0); add(new THREE.BoxGeometry(L*.8,.12,.5),M(0xe8e4d4,.9,0),0,hh+1.35,0); add(new THREE.BoxGeometry(L*.1,9,B*.2),grey,L*.1,hh+5.5,B*.45); add(new THREE.BoxGeometry(L*.08,3,B*.28),dark,L*.1,hh+10.5,B*.45); add(new THREE.CylinderGeometry(1.9,2,7,8),dark,L*.05,hh+4,B*.42);
    for(let i=0;i<5;i++){ add(new THREE.BoxGeometry(5,.5,.5),M(0x2b3a2b,.8,0),L*.34-i*L*.12,hh+1.7,-B*.2+((i*13)%5-2)*1.6); } T.air=1; }
  const fl=new THREE.Mesh(new THREE.PlaneGeometry(6,3.6),new THREE.MeshBasicMaterial({map:(typeof flagTex==='function'?flagTex(owner):null),color:(typeof flagTex==='function'?0xffffff:col),side:THREE.DoubleSide})); fl.position.set(-L*.46,hh+8,0); fl.rotation.y=Math.PI/2; g.add(fl); T.flag=fl;
  add(new THREE.CylinderGeometry(.12,.12,9,5),dark,-L*.46,hh+4.5,0);
  T.top=hh+24; g.userData=T; return g; }

// ---------- cena ----------
function ocean(S3,wx){ const geo=new THREE.PlaneGeometry(9000,9000,110,110); geo.rotateX(-Math.PI/2);
  const mat=new THREE.ShaderMaterial({uniforms:{uT:{value:0},uAmp:{value:wx.amp},uSun:{value:new THREE.Vector3(...wx.sun).normalize()},uDeep:{value:new THREE.Vector3(...wx.deep)},uShal:{value:new THREE.Vector3(...wx.shal)},uSky:{value:new THREE.Color(wx.bot)},uFog:{value:new THREE.Color(wx.fog)},uFd:{value:wx.fd},uSunc:{value:new THREE.Color(wx.sunc)}},
    vertexShader:`uniform float uT,uAmp; varying vec3 vW; varying vec3 vN; varying float vH;
      float wv(vec2 p){ return sin(p.x*.012+uT*.9)+.8*sin(p.y*.017-uT*1.1+p.x*.004)+.35*sin((p.x+p.y)*.03+uT*1.7)+.18*sin((p.x-p.y)*.05-uT*2.3); }
      void main(){ vec3 p=position; float h=wv(p.xz)*uAmp; float e=3.; float hx=(wv(p.xz+vec2(e,0.))-wv(p.xz-vec2(e,0.)))*uAmp/(2.*e), hz=(wv(p.xz+vec2(0.,e))-wv(p.xz-vec2(0.,e)))*uAmp/(2.*e);
        p.y=h; vH=h/max(uAmp,.01)/2.2; vN=normalize(vec3(-hx*3.,1.,-hz*3.)); vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader:`uniform vec3 uSun,uDeep,uShal; uniform vec3 uSky,uFog,uSunc; uniform float uFd,uT; varying vec3 vW; varying vec3 vN; varying float vH;
      float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5); }
      float nz(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
      void main(){ vec3 v=normalize(cameraPosition-vW); vec3 n=normalize(vN+vec3(nz(vW.xz*.15+uT*.3)-.5,0.,nz(vW.xz*.15-uT*.25+7.)-.5)*.35);
        float fr=pow(1.-max(dot(n,v),0.),3.); vec3 base=mix(uDeep,uShal,clamp(vH*.45+.45,0.,1.)); vec3 col=mix(base,uSky,fr*.75);
        vec3 r=reflect(-uSun,n); float sp=pow(max(dot(r,v),0.),260.); col+=uSunc*sp*.7;
        float foam=smoothstep(.78,1.05,vH+nz(vW.xz*.05+uT*.15)*.22)*.4; col=mix(col,vec3(.92,.96,.97),foam);
        float d=length(vW-cameraPosition); float f=clamp(d/uFd,0.,1.); f=f*f; gl_FragColor=vec4(mix(col,uFog,f),1.); }`});
  const m=new THREE.Mesh(geo,mat); m.frustumCulled=false; S3.add(m); return m; }
function skyTex(wx){ const c=document.createElement('canvas'); c.width=4; c.height=256; const x=c.getContext('2d'), g=x.createLinearGradient(0,0,0,256); g.addColorStop(0,wx.top); g.addColorStop(.55,wx.bot); g.addColorStop(1,wx.bot); x.fillStyle=g; x.fillRect(0,0,4,256); const t=new THREE.CanvasTexture(c); t.encoding=THREE.sRGBEncoding; return t; }
function cloudLayer(S3,wx){ for(let i=0;i<26;i++){ const s=new THREE.Sprite(new THREE.SpriteMaterial({map:soft(),color:wx===WX.storm?0x59626a:0xffffff,transparent:true,opacity:wx===WX.storm?.5:.32,depthWrite:false,fog:false})); const a=rnd(0,A2), d=rnd(2600,4200); s.position.set(Math.cos(a)*d,rnd(500,900),Math.sin(a)*d); s.scale.set(rnd(900,1700),rnd(200,380),1); S3.add(s); } }

// ---------- partículas ----------
function fx(sp,o){ o.sp=sp; ST.fx.push(o); ST.S3.add(sp); return sp; }
function puff(x,y,z,col,size,life,op,add,vy){ const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:soft(),color:col,transparent:true,opacity:op,depthWrite:false,blending:add?THREE.AdditiveBlending:THREE.NormalBlending})); sp.position.set(x,y,z); sp.scale.setScalar(size); fx(sp,{t:0,life,op,size,grow:add?1.8:2.6,vx:rnd(-2,2),vy:vy||rnd(3,8),vz:rnd(-2,2)}); }
function splash(x,z,big){ const y=wv(x,z,ST.time,ST.wx.amp); const n=big?5:3; for(let i=0;i<n;i++) puff(x+rnd(-2,2),y+i*2.5,z+rnd(-2,2),0xeaf6fa,(big?14:9)*(1-i*.12),1.1,.85,false,rnd(9,17)*(big?1.3:1)); const r=new THREE.Mesh(new THREE.RingGeometry(.6,1.6,20).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xe6f3f6,transparent:true,opacity:.8,depthWrite:false,side:THREE.DoubleSide})); r.position.set(x,y+.3,z); ST.S3.add(r); ST.rings.push({m:r,t:0,life:1.6,s:big?26:14}); }
function explode(x,y,z,big){ puff(x,y,z,0xffd08a,big?36:20,.5,1,true,0); puff(x,y+2,z,0xff7a2a,big?28:16,.8,.9,true,2); for(let i=0;i<(big?7:4);i++) puff(x+rnd(-4,4),y+rnd(0,6),z+rnd(-4,4),0x23201d,rnd(14,26)*(big?1.3:1),rnd(2.5,4.5),.65,false,rnd(6,12)); ST.flashL=big?2.2:1.2; ST.shake=Math.max(ST.shake,big?1.2:.5); boom(big?.55:.3,big); }

// ---------- simulação ----------
function mkUnit(s,side,i,n,owner){ const d=SH[s.t], B=(window.ECO&&ECO.SHIPS[s.t])||{atk:3,def:3,hp:10}; const u={id:ST.units.length,side,owner,t:s.t,hp:s.hp,max:B.hp,atk:B.atk,def:B.def,d,
    x:(side==='a'?-560:560)+rnd(-60,60)-(side==='a'?1:-1)*(s.t==='car'?160:s.t==='bb'?40:s.t==='sub'?-80:0),z:(i-(n-1)/2)*Math.min(190,900/Math.max(1,n))+rnd(-30,30),h:side==='a'?0:Math.PI,sp:0,cd:rnd(0,3),acd:rnd(2,7),tcd:rnd(1,5),tg:null,ord:null,sunk:0,flee:s.t==='trn',gone:false,sub:s.t==='sub',kills:0,fire:0};
  u.g=mkShip(s.t,owner); u.g.scale.setScalar(1.45); ST.S3.add(u.g); u.mz=u.g.userData.mz||[]; u.tr=u.g.userData.turrets||[]; if(u.sub) u.g.traverse(o=>{ if(o.material){ o.material=o.material.clone(); o.material.transparent=true; o.material.opacity=.55; } }); return u; }
const alive=u=>!u.sunk&&!u.gone, foes=u=>ST.units.filter(v=>v.side!==u.side&&alive(v)), dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
function fireShell(u,tg){ const mz=u.mz.length?u.mz[Math.floor(Math.random()*u.mz.length)]:null; const p=new THREE.Vector3(u.x,6,u.z); if(mz){ mz.getWorldPosition(p); }
  const d=dist(u,tg), acc=cl((.78-d/u.d.rng*.42)*tg.d.ev*ST.wx.acc*(u.t==='bb'?1.05:1),.1,.8), hit=Math.random()<acc, fl=d/300+.4, ox=hit?rnd(-3,3):rnd(-26,26), oz=hit?rnd(-3,3):rnd(-26,26);
  const m=new THREE.Mesh(new THREE.SphereGeometry(u.t==='bb'?.9:.55,6,5),new THREE.MeshBasicMaterial({color:0xffe9a8})); m.position.copy(p); ST.S3.add(m);
  ST.proj.push({m,t:0,fl,p0:p.clone(),tg,hit,ox,oz,dmg:u.atk*(u.t==='bb'?.42:.3)*rnd(.8,1.25),by:u}); puff(p.x,p.y,p.z,0xfff0c0,u.t==='bb'?16:9,.25,1,true,0); puff(p.x,p.y+1,p.z,0x888888,u.t==='bb'?14:8,1.6,.5,false,3); ST.flashL=Math.max(ST.flashL,u.t==='bb'?.8:.35); boom(u.t==='bb'?.35:.16,u.t==='bb'); }
function navBanner(t){ const el=ST&&ST.el; if(!el) return; el.querySelectorAll('.bBanner').forEach(e=>e.remove()); const d=document.createElement('div'); d.className='bBanner'; d.textContent=t; d.style.color='#8fd48f'; el.appendChild(d); setTimeout(()=>d.remove(),3200); }
function hurt(tg,dm,by){ if(!alive(tg)) return; ST.lastHit=ST.t; tg.hp-=dm*3/(3+tg.def*.45); tg.fire=Math.max(tg.fire,1); if(tg.hp<=0){ tg.hp=0; tg.sunk=.001; if(by) by.kills++; ST.sunkN[tg.side]++; ST.log(`${(window.ECO&&ECO.SHIPS[tg.t].n)||tg.t} (${tg.owner}) afundou!`); explode(tg.x,6,tg.z,true); } }
function think(u,dt){ if(!alive(u)) return; const es=foes(u); const T=ST;
  if(u.flee){ const a=u.side==='a'?Math.PI:0; u.hd=a; } else if(u.ord){ u.hd=Math.atan2(u.ord.z-u.z,u.ord.x-u.x); if(Math.hypot(u.ord.x-u.x,u.ord.z-u.z)<30) u.ord=null; }
  else if(es.length){ if(!u.tg||!alive(u.tg)||(u.tg!==u.focus&&Math.random()<dt*.05)){ u.tg=u.focus&&alive(u.focus)?u.focus:es.slice().sort((a,b)=>dist(u,a)-dist(u,b)||0)[0]; }
    const t=u.tg, d=dist(u,t), want=u.t==='sub'?(u.d.trp*.55):u.d.air||u.t==='car'?900:u.d.rng*.6; let a=Math.atan2(t.z-u.z,t.x-u.x);
    const sg=u.id%2?1:-1; if(d<want*.85) a+=sg*Math.PI*.42; else if(d<want*1.2) a+=sg*Math.PI*.22; if(Math.hypot(u.x,u.z)>1050) a=Math.atan2(-u.z,-u.x); u.hd=a; u.sub&&(u.dive=1); }
  const sp=u.d.spd*(u.flee?1.15:1)*(u.hp/u.max<.35?.7:1)*(u.ord||u.tg||u.flee?1:.4); u.sp+=(sp-u.sp)*Math.min(1,dt*.6);
  const dh=angd(u.h,u.hd===undefined?u.h:u.hd); u.h+=cl(dh,-u.d.turn*dt*.6,u.d.turn*dt*.6); u.x+=Math.cos(u.h)*u.sp*dt; u.z+=Math.sin(u.h)*u.sp*dt;
  if(u.flee&&Math.abs(u.x)>1500){ u.gone=true; T.fled[u.side]++; }
  // armas
  if(u.flee||!es.length) return; u.cd-=dt; u.acd-=dt; u.tcd-=dt;
  const tg=(u.focus&&alive(u.focus)&&dist(u,u.focus)<(u.d.rng||u.d.trp||1500)?u.focus:es.filter(v=>dist(u,v)<(u.d.rng||1))[0]);
  if(u.d.rng&&u.cd<=0){ const cand=es.filter(v=>!v.sub&&dist(u,v)<u.d.rng).sort((a,b)=>dist(u,a)-dist(u,b)); const t=(u.focus&&alive(u.focus)&&!u.focus.sub&&dist(u,u.focus)<u.d.rng)?u.focus:cand[0]; if(t){ u.cd=u.d.rel*rnd(.85,1.15); const n=u.t==='bb'?3:u.t==='cru'?2:1; for(let i=0;i<n;i++) ST.sched.push({at:ST.t+i*.14,fn:()=>{ if(alive(u)&&alive(t)) fireShell(u,t); }}); } }
  if(u.t==='dd'&&u.acd<=0){ const s=es.filter(v=>v.sub&&dist(u,v)<300)[0]; if(s){ u.acd=4; hurt(s,u.atk*.5,u); explode(s.x,-2,s.z,false); } }
  if(u.t==='sub'&&u.tcd<=0){ const t=es.filter(v=>!v.sub&&dist(u,v)<u.d.trp).sort((a,b)=>dist(u,a)-dist(u,b))[0]; if(t){ u.tcd=u.d.rel*2.6; const lead=dist(u,t)/110, tx=t.x+Math.cos(t.h)*t.sp*lead, tz=t.z+Math.sin(t.h)*t.sp*lead; const m=new THREE.Mesh(new THREE.CylinderGeometry(.5,.5,7,6).rotateZ(Math.PI/2),new THREE.MeshBasicMaterial({color:0xcfd6d8})); m.position.set(u.x,-1.2,u.z); m.rotation.y=-Math.atan2(tz-u.z,tx-u.x); ST.S3.add(m); ST.torp.push({m,x:u.x,z:u.z,a:Math.atan2(tz-u.z,tx-u.x),tg:t,by:u,dmg:u.atk*1.9,t:0,hit:Math.random()<.55*t.d.ev*1.25}); } }
  if(u.d.air&&u.acd<=0){ const t=es.filter(v=>dist(u,v)<1700).sort((a,b)=>b.max-a.max)[0]; if(t){ u.acd=12; for(let i=0;i<3;i++){ const g=new THREE.Group(); const b=new THREE.Mesh(new THREE.BoxGeometry(5,.7,.9),new THREE.MeshBasicMaterial({color:0x2a2f2b})); const w=new THREE.Mesh(new THREE.BoxGeometry(1.2,.2,7),new THREE.MeshBasicMaterial({color:0x2a2f2b})); g.add(b,w); g.position.set(u.x,40,u.z); ST.S3.add(g); ST.air.push({g,x:u.x,z:u.z,tg:t,by:u,t:-i*.5,dmg:u.atk*.9,done:false,off:i}); } } } }
function step(dt){ const T=ST; T.time+=dt; T.t+=dt;
  for(const u of T.units) think(u,dt);
  for(let i=T.sched.length-1;i>=0;i--){ if(T.t>=T.sched[i].at){ const f=T.sched[i].fn; T.sched.splice(i,1); f(); } }
  for(const p of [...T.proj]){ p.t+=dt; const k=p.t/p.fl; const e=p.tg; const tx=e.x+(p.hit?0:p.ox)+p.ox*.3, tz=e.z+(p.hit?0:p.oz)+p.oz*.3; if(k>=1){ T.S3.remove(p.m); T.proj.splice(T.proj.indexOf(p),1); if(p.hit&&alive(e)){ hurt(e,p.dmg,p.by); explode(e.x+rnd(-4,4),7,e.z+rnd(-4,4),p.dmg>2); } else splash(tx,tz,p.dmg>2); continue; }
    p.m.position.set(p.p0.x+(tx-p.p0.x)*k,p.p0.y+(8-p.p0.y)*k+Math.sin(k*Math.PI)*(p.fl*90),p.p0.z+(tz-p.p0.z)*k); }
  for(const q of [...T.torp]){ q.t+=dt; q.x+=Math.cos(q.a)*110*dt; q.z+=Math.sin(q.a)*110*dt; q.m.position.set(q.x,-1.2,q.z); puff(q.x,.5,q.z,0xeef8fa,5,.9,.5,false,.5);
    if(alive(q.tg)&&Math.hypot(q.tg.x-q.x,q.tg.z-q.z)<22){ T.S3.remove(q.m); T.torp.splice(T.torp.indexOf(q),1); if(q.hit){ hurt(q.tg,q.dmg,q.by); explode(q.tg.x,2,q.tg.z,true); } else splash(q.x,q.z,true); } else if(q.t>9||!alive(q.tg)){ T.S3.remove(q.m); T.torp.splice(T.torp.indexOf(q),1); } }
  for(const a of [...T.air]){ a.t+=dt; if(a.t<0) continue; const k=a.t/4.5; if(!alive(a.tg)){ T.S3.remove(a.g); T.air.splice(T.air.indexOf(a),1); continue; }
    if(k<1){ a.g.position.set(a.x+(a.tg.x-a.x)*k+a.off*12,45-k*30+Math.sin(k*9)*3,a.z+(a.tg.z-a.z)*k+(a.off-1)*20); a.g.rotation.y=-Math.atan2(a.tg.z-a.z,a.tg.x-a.x); a.g.rotation.x=Math.sin(a.t*4)*.15; }
    else { T.S3.remove(a.g); T.air.splice(T.air.indexOf(a),1); if(Math.random()<.6*a.tg.d.ev*1.2){ hurt(a.tg,a.dmg,a.by); explode(a.tg.x+rnd(-8,8),8,a.tg.z+rnd(-6,6),true); } else splash(a.tg.x+rnd(-30,30),a.tg.z+rnd(-30,30),true); } }
  for(const u of T.units){ if(u.sunk){ u.sunk+=dt; if(u.sunk>14){ u.g.visible=false; } } else if(alive(u)&&u.hp/u.max<.5&&Math.random()<dt*(1.5+(1-u.hp/u.max)*6)){ puff(u.x+rnd(-8,8),10,u.z+rnd(-8,8),0x1d1b19,rnd(10,22),rnd(3,5),.6,false,rnd(8,14)); if(u.hp/u.max<.3&&Math.random()<.5) puff(u.x+rnd(-5,5),8,u.z+rnd(-5,5),0xff8a30,9,.5,.9,true,3); } }
  // fim
  const ca=T.units.filter(u=>u.side==='a'&&alive(u)).length, cd=T.units.filter(u=>u.side==='d'&&alive(u)).length;
  // IA de retirada
  for(const s of ['a','d']){ const mine=T.units.filter(u=>u.side===s&&alive(u)), th=T.units.filter(u=>u.side!==s&&alive(u)); if(!T.fleeChk) T.fleeChk={a:0,d:0}; if(s!==T.me&&mine.length&&th.length&&T.t-T.fleeChk[s]>5){ T.fleeChk[s]=T.t; const hpR=x=>x.reduce((n,u)=>n+u.hp,0); if(hpR(mine)<hpR(th)*.22&&T.t>40){ const tot=T.units.filter(u=>u.side===s).length, can=Math.ceil(tot*.25)-T.units.filter(u=>u.side===s&&(u.flee||u.gone)).length, go=mine.filter(u=>!u.flee).sort((x,y)=>x.hp-y.hp).slice(0,Math.max(0,can)); if(go.length){ go.forEach(u=>u.flee=true); T.log('Parte da frota inimiga está fugindo!'); navBanner('💨 O INIMIGO FUGIU!'); } } } }
  if(!T.over&&(ca===0||cd===0||T.t>300||(T.t>50&&T.t-(T.lastHit||0)>40))) finish(); }
function finish(){ const T=ST; T.over=true; const live=s=>T.units.filter(u=>u.side===s&&alive(u)), hp=s=>live(s).reduce((n,u)=>n+u.hp,0);
  let win=null; if(live('a').length&&!live('d').length) win='a'; else if(live('d').length&&!live('a').length) win='d'; else if(live('a').length&&live('d').length) win=hp('a')>=hp('d')?'a':'d';
  const flee=T.units.some(u=>u.side==='a'&&u.gone)&&!live('a').length?'a':T.units.some(u=>u.side==='d'&&u.gone)&&!live('d').length?'d':null;
  T.res={win,flee,a:T.units.filter(u=>u.side==='a'&&!u.sunk).map(u=>({t:u.t,hp:Math.max(1,u.hp)})),d:T.units.filter(u=>u.side==='d'&&!u.sunk).map(u=>({t:u.t,hp:Math.max(1,u.hp)})),sunk:T.sunkN};
  T.res.a.push(...T.extra.a); T.res.d.push(...T.extra.d); showEnd(); }

// ---------- HUD, câmera, entrada ----------
const CSS=`#nav3d{position:fixed;inset:0;z-index:8;background:#06141c;font-family:system-ui,sans-serif;color:#eaf3f6;user-select:none;touch-action:none}
#nav3d canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
#nav3d .top{position:absolute;left:0;right:0;top:0;display:flex;justify-content:space-between;align-items:flex-start;padding:10px 14px;background:linear-gradient(#000c,#0000);pointer-events:none;gap:10px}
#nav3d .side{min-width:150px;max-width:44%}#nav3d .side b{font:700 15px Georgia,serif;letter-spacing:.05em}#nav3d .side.r{text-align:right}
#nav3d .bar{height:7px;background:#0007;border:1px solid #fff3;border-radius:4px;margin-top:4px;overflow:hidden}#nav3d .bar i{display:block;height:100%;background:linear-gradient(90deg,#3c9a52,#8bd86a)}
#nav3d .mid{text-align:center;font-size:12px;opacity:.85;line-height:1.4}#nav3d .mid b{font:700 16px Georgia,serif}
#nav3d .lbl{position:absolute;transform:translate(-50%,-100%);pointer-events:none;font-size:10px;text-align:center;text-shadow:0 1px 2px #000;white-space:nowrap}
#nav3d .lbl i{display:block;width:46px;height:4px;margin:2px auto 0;background:#0008;border:1px solid #0009}#nav3d .lbl i u{display:block;height:100%;background:#7fdc6a}
#nav3d .lbl.foe{color:#ffb4a8}#nav3d .lbl.me{color:#bfe0ff}#nav3d .lbl.sel{outline:1px solid #ffe27a;border-radius:3px}
#nav3d .bot{position:absolute;left:0;right:0;bottom:0;display:flex;gap:8px;justify-content:center;flex-wrap:wrap;padding:10px;background:linear-gradient(#0000,#000c)}
#nav3d button{background:#2a2518;color:#f0e6c8;border:1px solid #8a6d2a;border-radius:5px;padding:8px 13px;font:600 13px system-ui;cursor:pointer}#nav3d button:hover{background:#3b3322}#nav3d button.on{background:#d8b45a;color:#1b1608}
#nav3d .nvbox{position:absolute;border:1px solid #ffe27a;background:#ffe27a22;pointer-events:none;z-index:2}#nav3d .nvbox.ln{border:1px dashed #7ad0ff;background:#7ad0ff14}
#nav3d .help{position:absolute;left:50%;bottom:62px;transform:translateX(-50%);font-size:12px;background:#000a;padding:6px 12px;border-radius:6px;max-width:92%;text-align:center;pointer-events:none}
#nav3d .log{position:absolute;left:12px;top:78px;font-size:12px;display:flex;flex-direction:column;gap:3px;pointer-events:none}#nav3d .log span{background:#000a;padding:3px 8px;border-radius:4px;animation:nvf 7s forwards}@keyframes nvf{0%,85%{opacity:1}100%{opacity:0}}
#nav3d .end{position:absolute;inset:0;background:#000b;display:flex;align-items:center;justify-content:center}#nav3d .end div{background:#1b1709;border:2px solid #8a6d2a;border-radius:8px;padding:22px 30px;text-align:center;min-width:260px}#nav3d .end h2{font:700 30px Georgia,serif;margin:0 0 8px;letter-spacing:.08em}`;
function hud(){ const el=ST.ui; const T=ST, nm=s=>(typeof C!=='undefined'&&C[T.cfg[s].owner]?C[T.cfg[s].owner].n:s);
  el.innerHTML=`<div class="top"><div class="side"><b id="nvA"></b><div class="bar"><i id="nvAb"></i></div><small id="nvAs"></small></div><div class="mid"><b>${T.cfg.zone||'Batalha naval'}</b><br>${T.wx.n} · <span id="nvT">0:00</span></div><div class="side r"><b id="nvD"></b><div class="bar"><i id="nvDb"></i></div><small id="nvDs"></small></div></div>
  <div class="log" id="nvLog"></div><div class="help" id="nvHelp">Arraste para selecionar · clique na água: move o grupo · botão direito arrastado: desenha a linha · clique no inimigo: ataca · WASD/setas: câmera · Q/E: girar · roda: zoom · espaço: pausa</div>
  <div class="bot"><button id="nvP">▶ Começar</button><button id="nvS1">x1</button><button id="nvS2" class="on">x2</button><button id="nvS4">x4</button><button id="nvCam">🎥 Câmera automática</button><button id="nvAll">Selecionar todos</button><button id="nvFlee">↩ Retirar frota</button><button id="nvAuto">⏩ Resolver automático</button></div>`;
  el.querySelector('#nvA').textContent=nm('a')+(T.me==='a'?' (você)':''); el.querySelector('#nvD').textContent=nm('d')+(T.me==='d'?' (você)':'');
  const on=(id,f)=>el.querySelector(id).onclick=f; on('#nvP',()=>{ T.paused=!T.paused; el.querySelector('#nvP').textContent=T.paused?'▶ Continuar':'⏸ Pausar'; });
  [1,2,4].forEach(s=>on('#nvS'+s,()=>{ T.speed=s; [1,2,4].forEach(k=>el.querySelector('#nvS'+k).classList.toggle('on',k===s)); }));
  on('#nvCam',()=>{ T.cine=!T.cine; el.querySelector('#nvCam').classList.toggle('on',T.cine); });
  on('#nvAll',()=>{ T.sel=new Set(T.units.filter(u=>u.side===T.me&&alive(u)).map(u=>u.id)); });
  on('#nvFlee',()=>{ const mine=T.units.filter(u=>u.side===T.me&&alive(u)&&!u.flee).sort((x,y)=>x.hp/x.max-y.hp/y.max), tot=T.units.filter(u=>u.side===T.me).length, can=Math.max(0,Math.ceil(tot*.25)-T.units.filter(u=>u.side===T.me&&(u.flee||u.gone)).length), go=mine.slice(0,can); go.forEach(u=>u.flee=true); // limite de 25% da frota (igual à IA)
    T.log(go.length?go.length+' navio(s) em retirada (limite: 25% da frota).':'Limite de retirada atingido: no máximo 25% da frota pode recuar.'); });
  on('#nvAuto',()=>{ T.paused=false; let n=0; while(!T.over&&n++<20000) step(.1); }); }
function showEnd(){ const T=ST, r=T.res, me=T.me, won=r.win===me, fled=r.flee===me; const el=document.createElement('div'); el.className='end';
  const sk=T.sunkN; el.innerHTML=`<div><h2 style="color:${won?'#8bd86a':'#ff8a7a'}">${won?'VITÓRIA':fled?'FROTA EM RETIRADA':'DERROTA'}</h2><p>Navios inimigos afundados: <b>${sk[me==='a'?'d':'a']}</b><br>Seus navios perdidos: <b>${sk[me]}</b></p><button id="nvOk">Continuar</button></div>`; T.el.appendChild(el); el.querySelector('#nvOk').onclick=close; }
function close(){ const T=ST; if(!T) return; cancelAnimationFrame(T.raf); window.removeEventListener('keydown',T.kd); window.removeEventListener('keyup',T.ku); window.removeEventListener('resize',T.rs); try{ T.R.dispose(); }catch(e){} T.el.remove(); ST=null; NAVAL.active=false; const r=T.res; if(T.cfg.done) T.cfg.done(r); }
function project(v){ const p=v.clone().project(ST.cam); return [(p.x+1)/2*ST.W,(1-p.y)/2*ST.H,p.z]; }
function labels(){ const T=ST; for(const u of T.units){ let l=u.lbl; if(!l){ l=u.lbl=document.createElement('div'); T.el.appendChild(l); } if(!alive(u)){ l.style.display='none'; continue; }
    const [x,y,z]=project(new THREE.Vector3(u.x,(u.g.userData.top||12)+4,u.z)); if(z>1||x<0||y<0||x>T.W||y>T.H){ l.style.display='none'; continue; } l.style.display='block'; l.style.left=x+'px'; l.style.top=y+'px';
    l.className='lbl '+(u.side===T.me?'me':'foe')+(T.sel.has(u.id)?' sel':''); const n=(window.ECO&&ECO.SHIPS[u.t].s)||u.t; l.innerHTML=`${n}${u.focus&&alive(u.focus)?' ⌖':''}<i><u style="width:${Math.max(0,u.hp/u.max*100)}%"></u></i>`; } }
function camUpdate(dt){ const T=ST, c=T.c, act=T.units.filter(alive), K=T.keys||new Set();
  { const sp=c.dist*dt*.9, up=K.has('w')||K.has('arrowup'), dn=K.has('s')||K.has('arrowdown'), lf=K.has('a')||K.has('arrowleft'), rt=K.has('d')||K.has('arrowright');
    if(up){ c.tx-=Math.sin(c.yaw)*sp; c.tz-=Math.cos(c.yaw)*sp; } if(dn){ c.tx+=Math.sin(c.yaw)*sp; c.tz+=Math.cos(c.yaw)*sp; } if(lf){ c.tx-=Math.cos(c.yaw)*sp; c.tz+=Math.sin(c.yaw)*sp; } if(rt){ c.tx+=Math.cos(c.yaw)*sp; c.tz-=Math.sin(c.yaw)*sp; }
    if(K.has('q')) c.yaw+=dt*1.2; if(K.has('e')) c.yaw-=dt*1.2; c.tx=cl(c.tx,-1600,1600); c.tz=cl(c.tz,-1600,1600); } if(T.cine&&act.length){ let sx=0,sz=0; act.forEach(u=>{ sx+=u.x; sz+=u.z; }); sx/=act.length; sz/=act.length; let sp=0; act.forEach(u=>sp=Math.max(sp,Math.hypot(u.x-sx,u.z-sz)));
    c.tx+=(sx-c.tx)*Math.min(1,dt*.8); c.tz+=(sz-c.tz)*Math.min(1,dt*.8); c.dist+=((sp*1.1+190)-c.dist)*Math.min(1,dt*.5); c.yaw+=dt*.07; c.pitch+=((.33+Math.sin(T.time*.13)*.1)-c.pitch)*Math.min(1,dt*.4); }
  c.dist=cl(c.dist,80,2600); c.pitch=cl(c.pitch,.06,1.35);
  const sh=T.shake>0?T.shake:0; T.shake=Math.max(0,T.shake-dt*2.2);
  const wy=wv(c.tx,c.tz,T.time,T.wx.amp), ex=c.tx+Math.sin(c.yaw)*Math.cos(c.pitch)*c.dist, ez=c.tz+Math.cos(c.yaw)*Math.cos(c.pitch)*c.dist, ey=Math.max(6,Math.sin(c.pitch)*c.dist);
  T.cam.position.set(ex+rnd(-sh,sh)*3,ey+rnd(-sh,sh)*3,ez+rnd(-sh,sh)*3); T.cam.lookAt(c.tx,wy+8,c.tz); }
function frame(now){ const T=ST; if(!T) return; T.raf=requestAnimationFrame(frame); if(T.over&&(T.fo=(T.fo||0)+1)%4) return; /* fim da batalha: poupa GPU/CPU */ const dt=Math.min(.05,(now-T.last)/1000); T.last=now;
  if(!T.paused&&!T.over){ const n=T.speed; for(let i=0;i<n;i++) step(dt); } else T.time+=dt*.2;
  T.ocean.material.uniforms.uT.value=T.time;
  for(const u of T.units){ const g=u.g; if(u.sunk){ const k=Math.min(1,u.sunk/12); g.position.set(u.x,wv(u.x,u.z,T.time,T.wx.amp)-k*28,u.z); g.rotation.set((u.x%2>1?1:-1)*k*.6,-u.h,k*.4,'YXZ'); g.rotation.y=-u.h; g.rotation.z=k*.55; if(u.sunk<10&&Math.random()<.2) puff(u.x+rnd(-10,10),2,u.z+rnd(-10,10),0xe6f2f4,rnd(6,12),1.2,.6,false,rnd(2,6)); continue; }
    const A=T.wx.amp, L=u.d.len*.35, hy=wv(u.x,u.z,T.time,A), hf=wv(u.x+Math.cos(u.h)*L,u.z+Math.sin(u.h)*L,T.time,A), hb=wv(u.x-Math.cos(u.h)*L,u.z-Math.sin(u.h)*L,T.time,A), hl=wv(u.x-Math.sin(u.h)*L*.3,u.z+Math.cos(u.h)*L*.3,T.time,A), hr=wv(u.x+Math.sin(u.h)*L*.3,u.z-Math.cos(u.h)*L*.3,T.time,A);
    g.position.set(u.x,hy+(u.sub?-3.5-(u.dive?1.5:0):0)+.5,u.z); g.rotation.order='YXZ'; g.rotation.y=-u.h; g.rotation.z=Math.atan2(hf-hb,L*2)*.8; g.rotation.x=Math.atan2(hr-hl,L*.6)*.6;
    const tg=u.tg&&alive(u.tg)?u.tg:null; if(tg&&u.tr.length){ const ang=Math.atan2(tg.z-u.z,tg.x-u.x), rel=angd(u.h,ang); u.tr.forEach((t,i)=>{ const fwd=i<u.tr.length/2?1:-1; t.rotation.y+=(-rel-t.rotation.y)*Math.min(1,dt*4); }); }
    if(u.g.userData.flag) u.g.userData.flag.rotation.z=Math.sin(T.time*5+u.id)*.2; }
  for(let i=T.fx.length-1;i>=0;i--){ const f=T.fx[i]; f.t+=dt; const k=f.t/f.life; if(k>=1){ T.S3.remove(f.sp); f.sp.material.dispose(); T.fx.splice(i,1); continue; } f.sp.position.x+=f.vx*dt; f.sp.position.y+=f.vy*dt; f.sp.position.z+=f.vz*dt; f.sp.scale.setScalar(f.size*(1+k*f.grow)); f.sp.material.opacity=f.op*(1-k)*(1-k*.3); }
  for(let i=T.rings.length-1;i>=0;i--){ const r=T.rings[i]; r.t+=dt; const k=r.t/r.life; if(k>=1){ T.S3.remove(r.m); T.rings.splice(i,1); continue; } r.m.scale.setScalar(1+k*r.s); r.m.material.opacity=.8*(1-k); r.m.position.y=wv(r.m.position.x,r.m.position.z,T.time,T.wx.amp)+.3; }
  if(T.rain){ const a=T.rain.geometry.attributes.position; for(let i=0;i<a.count;i++){ let y=a.getY(i)-260*dt; if(y<0) y+=420; a.setY(i,y); } a.needsUpdate=true; T.rain.position.set(T.cam.position.x,0,T.cam.position.z); }
  T.flashL=Math.max(0,T.flashL-dt*5); T.dl.intensity=T.wx.dl+T.flashL*.6;
  camUpdate(dt); T.R.render(T.S3,T.cam); labels();
  const f=s=>T.units.filter(u=>u.side===s&&alive(u)), tt=s=>T.units.filter(u=>u.side===s), hp=s=>tt(s).reduce((n,u)=>n+(u.sunk?0:u.hp),0)/Math.max(1,tt(s).reduce((n,u)=>n+u.max,0));
  const q=(id)=>T.el.querySelector(id); if(q('#nvAb')){ q('#nvAb').style.width=hp('a')*100+'%'; q('#nvDb').style.width=hp('d')*100+'%'; q('#nvAs').textContent=f('a').length+' navios'; q('#nvDs').textContent=f('d').length+' navios'; const m=Math.floor(T.t/60), s=Math.floor(T.t%60); q('#nvT').textContent=m+':'+String(s).padStart(2,'0'); } }
function pickShip(mx,my){ const T=ST; let best=null,bd=40; for(const u of T.units){ if(!alive(u)) continue; const [x,y,z]=project(new THREE.Vector3(u.x,8,u.z)); const d=Math.hypot(x-mx,y-my); if(z<1&&d<bd){ bd=d; best=u; } } return best; }
function ground(mx,my){ const T=ST, rc=new THREE.Raycaster(); rc.setFromCamera(new THREE.Vector2(mx/T.W*2-1,-(my/T.H)*2+1),T.cam); const pl=new THREE.Plane(new THREE.Vector3(0,1,0),0), p=new THREE.Vector3(); return rc.ray.intersectPlane(pl,p)?p:null; }
// controles iguais ao da batalha terrestre: arrastar seleciona, clique na água move o grupo, botão direito arrastado desenha a linha, clique no inimigo ataca
function input(cv){ const T=ST; cv.oncontextmenu=e=>e.preventDefault(); T.keys=new Set(); let dr=null; const box=document.createElement('div'); box.className='nvbox'; box.style.display='none'; T.el.appendChild(box);
  const rc=e=>{ const r=cv.getBoundingClientRect(); return [e.clientX-r.left,e.clientY-r.top]; };
  const mine=()=>T.units.filter(u=>u.side===T.me&&alive(u)), selU=()=>mine().filter(u=>T.sel.has(u.id));
  const manual=()=>{ T.cine=false; const b=T.el.querySelector('#nvCam'); if(b) b.classList.remove('on'); };
  const order=(pts)=>{ const us=selU(); us.forEach((u,i)=>{ const g=pts[Math.min(pts.length-1,Math.round(i/Math.max(1,us.length-1)*(pts.length-1)))]; u.ord={x:g.x,z:g.z}; u.flee=false; u.focus=null; }); };
  cv.onpointerdown=e=>{ const [x,y]=rc(e); dr={x,y,b:e.button,moved:false,sx:x,sy:y}; cv.setPointerCapture(e.pointerId); };
  cv.onpointermove=e=>{ if(!dr) return; const [x,y]=rc(e), dx=x-dr.x, dy=y-dr.y; if(Math.abs(x-dr.sx)+Math.abs(y-dr.sy)>5) dr.moved=true;
    if(dr.b===1&&dr.moved){ manual(); const c=T.c, k=c.dist*.0016; c.tx-=(Math.cos(c.yaw)*dx+Math.sin(c.yaw)*dy)*k; c.tz+=(Math.sin(c.yaw)*dx-Math.cos(c.yaw)*dy)*k; dr.x=x; dr.y=y; }
    else if(dr.b===0&&dr.moved){ box.style.display='block'; box.style.left=Math.min(x,dr.sx)+'px'; box.style.top=Math.min(y,dr.sy)+'px'; box.style.width=Math.abs(x-dr.sx)+'px'; box.style.height=Math.abs(y-dr.sy)+'px'; }
    else if(dr.b===2&&dr.moved){ dr.line=true; box.style.display='block'; box.className='nvbox ln'; box.style.left=Math.min(x,dr.sx)+'px'; box.style.top=Math.min(y,dr.sy)+'px'; box.style.width=Math.abs(x-dr.sx)+'px'; box.style.height=Math.abs(y-dr.sy)+'px'; } };
  cv.onpointerup=e=>{ if(!dr) return; const [x,y]=rc(e); box.style.display='none'; box.className='nvbox'; const d=dr; dr=null;
    if(d.b===0){ if(d.moved){ const x0=Math.min(x,d.sx),x1=Math.max(x,d.sx),y0=Math.min(y,d.sy),y1=Math.max(y,d.sy); if(!e.shiftKey) T.sel.clear(); mine().forEach(u=>{ const [px,py,pz]=project(new THREE.Vector3(u.x,8,u.z)); if(pz<1&&px>=x0&&px<=x1&&py>=y0&&py<=y1) T.sel.add(u.id); }); return; }
      const u=pickShip(x,y);
      if(u&&u.side===T.me){ if(e.shiftKey) T.sel.has(u.id)?T.sel.delete(u.id):T.sel.add(u.id); else T.sel=new Set([u.id]); return; }
      if(e.ctrlKey||e.metaKey){ T.sel.clear(); return; }
      if(u){ selU().forEach(s=>{ s.focus=u; s.ord=null; s.flee=false; }); T.log('Atacar!'); return; }
      const g=ground(x,y); if(g&&T.sel.size){ const us=selU(); let cx=0,cz=0; us.forEach(v=>{ cx+=v.x; cz+=v.z; }); cx/=us.length; cz/=us.length; us.forEach(v=>{ const ox=cl(v.x-cx,-160,160), oz=cl(v.z-cz,-160,160); v.ord={x:g.x+ox,z:g.z+oz}; v.flee=false; v.focus=null; }); mark(g.x,g.z); }
      else if(!g||!T.sel.size) T.sel.clear(); }
    else if(d.b===2){ if(!T.sel.size) return; const a=ground(d.sx,d.sy), b=ground(x,y);
      if(d.moved&&a&&b){ const n=Math.max(2,selU().length), pts=Array.from({length:n},(_,i)=>({x:a.x+(b.x-a.x)*i/(n-1),z:a.z+(b.z-a.z)*i/(n-1)})); order(pts); mark(a.x,a.z); mark(b.x,b.z); }
      else { const u=pickShip(x,y); if(u&&u.side!==T.me){ selU().forEach(s=>{ s.focus=u; s.ord=null; s.flee=false; }); T.log('Atacar!'); } else if(a){ order([a]); mark(a.x,a.z); } } } };
  const mark=(gx,gz)=>{ const m=new THREE.Mesh(new THREE.RingGeometry(8,10,24).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xffe27a,transparent:true,opacity:.9,depthWrite:false})); m.position.set(gx,1,gz); T.S3.add(m); T.rings.push({m,t:0,life:1.2,s:1.5}); };
  cv.onwheel=e=>{ e.preventDefault(); manual(); const g=ground(...rc(e)), c=T.c, f=e.deltaY>0?1.12:1/1.12; const nd=cl(c.dist*f,90,2600); if(g&&nd<c.dist){ c.tx+=(g.x-c.tx)*.12; c.tz+=(g.z-c.tz)*.12; } c.dist=nd; };
  T.kd=e=>{ const k=e.key.toLowerCase(); if(k===' '){ e.preventDefault(); T.el.querySelector('#nvP').click(); return; } if(k==='escape'){ T.sel.clear(); return; } if('wasdqe'.includes(k)&&k.length===1||k.startsWith('arrow')){ manual(); T.keys.add(k); e.preventDefault(); } };
  T.ku=e=>T.keys.delete(e.key.toLowerCase());
  window.addEventListener('keydown',T.kd); window.addEventListener('keyup',T.ku); }

function start(cfg){ if(ST) return false; NAVAL.active=true;
  const sd=(cfg.seed||Math.floor(Math.random()*9)), key=cfg.wx||(['clear','storm','fog','dusk','clear'][sd%5]), wx=WX[key]||WX.clear;
  const cap=14, split=s=>{ const arr=(cfg[s].ships||[]).map(x=>({t:x.t,hp:x.hp})), idx=arr.map((_,i)=>i).sort((i,j)=>((ECO.SHIPS[arr[j].t]||{cost:0}).cost)-((ECO.SHIPS[arr[i].t]||{cost:0}).cost)); const eng=idx.slice(0,cap).map(i=>arr[i]), rest=idx.slice(cap).map(i=>arr[i]); return [eng,rest]; };
  const [ea,ra]=split('a'), [ed,rd]=split('d');
  const el=document.createElement('div'); el.id='nav3d'; const st=document.createElement('style'); st.id='nav3dCss'; st.textContent=CSS; if(!document.getElementById('nav3dCss')) document.head.appendChild(st); document.body.appendChild(el);
  const R=new THREE.WebGLRenderer({antialias:true}); R.setPixelRatio(Math.min(1.5,devicePixelRatio)); R.outputEncoding=THREE.sRGBEncoding; R.toneMapping=THREE.ACESFilmicToneMapping; R.toneMappingExposure=1; el.appendChild(R.domElement); const ui=document.createElement('div'); el.appendChild(ui);
  const S3=new THREE.Scene(); S3.background=new THREE.Color(wx.bot); { const dome=new THREE.Mesh(new THREE.SphereGeometry(7200,24,16),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{t:{value:new THREE.Color(wx.top)},b:{value:new THREE.Color(wx.bot)},f:{value:new THREE.Color(wx.fog)}},vertexShader:'varying float y; void main(){ y=normalize(position).y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',fragmentShader:'uniform vec3 t,b,f; varying float y; void main(){ vec3 c=mix(f,b,smoothstep(0.,.12,y)); c=mix(c,t,smoothstep(.1,.7,y)); gl_FragColor=vec4(c,1.); }'})); dome.renderOrder=-2; dome.frustumCulled=false; S3.add(dome); } S3.fog=new THREE.Fog(wx.fog,wx.fd*.3,wx.fd);
  S3.add(new THREE.HemisphereLight(0xcfe4ff,0x1a3040,wx.hemi)); const dl=new THREE.DirectionalLight(wx.sunc,wx.dl); dl.position.set(...wx.sun).multiplyScalar(1000); S3.add(dl);
  const sun=new THREE.Sprite(new THREE.SpriteMaterial({map:soft(),color:wx.sunc,transparent:true,opacity:key==='storm'||key==='fog'?.25:.95,blending:THREE.AdditiveBlending,depthWrite:false,fog:false})); sun.position.set(...wx.sun).normalize().multiplyScalar(5200); sun.scale.setScalar(key==='dusk'?1500:900); S3.add(sun);
  cloudLayer(S3,wx); const oc=ocean(S3,wx); const cam=new THREE.PerspectiveCamera(55,1,1,9000);
  ST={sched:[],ui,cfg,me:cfg.me||'a',wx,R,S3,cam,ocean:oc,dl,el,units:[],proj:[],torp:[],air:[],fx:[],rings:[],time:0,t:0,speed:2,paused:true,over:false,cine:false,sel:new Set(),shake:0,flashL:0,sunkN:{a:0,d:0},fled:{a:0,d:0},extra:{a:ra,d:rd},c:{tx:0,tz:0,dist:1250,yaw:0,pitch:.85},last:performance.now(),raf:0,W:1,H:1};
  ST.log=m=>{ const l=ST.el.querySelector('#nvLog'); if(!l) return; const s=document.createElement('span'); s.textContent=m; l.appendChild(s); setTimeout(()=>s.remove(),7000); };
  if(wx.rain){ const n=3500, pos=new Float32Array(n*3); for(let i=0;i<n;i++){ pos[i*3]=rnd(-600,600); pos[i*3+1]=rnd(0,420); pos[i*3+2]=rnd(-600,600); } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(pos,3)); ST.rain=new THREE.Points(g,new THREE.PointsMaterial({color:0xaec2cc,size:1.6,transparent:true,opacity:.55,depthWrite:false})); ST.rain.frustumCulled=false; S3.add(ST.rain); }
  ea.forEach((s,i)=>ST.units.push(mkUnit(s,'a',i,ea.length,cfg.a.owner))); ed.forEach((s,i)=>ST.units.push(mkUnit(s,'d',i,ed.length,cfg.d.owner))); ST.units.forEach((u,i)=>u.id=i);
  hud(); const fit=()=>{ const w=el.clientWidth,h=el.clientHeight; ST.W=w; ST.H=h; R.setSize(w,h); cam.aspect=w/h; cam.updateProjectionMatrix(); }; ST.rs=fit; window.addEventListener('resize',fit); fit();
  { const my=ST.units.filter(u=>u.side===ST.me); if(my.length){ ST.c.tx=my.reduce((n,u)=>n+u.x,0)/my.length*.35; ST.c.tz=my.reduce((n,u)=>n+u.z,0)/my.length; ST.c.yaw=ST.me==='a'?-Math.PI/2:Math.PI/2; } }
  input(R.domElement); ST.log(`${cfg.zone||'Mar'}: ${wx.n}. Combate naval!`); ST.raf=requestAnimationFrame(frame); setTimeout(()=>{ if(window.tip&&ST) tip('nav',true); },900); return true; }
globalThis.NAVAL={start,active:false,SH,WX,state:()=>ST,step};
})();
