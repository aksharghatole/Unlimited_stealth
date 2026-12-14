// Low security beams are crossed safely by crouching. A triggered beam
// re-arms only after leaving its tile, preventing repeated frame alerts.
export function stepTripwire(lab,player){
 const x=Math.floor(player.x/lab.tileSize),y=Math.floor(player.y/lab.tileSize);
 const wire=lab.tripwires?.find(p=>p.x===x&&p.y===y)||null;
 if(lab.activeWire!==wire){lab.activeWire=wire;lab.wireTriggered=false;}
 if(!wire||wire.disabledFor>0||lab.wireTriggered||player.crouching)return null;
 lab.wireTriggered=true;
 return {x:(x+.5)*lab.tileSize,y:(y+.5)*lab.tileSize};
}

export function tickTripwires(lab,dt){
 for(const w of lab.tripwires||[])if(w.disabledFor>0)w.disabledFor=Math.max(0,w.disabledFor-dt);
}
