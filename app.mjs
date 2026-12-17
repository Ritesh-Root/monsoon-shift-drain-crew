import {makeGame,tick,drive,service,recommend} from './engine.mjs';
const $=id=>document.getElementById(id);
let seed=1,state=makeGame(seed),timer=null,running=false,lastRadio='';
const grid=$('map');grid.style.setProperty('--cols',state.width);
const cells=state.tiles.flatMap(row=>row.map(t=>{const x=document.createElement('span');grid.append(x);return x;}));
const labels={yard:'Crew Yard',facility:'Facility',drain:'Drain',wall:'Building',road:'Street'};
function el(tag,text,cls){const n=document.createElement(tag);n.textContent=text;if(cls)n.className=cls;return n;}
function draw(){
 const tip=running?recommend(state):null, path=new Set((tip?.path??[]).map(p=>p.x+','+p.y));
 $('seedBadge').textContent='SYNTHETIC MAP // SEED '+seed;
 $('phase').textContent=state.status==='playing'?(running?'SHIFT ACTIVE':'READY'):state.status==='won'?'ACCESS RESTORED':'SHIFT COMPLETE';
 $('start').textContent=running?'Pause shift':state.turn?'Resume shift':'Start shift';
 if(state.status!=='playing')$('start').textContent='Replay shift';
 state.tiles.flat().forEach((t,i)=>{
  const closed=t.water>=3,here=t.x===state.player.x&&t.y===state.player.y;
  const mark=here?'▣':t.kind==='yard'?'Y':t.kind==='drain'?'◇':t.kind==='facility'?(state.locations.find(p=>p.x===t.x&&p.y===t.y)?.name[0]??'F'):closed?'~':'';
  const n=cells[i];n.className='cell '+t.kind+(closed?' pool':t.water>0?' shallow':'')+(path.has(t.x+','+t.y)?' route':'')+(here?' truck':'');
  n.textContent=mark;n.title=here?'Crew truck':(labels[t.kind]??'')+(closed?' · road access cut':'');
 });
 const sec=(state.limit-state.turn)*2;
 $('stats').replaceChildren(...[[Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0'),'Time left'],[state.charges+'/'+state.maxCharges,'Service kits'],[state.secured.length+'/3','Routes open']].map(([v,l])=>{const d=el('div','','metric');d.append(el('b',v),el('small',l));return d;}));
 $('access').replaceChildren(...state.locations.map(s=>{const l=el('li','');const ok=state.secured.includes(s.id);l.append(el('span',s.name),el('b',ok?'Connected':'Cut off',ok?'online':'offline'));return l;}));
 $('recommendTitle').textContent=tip?tip.name:'Dispatch standby';
 $('recommendBody').textContent=tip?tip.reason+(typeof tip.risk==='number'?' Synthetic closure-risk score: '+Math.round(100*tip.risk)+'/100.':''):'Start the shift to see the dispatch recommendation and route.';
 if(lastRadio!==state.event){$('radio').textContent='DISPATCH // '+state.event;lastRadio=state.event;}
 $('service').disabled=!running;$('wait').disabled=!running;
 document.querySelectorAll('[data-move]').forEach(n=>n.disabled=!running);
}
function stop(){if(timer!==null)clearInterval(timer);timer=null;running=false;}
function advance(){if(!running)return;tick(state);if(state.status!=='playing')stop();draw();}
function start(){if(running)stop();else{if(state.status!=='playing')state=makeGame(seed);running=true;timer=setInterval(advance,2000);}draw();}
$('start').onclick=start;
$('reset').onclick=()=>{stop();state=makeGame(++seed);draw();};
$('wait').onclick=advance;
$('service').onclick=()=>{if(running){service(state);draw();}};
function move(dx,dy){if(!running)return;drive(state,dx,dy);draw();}
document.querySelectorAll('[data-move]').forEach(b=>b.onclick=()=>move(...b.dataset.move.split(',').map(Number)));
const keys={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0],w:[0,-1],a:[-1,0],s:[0,1],d:[1,0]};
addEventListener('keydown',e=>{
 if(!running||e.ctrlKey||e.metaKey||e.altKey||e.target.closest?.('input,textarea,select,[contenteditable]'))return;
 const k=keys[e.key]??keys[e.key.toLowerCase()];
 if(k){e.preventDefault();move(...k);}
 else if(e.code==='Space'&&!e.target.closest?.('button,a')){e.preventDefault();if(!e.repeat){service(state);draw();}}
});
draw();
