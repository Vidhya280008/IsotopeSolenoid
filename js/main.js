import { Game } from "./game.js";

function init() {
  const canvas = document.getElementById("game-canvas");
  if (!canvas) {
    throw new Error("Could not find #game-canvas element.");
  }

  const hudElements = {
    friction: document.getElementById("hud-friction"),
    fps: document.getElementById("hud-fps"),
  };

  const game = new Game(canvas, hudElements);
  game.start();
}

window.addEventListener("DOMContentLoaded", init);
