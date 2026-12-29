import { CONFIG } from "./config.js";
import { Renderer } from "./renderer.js";
import { AudioEngine } from "./audio.js";

function calculateDecayRatio(age, halfLife) {
  if (halfLife <= 0) return 0;
  return Math.pow(0.5, age / halfLife);
}

function createInitialRings() {
  return CONFIG.containmentRings.map((ring, idx) => ({
    index: idx,
    radiusFactor: ring.radiusFactor,
    nodes: ring.nodes,
    angle: 0,
    angularVelocity: 0.25 * (idx % 2 === 0 ? 1 : -1),
    plungerOffset: 0,
    plungerVelocity: 0,
    lockedNodes: Array.from({ length: ring.nodes }, () => false),
  }));
}

export class Game {
  constructor(canvas, hudElements, uiElements = {}) {
    this.renderer = new Renderer(canvas);
    this.audio = new AudioEngine();
    this.hud = hudElements;
    this.ui = uiElements;

    this.keys = new Set();
    this.state = {
      running: false,
      screen: "menu", // "menu" | "playing" | "settings"
      elapsed: 0,
      frictionState: CONFIG.frictionStates.HIGH,
      sfxEnabled: true,
      reducedMotion: false,
      showGrid: true,
      previousScreen: "menu",
      score: 0,
      bestScore: Number(localStorage.getItem("isotopeSolenoid.bestScore") || 0),
      combo: 1,
      energy: 100,
      isotopes: 0,
      level: 1,
      locksCompleted: 0,
      locksTotal: 6,
      selectedRing: 0,
      containment: 100,
      rings: createInitialRings(),
      pulses: [],
      particles: [],
      obstacles: [],
      particleSpawnTimer: 0,
      fps: 0,
    };

    this.lastTime = 0;
    this.fpsFrames = 0;
    this.fpsTimer = 0;
    this.rafId = null;

    this.handleResize = () => this.renderer.resize();
    this.handleKeyDown = (event) => {
      if (event.key === "Escape") {
        if (this.state.screen === "settings") {
          this.showScreen(this.state.previousScreen || "menu");
        } else if (this.state.screen === "playing") {
          this.showScreen("paused");
        } else if (this.state.screen === "paused") {
          this.showScreen("playing");
        }
        return;
      }

      if (event.key.toLowerCase() === "p" && (this.state.screen === "playing" || this.state.screen === "paused")) {
        event.preventDefault();
        this.showScreen(this.state.screen === "playing" ? "paused" : "playing");
        return;
      }

      if (this.state.screen !== "playing") return;

      const key = event.key.toLowerCase();
      this.keys.add(key);

      if (key === "f" || event.code === "Space") {
        event.preventDefault();
        this.toggleFriction();
      } else if (key === "arrowup" || key === "w") {
        event.preventDefault();
        this.selectRing(this.state.selectedRing - 1);
      } else if (key === "arrowdown" || key === "s") {
        event.preventDefault();
        this.selectRing(this.state.selectedRing + 1);
      } else if (key === "e" || key === "enter") {
        event.preventDefault();
        this.pulseActiveRing();
      } else if (key === "q") {
        event.preventDefault();
        this.overchargeContainment();
      } else if (key === "1" || key === "2" || key === "3") {
        this.selectRing(Number(key) - 1);
      } else if (key === "r") {
        this.resetRun();
      }
    };

    this.handleKeyUp = (event) => {
      this.keys.delete(event.key.toLowerCase());
    };

    this.handlePointerDown = (event) => {
      if (this.state.screen !== "playing") return;
      const rect = this.renderer.canvas.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      const cx = rect.width / 2;
      const cy = rect.height / 2;
      const baseRadius = Math.min(rect.width, rect.height);
      const dist = Math.hypot(x - cx, y - cy) / Math.max(1, baseRadius);

      let nearestIdx = this.state.selectedRing;
      let minDelta = Infinity;
      this.state.rings.forEach((ring, idx) => {
        const delta = Math.abs(dist - ring.radiusFactor);
        if (delta < minDelta) {
          minDelta = delta;
          nearestIdx = idx;
        }
      });

      this.selectRing(nearestIdx);
      this.pulseActiveRing();
    };
  }

