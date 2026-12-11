// A thrown decoy stops before solid geometry; it cannot cross glass or locked doors.
export function decoyTarget(player,lab,range=160){
 const dx=Math.cos(player.heading),dy=Math.sin(player.heading);
 let target=null;
 for(let d=5;d<=range;d+=5){
  const x=player.x+dx*d,y=player.y+dy*d;
  if(lab.isWall(Math.floor(x/lab.tileSize),Math.floor(y/lab.tileSize)))break;
  if(d>=40)target={x,y};
 }
 return target;
}
