import { CONFIG } from "./config.js";
import { Renderer } from "./renderer.js";

export class Game {
  constructor(canvas, hudElements, uiElements = {}) {
    this.renderer = new Renderer(canvas);
    this.hud = hudElements;
    this.ui = uiElements;

    this.state = {
      running: false,
      screen: "menu", // "menu" | "playing" | "settings"
      elapsed: 0,
      frictionState: CONFIG.frictionStates.HIGH,
      sfxEnabled: true,
      reducedMotion: false,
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
          this.showScreen("menu");
        } else if (this.state.screen === "playing") {
          this.showScreen("menu");
        }
        return;
      }

      if (this.state.screen !== "playing") return;

      const key = event.key.toLowerCase();
      if (key === "f" || event.code === "Space") {
        event.preventDefault();
        this.toggleFriction();
      } else if (key === "r") {
        this.state.elapsed = 0;
      }
    };
  }

  start() {
    if (this.state.running) return;
    this.state.running = true;
    window.addEventListener("resize", this.handleResize);
    window.addEventListener("keydown", this.handleKeyDown);

    this.bindUi();
    this.showScreen("menu");
    this.updateHud();
    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame((now) => this.loop(now));
  }

  bindUi() {
    if (this.ui.btnPlay) {
      this.ui.btnPlay.addEventListener("click", () => {
        this.state.elapsed = 0;
        this.showScreen("playing");
      });
    }
    if (this.ui.btnSettings) {
      this.ui.btnSettings.addEventListener("click", () => this.showScreen("settings"));
    }
    if (this.ui.btnSettingsClose) {
      this.ui.btnSettingsClose.addEventListener("click", () => this.showScreen("menu"));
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
      });
    }
    if (this.ui.settingMotion) {
      this.ui.settingMotion.checked = this.state.reducedMotion;
      this.ui.settingMotion.addEventListener("change", (e) => {
        this.state.reducedMotion = e.target.checked;
      });
    }
  }

  showScreen(screen) {
    this.state.screen = screen;
    if (this.ui.mainMenu) {
      this.ui.mainMenu.classList.toggle("hidden", screen !== "menu");
    }
    if (this.ui.settingsPanel) {
      this.ui.settingsPanel.classList.toggle("hidden", screen !== "settings");
    }
    this.updateHud();
  }

  stop() {
    this.state.running = false;
    window.removeEventListener("resize", this.handleResize);
    window.removeEventListener("keydown", this.handleKeyDown);
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  toggleFriction() {
    const { HIGH, ZERO } = CONFIG.frictionStates;
    this.state.frictionState = this.state.frictionState === HIGH ? ZERO : HIGH;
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
  }

  update(dt) {
    const motionScale = this.state.reducedMotion ? 0.25 : 1;
    this.state.elapsed += dt * motionScale;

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
