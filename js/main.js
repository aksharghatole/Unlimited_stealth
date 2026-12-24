// main.js — Game loop and state

import { debrief, detectionCause, detectionAlertExpired } from './debrief.js';
import { IntroDirector, IntroState } from './intro.js';
import { Lab, SPAWN_TILE, FREE_TILE, DESK_TILE, EXIT_TILE, SCIENTIST_PATH } from './lab.js';
import { Player } from './player.js';
import { Scientist } from './scientist.js';
import { AudioEngine } from './audio.js';
import { render } from './render.js';
import { Facility, FLOOR_COUNT } from './facility.js';
import { Guard, SecurityCamera, isHidden, lureNearest, guardRole } from './security.js';
import { stepTripwire, tickTripwires } from './tripwire.js';
import { stepDebris } from './hazards.js';
import { decoyTarget } from './decoy.js';
import { Inventory, nearbyItem, MAX_CHARGES } from './inventory.js';
import { useDuct } from './duct.js';
import { useAnnex, annexEncounter } from './annex.js';
import { useSecret } from './secrets.js';
import { useConsole } from './console.js';
import { TouchInput, bindHeldButton } from './touch.js';

// --- Setup ---
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const subtitleEl = document.getElementById('subtitle-text');
const subtitleBox = document.getElementById('subtitle-box');
const objectiveEl = document.getElementById('objective-text');
const objectiveBox = document.getElementById('objective-box');
const floorEl = document.getElementById('hud-floor');
const visEl = document.getElementById('hud-vis');
const shadowEl = document.getElementById('hud-shadow');
const vignetteEl = document.getElementById('vignette');
const blurEl = document.getElementById('blur-overlay');

const director = new IntroDirector();
const audio = new AudioEngine();
let lab = new Lab();
const runSeed = Math.floor(Math.random() * 4294967296);
let floor = 0;
const inventory=new Inventory();
const cellsEl=document.getElementById('hud-cells');
const archiveEl=document.getElementById('hud-archive');
const soundToggle=document.getElementById('sound-toggle');
const journal=document.getElementById('journal');
const journalEntries=document.getElementById('journal-entries');
const journalClose=document.getElementById('journal-close');
const journalOpenButton=document.getElementById('journal-open');
let journalOpen=false;
let journalReturnFocus=null;
let guards = [];
let cameras = [];
let cameraAlertPending = false;
let lureCooldown = 0;
let lurePulse = null;
const statusEl = document.getElementById('hud-status');
const lureEl = document.getElementById('hud-lure');
const alertEl = document.getElementById('hud-alert');
const player = new Player(
  SPAWN_TILE.x * lab.tileSize + lab.tileSize / 2,
  SPAWN_TILE.y * lab.tileSize + lab.tileSize / 2
);
let scientist = null;
let hideTime = 0;
let detectionTime = 0;
let ended = false;
let time=0, impact=null, wasChasing=false;
const motionPreference=window.matchMedia('(prefers-reduced-motion: reduce)');
function accent(kind){impact={kind,age:0};}
const startButton = document.getElementById('start-game');
const restartButton = document.getElementById('restart-game');
restartButton.addEventListener('click', () => location.reload());
soundToggle.addEventListener('click', () => {
  const muted = audio.toggleMute();
  soundToggle.textContent = muted ? 'SOUND OFF' : 'SOUND ON';
  soundToggle.setAttribute('aria-pressed', String(muted));
});

