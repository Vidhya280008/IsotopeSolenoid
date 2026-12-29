import { CONFIG } from "./config.js";

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.width = 0;
    this.height = 0;
    this.dpr = 1;
    this.resize();
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(1, Math.floor(rect.width));
    this.height = Math.max(1, Math.floor(rect.height));

    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  render(state) {
    const { ctx, width, height } = this;
    const isHigh = state.frictionState === CONFIG.frictionStates.HIGH;
    const cx = width / 2;
    const cy = height / 2;
    const baseRadius = Math.min(width, height);

    // Clear background
    ctx.fillStyle = CONFIG.colors.background;
    ctx.fillRect(0, 0, width, height);

    // Subtle background grid reflecting friction state
    this.drawGrid(isHigh ? CONFIG.colors.gridHigh : CONFIG.colors.gridZero);

    // Cyclotron core glow
    const pulse = 1 + Math.sin(state.elapsed * 3) * 0.08;
    const coreRadius = baseRadius * 0.045 * pulse;
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, coreRadius, 0, Math.PI * 2);
    ctx.fillStyle = isHigh ? "rgba(245, 158, 11, 0.2)" : "rgba(34, 211, 238, 0.25)";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = isHigh ? CONFIG.colors.nodeHigh : CONFIG.colors.nodeZero;
    ctx.stroke();
    ctx.restore();

    // Containment rings and solenoid nodes
    const ringColor = isHigh ? CONFIG.colors.ringHigh : CONFIG.colors.ringZero;
    const nodeStroke = isHigh ? CONFIG.colors.nodeHigh : CONFIG.colors.nodeZero;
    const speedMult = isHigh ? 0.22 : 0.65;

    CONFIG.containmentRings.forEach((ring, ringIdx) => {
      const r = baseRadius * ring.radiusFactor;

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.lineWidth = 1.5;
      ctx.setLineDash(isHigh ? [6, 6] : []);
      ctx.strokeStyle = ringColor;
      ctx.stroke();
      ctx.restore();

      const direction = ringIdx % 2 === 0 ? 1 : -1;
      const baseAngle = state.elapsed * speedMult * direction;

      for (let i = 0; i < ring.nodes; i += 1) {
        const angle = baseAngle + (i * Math.PI * 2) / ring.nodes;
        const nx = cx + Math.cos(angle) * r;
        const ny = cy + Math.sin(angle) * r;

        ctx.beginPath();
        ctx.arc(nx, ny, CONFIG.solenoidNodeRadius, 0, Math.PI * 2);
        ctx.fillStyle = CONFIG.colors.nodeFill;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = nodeStroke;
        ctx.stroke();
      }
    });
  }

  drawGrid(color) {
    const { ctx, width, height } = this;
    const step = 40;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x <= width; x += step) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
    }
    for (let y = 0; y <= height; y += step) {
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
    }
    ctx.stroke();
    ctx.restore();
  }
}
