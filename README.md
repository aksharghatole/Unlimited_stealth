# UMBRA: Protocol Zero

A top-down atmospheric stealth-horror game. Escape a mysterious laboratory as a test subject. Escape the scripted prologue, then infiltrate five seeded procedural sectors with increasing patrol counts. Each run generates a new layout.

## Run locally

No dependencies or build step. From the repository root, run `python -m http.server 8000` and open http://localhost:8000 in a desktop browser.

## Presentation

Six industrial palettes, procedural character sprites, smoothly following camera, wall-clipped security beams, and restrained event accents. Reduced-motion system preferences disable camera easing, animated dust and CSS animations. Visuals are generated with Canvas; no external art assets are required.

## Controls

- Begin protocol: click the start button.
- Break restraints: move the mouse, press Space repeatedly, or tap Break free five times.
- Move: WASD or arrow keys; hold Shift to sprint.
- Hide: hold C (or Ctrl). Crouch on teal vent grates to conceal yourself from distant patrols.
- Distraction: Q emits a noise at your current position, drawing the nearest available guard within range. Move away immediately; 12-second recharge.
- Interact: E near the keycard desk or amber access card. Reach the unlocked exit or green elevator.
- Restart using the button after escaping or being detected.

Screen readers hear objective updates and changes to the security state (clear, suspicious, pursuit or concealed). Keyboard and mouse work on desktop. Touchscreens have a directional pad, hold-to-hide and sprint, Use, Lure, Jam and Log buttons. Multiple fingers can hold movement and abilities together. The restraint sequence has a tap alternative; no keyboard or mouse is required. Landscape is recommended. Patrols build suspicion, then chase, search the last known location, and return to their routes. Being caught ends the run. Sweeping cameras appear from sector two and summon guards when their alert fills. Break line of sight and use vents to evade pursuit.

## Equipment and evidence

Press E near green cells or blue archive terminals. Carry up to three jammer cells; F consumes one only if an active camera is within 190 pixels and unobstructed. Affected cameras go offline for eight seconds. J opens a paused archive with recovered records. Collect at least four of five optional records for the Transmission ending; escaping without enough evidence produces the Fugitive ending. Equipment and records carry between sectors, not between runs.

## Sector objectives

1. Admissions — access card.
2. Power distribution — restore one relay, then find a card.
3. Containment — choose the quiet card route or a noisy maintenance bypass.
4. Research grid — restore two relays, then find a card.
5. Surface control — restore power, then choose card or bypass.

Use E (or the touchscreen Use button) near marked terminals. Maintenance controls open a real shortcut through a previously sealed wall, unlock elevator access without a card, and send the nearest available guard to investigate. The bypass is free; optional jammer cells and archives never gate progression. A quiet card unlock leaves the maintenance gate sealed unless you later activate the bypass. The generator validates prerequisite and door-state reachability; automated geometry tests do not establish stealth fairness or real-device playability.

## Environmental cover

From sector two, seeded rooms contain solid industrial equipment cabinets. Move behind them to break a guard or camera's line of sight; they are obstacles, not crouch-to-hide vents. Security can still walk around them, and tracker hearing follows the remaining walkable routes. Cabinets stay off patrol routes, doorways, room centers and objective/pickup tiles. The first sector stays open for onboarding. Geometry tests check reachability and sightline occlusion; manual balance testing is still needed.

## Security roles

- Patrol: balanced security guard, present from sector one.
- Scout (blue marker): from sector two; wider, longer vision, but slower movement and suspicion buildup.
- Tracker (violet marker): from sector three; shorter vision, faster pursuit and longer search memory. Actual sprint movement can draw a tracker to investigate within a short walkable route. Walking or crouching avoids this sprint-specific noise; walls and sealed gates restrict hearing routes.

The same seed and sector retain the same role placement. All roles use existing collision, concealment, lure and pursuit rules. Vision beams use each role's real range and angle. The roster preserves the existing guard counts; difficulty and physical-device performance still require playtesting.

## Tests

Run `node --test` using Node.js 20 or later. No npm dependencies are required.

## Security override

Sectors 2–5 contain an optional violet security console. Use E nearby to disable all sector cameras for 18 seconds without consuming a jammer cell. The override works once per sector and attracts a guard. If all cameras are already offline, the console retains its charge. Objectives take interaction priority.

## Hidden observation panels

Sectors 3–5 may contain a concealed observation recess on the outer wall. Approach the loose panel and use E twice to uncover and read an optional environmental log. These recesses do not alter collision, unlock exits, or count toward the archive ending. Their placement is seeded; some layouts have no eligible recess.

## Supply annexes

Later sectors may have a sealed, walkable 3×3 supply annex off the south boundary. Approach the service hatch and use E to open it. An extra jammer cell becomes available inside; it respects the normal inventory cap. The annex is optional and never gates escape.

Hidden observation logs are retained in the run journal (J / Log), alongside archive evidence. They do not increase the five-record ending counter and remain readable after leaving their sector.

Each open supply annex contains a distinct inspectable environmental encounter. Stand at the far end and use E to recover a story fragment in the journal. Encounters are optional, one-time, and do not count toward the archive ending.

Press G (or Decoy on touch) to throw a noise decoy up to 160 pixels in your facing direction. Solid obstacles stop the throw; a blocked throw does not consume the cooldown. Decoys and local lures share the 12-second cooldown.

Sectors 3–5 contain scattered noisy debris. Walking or sprinting onto a marked patch produces a local guard distraction; crouching across it is silent. Patches remain traversable and do not block objectives.

Sectors 4–5 include low laser tripwires. Crouch through marked tiles to avoid triggering a facility-wide guard investigation. Standing up on a beam also triggers it; leaving the tile re-arms it. Tripwires do not block movement or consume equipment.

Sectors 3–5 feature paired ventilation shortcuts between existing hideouts. Crouch on a marked grate and press E (Use on touch) to travel to its partner. The route is reversible and does not unlock the elevator or change objective requirements.

Jammer cells also disable visible nearby laser tripwires for eight seconds. Security override consoles disable all sector lasers for 18 seconds. Offline lasers display a countdown and rearm automatically.