  start() {
    if (this.state.running) return;
    this.state.running = true;
    window.addEventListener("resize", this.handleResize);
    window.addEventListener("keydown", this.handleKeyDown);
    window.addEventListener("keyup", this.handleKeyUp);
    this.renderer.canvas.addEventListener("pointerdown", this.handlePointerDown);

    this.bindUi();
    this.showScreen("menu");
    this.updateHud();
    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame((now) => this.loop(now));
  }

  bindUi() {
    if (this.ui.btnPlay) {
      this.ui.btnPlay.addEventListener("click", () => {
        this.resetRun();
        this.showScreen("playing");
      });
    }
    if (this.ui.btnSettings) {
      this.ui.btnSettings.addEventListener("click", () => {
        this.state.previousScreen = "menu";
        this.showScreen("settings");
      });
    }
    if (this.ui.btnSettingsClose) {
      this.ui.btnSettingsClose.addEventListener("click", () => {
        this.showScreen(this.state.previousScreen || "menu");
      });
    }
    if (this.ui.btnResume) {
      this.ui.btnResume.addEventListener("click", () => this.showScreen("playing"));
    }
    if (this.ui.btnPauseSettings) {
      this.ui.btnPauseSettings.addEventListener("click", () => {
        this.state.previousScreen = "paused";
        this.showScreen("settings");
      });
    }
    if (this.ui.btnPauseMenu) {
      this.ui.btnPauseMenu.addEventListener("click", () => this.showScreen("menu"));
    }
    if (this.ui.btnRestart) {
      this.ui.btnRestart.addEventListener("click", () => {
        this.resetRun();
        this.showScreen("playing");
      });
    }
    if (this.ui.btnEndMenu) {
      this.ui.btnEndMenu.addEventListener("click", () => this.showScreen("menu"));
    }
    if (this.ui.settingFriction) {
      this.ui.settingFriction.value = this.state.frictionState;
      this.ui.settingFriction.addEventListener("change", (e) => {
        this.state.frictionState = e.target.value;
        this.updateHud();
      });
    }
    if (this.ui.settingSfx) {
      this.ui.settingSfx.checked = this.state.sfxEnabled;
      this.ui.settingSfx.addEventListener("change", (e) => {
        this.state.sfxEnabled = e.target.checked;
        this.audio.setEnabled(this.state.sfxEnabled);
      });
    }
    if (this.ui.settingMotion) {
      this.ui.settingMotion.checked = this.state.reducedMotion;
      this.ui.settingMotion.addEventListener("change", (e) => {
        this.state.reducedMotion = e.target.checked;
      });
    }
    if (this.ui.settingGrid) {
      this.ui.settingGrid.checked = this.state.showGrid;
      this.ui.settingGrid.addEventListener("change", (e) => {
        this.state.showGrid = e.target.checked;
      });
    }
  }

  resetRun() {
    this.state.elapsed = 0;
    this.state.score = 0;
    this.state.combo = 1;
    this.state.energy = 100;
    this.state.isotopes = 0;
    this.state.level = 1;
    this.state.locksCompleted = 0;
    this.state.locksTotal = 6;
    this.state.selectedRing = 0;
    this.state.containment = 100;
    this.state.rings = createInitialRings();
    this.state.pulses = [];
    this.state.particles = [];
    this.state.obstacles = this.createObstacles();
    this.state.particleSpawnTimer = 0;
    this.updateHud();
  }

  createObstacles() {
    return CONFIG.containmentRings.map((ring, idx) => ({
      ringIndex: idx,
      radiusFactor: ring.radiusFactor,
      angle: (idx * Math.PI * 2) / 3 + Math.PI / 4,
      angularSpeed: (0.4 + idx * 0.14) * (idx % 2 === 0 ? -1 : 1),
      arcWidth: 0.28,
    }));
  }

