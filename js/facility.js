// Seeded facility sectors: connected rooms, randomized doors and local patrols.
import { Lab, TileType } from './lab.js';
import { clearSight } from './security.js';
import { sectorSpec, objectiveHint } from './objectives.js';
export const FLOOR_COUNT = 5;
export function randomFromSeed(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
const pick = (rng, array) => array[Math.floor(rng()*array.length)];
const key = p => p.x + ',' + p.y;
export class Facility extends Lab {
  constructor(seed, floor) {
    super();
    if (!Number.isInteger(floor) || floor < 1 || floor > FLOOR_COUNT) throw new RangeError('Invalid floor');
    this.floor = floor;
    this.seed = seed >>> 0;
    const rng = randomFromSeed((this.seed ^ Math.imul(floor, 0x9e3779b9)) >>> 0);
    const cols = floor >= 4 ? 4 : 3, rows = 3;
    this.width = cols * 6 + 1; this.height = rows * 6 + 1;
    this.map = Array.from({length:this.height},()=>Array(this.width).fill(TileType.WALL));
    const rooms = [];
    for(let y=0;y<rows;y++) for(let x=0;x<cols;x++){
      const room = {id:rooms.length,x:x*6+1,y:y*6+1, col:x,row:y};
      room.center={x:room.x+2,y:room.y+2};
      rooms.push(room);
      for(let j=room.y;j<room.y+5;j++) for(let i=room.x;i<room.x+5;i++) this.map[j][i]=TileType.FLOOR;
    }
    const edges=[];
    for(const room of rooms){
      if(room.col+1<cols) edges.push([room.id,room.id+1]);
      if(room.row+1<rows) edges.push([room.id,room.id+cols]);
    }
    const graph=rooms.map(()=>[]);
    function connect(a,b,map){
      const p=rooms[a],q=rooms[b];
      graph[a].push(b); graph[b].push(a);
      // Door lies between adjoining rooms; choose one of three interior positions.
      if(p.row===q.row) map[p.y+1+Math.floor(rng()*3)][Math.min(p.x,q.x)+5]=TileType.FLOOR;
      else map[Math.min(p.y,q.y)+5][p.x+1+Math.floor(rng()*3)]=TileType.FLOOR;
    }
    const start=pick(rng,rooms).id;
    const visited=new Set([start]);
    while(visited.size<rooms.length){
      const [a,b]=pick(rng,edges.filter(([a,b])=>visited.has(a)!==visited.has(b)));
      connect(a,b,this.map); visited.add(a); visited.add(b);
    }
    const extra=edges.filter(([a,b])=>!graph[a].includes(b));
    for(let i=0;i<Math.min(2,extra.length);i++){
      const [a,b]=extra.splice(Math.floor(rng()*extra.length),1)[0]; connect(a,b,this.map);
    }
    const distance=Array(rooms.length).fill(-1),queue=[start];
    distance[start]=0;
    for(let i=0;i<queue.length;i++) for(const n of graph[queue[i]]) if(distance[n]<0){distance[n]=distance[queue[i]]+1;queue.push(n);}
    const ordered=rooms.filter(r=>r.id!==start).sort((a,b)=>distance[b.id]-distance[a.id]);
    const exitRoom=ordered[0], cardRoom=pick(rng,ordered.slice(1,Math.min(5,ordered.length)));
    this.spawn=rooms[start].center;
    this.exit={x:exitRoom.x+4,y:exitRoom.y+4};
    this.card=cardRoom.center;
    this.map[this.exit.y][this.exit.x]=TileType.DOOR_LOCKED;
    const candidates=rooms.filter(r=>r.id!==start);
    this.patrols=[];
    for(let i=0;i<Math.min(floor+1,candidates.length);i++){
      const r=candidates.splice(Math.floor(rng()*candidates.length),1)[0];
      const path=[{x:r.x,y:r.y},{x:r.x+4,y:r.y},{x:r.x+4,y:r.y+4},{x:r.x,y:r.y+4}];
      // Avoid the locked exit tile in the exit room.
      if(r.id===exitRoom.id) for(const p of path) if(p.x===this.exit.x) p.x--;
      const shift=Math.floor(rng()*path.length);
      this.patrols.push(path.slice(shift).concat(path.slice(0,shift)));
    }
    this.hideouts=[];
    for(const r of rooms){
      if(r.id===start) continue;
      const spot={x:r.x+1,y:r.y+3};
      this.map[spot.y][spot.x]=TileType.VENT;
      this.hideouts.push(spot);
    }
    this.cameras=[];
    const cameraRooms=rooms.filter(r=>r.id!==start && r.id!==cardRoom.id);
    for(let i=0;i<Math.min(floor-1,cameraRooms.length);i++){
      const r=cameraRooms.splice(Math.floor(rng()*cameraRooms.length),1)[0];
      this.cameras.push({x:r.x+2,y:r.y,heading:Math.PI/2,phase:rng()*6});
    }
    const archiveRoom=pick(rng,rooms.filter(r=>r.id!==start&&r.id!==cardRoom.id));
    const supplyRoom=pick(rng,rooms.filter(r=>r.id!==start&&r.id!==archiveRoom.id));
    this.items=[
      {type:'archive',id:String(floor).padStart(2,'0'),x:archiveRoom.x+3,y:archiveRoom.y+1,collected:false},
      {type:'cell',x:supplyRoom.x+1,y:supplyRoom.y+1,collected:false}
    ];
    this.spec=sectorSpec(floor);
    this.route=null;
    this.relays=[];
    const relayRooms=rooms.filter(r=>r.id!==start&&r.id!==cardRoom.id&&r.id!==exitRoom.id);
    for(let i=0;i<this.spec.relays;i++){
      const r=relayRooms.splice(Math.floor(rng()*relayRooms.length),1)[0];
      this.relays.push({x:r.x+3,y:r.y+3,active:false});
    }
    this.terminal=null;
    if(this.spec.terminal){
      const occupied=new Set([this.spawn,this.card,this.exit,...this.relays,...this.items,...this.hideouts,...this.cameras].map(key));
      const spots=rooms.filter(room=>room.id!==start&&room.id!==cardRoom.id&&room.id!==exitRoom.id)
        .map(room=>room.center)
        .filter(point=>!occupied.has(key(point))&&this.map[point.y][point.x]===TileType.FLOOR);
      if(!spots.length)throw new Error('No reachable security terminal position: '+this.seed+'/'+floor);
      this.terminal={...pick(rng,spots),active:false};
    }
    this.bypass=null;
    if(this.spec.bypass){
      // Choose an unconnected adjacent pair: opening a real wall tile creates a new shortcut.
      const candidates=edges.filter(([a,b])=>!graph[a].includes(b))
        .sort(([a,b],[c,d])=>Math.min(distance[a],distance[b])-Math.min(distance[c],distance[d]));
      const [a,b]=candidates[0];
      const p=rooms[a],q=rooms[b];
      const near=distance[a]<=distance[b]?p:q;
      const gate=p.row===q.row?{x:p.x+5,y:p.y+2}:{x:p.x+2,y:p.y+5};
      this.bypass={x:near.x+2,y:near.y+3,gate,active:false};
      this.map[gate.y][gate.x]=TileType.DOOR_LOCKED;
    }
    // Keep onboarding open. Later rooms contain solid equipment off all patrol
    // paths, doorways, interaction tiles and room centers.
    // Add this after objectives so existing seed/sector placements stay stable.
    this.cover=[];
    if(floor>=2){
      const reserved=new Set([this.spawn,this.card,this.exit,...this.relays,...this.items,
        ...this.hideouts,...this.cameras,...(this.terminal?[this.terminal]:[]),...(this.bypass?[this.bypass,this.bypass.gate]:[])].map(key));
      for(const r of rooms){
        if(r.id===start)continue;
        const spots=[{x:r.x+1,y:r.y+2},{x:r.x+2,y:r.y+1},{x:r.x+2,y:r.y+3}];
        // Exit-room patrols turn one column earlier to avoid the elevator.
        if(r.id!==exitRoom.id)spots.push({x:r.x+3,y:r.y+2});
        const spot=pick(rng,spots.filter(p=>!reserved.has(key(p))&&this.map[p.y][p.x]===TileType.FLOOR));
        if(!spot)continue;
        this.map[spot.y][spot.x]=TileType.COVER;
        this.cover.push(spot);
      }
    }
    // Optional security console, in a reachable unoccupied interior tile.
    this.console=null;
    if(floor>=2){
      const occupied=new Set([this.spawn,this.card,this.exit,...this.relays,...this.items,...this.hideouts,...this.cameras,...this.cover,...(this.terminal?[this.terminal]:[]),...(this.bypass?[this.bypass,this.bypass.gate]:[])].map(key));
      const spots=rooms.filter(r=>r.id!==start).map(r=>r.center).filter(p=>!occupied.has(key(p))&&this.map[p.y][p.x]===TileType.FLOOR);
      const spot=pick(rng,spots);
      if(spot)this.console={...spot,used:false};
    }
    // Optional sealed observation alcove on the outer boundary. It is
    // a dead end, never a required route or an opening into another room.
    this.secret=null;
    if(floor>=3){
      const options=rooms.filter(r=>r.id!==start&&r.id!==exitRoom.id&&r.row===0)
        .map(r=>({x:r.x+2,y:0,approach:{x:r.x+2,y:1}}))
        .filter(p=>!this.isWall(p.approach.x,p.approach.y)&&!this.cameras.some(c=>key(c)===key(p.approach)));
      const spot=pick(rng,options);
      if(spot){
        this.secret={...spot,opened:false,read:false};
        this.map[spot.y][spot.x]=TileType.DOOR_LOCKED;
      }
    }
    // Append a sealed annex south of the existing map, preserving coordinates.
    this.annex=null;
    if(floor>=3){
      const candidates=rooms.filter(r=>r.row===rows-1&&r.id!==start&&r.id!==exitRoom.id);
      const room=pick(rng,candidates);
      if(room){
        const y=this.height-1,x=room.x+2;
        const approach={x,y:y-1};
        const gate={x,y};
        const supply={x,y:y+2,type:'cell',collected:false};
        for(let i=0;i<5;i++)this.map.push(Array(this.width).fill(TileType.WALL));
        this.height=this.map.length;
        this.map[y][x]=TileType.DOOR_LOCKED;
        for(let j=y+1;j<=y+3;j++)for(let i=x-1;i<=x+1;i++)this.map[j][i]=TileType.FLOOR;
        this.annex={gate,approach,supply,opened:false};
      }
    }
    // Noise-sensitive debris is traversable and never occupies an objective.
    this.debris=[];
    if(floor>=3){
      const reserved=new Set([this.spawn,this.card,this.exit,...this.relays,...this.items,...this.hideouts,...this.cameras,...this.cover,...(this.terminal?[this.terminal]:[]),...(this.console?[this.console]:[]),...(this.secret?[this.secret.approach]:[]),...(this.annex?[this.annex.approach]:[]),...(this.bypass?[this.bypass,this.bypass.gate]:[])].map(key));
      const spots=rooms.filter(r=>r.id!==start).map(r=>r.center).filter(p=>!reserved.has(key(p))&&this.map[p.y][p.x]===TileType.FLOOR);
      for(let i=0;i<floor-2&&spots.length;i++){
        const p=pick(rng,spots);spots.splice(spots.indexOf(p),1);this.debris.push({...p});
      }
    }
    this.tripwires=[];
    if(floor>=4){
      const reserved=new Set([this.spawn,this.card,this.exit,...this.relays,...this.items,...this.hideouts,...this.cameras,...this.cover,...this.debris,...(this.terminal?[this.terminal]:[]),...(this.console?[this.console]:[]),...(this.secret?[this.secret.approach]:[]),...(this.annex?[this.annex.approach]:[]),...(this.bypass?[this.bypass,this.bypass.gate]:[])].map(key));
      const spots=rooms.filter(r=>r.id!==start).flatMap(r=>[{x:r.x+1,y:r.y+2},{x:r.x+3,y:r.y+2}]).filter(p=>!reserved.has(key(p))&&this.map[p.y][p.x]===TileType.FLOOR);
      for(let i=0;i<floor-3&&spots.length;i++){
        const p=pick(rng,spots);spots.splice(spots.indexOf(p),1);this.tripwires.push({...p});
      }
    }
    this.duct=null;
    if(floor>=3&&this.hideouts.length>=2){
      const a=pick(rng,this.hideouts);
      const candidates=this.hideouts.filter(p=>Math.abs(p.x-a.x)+Math.abs(p.y-a.y)>=6);
      if(candidates.length)this.duct={a:{...a},b:{...pick(rng,candidates)}};
    }
    if(!this.validateObjectives())throw new Error('Invalid objective layout: '+this.seed+'/'+floor);
  }
  get powered(){return this.relays.every(r=>r.active);}
  get hint(){return objectiveHint(this);}
  objectiveTargets(){
    return [
      ...this.relays.filter(r=>!r.active).map(r=>({...r,type:'relay',ref:r})),
      ...(!this.exitOpen&&this.terminal&&!this.terminal.active?[{...this.terminal,type:'terminal',ref:this.terminal}]:[]),
      ...(!this.exitOpen?[{...this.card,type:'card',ref:this.card}]:[]),
      ...(!this.exitOpen&&this.bypass&&!this.bypass.active?[{...this.bypass,type:'bypass',ref:this.bypass}]:[])
    ];
  }
  canUse(player,target,range=55){
    return this.distanceTo(player,target)<=range&&clearSight(this,player,{x:(target.x+.5)*this.tileSize,y:(target.y+.5)*this.tileSize});
  }
  // Only the elevator opens here; the maintenance gate is independently controlled.
  openExit(){
    this.exitOpen=true;
    this.map[this.exit.y][this.exit.x]=TileType.DOOR_OPEN;
  }
  collect(player){
    if(this.exitOpen||!this.powered||!this.canUse(player,this.card))return false;
    this.keycardTaken=true;this.route='card';this.openExit();return true;
  }
  interact(player){
    const target=this.objectiveTargets().filter(t=>this.canUse(player,t))
      .sort((a,b)=>this.distanceTo(player,a)-this.distanceTo(player,b))[0];
    if(!target)return null;
    if(target.type==='relay'){
      target.ref.active=true;
      return {ok:true,message:this.powered?'POWER RESTORED — authorize elevator access.':'POWER FEED RESTORED — locate the remaining relay.'};
    }
    if(!this.powered)return {ok:false,message:'NO POWER — restore all power relays first.'};
    if(target.type==='card'){
      this.collect(player);
      return {ok:true,message:'ACCESS GRANTED — elevator unlocked.'};
    }
    if(target.type==='terminal'){
      target.ref.active=true;
      this.route='terminal';
      this.openExit();
      return {ok:true,message:'SECURITY OVERRIDE ACCEPTED — elevator unlocked. No alarm raised.'};
    }
    target.ref.active=true;
    const g=target.ref.gate;
    this.map[g.y][g.x]=TileType.DOOR_OPEN;
    if(!this.exitOpen){this.route='bypass';this.openExit();}
    return {ok:true,noisy:true,message:'BYPASS OPEN — maintenance passage unlocked. Security alerted.'};
  }
  // A reachable floor tile is not enough: E also needs a nearby, unobstructed
  // interaction position. Validate the actual proximity and sight rule used in play.
  canReachInteraction(target, reachable) {
    for (const id of reachable) {
      const [x,y]=id.split(',').map(Number);
      if(this.isWall(x,y))continue;
      const player={x:(x+.5)*this.tileSize,y:(y+.5)*this.tileSize};
      if(this.canUse(player,target))return true;
    }
    return false;
  }
  // Validate the reachable interaction sequence against hypothetical door states.
  // This checks geometry and prerequisites, not enemy timing or stealth fairness.
  validateObjectives(){
    const closed=this.reachable();
    const has=(set,p)=>set.has(key(p));
    const required=[...this.relays,this.card,...(this.terminal?[this.terminal]:[]),...(this.bypass?[this.bypass]:[])];
    if(!this.relays.every(r=>has(closed,r))||!has(closed,this.card)||
      (this.terminal&&!has(closed,this.terminal))||!this.items.every(i=>has(closed,i)&&this.canReachInteraction(i,closed)))return false;
    if(!required.every(target=>this.canReachInteraction(target,closed)))return false;
    if(has(closed,this.exit))return false;
    const authorized=this.reachable(this.spawn,{exit:true});
    if(!has(authorized,this.exit))return false;
    if(this.bypass){
      if(!has(closed,this.bypass)||has(closed,this.bypass.gate))return false;
      const alternate=this.reachable(this.spawn,{exit:true,bypass:true});
      if(!has(alternate,this.exit)||!has(alternate,this.bypass.gate))return false;
      // The maintenance gate must connect two walkable sides and create a
      // strictly shorter route; otherwise it is only a noisy interaction.
      const gate=this.bypass.gate;
      const sides=[
        [{x:gate.x-1,y:gate.y},{x:gate.x+1,y:gate.y}],
        [{x:gate.x,y:gate.y-1},{x:gate.x,y:gate.y+1}]
      ].filter(([a,b])=>!this.isWall(a.x,a.y)&&!this.isWall(b.x,b.y));
      if(sides.length!==1)return false;
      const [a,b]=sides[0];
      const detour=this.routeDistance(a,b);
      const shortcut=this.routeDistance(a,b,{bypass:true});
      if(shortcut!==2||detour<=shortcut)return false;
    }
    return true;
  }
  distanceTo(player,tile) {
    return Math.hypot(player.x-(tile.x+.5)*this.tileSize,player.y-(tile.y+.5)*this.tileSize);
  }
  reachedExit(player) { return this.exitOpen && this.distanceTo(player,this.exit)<22; }
  // Shortest tile path with hypothetical doors opened for generator validation.
  routeDistance(from,to,doors={}) {
    const goal=key(to),distance=new Map([[key(from),0]]),queue=[from];
    for(let i=0;i<queue.length;i++){
      const p=queue[i],steps=distance.get(key(p));
      if(key(p)===goal)return steps;
      for(const next of [{x:p.x+1,y:p.y},{x:p.x-1,y:p.y},{x:p.x,y:p.y+1},{x:p.x,y:p.y-1}]){
        const id=key(next);
        const hypothetical=(doors.exit&&id===key(this.exit))||
          (doors.bypass&&this.bypass&&id===key(this.bypass.gate));
        if(!distance.has(id)&&(hypothetical||!this.isWall(next.x,next.y))){
          distance.set(id,steps+1);queue.push(next);
        }
      }
    }
    return Infinity;
  }
  // Reachability utility for generation regression tests.
  reachable(from=this.spawn,doors={}) {
    const seen=new Set([key(from)]),queue=[from];
    for(let i=0;i<queue.length;i++){
      const {x,y}=queue[i];
      for(const p of [{x:x+1,y},{x:x-1,y},{x,y:y+1},{x,y:y-1}]){
        const hypothetical=(doors.exit&&key(p)===key(this.exit))||(doors.bypass&&this.bypass&&key(p)===key(this.bypass.gate));
        if(!seen.has(key(p))&&(hypothetical||!this.isWall(p.x,p.y))){seen.add(key(p));queue.push(p);}
      }
    }
    return seen;
  }
}
