import {TileType} from './lab.js';
export function useAnnex(lab,player){
 const a=lab.annex;
 if(!a||a.opened||!lab.canUse(player,a.approach,24))return null;
 a.opened=true;
 lab.map[a.gate.y][a.gate.x]=TileType.DOOR_OPEN;
 lab.items.push(a.supply);
 return {ok:true,message:'SUPPLY ANNEX OPEN — spare jammer cell inside.'};
}
