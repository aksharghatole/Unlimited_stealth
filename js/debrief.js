// Summarize only information the player has already encountered.
export function debrief({floor, route, evidence, success, cause}) {
  const sector = floor ? 'Sector '+floor : 'Prologue';
  const access = route === 'card' ? 'Access card' : route === 'bypass' ? 'Maintenance bypass' : 'Not completed';
  const outcome = success ? 'Escaped' : 'Detected by '+(cause === 'guard' ? 'guard' : cause === 'scientist' ? 'scientist' : 'security');
  return outcome+' · '+sector+' · '+access+' · '+evidence+'/5 records';
}
