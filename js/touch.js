// Independent pointer tracking prevents one finger releasing another held action.
export class TouchInput {
  constructor(){this.pointers=new Map();}
  press(pointer,key){this.pointers.set(pointer,key);}
  release(pointer){this.pointers.delete(pointer);}
  clear(){this.pointers.clear();}
  snapshot(keyboard={}){
    const result={...keyboard};
    for(const key of this.pointers.values())result[key]=true;
    return result;
  }
}
export function bindHeldButton(button,input,onPress=()=>{}){
  const release=e=>{
    input.release(e.pointerId);
    button.classList.toggle('held',[...input.pointers.values()].includes(button.dataset.key));
  };
  button.addEventListener('pointerdown',e=>{
    if(e.button!==0)return;
    e.preventDefault();
    onPress();
    input.press(e.pointerId,button.dataset.key);
    button.classList.add('held');
    button.setPointerCapture(e.pointerId);
  });
  for(const event of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(event,release);
}