  selectRing(nextIndex) {
    const count = this.state.rings.length;
    this.state.selectedRing = ((nextIndex % count) + count) % count;
  }

  getCurrentLevelConfig() {
    const idx = Math.min(CONFIG.levels.length - 1, Math.max(0, this.state.level - 1));
    return CONFIG.levels[idx];
  }

  addScore(points) {
    this.state.score += Math.max(0, Math.round(points));
    if (this.state.score > this.state.bestScore) {
      this.state.bestScore = this.state.score;
      try {
        localStorage.setItem("isotopeSolenoid.bestScore", String(this.state.bestScore));
      } catch {
        // Ignore storage errors in restricted environments
      }
    }
  }

  pulseActiveRing() {
    const ring = this.state.rings[this.state.selectedRing];
    const levelCfg = this.getCurrentLevelConfig();
    const pulseCost = Math.round(CONFIG.energy.pulseCost * levelCfg.pulseCostMult);
    if (!ring || this.state.energy < pulseCost) return;

    this.state.energy = Math.max(0, this.state.energy - pulseCost);
    this.audio.playPulse(this.state.frictionState === CONFIG.frictionStates.HIGH);
    // Drive the magnetic plunger outward/inward
    ring.plungerVelocity = 11.5;

    // Subtle magnetic induction kick to adjacent rings
    const prevRing = this.state.rings[ring.index - 1];
    const nextRing = this.state.rings[ring.index + 1];
    if (prevRing) prevRing.angularVelocity += 0.35;
    if (nextRing) nextRing.angularVelocity -= 0.35;

    this.state.pulses.push({
      ringIndex: ring.index,
      radiusFactor: ring.radiusFactor,
      life: 0,
      maxLife: 0.55,
      color: this.state.frictionState === CONFIG.frictionStates.HIGH
        ? CONFIG.colors.nodeHigh
        : CONFIG.colors.nodeZero,
    });

    // Actuate the next unlocked pin-lock node on the active ring
    const isHigh = this.state.frictionState === CONFIG.frictionStates.HIGH;
    const physics = isHigh ? CONFIG.frictionPhysics.HIGH : CONFIG.frictionPhysics.ZERO;
    const nextNode = ring.lockedNodes.findIndex((locked) => !locked);
    if (nextNode !== -1) {
      ring.lockedNodes[nextNode] = true;
      this.state.locksCompleted += 1;
      this.state.combo = Math.min(8, this.state.combo + 1);
      this.addScore(100 * this.state.combo * physics.scoreMult);

      // Advance level when lock target is reached
      if (this.state.locksCompleted >= this.state.locksTotal) {
        this.addScore(500 * this.state.level);
        if (this.state.level >= CONFIG.levels.length) {
          this.audio.playLevelUp();
          this.finishRun(true);
          return;
        }
        this.state.level += 1;
        this.state.locksCompleted = 0;
        const nextLevelCfg = this.getCurrentLevelConfig();
        this.state.locksTotal = nextLevelCfg.locks;
        this.state.energy = Math.min(CONFIG.energy.max, this.state.energy + CONFIG.energy.levelBonus);
        this.state.isotopes += 2;
        this.state.rings.forEach((r) => {
          r.lockedNodes.fill(false);
        });
        this.audio.playLevelUp();
      }
    } else {
      // Bonus pulse recharge if ring is already fully actuated
      this.state.score += 25;
      this.state.energy = Math.min(100, this.state.energy + 4);
    }

    // Check collision with magnetic obstacle arc on the pulsed ring
    const obstacle = this.state.obstacles.find((o) => o.ringIndex === ring.index);
    if (obstacle) {
      const diff = Math.abs(Math.atan2(Math.sin(ring.angle - obstacle.angle), Math.cos(ring.angle - obstacle.angle)));
      if (diff < obstacle.arcWidth) {
        this.state.containment = Math.max(0, this.state.containment - 10);
        this.state.combo = 1;
        this.audio.playObstacleHit();
      }
    }

    // Clear nearby radioactive particles in the pulsed ring band
    const beforeCount = this.state.particles.length;
    this.state.particles = this.state.particles.filter(
      (pt) => Math.abs(pt.radiusFactor - ring.radiusFactor) > 0.06
    );
    const cleared = beforeCount - this.state.particles.length;
    if (cleared > 0) {
      this.state.score += cleared * 20;
      this.state.energy = Math.min(100, this.state.energy + cleared * 2);
      this.state.containment = Math.min(100, this.state.containment + cleared * 3);
      this.state.isotopes += cleared;
    }

    this.updateHud();
  }

