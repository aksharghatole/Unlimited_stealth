// Paired ventilation grates provide a reversible shortcut between existing
// reachable rooms. They never unlock an elevator or bypass its objectives.
export function useDuct(lab,player){
 if(!lab.duct||!player.crouching)return null;
 const {a,b}=lab.duct,ts=lab.tileSize;
 const near=p=>Math.hypot(player.x-(p.x+.5)*ts,player.y-(p.y+.5)*ts)<=16;
 const target=near(a)?b:near(b)?a:null;
 if(!target)return null;
 player.x=(target.x+.5)*ts;player.y=(target.y+.5)*ts;
 return {ok:true,message:'VENTILATION SHORTCUT — remain crouched.'};
}
