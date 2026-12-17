import {test} from 'node:test';
import assert from 'node:assert/strict';
import {makeGame,tick,drive,service,recommend,snapshot} from './engine.mjs';
const go=(s,dx,dy,n=1)=>{for(let i=0;i<n;i++)drive(s,dx,dy);};
const toward=(s,path)=>{for(const p of path.slice(1))drive(s,p.x-s.player.x,p.y-s.player.y);};
test('replays deterministically and prioritizes the shared sluice',()=>{
 const a=makeGame('monsoon'),b=makeGame('monsoon');
 assert.deepEqual(snapshot(a),snapshot(b));assert.deepEqual(a.secured,[]);
 assert.equal(recommend(a).id,'sluice');tick(a,17);tick(b,17);assert.deepEqual(a,b);
});
test('rejects diagonal, wall and deep water; repairs and refills',()=>{
 const s=makeGame(2),start={...s.player};drive(s,1,1);drive(s,-1,0);assert.deepEqual(s.player,start);
 go(s,1,0); const x=s.player.x;s.tiles[4][3].water=5;drive(s,1,0);assert.equal(s.player.x,x);
 service(s);assert.equal(s.charges,2);assert.equal(s.drains[0].hp,13);assert.equal(s.tiles[4][3].water,1);
 go(s,-1,0);service(s);assert.equal(s.charges,s.maxCharges);
});
test('serviced routes have connected dry tiles and can flood again',()=>{
 const s=makeGame(4);go(s,1,0);service(s);go(s,1,0,3);go(s,0,-1);service(s);
 assert.deepEqual(s.secured,['market']);const path=s.paths.market;
 assert.deepEqual(path.at(-1),{x:2,y:1});
 for(let i=1;i<path.length;i++)assert.equal(Math.abs(path[i].x-path[i-1].x)+Math.abs(path[i].y-path[i-1].y),1);
 assert.ok(path.every(p=>s.tiles[p.y][p.x].kind!=='wall'&&s.tiles[p.y][p.x].water<3));tick(s,40);assert.ok(!s.secured.includes('market'));
});
test('finite round allows all locations to remain open with maintenance',()=>{
 const lost=makeGame(4);tick(lost,200);assert.equal(lost.turn,60);assert.equal(lost.status,'lost');
 for(let seed=1;seed<=5;seed++){
  const s=makeGame(seed);
  for(let t=0;t<60;t++){
   for(let actions=0;actions<5;actions++){
    const a=recommend(s);if(!a?.path.length)break;toward(s,a.path);service(s);
   }
   tick(s);
  }
  assert.equal(s.status,'won');assert.equal(s.secured.length,3);
  const done=snapshot(s);drive(s,1,0);service(s);tick(s);assert.deepEqual(snapshot(s),done);
 }
});
