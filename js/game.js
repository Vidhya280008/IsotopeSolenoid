import { CONFIG } from "./config.js";
import { Renderer } from "./renderer.js";

export class Game {
  constructor(canvas, hudElements) {
    this.renderer = new Renderer(canvas);
    this.hud = hudElements;

    this.state = {
      running: false,
      elapsed: 0,
      frictionState: CONFIG.frictionStates.HIGH,
      fps: 0,
    };

    this.lastTime = 0;
    this.fpsFrames = 0;
    this.fpsTimer = 0;
    this.rafId = null;

    this.handleResize = () => this.renderer.resize();
    this.handleKeyDown = (event) => {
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

    this.updateHud();
    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame((now) => this.loop(now));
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
    this.state.elapsed += dt;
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