const keys = {};
const touchControls=document.getElementById('touch-controls');
const touchInput=new TouchInput();
const struggleButton=document.getElementById('struggle-button');
const touchActions=document.getElementById('touch-actions');
const touchLure=document.getElementById('touch-lure');
const touchDecoy=document.getElementById('touch-decoy');
const touchJam=document.getElementById('touch-jam');
const heldButtons=touchControls.querySelectorAll('[data-key]');
heldButtons.forEach(button=>bindHeldButton(button,touchInput,()=>audio.init()));
function clearInput(){
  for(const key of Object.keys(keys))keys[key]=false;
  touchInput.clear();
  heldButtons.forEach(button=>button.classList.remove('held'));
}
function updateTouchControls(){
  const step=director.currentStep()?.id;
  const active=!ended&&!journalOpen&&player.canMove;
  touchControls.hidden=!active;
  touchActions.hidden=!floor;
  struggleButton.hidden=ended||journalOpen||step!==IntroState.RESTRAINTS;
  if(!active)clearInput();
}
struggleButton.addEventListener('click',()=>{
  if(ended||journalOpen)return;
  audio.init();
  director.registerStruggle(60);
  if(director.currentStep()?.id===IntroState.RESTRAINTS){
    struggleButton.textContent='Break free '+Math.min(100,Math.round(director.mouseWiggle/3))+'%';
  }
});
touchControls.querySelectorAll('[data-action]').forEach(button=>button.addEventListener('click',()=>{
  audio.init();performAction(button.dataset.action);
}));
let effects = {
  blur: 12,
  brightness: 0.9,
  heartbeat: 0.5,
  vignette: 0.7,
  canMove: false
};

function showJournal(open){
  if(open&&!journalOpen){
    const active=document.activeElement;
    journalReturnFocus=active&&active!==document.body?active:journalOpenButton;
  }
  journalOpen=open;journal.hidden=!open;
  clearInput();
  updateTouchControls();
  if(open){
    journalEntries.replaceChildren();
    if(!inventory.records.size&&!inventory.notes.size)journalEntries.textContent='No recovered records. Find blue archive terminals and press E.';
    for(const record of [...inventory.records.values(),...inventory.notes.values()].sort((a,b)=>a.id.localeCompare(b.id))){
      const article=document.createElement('article');
      const heading=document.createElement('h3');heading.textContent=record.id+' / '+record.title;
      const body=document.createElement('p');body.textContent=record.body;
      article.append(heading,body);journalEntries.append(article);
    }
    audio.setHeartbeat(0);journalClose.focus();
  }else {
    journalClose.blur();
    if(journalReturnFocus?.isConnected)journalReturnFocus.focus();
    journalReturnFocus=null;
    audio.setHeartbeat(ended?0:.45);
  }
}
journalClose.addEventListener('click',()=>showJournal(false));
journalOpenButton.addEventListener('click',()=>{if(floor)showJournal(true);});
journal.addEventListener('keydown', e => {
  if (!journalOpen || e.key !== 'Tab') return;
  const focusable = [...journal.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')]
    .filter(element => !element.hidden && element.getAttribute('aria-hidden') !== 'true');
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (!first) {
    e.preventDefault();
  } else if (e.shiftKey && (document.activeElement === first || !journal.contains(document.activeElement))) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && (document.activeElement === last || !journal.contains(document.activeElement))) {
    e.preventDefault();
    first.focus();
  }
});

