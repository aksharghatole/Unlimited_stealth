import {TileType} from './lab.js';
export function useAnnex(lab,player){
 const a=lab.annex;
 if(!a||a.opened||!lab.canUse(player,a.approach,24))return null;
 a.opened=true;
 lab.map[a.gate.y][a.gate.x]=TileType.DOOR_OPEN;
 lab.items.push(a.supply);
 return {ok:true,message:'SUPPLY ANNEX OPEN — spare jammer cell inside.'};
}

const ENCOUNTERS={
 3:{title:'Abandoned shelter',body:'A blanket, two empty cups, and a scratched message: stay below the cameras. Someone waited here for a rescue that never came.'},
 4:{title:'Maintenance recording',body:'Mara: I have diverted the power. If you hear this, the service routes are still open. Do not trust the announcements.'},
 5:{title:'Unsent message',body:'To whoever reaches the surface: tell them we were here. The names are in the archive. Please remember us.'}
};
export function annexEncounter(lab,player){
 const a=lab.annex,entry=ENCOUNTERS[lab.floor];
 if(!a?.opened||a.encounterRead||!entry)return null;
 const target={x:a.supply.x,y:a.supply.y+1};
 if(!lab.canUse(player,target,22))return null;
 a.encounterRead=true;
 return {ok:true,message:entry.body,note:{id:'A'+lab.floor,...entry}};
}
