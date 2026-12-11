// Optional environmental records, independent of the five ending archives.
export const SECRET_NOTES={
 3:'OBSERVATION LOG — The empty bed was still warm. Someone escaped before you.',
 4:'RESEARCH LOG — Mara rerouted the observation feeds. The missing minutes were deliberate.',
 5:'FINAL LOG — The surface signal is real. Someone outside is listening.'
};
export function useSecret(lab,player){
 const s=lab.secret;
 if(!s)return null;
 if(!s.opened){
   if(!lab.canUse(player,s.approach,24))return null;
   s.opened=true;
   // The alcove is a sealed recess, not an exit from the map.
   return {ok:true,message:'HIDDEN PANEL OPEN — step closer to inspect the observation log.'};
 }
 if(s.read||lab.distanceTo(player,s.approach)>24)return null;
 s.read=true;
 const message=SECRET_NOTES[lab.floor];
 return {ok:true,message,note:{id:'S'+lab.floor,title:'Hidden observation / Sector '+lab.floor,body:message}};
}
