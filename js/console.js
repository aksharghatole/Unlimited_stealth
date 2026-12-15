// One-use sector security override; trades temporary security relief for noise.
export const OVERRIDE_DURATION=18;
export function useConsole(lab,player,cameras){
 const terminal=lab.console;
 if(!terminal||!lab.canUse(player,terminal,45))return null;
 if(!cameras.length&&!(lab.tripwires||[]).length)return {ok:false,message:'No security devices connected. Override retained.'};
 if(terminal.used){
  const remaining=Math.max(0,...cameras.map(c=>c.disabledFor||0),...(lab.tripwires||[]).map(w=>w.disabledFor||0));
  return {ok:false,message:remaining>0?`OVERRIDE SPENT — security relief active (${Math.ceil(remaining)}s).`:'OVERRIDE SPENT — security restored.'};
 }
 if(!cameras.some(c=>!c.disabledFor)&&!(lab.tripwires||[]).some(w=>!w.disabledFor))return {ok:false,message:'Security devices already offline. Override retained.'};
 terminal.used=true;
 for(const camera of cameras)camera.disable(Math.max(OVERRIDE_DURATION,camera.disabledFor||0));
 for(const w of lab.tripwires||[])w.disabledFor=Math.max(OVERRIDE_DURATION,w.disabledFor||0);
 return {ok:true,noisy:true,message:'SECURITY OVERRIDE — security devices offline for 18 seconds. Guards alerted.'};
}
