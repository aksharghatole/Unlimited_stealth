// Data-driven sector progression; all required interactions are free.
export const SECTORS = Object.freeze([
 {name:'Admissions',relays:0,bypass:false,brief:'Recover an access card from the abandoned admissions wing.'},
 {name:'Power distribution',relays:1,bypass:false,terminal:true,brief:'Restore the power feed, then authorize the elevator at a security terminal or recover the access card.'},
 {name:'Containment',relays:0,bypass:true,brief:'Use the access card or force the maintenance gate. The bypass makes noise.'},
 {name:'Research grid',relays:2,bypass:false,brief:'Two independent power feeds protect the research elevator.'},
 {name:'Surface control',relays:1,bypass:true,brief:'Restore power, then choose an access card or a noisy maintenance bypass.'}
].map(Object.freeze));
export function sectorSpec(floor){return SECTORS[floor-1];}
export function objectiveHint(lab){
 if(lab.exitOpen)return 'Reach the green elevator';
 const left=lab.relays.filter(r=>!r.active).length;
 if(left)return 'Restore power: '+(lab.relays.length-left)+'/'+lab.relays.length+' relays [E / USE]';
 if(lab.terminal)return 'Security terminal (quiet) OR access card (quiet) [E / USE]';
 return lab.bypass?'Access card (quiet) OR maintenance bypass (noisy) [E / USE]':'Find the amber keycard [E / USE]';
}
