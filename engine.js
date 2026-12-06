(() => {
  function drawRoundedRect(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }

  function rectsOverlap(a, b, pad = 5) {
    return (
      a.x + pad < b.x + b.w - pad &&
      a.x + a.w - pad > b.x + pad &&
      a.y + pad < b.y + b.h - pad &&
      a.y + a.h - pad > b.y + pad
    );
  }

  const DEATH_REASONS = {
    fork: ["Forked!", "A high-speed dinner fork punctured your airfryer basket."],
    roomba: ["Roomba Takedown!", "A rogue robot vacuum clipped your grease jet."],
    milk: ["Short Circuited!", "A sloshing wave of cold milk splashed your coils."],
    toast: ["Toasted!", "A spinning slice of scorching toast knocked you offline."],
    oil: ["Oil Spill!", "A bubbling oil slick along the counter shorted your drive."]
  };

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas ? canvas.getContext("2d") : null;

  const els = {
    scoreHud: document.getElementById("scoreHud"),
    bestHud: document.getElementById("bestHud"),
    nuggetHud: document.getElementById("nuggetHud"),
    comboHud: document.getElementById("comboHud"),
    heatHud: document.getElementById("heatHud"),
    modeSwitchBtn: document.getElementById("modeSwitchBtn"),
    soundBtn: document.getElementById("soundBtn"),
    pauseBtn: document.getElementById("pauseBtn"),
    startOverlay: document.getElementById("startOverlay"),
    pauseOverlay: document.getElementById("pauseOverlay"),
    gameOverOverlay: document.getElementById("gameOverOverlay"),
    ctrlHoldBtn: document.getElementById("ctrlHoldBtn"),
    ctrlTapBtn: document.getElementById("ctrlTapBtn"),
    skinRow: document.getElementById("skinRow"),
    startBtn: document.getElementById("startBtn"),
    resumeBtn: document.getElementById("resumeBtn"),
    restartFromPauseBtn: document.getElementById("restartFromPauseBtn"),
    menuFromPauseBtn: document.getElementById("menuFromPauseBtn"),
    retryBtn: document.getElementById("retryBtn"),
    copyChallengeBtn: document.getElementById("copyChallengeBtn"),
    challengeText: document.getElementById("challengeText"),
    menuFromOverBtn: document.getElementById("menuFromOverBtn"),
    deathReasonTitle: document.getElementById("deathReasonTitle"),
    deathReasonSub: document.getElementById("deathReasonSub"),
    finalScore: document.getElementById("finalScore"),
    finalBest: document.getElementById("finalBest"),
    finalNuggets: document.getElementById("finalNuggets"),
    toast: document.getElementById("toast")
  };

  let toastTimer = null;
  function showToast(msg) {
    if (!els.toast) return;
    els.toast.textContent = msg;
    els.toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => els.toast.classList.remove("show"), 1800);
  }

  let viewW = window.innerWidth;
  let viewH = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  function resizeCanvas() {
    if (!canvas || !ctx) return;
    viewW = window.innerWidth;
    viewH = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(viewW * dpr);
    canvas.height = Math.floor(viewH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  window.addEventListener("resize", resizeCanvas);
  resizeCanvas();

  let state = "menu";
  let inputHeld = false;
  let runElapsed = 0;
  let heatLevel = 1;
  let score = 0;
  let distancePoints = 0;
  let bonusPoints = 0;
  let combo = 1;
  let comboTimer = 0;
  let worldSpeed = 350;
  let shakeTime = 0;
  let shakeMagnitude = 0;
  let flashAlpha = 0;

  function getDifficultyFactor() {
    return 1 + Math.min(2.4, runElapsed * 0.032) + Math.max(0, (runElapsed - 45) * 0.014);
  }

  function updateHud() {
    const saveData = window.RogueSave ? window.RogueSave.get() : {
      bestScore: 0,
      nuggets: 0,
      controlMode: "hold",
      soundEnabled: true
    };

    if (els.scoreHud) els.scoreHud.textContent = `SCORE: ${Math.floor(score)}`;
    if (els.bestHud) els.bestHud.textContent = `BEST: ${Math.floor(saveData.bestScore)}`;
    if (els.nuggetHud) els.nuggetHud.textContent = `NUGGETS: ${saveData.nuggets}`;
    if (els.comboHud) els.comboHud.textContent = `COMBO: x${combo}`;
    if (els.heatHud) els.heatHud.textContent = `HEAT LV.${heatLevel}`;
    if (els.modeSwitchBtn) els.modeSwitchBtn.textContent = `MODE: ${saveData.controlMode.toUpperCase()}`;
    if (els.soundBtn) els.soundBtn.textContent = `SOUND: ${saveData.soundEnabled ? "ON" : "OFF"}`;
  }

  function renderMenuOptions() {
    const saveData = window.RogueSave ? window.RogueSave.get() : null;
    if (!saveData) return;

    if (els.ctrlHoldBtn) els.ctrlHoldBtn.classList.toggle("active", saveData.controlMode === "hold");
    if (els.ctrlTapBtn) els.ctrlTapBtn.classList.toggle("active", saveData.controlMode === "tap");

    if (!els.skinRow || !window.RogueSkins) return;
    els.skinRow.innerHTML = "";

    for (const skin of window.RogueSkins.getAll()) {
      const unlocked = saveData.unlockedSkins.includes(skin.id);
      const selected = saveData.selectedSkin === skin.id;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `choice-btn${selected ? " active" : ""}${!unlocked ? " locked" : ""}`;
      btn.innerHTML = `${skin.name}<span class="choice-sub">${
        selected ? "Equipped" : unlocked ? "Tap to equip" : skin.desc
      }</span>`;

      btn.addEventListener("click", () => {
        const result = window.RogueSkins.selectOrUnlock(skin.id, saveData);
        window.RogueSave.save();
        updateHud();
        renderMenuOptions();
        if (result.ok) {
          if (result.action === "unlocked" && window.RogueAudio) {
            window.RogueAudio.playNugget(5);
          }
          showToast(result.message);
        } else {
          if (window.RogueAudio) window.RogueAudio.playCrash();
          showToast(result.message);
        }
      });

      els.skinRow.appendChild(btn);
    }
  }

  function setOverlay(which) {
    if (els.startOverlay) els.startOverlay.classList.toggle("hidden", which !== "menu");
    if (els.pauseOverlay) els.pauseOverlay.classList.toggle("hidden", which !== "paused");
    if (els.gameOverOverlay) els.gameOverOverlay.classList.toggle("hidden", which !== "gameover");
  }

  function resetRun() {
    const ceilingTop = window.RogueKitchen ? window.RogueKitchen.getCeilingTop() : 68;
    if (window.RogueFryer) window.RogueFryer.reset(viewW, viewH, ceilingTop);
    if (window.RogueHazards) window.RogueHazards.reset();
    if (window.RogueNuggets) window.RogueNuggets.reset();
    if (window.RoguePowerups) window.RoguePowerups.reset();
    if (window.RogueFx) window.RogueFx.reset();
    if (window.RogueKitchen) window.RogueKitchen.reset();

    runElapsed = 0;
    heatLevel = 1;
    score = 0;
    distancePoints = 0;
    bonusPoints = 0;
    combo = 1;
    comboTimer = 0;
    worldSpeed = 350;
    shakeTime = 0;
    flashAlpha = 0;
    inputHeld = false;
    updateHud();
  }

  function startGame() {
    resetRun();
    state = "playing";
    setOverlay(null);
    if (window.RogueAudio) window.RogueAudio.ensureCtx();
  }

  function pauseGame() {
    if (state !== "playing") return;
    state = "paused";
    inputHeld = false;
    setOverlay("paused");
  }

  function resumeGame() {
    if (state !== "paused") return;
    state = "playing";
    setOverlay(null);
    if (window.RogueAudio) window.RogueAudio.ensureCtx();
  }

  function openMenu() {
    state = "menu";
    inputHeld = false;
    renderMenuOptions();
    setOverlay("menu");
  }

  function triggerGameOver(hazardType) {
    if (state === "gameover") return;
    state = "gameover";
    inputHeld = false;

    if (window.RogueAudio) window.RogueAudio.playCrash();
    shakeTime = 0.28;
    shakeMagnitude = 12;
    flashAlpha = 0.45;

    if (window.RogueFryer && window.RogueFx) {
      window.RogueFx.spawnBurst(
        window.RogueFryer.x + window.RogueFryer.w * 0.5,
        window.RogueFryer.y + window.RogueFryer.h * 0.5,
        28,
        ["#ff7b1c", "#ffd166", "#ffffff", "#ff3b30"]
      );
    }

    const total = Math.floor(score);
    const updatedSave = window.RogueSave ? window.RogueSave.recordRun(total) : { bestScore: total, nuggets: 0 };
    updateHud();

    const [title, sub] = DEATH_REASONS[hazardType] || [
      "Wiped Out!",
      "A rogue kitchen hazard cut your run short."
    ];

    if (els.deathReasonTitle) els.deathReasonTitle.textContent = title;
    if (els.deathReasonSub) els.deathReasonSub.textContent = sub;
    if (els.finalScore) els.finalScore.textContent = String(total);
    if (els.finalBest) els.finalBest.textContent = String(Math.floor(updatedSave.bestScore));
    if (els.finalNuggets) els.finalNuggets.textContent = String(updatedSave.nuggets);

    if (els.challengeText) {
      els.challengeText.value = `Can you beat ${total} (Heat Lv.${heatLevel}) in Rogue Airfryer? My best is ${Math.floor(updatedSave.bestScore)} — no excuses.`;
    }

    setOverlay("gameover");
  }

  function performPrimaryAction() {
    if (state !== "playing" || !window.RogueFryer) return;
    const saveData = window.RogueSave ? window.RogueSave.get() : { controlMode: "hold", selectedSkin: "classic" };
    const flameColors = window.RogueSkins ? window.RogueSkins.getFlameColors(saveData.selectedSkin) : null;

    if (saveData.controlMode === "tap") {
      window.RogueFryer.triggerAction("tap", window.RogueAudio, window.RogueFx, worldSpeed, flameColors);
    } else {
      inputHeld = true;
      window.RogueFryer.triggerAction("hold", window.RogueAudio, window.RogueFx, worldSpeed, flameColors);
    }
  }

  function releasePrimaryAction() {
    inputHeld = false;
  }

  function update(dt) {
    if (shakeTime > 0) shakeTime = Math.max(0, shakeTime - dt);
    if (flashAlpha > 0) flashAlpha = Math.max(0, flashAlpha - dt * 1.4);

    if (window.RogueKitchen) {
      window.RogueKitchen.update(dt, worldSpeed, state === "playing");
    }

    if (state !== "playing") return;

    runElapsed += dt;
    const nextHeat = 1 + Math.floor(runElapsed / 12);
    if (nextHeat > heatLevel) {
      heatLevel = nextHeat;
      if (window.RogueAudio) window.RogueAudio.playHeatUp();
      shakeTime = Math.max(shakeTime, 0.12);
      shakeMagnitude = Math.max(shakeMagnitude, 4.5);
      if (window.RogueFx && window.RogueFryer) {
        window.RogueFx.addFloatText(
          window.RogueFryer.x + 30,
          window.RogueFryer.y - 22,
          `HEAT LV.${heatLevel}!`,
          "#ff7b1c"
        );
      }
    }

    worldSpeed = Math.min(860, 350 + runElapsed * 7.5 + distancePoints * 0.16);

    if (combo > 1) {
      comboTimer -= dt;
      if (comboTimer <= 0) {
        combo = 1;
        updateHud();
      }
    }

    const ceilingTop = window.RogueKitchen ? window.RogueKitchen.getCeilingTop() : 68;
    const counterTop = window.RogueKitchen ? window.RogueKitchen.getCounterTop(viewH) : viewH - 90;
    const saveData = window.RogueSave ? window.RogueSave.get() : { controlMode: "hold", selectedSkin: "classic" };
    const flameColors = window.RogueSkins ? window.RogueSkins.getFlameColors(saveData.selectedSkin) : null;

    if (window.RogueFryer) {
      window.RogueFryer.update(dt, {
        controlMode: saveData.controlMode,
        inputHeld,
        ceiling: ceilingTop,
        counterTop,
        worldSpeed,
        audio: window.RogueAudio,
        fx: window.RogueFx,
        flameColors
      });
    }

    distancePoints += (worldSpeed * 0.045 * (1 + (heatLevel - 1) * 0.08)) * dt;
    score = distancePoints + bonusPoints;

    const diff = getDifficultyFactor();
    const player = window.RogueFryer;

    if (window.RogueNuggets && player) {
      window.RogueNuggets.update(dt, {
        viewW,
        ceiling: ceilingTop,
        counterTop,
        worldSpeed,
        player,
        rectsOverlap,
        onCollect: (nx, ny) => {
          if (window.RogueSave) window.RogueSave.addNuggets(1);
          combo = Math.min(8, combo + 1);
          comboTimer = 3.5;
          const gained = 25 * combo;
          bonusPoints += gained;
          score = distancePoints + bonusPoints;
          if (window.RogueAudio) window.RogueAudio.playNugget(combo);
          if (window.RogueFx) {
            window.RogueFx.spawnBurst(nx, ny, 10, ["#ffd166", "#ff9d2e", "#fff8ee"], 60, 180);
            window.RogueFx.addFloatText(nx, ny - 12, `+${gained} (x${combo})`, "#ffd166");
          }
        }
      });
    }

    if (window.RoguePowerups && player && window.RogueNuggets) {
      window.RoguePowerups.update(dt, {
        viewW,
        ceiling: ceilingTop,
        counterTop,
        worldSpeed,
        heatLevel,
        player,
        nuggets: window.RogueNuggets.getItems(),
        rectsOverlap,
        onCollect: () => {
          if (window.RogueAudio) window.RogueAudio.playPowerup();
        },
        onNotify: (x, y, text, color) => {
          if (window.RogueFx) window.RogueFx.addFloatText(x, y, text, color, 0.9);
        },
        onBurst: (x, y, count, colors, sMin, sMax) => {
          if (window.RogueFx) window.RogueFx.spawnBurst(x, y, count, colors, sMin, sMax);
        }
      });
    }

    if (window.RogueHazards && player) {
      const crashed = window.RogueHazards.update(dt, {
        viewW,
        ceiling: ceilingTop,
        counterTop,
        worldSpeed,
        diff,
        heatLevel,
        player,
        rectsOverlap,
        onPass: () => {
          const pts = 10 * combo * Math.min(4, Math.ceil(heatLevel / 2));
          bonusPoints += pts;
          score = distancePoints + bonusPoints;
          if (window.RogueFx) {
            window.RogueFx.addFloatText(player.x + 20, player.y - 10, `+${pts}`, "#a8ff78");
          }
        },
        onHit: (hazard) => {
          if (window.RoguePowerups && window.RoguePowerups.tryAbsorbHit(
            player,
            (x, y, text, color) => {
              if (window.RogueFx) window.RogueFx.addFloatText(x, y, text, color, 0.9);
            },
            (x, y, count, colors, sMin, sMax) => {
              if (window.RogueFx) window.RogueFx.spawnBurst(x, y, count, colors, sMin, sMax);
            }
          )) {
            return true;
          }
          triggerGameOver(hazard.type);
          return true;
        }
      });
      if (crashed && state === "gameover") return;
    }

    if (window.RogueFx) {
      window.RogueFx.update(dt);
    }

    updateHud();
  }

  function render() {
    if (!ctx) return;
    ctx.save();

    if (shakeTime > 0) {
      const sx = (Math.random() - 0.5) * shakeMagnitude * 2;
      const sy = (Math.random() - 0.5) * shakeMagnitude * 2;
      ctx.translate(sx, sy);
    }

    if (window.RogueKitchen) {
      window.RogueKitchen.draw(ctx, viewW, viewH, heatLevel);
    } else {
      ctx.fillStyle = "#1c120d";
      ctx.fillRect(0, 0, viewW, viewH);
    }

    if (window.RogueNuggets) {
      window.RogueNuggets.draw(ctx);
    }

    if (window.RoguePowerups) {
      window.RoguePowerups.draw(ctx, window.RogueFryer || { x: 120, y: 260, w: 58, h: 46 });
    }

    if (window.RogueHazards) {
      window.RogueHazards.draw(ctx, drawRoundedRect);
    }

    const saveData = window.RogueSave ? window.RogueSave.get() : { selectedSkin: "classic" };
    const activeSkin = window.RogueSkins ? window.RogueSkins.getById(saveData.selectedSkin) : null;
    if (window.RogueFryer) {
      window.RogueFryer.draw(ctx, activeSkin);
    }

    if (window.RogueFx) {
      window.RogueFx.draw(ctx);
    }

    if (flashAlpha > 0) {
      ctx.fillStyle = `rgba(255, 110, 40, ${flashAlpha})`;
      ctx.fillRect(0, 0, viewW, viewH);
    }

    ctx.restore();
  }

  let lastTime = performance.now();
  function loop(now) {
    const rawDt = (now - lastTime) / 1000;
    lastTime = now;
    const dt = Math.min(0.05, Math.max(0, rawDt));

    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  // UI Event Listeners
  if (els.ctrlHoldBtn) {
    els.ctrlHoldBtn.addEventListener("click", () => {
      if (window.RogueSave) window.RogueSave.setControlMode("hold");
      renderMenuOptions();
      updateHud();
    });
  }

  if (els.ctrlTapBtn) {
    els.ctrlTapBtn.addEventListener("click", () => {
      if (window.RogueSave) window.RogueSave.setControlMode("tap");
      renderMenuOptions();
      updateHud();
    });
  }

  if (els.modeSwitchBtn) {
    els.modeSwitchBtn.addEventListener("click", () => {
      if (!window.RogueSave) return;
      const next = window.RogueSave.get().controlMode === "hold" ? "tap" : "hold";
      window.RogueSave.setControlMode
