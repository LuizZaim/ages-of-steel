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
    const k=p.cap?'grande':KEY[p.orig];
    const r=rand(p.id,1);
    if(k==='grande'){ p.pop=Math.round(600+r*400); p.slots=4; }
    else if(k==='media'){ p.pop=Math.round(300+r*300); p.slots=3; }
    else { p.pop=Math.round(40+r*80); p.slots=1; }
    if(p.cap) p.slots+=1;
    p.popBase=Math.round(p.pop*1.3); p.popCap=p.popBase; p.civ=0; p.mil=0; p.idle=0;
  }
}
const milOf=p=>p.mil+(p.cap&&C[p.owner]&&C[p.owner].capProv===p.id?1:0);
globalThis.ECO={KEY,initProvinces,milOf};
})();
