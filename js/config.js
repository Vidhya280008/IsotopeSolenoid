export const CONFIG = {
  maxDeltaSeconds: 0.05,
  halfLifeSeconds: 30,
  containmentRings: [
    { radiusFactor: 0.16, nodes: 3 },
    { radiusFactor: 0.28, nodes: 6 },
    { radiusFactor: 0.40, nodes: 9 },
  ],
  solenoidNodeRadius: 10,
  colors: {
    background: "#050814",
    gridHigh: "rgba(255, 107, 0, 0.06)",
    gridZero: "rgba(0, 245, 255, 0.08)",
    ringHigh: "rgba(255, 107, 0, 0.48)",
    ringZero: "rgba(0, 245, 255, 0.58)",
    nodeFill: "#0a1024",
    nodeHigh: "#ff6b00",
    nodeZero: "#00f5ff",
    corePulse: "#7c3aed",
    text: "#e8f1ff",
  },
  frictionStates: {
    HIGH: "HIGH-FRICTION",
    ZERO: "ZERO-FRICTION",
  },
  frictionPhysics: {
    HIGH: {
      damping: 2.6,
      torque: 3.4,
      particleSpeedMult: 0.52,
      energyRegen: 6.5,
      scoreMult: 1.0,
      minDrift: 0.14,
    },
    ZERO: {
      damping: 0.12,
      torque: 1.85,
      particleSpeedMult: 1.45,
      energyRegen: 3.5,
      scoreMult: 1.5,
      minDrift: 0.52,
    },
  },
};
