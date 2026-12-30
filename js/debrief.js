// Summarize only information the player has already encountered.
export function debriefDetails({floor, route, evidence, success, cause}) {
  const escaped = success === true;
  const sectorNumber = Number.isInteger(floor) && floor > 0 ? floor : 0;
  const recordCount = Number.isFinite(evidence) ? Math.max(0, Math.min(5, Math.floor(evidence))) : 0;
  const source = cause === 'guard' ? 'guard' : cause === 'camera' ? 'camera' : cause === 'scientist' ? 'scientist' : 'security';
  return {
    outcome: escaped ? 'Escaped' : 'Detected by '+source,
    sector: sectorNumber ? 'Sector '+sectorNumber : 'Prologue',
    route: route === 'card' ? 'Access card' : route === 'bypass' ? 'Maintenance bypass' : 'Not completed',
    evidence: recordCount+'/5 records',
    detection: escaped ? null : source
  };
}

export function debrief(run) {
  const details = debriefDetails(run);
  const lines = [
    details.outcome+' · '+details.sector,
    'ROUTE TAKEN · '+details.route,
    'EVIDENCE · '+details.evidence
  ];
  if (details.detection) lines.push('DETECTION · '+details.detection);
  return lines.join('\n');
}

/**
 * Attribute a capture to a camera when its alert is still driving an active
 * security search, even if the guard reaches the player on a later frame.
 */
export function detectionCause({cameraAlert, guardCaptured}) {
  if (!guardCaptured) return null;
  return cameraAlert ? 'camera' : 'guard';
}

/**
 * Keep a camera-originated alert attributable while security is pursuing or
 * searching. Once both have settled, a later unrelated capture is a guard event.
 */
export function detectionAlertExpired({chasing, searching, detectionTime}) {
  return !chasing && !searching && (!Number.isFinite(detectionTime) || detectionTime <= 0.25);
}