  overchargeContainment() {
    if (this.state.isotopes < 3) return;
    this.state.isotopes -= 3;
    this.audio.playOvercharge();
    this.state.energy = Math.min(100, this.state.energy + 30);
    this.state.containment = Math.min(100, this.state.containment + 25);
    this.state.pulses.push({
      ringIndex: this.state.selectedRing,
      radiusFactor: this.state.rings[this.state.selectedRing]?.radiusFactor ?? 0.28,
      life: 0,
      maxLife: 0.75,
      color: "#7c3aed",
    });
    this.updateHud();
  }

  finishRun(victory) {
    if (this.ui.endTitle) {
      this.ui.endTitle.textContent = victory ? "CONTAINMENT STABILIZED" : "CONTAINMENT BREACHED";
    }
    if (this.ui.endSubtitle) {
      const s = String(this.state.score).padStart(6, "0");
      const b = String(this.state.bestScore).padStart(6, "0");
      this.ui.endSubtitle.textContent = victory
        ? `Victory! Final Score: ${s} · Best: ${b}`
        : `Final Score: ${s} · Best: ${b}`;
    }
    this.showScreen(victory ? "victory" : "gameover");
  }

  showScreen(screen) {
    this.state.screen = screen;
    if (this.ui.mainMenu) {
      this.ui.mainMenu.classList.toggle("hidden", screen !== "menu");
    }
    if (this.ui.settingsPanel) {
      this.ui.settingsPanel.classList.toggle("hidden", screen !== "settings");
    }
    if (this.ui.pauseMenu) {
      this.ui.pauseMenu.classList.toggle("hidden", screen !== "paused");
    }
    if (this.ui.endScreen) {
      this.ui.endScreen.classList.toggle("hidden", screen !== "gameover" && screen !== "victory");
    }
    this.updateHud();
  }

