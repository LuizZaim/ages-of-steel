// Generais: limite histórico por país e reservas de oficiais (lógica pura). Usado por index.html.
(function(){
// quantos generais/comandantes de exército cada país pôde ter ao mesmo tempo (aprox. histórica)
const CAP={GER:22,URS:26,UK:16,FRA:13,ITA:14,POL:9,ESP:8,POR:4,IRL:2,BEL:5,NED:4,LUX:1,SUI:3,DEN:2,NOR:3,SWE:5,FIN:7,EST:2,LAT:2,LIT:3,SVK:3,HUN:7,ROM:8,YUG:8,BUL:6,GRE:7,TUR:9,JPN:20,CHN:18,USA:20,CAN:5,AUS:6,BRA:4,ARG:3,IRN:4,MEX:3,SAF:4};
// oficiais históricos além dos já nomeados no jogo (ordem = ordem em que vão sendo promovidos)
const POOL={
 GER:['Hoth','von Kluge','List','von Leeb','von Reichenau','Busch','von Kleist','Model','Paulus','Hoepner','von Weichs','Kesselring','Student','Dietrich','Balck','von Küchler','Blaskowitz','Heinrici','Schörner'],
 UK:['Alexander','Auchinleck','Brooke','Slim','Dill','O\'Connor','Horrocks','Ritchie','Paget','Cunningham','Wilson','Dempsey'],
 FRA:['de Lattre','Juin','Leclerc','Koenig','Huntziger','Corap','Prételat','Blanchard','Billotte','de Gaulle'],
 ITA:['Cavallero','Gariboldi','Ambrosio','Roatta','Bastico','Pariani','Soddu','Geloso','Pirzio Biroli','Zingales'],
 URS:['Vatutin','Chuikov','Malinovsky','Tolbukhin','Vasilevsky','Yeryomenko','Govorov','Meretskov','Kuznetsov','Cherniakhovsky','Petrov','Bagramyan','Sokolovsky','Kurochkin','Purkayev','Popov','Moskalenko','Rybalko','Katukov','Lelyushenko','Golikov','Pavlov'],
 POL:['Bortnowski','Piskor','Czuma','Dąb-Biernacki','Sikorski','Maczek','Sosabowski','Kleeberg','Haller'],
 ESP:['Varela','Aranda','Kindelán','Orgaz','Dávila','Solchaga','Mola','Queipo de Llano'],
 POR:['Carmona','Santos Costa','Fragoso'], IRL:['Mulcahy','McKenna'],
 BEL:['van Overstraeten','Denis','Michiels','Keyaerts'], NED:['Winkelman','van Voorst','Reijnders'], LUX:[],
 SUI:['Guisan','Labhart','Wille'], DEN:['Prior','Ebbe Gørtz'], NOR:['Ruge','Fleischer','Hvinden Haug'],
 SWE:['Thörnell','Ehrensvärd','Jung','Åkerman'], FIN:['Heinrichs','Österman','Siilasvuo','Hägglund','Talvela','Paasonen'],
 EST:['Laidoner','Reek'], LAT:['Berkis','Hartmanis'], LIT:['Raštikis','Plechavičius'], SVK:['Čatloš','Malár'],
 HUN:['Szombathelyi','Szilárd Bakay','Jány','Beregfy','Rakovszky','Ruszkay'], ROM:['Dumitrescu','Ionescu','Avramescu','Racoviță','Dragalina','Stavrescu','Steflea'],
 YUG:['Mihailović','Bogoljub Ilić','Kalafatović','Stanojlović','Marić','Trifunović','Jovanović'], BUL:['Daskalov','Boydev','Nedev','Ruzhyov','Mihov'],
 GRE:['Katsimitros','Bakopoulos','Kitrilakis','Pitsikas','Tsolakoglou','Kosmas'], TUR:['Orbay','Erkilet','Ağaoğlu','Salih Omurtak','Şükrü Kanatlı','Kâzım Karabekir','Fahrettin Altay']
};
const DEF_CAP=4;
const cap=t=>CAP[t]||DEF_CAP;
const cost=n=>200+Math.round(n*18); // sobe com o número de generais vivos
// próximo nome disponível (nomeados do país, depois reserva histórica, depois genérico) ou null se o limite foi atingido
function free(t,S,C){
  const alive=S.gens.filter(g=>g.owner===t); if(alive.length>=cap(t)) return null;
  const used=new Set([...alive.map(g=>g.name),...(S.deadGens||[])]);
  const list=[...((C[t]&&C[t].g)||[]),...(POOL[t]||[])];
  const n=list.find(x=>!used.has(x)); if(n) return n;
  for(let i=1;i<=99;i++){ const g='Gen. nº '+i; if(!used.has(g)) return g; }
  return null;
}
globalThis.GEN={CAP,POOL,cap,cost,free};
})();