// --- Input ---
document.addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  keys[k] = true;

  // First interaction unlocks audio context
  if (!audio.enabled) audio.init();

  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  if(e.repeat)return;
  performAction(k);
});
function performAction(k){
  if(floor && (k==='j'||(k==='escape'&&journalOpen))){showJournal(!journalOpen);return;}
  if(journalOpen||ended)return;
  if(k===' '&&director.currentStep()?.id===IntroState.RESTRAINTS){
    director.registerStruggle(60);return;
  }
  if(floor && k==='f'){
    const count=inventory.jam(player,cameras,lab);
    subtitleEl.textContent=count?'SIGNAL JAMMED — nearby security offline for 8 seconds.':inventory.charges?'No active security device in range.':'No jammer cells remaining.';
    if(count){accent('access');audio.playBeep(620,.12,.15);}
    return;
  }

  if (floor && (k === 'q'||k === 'g') && lureCooldown<=0) {
    const point=k==='g'?decoyTarget(player,lab):{x:player.x,y:player.y};
    if(!point){subtitleEl.textContent='DECOY BLOCKED — face an open passage.';return;}
    if(k==='g')subtitleEl.textContent='DECOY THROWN — move while security investigates.';
    lureNearest(guards,point,lab);
    lureCooldown=12;
    lurePulse={...point,time:1.2};
    audio.playBeep(350,.12,.12);
    return;
  }
  if (floor && k === 'e') {
    const result=useDuct(lab,player)||lab.interact(player)||useConsole(lab,player,cameras)||useSecret(lab,player)||useAnnex(lab,player)||annexEncounter(lab,player);
    if(result){
      if(result.note)inventory.rememberNote(result.note);
      subtitleEl.textContent=result.message;
      objectiveEl.textContent=lab.hint;
      if(result.ok){audio.playBeep(1400,.08,.2);accent('access');}
      if(result.noisy){
        const point={x:player.x,y:player.y};
        lureNearest(guards,point,lab,Infinity);
        lurePulse={...point,time:1.2};
        accent('danger');
      }
    }else{
      const item=nearbyItem(lab.items,player,lab,52,inventory);
      if(item?.type==='cell')subtitleEl.textContent=inventory.collectCell(item)?'Jammer cell recovered.':'Cell capacity reached.';
      if(item?.type==='archive'&&inventory.read(item)){
        subtitleEl.textContent='ARCHIVE RECOVERED — J to read.';
        accent('access');audio.playBeep(980,.08,.12);
      }
    }
    return;
  }

  // Take keycard
  if (k === 'e' && director.currentStep()?.id === IntroState.KEYCARD) {
    const dx = player.x - (DESK_TILE.x * lab.tileSize + lab.tileSize / 2);
    const dy = player.y - (DESK_TILE.y * lab.tileSize + lab.tileSize / 2);
    if (Math.hypot(dx, dy) < 60) {
      lab.takeKeycard();
      lab.openExit();
      audio.playBeep(1400, 0.08, 0.2);
      director.registerAction('take_keycard');
    }
  }

  // Escape key — close
  if (k === 'escape') { /* pause menu later */ }
}

document.addEventListener('keyup', e => {
  keys[e.key.toLowerCase()] = false;
});

window.addEventListener('blur',clearInput);
document.addEventListener('visibilitychange',()=>{if(document.hidden)clearInput();});
let lastMouse = null;
document.addEventListener('mousemove', e => {
  if (director.currentStep()?.id === IntroState.RESTRAINTS) {
    if (lastMouse) {
      director.registerMouseMove(e.clientX, e.clientY);
    }
    lastMouse = { x: e.clientX, y: e.clientY };
  } else {
    lastMouse = null;
  }
});

// --- Intro step reactions ---
director.on('onStep', ({ started, step, completed }) => {
  if (started) {
    // Update subtitle
    subtitleEl.textContent = step.subtitle || '';
    subtitleBox.style.opacity = step.subtitle ? 1 : 0;

    // Update objective
    if (step.objective) {
      objectiveEl.textContent = step.objective;
      objectiveBox.style.opacity = 1;
    } else {
      objectiveBox.style.opacity = 0;
    }

    // Apply effects
    effects = { ...effects, ...step.effects };
    applyEffects();

    // Player movement permission
    player.canMove = !!step.effects.canMove;
    if (step.id === IntroState.FREE) {
      player.x = (FREE_TILE.x + 0.5) * lab.tileSize;
      player.y = (FREE_TILE.y + 0.5) * lab.tileSize;
    }

    updateTouchControls();

    // Spawn scientist at the right beat
    if (step.effects.spawnScientist && !scientist) {
      scientist = new Scientist(SCIENTIST_PATH);
    }

    // Alarm
    if (step.effects.alarm) {
      audio.playAlarm();
      accent('danger');
    }

    // Shake
    if (step.effects.shake) {
      canvas.classList.add('shake');
      setTimeout(() => canvas.classList.remove('shake'), 400);
    }

    // Danger pulse
    if (step.effects.dangerPulse) {
      document.body.classList.add('danger');
    }

    // Update floor HUD
    if (step.id === IntroState.ESCAPE) {
      floorEl.textContent = '—';
    }
  }

  if (completed === IntroState.SCIENTIST) scientist = null;
});

