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
    const accent = isHigh ? CONFIG.colors.nodeHigh : CONFIG.colors.nodeZero;
    const accentSoft = isHigh ? "rgba(255, 107, 0, 0.16)" : "rgba(0, 245, 255, 0.18)";

    // 1. Deep cyclotron chamber background
    this.drawBackground(cx, cy, baseRadius, isHigh);

    // 2. Laboratory environment grid & sector lines
    if (state.showGrid !== false) {
      this.drawGrid(isHigh ? CONFIG.colors.gridHigh : CONFIG.colors.gridZero);
    }
    this.drawLabChamber(cx, cy, baseRadius, accent, accentSoft, state.containment ?? 100);

    // 3. Expanding magnetic field wave
    const waveProgress = (state.elapsed * 0.45) % 1;
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, baseRadius * (0.05 + waveProgress * 0.42), 0, Math.PI * 2);
    ctx.strokeStyle = isHigh
      ? `rgba(255, 107, 0, ${(1 - waveProgress) * 0.28})`
      : `rgba(0, 245, 255, ${(1 - waveProgress) * 0.32})`;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    // 4. Cyclotron core glow & diamond emitter
    this.drawCore(cx, cy, baseRadius, state.elapsed, isHigh, accent);

    // 5. Dual-rail containment rings & coil-wrapped solenoid units
    this.drawContainmentRings(cx, cy, baseRadius, state, isHigh, accent);

    // 5b. Rotating magnetic obstacle arcs (hazard barriers)
    this.drawObstacles(cx, cy, baseRadius, state.obstacles || []);

    // 6. Expanding magnetic plunger pulse waves
    this.drawPulses(cx, cy, baseRadius, state.pulses || []);

    // 7. Radioactive particles & decaying trails
    this.drawParticles(cx, cy, baseRadius, state.particles || [], isHigh, state.elapsed);

    // 8. Laboratory viewport corner brackets
    this.drawCornerBrackets(accentSoft);
  }

  drawBackground(cx, cy, baseRadius, isHigh) {
    const { ctx, width, height } = this;
    const bg = ctx.createRadialGradient(cx, cy, baseRadius * 0.04, cx, cy, Math.max(width, height) * 0.72);
    if (isHigh) {
      bg.addColorStop(0, "rgba(255, 107, 0, 0.14)");
      bg.addColorStop(0.35, "rgba(18, 16, 40, 0.96)");
      bg.addColorStop(1, CONFIG.colors.background);
    } else {
      bg.addColorStop(0, "rgba(0, 245, 255, 0.15)");
      bg.addColorStop(0.35, "rgba(10, 22, 48, 0.96)");
      bg.addColorStop(1, CONFIG.colors.background);
    }
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);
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

  drawLabChamber(cx, cy, baseRadius, accent, accentSoft, containment = 100) {
    const { ctx } = this;
    const outerWall = baseRadius * 0.46;

    // 6 radial sector dividers
    ctx.save();
    ctx.strokeStyle = "rgba(124, 58, 237, 0.16)";
    ctx.lineWidth = 1;
    for (let i = 0; i < 6; i += 1) {
      const a = (i * Math.PI) / 3;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * baseRadius * 0.08, cy + Math.sin(a) * baseRadius * 0.08);
      ctx.lineTo(cx + Math.cos(a) * outerWall, cy + Math.sin(a) * outerWall);
      ctx.stroke();
    }

    // Outer containment wall ring
    ctx.beginPath();
    ctx.arc(cx, cy, outerWall, 0, Math.PI * 2);
    ctx.strokeStyle = accentSoft;
    ctx.lineWidth = 3;
    ctx.stroke();

    // Containment integrity arc along outer cyclotron wall
    const ratio = Math.max(0, Math.min(1, containment / 100));
    const startAngle = -Math.PI / 2;
    ctx.beginPath();
    ctx.arc(cx, cy, outerWall + 10, startAngle, startAngle + Math.PI * 2 * ratio);
    ctx.strokeStyle = ratio < 0.4 ? "#ef4444" : accent;
    ctx.globalAlpha = 0.72;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Calibration bulkhead tick marks around the chamber wall
    const ticks = 48;
    for (let i = 0; i < ticks; i += 1) {
      const a = (i * Math.PI * 2) / ticks;
      const isMajor = i % 4 === 0;
      const inner = outerWall - (isMajor ? 10 : 5);
      const outer = outerWall + (isMajor ? 6 : 2);
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
      ctx.lineTo(cx + Math.cos(a) * outer, cy + Math.sin(a) * outer);
      ctx.strokeStyle = isMajor ? accent : "rgba(132, 152, 186, 0.28)";
      ctx.lineWidth = isMajor ? 2 : 1;
      ctx.stroke();
    }
    ctx.restore();
  }

  drawCore(cx, cy, baseRadius, elapsed, isHigh, accent) {
    const { ctx } = this;
    const pulse = 1 + Math.sin(elapsed * 3.2) * 0.09;
    const coreR = baseRadius * 0.048 * pulse;

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, coreR, 0, Math.PI * 2);
    ctx.fillStyle = isHigh ? "rgba(255, 107, 0, 0.22)" : "rgba(0, 245, 255, 0.24)";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = accent;
    ctx.stroke();

    // Rotating inner diamond emitter
    ctx.translate(cx, cy);
    ctx.rotate(elapsed * (isHigh ? 0.5 : 1.4));
    const d = baseRadius * 0.022;
    ctx.beginPath();
    ctx.moveTo(0, -d);
    ctx.lineTo(d, 0);
    ctx.lineTo(0, d);
    ctx.lineTo(-d, 0);
    ctx.closePath();
    ctx.fillStyle = CONFIG.colors.nodeFill;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = "#ffffff";
    ctx.stroke();
    ctx.restore();
  }

  drawContainmentRings(cx, cy, baseRadius, state, isHigh, accent) {
    const { ctx } = this;
    const ringColor = isHigh ? CONFIG.colors.ringHigh : CONFIG.colors.ringZero;
    const rings = state.rings || CONFIG.containmentRings;

    rings.forEach((ring, ringIdx) => {
      const r = baseRadius * ring.radiusFactor;
      const isSelected = state.screen === "playing" && ringIdx === state.selectedRing;

      // Dual-rail containment track
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r - 4, 0, Math.PI * 2);
      ctx.strokeStyle = isSelected ? "rgba(255, 255, 255, 0.35)" : "rgba(124, 58, 237, 0.28)";
      ctx.lineWidth = isSelected ? 1.5 : 1;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.lineWidth = isSelected ? 3 : 1.8;
      ctx.setLineDash(isHigh && !isSelected ? [7, 6] : []);
      ctx.strokeStyle = isSelected ? "#ffffff" : ringColor;
      if (isSelected) {
        ctx.shadowColor = accent;
        ctx.shadowBlur = 14;
      }
      ctx.stroke();
      ctx.restore();

      const baseAngle = typeof ring.angle === "number"
        ? ring.angle
        : state.elapsed * (isHigh ? 0.22 : 0.65) * (ringIdx % 2 === 0 ? 1 : -1);

      for (let i = 0; i < ring.nodes; i += 1) {
        const angle = baseAngle + (i * Math.PI * 2) / ring.nodes;
        const nx = cx + Math.cos(angle) * r;
        const ny = cy + Math.sin(angle) * r;
        const isLocked = Array.isArray(ring.lockedNodes) && ring.lockedNodes[i];

        ctx.save();
        ctx.translate(nx, ny);
        ctx.rotate(angle);

        // Solenoid outer coil housing
        const nr = CONFIG.solenoidNodeRadius + (isSelected ? 1.5 : 0);
        ctx.beginPath();
        ctx.arc(0, 0, nr, 0, Math.PI * 2);
        ctx.fillStyle = isLocked ? accent : CONFIG.colors.nodeFill;
        ctx.fill();
        ctx.lineWidth = isSelected ? 2.4 : 2;
        ctx.strokeStyle = isLocked ? "#ffffff" : accent;
        ctx.stroke();

        // Inner coil bands
        ctx.strokeStyle = isLocked ? "#050814" : "rgba(255, 255, 255, 0.55)";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(-nr * 0.45, -nr * 0.5);
        ctx.lineTo(-nr * 0.45, nr * 0.5);
        ctx.moveTo(nr * 0.45, -nr * 0.5);
        ctx.lineTo(nr * 0.45, nr * 0.5);
        ctx.stroke();

        // Plunger rod & core dot (pulse-driven radial stroke)
        const strokePx = (ring.plungerOffset || 0) * 14;
        if (Math.abs(strokePx) > 0.4) {
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(strokePx, 0);
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 2.6;
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(strokePx, 0, isLocked ? 3.4 : 2.8, 0, Math.PI * 2);
        ctx.fillStyle = isLocked ? "#ffffff" : accent;
        ctx.fill();
        ctx.restore();
      }
    });
  }

  drawObstacles(cx, cy, baseRadius, obstacles) {
    const { ctx } = this;
    obstacles.forEach((o) => {
      const r = baseRadius * o.radiusFactor;
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r, o.angle - o.arcWidth, o.angle + o.arcWidth);
      ctx.strokeStyle = "#ef4444";
      ctx.shadowColor = "rgba(239, 68, 68, 0.7)";
      ctx.shadowBlur = 12;
      ctx.lineWidth = 6;
      ctx.lineCap = "round";
      ctx.stroke();
      ctx.restore();
    });
  }

  drawPulses(cx, cy, baseRadius, pulses) {
    const { ctx } = this;
    pulses.forEach((p) => {
      const t = p.life / p.maxLife;
      const r = baseRadius * (p.radiusFactor + t * 0.06);
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.strokeStyle = p.color;
      ctx.globalAlpha = Math.max(0, 1 - t);
      ctx.lineWidth = 4 * (1 - t) + 1;
      ctx.stroke();
      ctx.restore();
    });
  }

  drawParticles(cx, cy, baseRadius, particles, isHigh, elapsed = 0) {
    const { ctx } = this;
    const baseColor = isHigh ? "#ff9e44" : "#34f5c5";
    particles.forEach((pt, idx) => {
      const lifeRatio = 1 - pt.life / pt.maxLife;
      if (lifeRatio <= 0) return;
      const shimmer = 1 + Math.sin(elapsed * 8 + idx * 1.3) * 0.18;

      // Decaying trail
      if (pt.trail.length > 1) {
        ctx.save();
        ctx.beginPath();
        pt.trail.forEach((node, idx) => {
          const tx = cx + Math.cos(node.angle) * baseRadius * node.radiusFactor;
          const ty = cy + Math.sin(node.angle) * baseRadius * node.radiusFactor;
          if (idx === 0) ctx.moveTo(tx, ty);
          else ctx.lineTo(tx, ty);
        });
        ctx.strokeStyle = baseColor;
        ctx.globalAlpha = lifeRatio * 0.38;
        ctx.lineWidth = pt.size * 0.7;
        ctx.lineCap = "round";
        ctx.stroke();
        ctx.restore();
      }

      // Glowing radioactive particle core
      const x = cx + Math.cos(pt.angle) * baseRadius * pt.radiusFactor;
      const y = cy + Math.sin(pt.angle) * baseRadius * pt.radiusFactor;
      ctx.save();
      ctx.globalAlpha = Math.min(1, lifeRatio * 1.15);
      ctx.fillStyle = baseColor;
      ctx.shadowColor = baseColor;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(x, y, pt.size * shimmer, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }

  drawCornerBrackets(color) {
    const { ctx, width, height } = this;
    const m = 18;
    const len = 26;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    // Top-left
    ctx.moveTo(m, m + len); ctx.lineTo(m, m); ctx.lineTo(m + len, m);
    // Top-right
    ctx.moveTo(width - m - len, m); ctx.lineTo(width - m, m); ctx.lineTo(width - m, m + len);
    // Bottom-left
    ctx.moveTo(m, height - m - len); ctx.lineTo(m, height - m); ctx.lineTo(m + len, height - m);
    // Bottom-right
    ctx.moveTo(width - m - len, height - m); ctx.lineTo(width - m, height - m); ctx.lineTo(width - m, height - m - len);
    ctx.stroke();
    ctx.restore();
  }
}
