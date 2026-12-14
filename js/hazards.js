// Debris sounds once on entry, unless the player is crouching.
export function stepDebris(lab,player){
 const x=Math.floor(player.x/lab.tileSize),y=Math.floor(player.y/lab.tileSize);
 const tile=lab.debris?.find(p=>p.x===x&&p.y===y);
 const previous=lab.lastDebris;
 lab.lastDebris=tile||null;
 if(!tile||previous===tile||player.crouching||!player.moving)return null;
 return {x:(x+.5)*lab.tileSize,y:(y+.5)*lab.tileSize};
}