function endGame(success, cause) {
  ended = true;
  accent(success?'access':'danger');
  player.canMove = false;
  player.moving = false;
  player.crouching = false;
  audio.setHeartbeat(0);
  document.body.classList.remove('danger');
  subtitleEl.textContent = success ? inventory.ending() : 'SUBJECT DETECTED — the facility is on lockdown.';
  subtitleBox.style.opacity = 1;
  objectiveEl.textContent = debrief({floor, route:lab.route, evidence:inventory.records.size, success, cause});
  objectiveBox.style.opacity = 1;
  updateTouchControls();
  restartButton.hidden = false;
  restartButton.focus();
}

function enterFloor(number) {
  floor = number;
  document.getElementById('journal-open').hidden=false;
  accent('access'); wasChasing=false;
  cameraAlertPending=false;
  lab = new Facility(runSeed, floor);
  player.x = (lab.spawn.x + .5) * lab.tileSize;
  player.y = (lab.spawn.y + .5) * lab.tileSize;
  player.canMove = true;
  player.moving = false;
  player.vis = 0;
  player.shadow = 100;
  scientist = null;
  guards = lab.patrols.map((path,index) => new Guard(path,floor,guardRole(floor,index)));
  cameras = lab.cameras.map(spec => new SecurityCamera(spec,lab));
  lureCooldown=0; lurePulse=null;
  detectionTime = 0;
  document.body.classList.remove('danger');
  effects = { blur: 0, brightness: 0.1, heartbeat: 0.5, vignette: 0.25, canMove: true };
  applyEffects();
  floorEl.textContent = floor + '/' + FLOOR_COUNT;
  objectiveEl.textContent = lab.hint;
  objectiveBox.style.opacity = 1;
  subtitleEl.textContent = 'SECTOR ' + String(floor).padStart(2,'0') + ' / '+lab.spec.name.toUpperCase()+' — '+lab.spec.brief;
  subtitleBox.style.opacity = 1;
  clearInput();updateTouchControls();
}
director.on('onComplete', () => enterFloor(1));

function applyEffects() {
  blurEl.style.backdropFilter = `blur(${effects.blur}px)`;
  blurEl.style.background = `rgba(0, 0, 0, ${effects.brightness * 0.3})`;
  vignetteEl.style.opacity = String(effects.vignette);
  audio.setHeartbeat(effects.heartbeat);
}

// --- Game loop ---
let last = performance.now();

