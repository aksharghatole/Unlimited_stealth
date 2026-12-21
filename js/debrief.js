// Summarize only information the player has already encountered.
export function debrief({floor, route, evidence, success, cause}) {
  const sectorNumber = Number.isInteger(floor) && floor > 0 ? floor : 0;
  const recordCount = Number.isFinite(evidence) ? Math.max(0, Math.min(5, Math.floor(evidence))) : 0;
  const sector = sectorNumber ? 'Sector '+sectorNumber : 'Prologue';
  const access = route === 'card' ? 'Access card' : route === 'bypass' ? 'Maintenance bypass' : 'Not completed';
  const source = cause === 'guard' ? 'guard' : cause === 'camera' ? 'camera' : cause === 'scientist' ? 'scientist' : 'security';
  const outcome = success ? 'Escaped' : 'Detected by '+source;
  return outcome+' · '+sector+' · '+access+' · '+recordCount+'/5 records';
}
