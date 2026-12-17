import {predictRisk} from './risk.mjs';
const map=['###########','#.........#','#.###.###.#','#####.###.#','#.........#','#####.###.#','#.###.###.#','#.........#','###########'];
const dirs=[[0,-1],[1,0],[0,1],[-1,0]], yard={x:1,y:4};
const sites=[{id:'market',name:'Market',x:2,y:1},{id:'clinic',name:'Clinic',x:2,y:7},{id:'bus',name:'Bus Depot',x:9,y:4}];
const assets=[
 {id:'sluice',name:'Main Sluice',x:3,y:4,max:13,start:4,reach:3,links:[[3,4],[4,4],[5,4],[6,4]]},
 {id:'market-drain',name:'Market Drain',x:5,y:2,max:11,start:3,reach:1,links:[[5,2],[5,1],[3,1],[2,1]]},
 {id:'clinic-drain',name:'Clinic Drain',x:5,y:6,max:12,start:3,reach:1,links:[[5,6],[5,7],[3,7],[2,7]]},
 {id:'depot-drain',name:'Depot Drain',x:8,y:4,max:10,start:3,reach:1,links:[[7,4],[8,4],[9,4]]}
];
const uid=(x,y)=>x+','+y,d1=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y),tile=(s,xy)=>s.tiles[xy[1]][xy[0]];
function bfs(s,start,ok,target){
 const todo=[start],seen=new Map([[uid(start.x,start.y),null]]);
 for(let i=0;i<todo.length;i++){
  const p=todo[i];
  if(target(p)){const path=[];let at=p;while(at){path.unshift({x:at.x,y:at.y});at=seen.get(uid(at.x,at.y));}return path;}
  for(const [dx,dy] of dirs){const x=p.x+dx,y=p.y+dy,k=uid(x,y),t=s.tiles[y]?.[x];if(t&&!seen.has(k)&&ok(t)){seen.set(k,p);todo.push(t);}}
 }
 return null;
}
function routes(s){
 const paths={};
 for(const p of s.locations){const path=bfs(s,yard,t=>t.kind!=='wall'&&t.water<3,q=>d1(q,p)===0);if(path)paths[p.id]=path;}
 return paths;
}
function sync(s){s.paths=routes(s);s.secured=Object.keys(s.paths);s.best=Math.max(s.best,s.secured.length);return s;}
function dry(s,d,n){for(const xy of d.links){const t=tile(s,xy);t.water=Math.max(0,t.water-n);}}
function seedOf(seed){let x=2166136261;for(const v of String(seed))x=Math.imul(x^v.charCodeAt(0),16777619);return x>>>0;}
export function makeGame(seed=1){
 const rnd=seedOf(seed),tiles=map.map((row,y)=>Array.from(row,(v,x)=>({x,y,kind:v==='#'?'wall':'road',water:0})));
 const s={seed,width:map[0].length,height:map.length,tiles,player:{...yard},yard:{...yard},locations:structuredClone(sites),drains:structuredClone(assets),turn:0,limit:60,charges:3,maxCharges:3,status:'playing',secured:[],paths:{},best:0,repairs:0,event:'Rain has cut access. Dispatch recommends checking the Main Sluice.'};
 tiles[yard.y][yard.x].kind='yard';for(const p of s.locations)tiles[p.y][p.x].kind='facility';
 s.drains.forEach((d,i)=>{d.hp=0;d.phase=(rnd>>>(i*5))%5;tiles[d.y][d.x].kind='drain';for(const xy of d.links)tile(s,xy).water=d.start;});
 return sync(s);
}
export function tick(s,n=1){
 if(!Number.isInteger(n)||n<1)return s;
 for(let i=0;i<n&&s.status==='playing';i++){
  s.turn++;
  for(const d of s.drains){
   if(d.hp>0)d.hp--;
   if(s.turn%2===0&&d.hp>0)dry(s,d,1);
   if(d.hp===0&&(s.turn+d.phase)%5===0){for(const xy of d.links){const t=tile(s,xy);t.water=Math.min(6,t.water+1);}}
  }
  sync(s);
  if(s.turn>=s.limit){s.status=s.secured.length===s.locations.length?'won':'lost';s.event='Shift ended: '+s.secured.length+'/3 dry routes open, '+s.repairs+' service actions. Replay to try another priority.';}
 }
 return s;
}
export function drive(s,dx,dy){
 if(s.status!=='playing'||!dirs.some(([x,y])=>x===dx&&y===dy))return s;
 const x=s.player.x+dx,y=s.player.y+dy,t=s.tiles[y]?.[x];
 if(!t||t.kind==='wall'){s.event='Truck stopped: building ahead.';return s;}
 if(t.water>=5){s.event='Truck stopped by deep water. You can service an adjacent drain.';return s;}
 s.player={x,y};return s;
}
export function service(s){
 if(s.status!=='playing')return s;
 if(d1(s.player,yard)===0){s.charges=s.maxCharges;s.event='Service kits refilled at the yard.';return s;}
 const d=s.drains.filter(x=>d1(s.player,x)<=1).sort((a,b)=>d1(s.player,a)-d1(s.player,b))[0];
 if(!d){s.event='Move onto or beside a drain to service it.';return s;}
 if(s.charges===0){s.event='Out of service kits. Refill at the yard.';return s;}
 if(d.hp>3&&d.links.every(x=>tile(s,x).water===0)){s.event=d.name+' is already clear.';return s;}
 const before=s.secured.length;
 s.charges--;s.repairs++;d.hp=d.max;dry(s,d,4);sync(s);
 s.event=d.name+' serviced. '+(s.secured.length>before?(s.secured.length-before)+' dry route(s) restored.':s.secured.length+'/3 dry routes open.');
 return s;
}
export function recommend(s){
 if(s.status!=='playing')return null;
 const can=t=>t.kind!=='wall'&&t.water<5;
 if(!s.charges)return {id:'yard',name:'Crew Yard',reason:'Refill service kits.',path:bfs(s,s.player,can,q=>d1(q,yard)===0)||[]};
 const options=s.drains.flatMap(d=>{
  const path=bfs(s,s.player,can,p=>d1(p,d)<=1);
  if(!path)return [];
  const peak=Math.max(...d.links.map(x=>tile(s,x).water));
  if(d.hp>3&&!peak)return [];
  const sim={...s,tiles:s.tiles.map(row=>row.map(t=>({...t})))};
  dry(sim,d,4);const gain=Object.keys(routes(sim)).filter(id=>!s.secured.includes(id));
  const risk=predictRisk({water:peak/6,trend:d.hp===0?.8:.18,upstream:d.reach>1||s.drains[0].hp===0,rain:.68+.2*Math.sin(s.turn/10),health:d.hp/d.max});
  const score=gain.length*32+(d.hp===0?10:0)+peak*2+(peak>=3?d.reach*8:0)-(path.length-1)*2+3*risk;
  const reason=gain.length?'Would restore access to '+gain.map(id=>s.locations.find(p=>p.id===id).name).join(' and ')+'.':d.reach>1&&peak>=3?'Opens the shared junction before you clear each branch.':'Helps keep this branch from closing again.';
  return [{id:d.id,name:d.name,path,reason,score,risk}];
 });
 options.sort((a,b)=>b.score-a.score||a.path.length-b.path.length||a.id.localeCompare(b.id));
 if(!options.length)return {id:'hold',name:'Monitor routes',reason:'No reachable drain needs immediate service.',path:[]};
 const {score,...tip}=options[0];return tip;
}
export const snapshot=s=>structuredClone(s);
