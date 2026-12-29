export const CONFIG = {
  maxDeltaSeconds: 0.05,
  containmentRings: [
    { radiusFactor: 0.16, nodes: 3 },
    { radiusFactor: 0.28, nodes: 6 },
    { radiusFactor: 0.40, nodes: 9 },
  ],
  solenoidNodeRadius: 10,
  colors: {
    background: "#070b14",
    gridHigh: "rgba(245, 158, 11, 0.06)",
    gridZero: "rgba(34, 211, 238, 0.08)",
    ringHigh: "rgba(245, 158, 11, 0.45)",
    ringZero: "rgba(34, 211, 238, 0.55)",
    nodeFill: "#0e1626",
    nodeHigh: "#f59e0b",
    nodeZero: "#22d3ee",
    corePulse: "#818cf8",
    text: "#e2e8f0",
  },
  frictionStates: {
    HIGH: "HIGH-FRICTION",
    ZERO: "ZERO-FRICTION",
  },
};
