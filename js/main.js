import { Game } from "./game.js";

function init() {
  const canvas = document.getElementById("game-canvas");
  if (!canvas) {
    throw new Error("Could not find #game-canvas element.");
  }

  const hudElements = {
    friction: document.getElementById("hud-friction"),
    fps: document.getElementById("hud-fps"),
    score: document.getElementById("dash-score"),
    bestScore: document.getElementById("dash-best"),
    combo: document.getElementById("dash-combo"),
    energyText: document.getElementById("dash-energy-text"),
    energyBar: document.getElementById("dash-energy-bar"),
    isotopes: document.getElementById("dash-isotopes"),
    level: document.getElementById("dash-level"),
    progressText: document.getElementById("dash-progress-text"),
    progressBar: document.getElementById("dash-progress-bar"),
  };

  const uiElements = {
    mainMenu: document.getElementById("main-menu"),
    settingsPanel: document.getElementById("settings-panel"),
    pauseMenu: document.getElementById("pause-menu"),
    endScreen: document.getElementById("end-screen"),
    endTitle: document.getElementById("end-title"),
    endSubtitle: document.getElementById("end-subtitle"),
    btnPlay: document.getElementById("btn-play"),
    btnSettings: document.getElementById("btn-settings"),
    btnSettingsClose: document.getElementById("btn-settings-close"),
    btnResume: document.getElementById("btn-resume"),
    btnPauseSettings: document.getElementById("btn-pause-settings"),
    btnPauseMenu: document.getElementById("btn-pause-menu"),
    btnRestart: document.getElementById("btn-restart"),
    btnEndMenu: document.getElementById("btn-end-menu"),
    settingFriction: document.getElementById("setting-friction"),
    settingSfx: document.getElementById("setting-sfx"),
    settingMotion: document.getElementById("setting-motion"),
    settingGrid: document.getElementById("setting-grid"),
  };

  const game = new Game(canvas, hudElements, uiElements);
  game.start();
}

window.addEventListener("DOMContentLoaded", init);