function loop(now) {
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  if(journalOpen){requestAnimationFrame(loop);return;}
  time+=dt; if(impact)impact.age+=dt;

  // Update intro director
  if (!ended) director.update(dt);

  // Update player
  player.update(dt, touchInput.snapshot(keys), lab);

  if (scientist && !ended) {
    scientist.update(dt);
    const seen = scientist.canSee(player, lab);
    detectionTime = seen ? Math.min(1.25, detectionTime + dt) : Math.max(0, detectionTime - dt * 2);
    hideTime = player.crouching && !player.moving && !seen ? hideTime + dt : 0;
    if (detectionTime >= 1.25) {
      audio.playAlarm();
      endGame(false, 'scientist');
    } else if (hideTime >= 1.5) {
      director.registerAction('hide');
    }
  }

  // Check exit reached
  if (director.currentStep()?.id === IntroState.ESCAPE && lab.exitOpen) {
    const dx = player.x - (EXIT_TILE.x * lab.tileSize + lab.tileSize / 2);
    const dy = player.y - (EXIT_TILE.y * lab.tileSize + lab.tileSize / 2);
    if (Math.hypot(dx, dy) < 30) {
      director.registerAction('reached_exit');
    }
  }

  if (floor && !ended) {
    tickTripwires(lab,dt);
    const wireAlert=stepTripwire(lab,player);
    if(wireAlert){
      lureNearest(guards,wireAlert,lab,Infinity);
      lurePulse={...wireAlert,time:1.2};
      subtitleEl.textContent='TRIPWIRE ALERT — security investigating. Crouch under beams.';
      audio.playBeep(850,.12,.15);
      accent('danger');
    }
    const debrisNoise=stepDebris(lab,player);
    if(debrisNoise){
      lureNearest(guards,debrisNoise,lab,240);
      lurePulse={...debrisNoise,time:1.2};
      subtitleEl.textContent='DEBRIS CRUNCH — crouch to cross quietly.';
      audio.playBeep(220,.08,.12);
    }
    lureCooldown=Math.max(0,lureCooldown-dt);
    if(lurePulse && (lurePulse.time-=dt)<=0) lurePulse=null;
    let cameraAlert=false;
    for(const camera of cameras) if(camera.tick(dt,player,lab)) {
      cameraAlert=true;
      cameraAlertPending=true;
      lureNearest(guards,player,lab,Infinity);
      audio.playBeep(850,.1,.12);
    }
    let captured=false;
    for(const guard of guards) if(guard.tick(dt,player,lab)) captured=true;
    const chasing=guards.some(g=>g.state==='CHASE');
    if(chasing&&!wasChasing)accent('danger');
    wasChasing=chasing;
    const searching=guards.some(g=>g.state==='SEARCH');
    detectionTime=1.25*Math.max(0,...guards.map(g=>g.state==='CHASE'?1:g.suspicion),...cameras.map(c=>c.suspicion));
    statusEl.textContent=chasing?'PURSUIT':isHidden(player,lab)?'CONCEALED':searching?'SEARCH':detectionTime>.25?'SUSPICIOUS':'CLEAR';
    lureEl.textContent=lureCooldown>0?Math.ceil(lureCooldown)+'s':'READY';
    document.body.classList.toggle('danger', chasing || detectionTime > .65);
    audio.setHeartbeat(0.45 + detectionTime * 0.4);
    if (captured) {
      audio.playAlarm();
      endGame(false, detectionCause({cameraAlert:cameraAlertPending,guardCaptured:captured}));
    } else if (lab.reachedExit(player)) {
      if (floor === FLOOR_COUNT) endGame(true);
      else enterFloor(floor + 1);
    }
    if (!captured && detectionAlertExpired({chasing,searching,detectionTime})) cameraAlertPending=false;
  }

  alertEl.textContent = Math.round(detectionTime / 1.25 * 100) + '%';
  if (!ended && (director.currentStep() || floor)) {
    const target = floor && isHidden(player,lab) ? 0 : player.crouching ? 15 : player.moving ? 70 : 35;
    player.vis += (target - player.vis) * Math.min(1, dt * 3);
    player.shadow = 100 - player.vis;
  }

  // HUD
  visEl.textContent = Math.round(player.vis) + '%';
  shadowEl.textContent = Math.round(player.shadow) + '%';
  cellsEl.textContent=floor?inventory.charges+'/'+MAX_CHARGES:'—';
  archiveEl.textContent=floor?inventory.records.size+'/5':'—';
  touchDecoy.disabled=lureCooldown>0;
  touchDecoy.textContent=lureCooldown>0?'Decoy '+Math.ceil(lureCooldown)+'s':'Decoy';
  touchLure.disabled=lureCooldown>0;
  touchLure.textContent=lureCooldown>0?'Lure '+Math.ceil(lureCooldown)+'s':'Lure';
  touchJam.disabled=inventory.charges<=0;
  touchJam.textContent='Jam '+inventory.charges;

  // Render
  render(ctx, {
    lab,
    player,
    scientist,
    guards,
    cameras,
    lurePulse,
    concealed: floor && isHidden(player,lab),
    canvas,
    dt,time,impact,reducedMotion:motionPreference.matches,
    effects,
    introStep: director.currentStep()?.id
  });

  requestAnimationFrame(loop);
}

// --- Boot ---
subtitleEl.textContent = 'UMBRA: Protocol Zero';
subtitleBox.style.opacity = 1;

startButton.addEventListener('click', () => {
  audio.init();
  startButton.hidden = true;
  document.getElementById('title-panel').hidden=true;
  startButton.blur();
  director.start();
}, { once: true });

requestAnimationFrame(loop);
