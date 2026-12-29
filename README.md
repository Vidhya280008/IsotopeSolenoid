# IsotopeSolenoid

## Game Description
Players operate half-life solenoid rings across cyclotron containment rings, working to pulse magnetic plungers inside each unit and actuate pin-locks in rapid rhythmic sequences while alternating rooms between high-friction and zero-friction states before decaying particle trails block the route.

## Phase 01: Analysis, Bugs & Missing Features

### 1. Ambiguities, Typos & Design Issues
- **Typos corrected:** `halh-life` → `half-life`, `magnectic` → `magnetic`, `rythmic` → `rhythmic`, `lternating` → `alternating`, `betweeen` → `between`, `blockthe` → `block the`.
- **Decaying trails blocking routes:** Clarify whether decay leaves solid residue/slag that blocks paths, or whether particle trails accumulate faster than they decay.
- **Player perspective & role:** Define whether the player controls a single avatar moving between solenoid rings or operates a top-down network of rings.
- **Friction scope:** Clarify whether toggling between high-friction and zero-friction affects the player/plungers, particle trails, or both.
- **Half-life mechanic:** Define whether solenoid rings lose half their magnetic strength over time or whether the pulse timing window shrinks.

### 2. Missing Features for a Playable Build
- **Win & loss conditions:** Level completion criteria and failure states.
- **Controls & input mapping:** Keys/actions for pulsing plungers, switching rings/rooms, and toggling friction states.
- **Rhythm & timing feedback:** Visual and audio beat cues, pulse windows, hit/miss indicators.
- **Scoring & progression:** Combos/streaks, level escalation, new pin-lock patterns.
- **Particle trail hazard rules:** Spawn, accumulation/decay, and clearing mechanics.
- **HUD / UI & game states:** Start screen, active HUD, pause, game over / victory, restart.
- **Audio & juice:** Pulse, pin-lock, friction swap, and decay warning sound effects.
- **Tech stack:** Target platform and framework (e.g., HTML5 Canvas + JS/TS).