  stop() {
    this.state.running = false;
    window.removeEventListener("resize", this.handleResize);
    window.removeEventListener("keydown", this.handleKeyDown);
    window.removeEventListener("keyup", this.handleKeyUp);
    this.renderer.canvas.removeEventListener("pointerdown", this.handlePointerDown);
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  toggleFriction() {
    const { HIGH, ZERO } = CONFIG.frictionStates;
    if (this.state.screen === "playing" && this.state.energy < CONFIG.energy.frictionShiftCost) {
      return;
    }
    if (this.state.screen === "playing") {
      this.state.energy = Math.max(0, this.state.energy - CONFIG.energy.frictionShiftCost);
    }
    const enteringZero = this.state.frictionState === HIGH;
    this.state.frictionState = enteringZero ? ZERO : HIGH;
    this.audio.playFrictionShift(enteringZero);

    // Friction-state transition impulse across rings and particles
    this.state.rings.forEach((ring, idx) => {
      if (enteringZero) {
        ring.angularVelocity *= 1.35;
      } else {
        ring.angularVelocity *= 0.45;
      }
      if (idx === this.state.selectedRing) {
        this.state.pulses.push({
          ringIndex: idx,
          radiusFactor: ring.radiusFactor,
          life: 0,
          maxLife: 0.45,
          color: enteringZero ? CONFIG.colors.nodeZero : CONFIG.colors.nodeHigh,
        });
      }
    });

    if (this.ui.settingFriction) {
      this.ui.settingFriction.value = this.state.frictionState;
    }
    this.updateHud();
  }

  updateHud() {
    if (this.hud.friction) {
      const isHigh = this.state.frictionState === CONFIG.frictionStates.HIGH;
      this.hud.friction.textContent = this.state.frictionState;
      this.hud.friction.className = `value ${isHigh ? "state-high" : "state-zero"}`;
    }
    if (this.hud.fps) {
      this.hud.fps.textContent = String(this.state.fps);
    }
    if (this.hud.score) {
      this.hud.score.textContent = String(this.state.score).padStart(6, "0");
    }
    if (this.hud.bestScore) {
      this.hud.bestScore.textContent = String(this.state.bestScore).padStart(6, "0");
    }
    if (this.hud.combo) {
      this.hud.combo.textContent = `x${this.state.combo}`;
    }
    if (this.hud.energyText) {
      const decayPct = Math.round(calculateDecayRatio(this.state.elapsed, CONFIG.halfLifeSeconds) * 100);
      this.hud.energyText.textContent = `${Math.round(this.state.energy)}% · t½ ${decayPct}%`;
    }
    if (this.hud.energyBar) {
      this.hud.energyBar.style.width = `${Math.max(0, Math.min(100, this.state.energy))}%`;
    }
    if (this.hud.isotopes) {
      this.hud.isotopes.textContent = String(this.state.isotopes).padStart(2, "0");
    }
    if (this.hud.level) {
      this.hud.level.textContent = String(this.state.level).padStart(2, "0");
    }
    if (this.hud.progressText) {
      this.hud.progressText.textContent = `${this.state.locksCompleted} / ${this.state.locksTotal}`;
    }
    if (this.hud.progressBar) {
      const pct = this.state.locksTotal > 0 ? (this.state.locksCompleted / this.state.locksTotal) * 100 : 0;
      this.hud.progressBar.style.width = `${Math.max(0, Math.min(100, pct))}%`;
    }
  }

  update(dt) {
    if (this.state.screen === "paused") {
      return;
    }
    const motionScale = this.state.reducedMotion ? 0.25 : 1;
    const scaledDt = dt * motionScale;
    this.state.elapsed += scaledDt;

    const isHigh = this.state.frictionState === CONFIG.frictionStates.HIGH;
    const physics = isHigh ? CONFIG.frictionPhysics.HIGH : CONFIG.frictionPhysics.ZERO;
    const damping = physics.damping;
    const torque = physics.torque;

    // Update solenoid ring physics & player input
    this.state.rings.forEach((ring, idx) => {
      if (this.state.screen === "playing" && idx === this.state.selectedRing) {
        if (this.keys.has("arrowleft") || this.keys.has("a")) {
          ring.angularVelocity -= torque * dt;
        }
        if (this.keys.has("arrowright") || this.keys.has("d")) {
          ring.angularVelocity += torque * dt;
        }
      }

      // Apply friction-state damping
      ring.angularVelocity *= Math.max(0, 1 - damping * dt);

      // Gentle magnetic drift so rings stay alive
      const minDrift = physics.minDrift * (idx % 2 === 0 ? 1 : -1);
      if (Math.abs(ring.angularVelocity) < Math.abs(minDrift)) {
        ring.angularVelocity += (minDrift - ring.angularVelocity) * Math.min(1, dt * 1.2);
      }

      // Spring-back magnetic plunger stroke
      const springForce = -42 * ring.plungerOffset;
      const plungerDamp = -7.5 * ring.plungerVelocity;
      ring.plungerVelocity += (springForce + plungerDamp) * dt;
      ring.plungerOffset += ring.plungerVelocity * dt;
      if (ring.plungerOffset < -0.35) ring.plungerOffset = -0.35;
      if (ring.plungerOffset > 1.2) ring.plungerOffset = 1.2;

      ring.angle += ring.angularVelocity * scaledDt;
    });

    // Update magnetic obstacles
    this.state.obstacles.forEach((o) => {
      o.angle += o.angularSpeed * scaledDt;
    });

    // Update magnetic pulse waves
    this.state.pulses.forEach((p) => {
      p.life += dt;
    });
    this.state.pulses = this.state.pulses.filter((p) => p.life < p.maxLife);

    // Spawn and update radioactive particles with decaying trails
    this.state.particleSpawnTimer += dt;
    const levelCfg = this.getCurrentLevelConfig();
    const maxParticles = this.state.screen === "playing" ? levelCfg.maxParticles : 14;
    if (this.state.particleSpawnTimer >= levelCfg.spawnInterval && this.state.particles.length < maxParticles) {
      this.state.particleSpawnTimer = 0;
      const angle = Math.random() * Math.PI * 2;
      this.state.particles.push({
        angle,
        radiusFactor: 0.08 + Math.random() * 0.06,
        radialSpeed: 0.035 + Math.random() * 0.04,
        angularSpeed: (0.35 + Math.random() * 0.65) * (Math.random() < 0.5 ? 1 : -1),
        life: 0,
        maxLife: 5 + Math.random() * 4,
        size: 3 + Math.random() * 2.5,
        trail: [],
      });
    }

    const particleSpeedMult = physics.particleSpeedMult;
    let outerPressure = 0;
    this.state.particles.forEach((pt) => {
      pt.trail.push({ angle: pt.angle, radiusFactor: pt.radiusFactor });
      if (pt.trail.length > 8) pt.trail.shift();

      // Magnetic circulation coupling with nearest containment ring
      let nearest = this.state.rings[0];
      let minDist = Infinity;
      this.state.rings.forEach((ring) => {
        const d = Math.abs(pt.radiusFactor - ring.radiusFactor);
        if (d < minDist) {
          minDist = d;
          nearest = ring;
        }
      });

      const coupling = nearest ? nearest.angularVelocity * 0.45 : 0;
      pt.angle += (pt.angularSpeed * particleSpeedMult + coupling) * scaledDt;
      pt.radiusFactor += pt.radialSpeed * particleSpeedMult * scaledDt;

      if (pt.radiusFactor > 0.44) {
        pt.radiusFactor = 0.44;
        pt.radialSpeed = -Math.abs(pt.radialSpeed) * 0.7;
        outerPressure += 1;
      } else if (pt.radiusFactor < 0.07) {
        pt.radiusFactor = 0.07;
        pt.radialSpeed = Math.abs(pt.radialSpeed) * 0.9;
      }
      pt.life += dt;
      pt.decay = calculateDecayRatio(pt.life, pt.maxLife * 0.5);
    });
    this.state.particles = this.state.particles.filter((pt) => pt.life < pt.maxLife);

    // Update containment integrity based on outer-wall pressure
    if (this.state.screen === "playing") {
      if (outerPressure > 0) {
        this.state.containment = Math.max(0, this.state.containment - outerPressure * dt * 2.5);
      } else {
        this.state.containment = Math.min(100, this.state.containment + dt * 1.2);
      }
      if (this.state.containment <= 0) {
        this.finishRun(false);
        return;
      }
    }

    // Passive energy regeneration during play (faster in high-friction)
    if (this.state.screen === "playing" && this.state.energy < 100) {
      this.state.energy = Math.min(100, this.state.energy + dt * physics.energyRegen);
    }

    this.fpsFrames += 1;
    this.fpsTimer += dt;
    if (this.fpsTimer >= 0.5) {
      this.state.fps = Math.round(this.fpsFrames / this.fpsTimer);
      this.fpsFrames = 0;
      this.fpsTimer = 0;
      this.updateHud();
    }
  }

  loop(now) {
    if (!this.state.running) return;
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(Math.max(rawDt, 0), CONFIG.maxDeltaSeconds);

    this.update(dt);
    this.renderer.render(this.state);
    this.rafId = requestAnimationFrame((nextNow) => this.loop(nextNow));
  }
}
