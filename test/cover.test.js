import test from 'node:test';
import assert from 'node:assert/strict';
import { Facility } from '../js/facility.js';
import { Lab, TileType } from '../js/lab.js';
import { Player } from '../js/player.js';
import { clearSight, findRoute, sees, SecurityCamera } from '../js/security.js';
import { castRay } from '../js/visuals.js';
import { render } from '../js/render.js';

const center=p=>({x:(p.x+.5)*40,y:(p.y+.5)*40});
const key=p=>p.x+','+p.y;

test('cover is deterministic, avoids objectives and patrols, and leaves routes open in 500 sectors',()=>{
 for(let seed=0;seed<100;seed++)for(let floor=1;floor<=5;floor++){
  const f=new Facility(seed,floor),fresh=new Facility(seed,floor);
  const reachable=f.reachable();
  assert.deepEqual(f.cover,fresh.cover);
  assert.equal(f.cover.length,floor===1?0:floor>=4?11:8);
  const protectedTiles=[f.spawn,f.card,f.exit,...f.relays,...f.items,...f.hideouts,...f.cameras,
    ...(f.bypass?[f.bypass,f.bypass.gate]:[])];
  const reserved=new Set(protectedTiles.map(key));
  for(const c of f.cover){
   assert.equal(f.map[c.y][c.x],TileType.COVER);
   assert.ok(!reserved.has(key(c)));
   assert.ok(!reachable.has(key(c)));
   assert.ok(f.isOpaque(c.x,c.y));
   const p=new Player(center(c).x,center(c).y);
   assert.ok(p._collides(p.x,p.y,f));
   for(const path of f.patrols)for(let i=0;i<path.length;i++){
    const a=path[i],b=path[(i+1)%path.length];
    assert.ok(!(c.x>=Math.min(a.x,b.x)&&c.x<=Math.max(a.x,b.x)&&
                c.y>=Math.min(a.y,b.y)&&c.y<=Math.max(a.y,b.y)));
   }
   const a={x:c.x-1,y:c.y},b={x:c.x+1,y:c.y};
   assert.equal(clearSight(f,center(a),center(b)),false);
   assert.equal(castRay(f,center(a).x,center(a).y,0,80).distance,20);
   const route=findRoute(f,a,b);
   assert.ok(route.length>3);
   assert.ok(route.every(p=>key(p)!==key(c)));
  }
  assert.ok(f.validateObjectives());
  for(const p of protectedTiles.filter(p=>p!==f.exit&&p!==f.bypass?.gate))assert.ok(reachable.has(key(p)));
 }
});

test('cabinet blocks actual guard and camera sight until player steps out',()=>{
 const lab=new Lab();
 lab.width=7;lab.height=5;
 lab.map=Array.from({length:5},(_,y)=>Array.from({length:7},(_,x)=>
   x===0||x===6||y===0||y===4?TileType.WALL:TileType.FLOOR));
 lab.map[2][3]=TileType.COVER;
 const observer={...center({x:2,y:2}),heading:0};
 const player=center({x:4,y:2});
 assert.equal(sees(observer,player,lab),false);
 const camera=new SecurityCamera({x:2,y:2,heading:0,phase:0},lab);
 camera.suspicion=.99;
 assert.equal(camera.tick(.05,player,lab),false);
 assert.ok(camera.suspicion<.99);
 const exposed={x:player.x-40,y:player.y-55};
 assert.equal(sees({...observer,heading:-.94},exposed,lab),true);
 lab.map[2][3]=TileType.FLOOR;
 assert.equal(sees(observer,player,lab),true);
});

test('renderer draws cabinet art close to player',()=>{
 const lab=new Facility(42,2),c=lab.cover[0],p=new Player(center(c).x-40,center(c).y);
 const colors=[];
 const noop=()=>{};
 const ctx=new Proxy({createRadialGradient(){return {addColorStop:noop};}},{
  get(target,k){return k in target?target[k]:noop;},
  set(target,k,v){if(k==='fillStyle')colors.push(v);target[k]=v;return true;}
 });
 render(ctx,{lab,player:p,canvas:{width:640,height:480},reducedMotion:true});
 assert.ok(colors.includes('#56636a'));
 assert.ok(colors.includes('#d5a65d'));
});
