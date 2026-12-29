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

  const uiElements = {
    mainMenu: document.getElementById("main-menu"),
    settingsPanel: document.getElementById("settings-panel"),
    btnPlay: document.getElementById("btn-play"),
    btnSettings: document.getElementById("btn-settings"),
    btnSettingsClose: document.getElementById("btn-settings-close"),
    settingFriction: document.getElementById("setting-friction"),
    settingSfx: document.getElementById("setting-sfx"),
    settingMotion: document.getElementById("setting-motion"),
  };

  const game = new Game(canvas, hudElements, uiElements);
  game.start();
}

window.addEventListener("DOMContentLoaded", init);
