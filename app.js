(function () {
  "use strict";

  // ==================== ENVIRONMENT & URL HELPERS ====================
  const ua = navigator.userAgent || "";
  const isLineBrowser = /\bLine\//i.test(ua);
  const isInAppBrowser = /\b(Line\/|FBAN|FBAV|Instagram)/i.test(ua);
  const isMobileDevice = /Android|iPhone|iPad|iPod/i.test(ua);

  function getBasePageUrl() {
    return window.location.origin + window.location.pathname;
  }

  // Canonical link that forces LINE Chat to launch Safari/Chrome immediately
  function getExternalInviteUrl(cardToken) {
    const u = new URL(getBasePageUrl());
    if (cardToken) {
      u.searchParams.set("card", cardToken);
    }
    u.searchParams.set("openExternalBrowser", "1");
    return u.toString();
  }

  // ==================== STATE & NON-REPEATING POOLS ====================
  const STORAGE_NUMS_KEY = "siamsi2027_used_numbers_v1";
  const STORAGE_SLIPS_KEY = "siamsi2027_used_slips_v1";
  const STORAGE_HOSP_KEY = "siamsi2027_hosp_v1";

  const HOSPITAL_MAP = {
    both: {
      code: "0",
      label: "รพ.สมิติเวชชลบุรีและสมิติเวชศรีราชา",
      shortBadge: "สมิติเวชชลบุรี & ศรีราชา"
    },
    chonburi: {
      code: "1",
      label: "รพ.สมิติเวชชลบุรี",
      shortBadge: "รพ.สมิติเวชชลบุรี"
    },
    sriracha: {
      code: "2",
      label: "รพ.สมิติเวชศรีราชา",
      shortBadge: "รพ.สมิติเวชศรีราชา"
    }
  };
  const HOSPITAL_BY_CODE = { "0": "both", "1": "chonburi", "2": "sriracha" };

  let selectedHospital = "both";
  try {
    const savedHosp = localStorage.getItem(STORAGE_HOSP_KEY);
    if (savedHosp && HOSPITAL_MAP[savedHosp]) selectedHospital = savedHosp;
  } catch (_) {}

  let selectedMode = "all";
  let soundEnabled = true;
  let audioCtx = null;

  let chargeProgress = 0; // 0 .. 100
  let isHolding = false;
  let isRevealing = false;
  let holdRafId = null;
  let lastRattleTick = 0;

  let currentResult = null; // { fortune, whisperLine, secretNumber, cardToken }

  const MODE_LABELS = {
    all: "🌟 รวมคนสู้งานทุกสาย",
    frontline: "🩺 สายด่านหน้า & วอร์ด",
    support: "🧪 สายสนับสนุนแพทย์",
    backoffice: "💼 สายเบื้องหลังพลังแกร่ง"
  };

  function loadUsedSet(key) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return new Set();
      const arr = JSON.parse(raw);
      return Array.isArray(arr) ? new Set(arr) : new Set();
    } catch (_) {
      return new Set();
    }
  }

  function saveUsedSet(key, setObj) {
    try {
      localStorage.setItem(key, JSON.stringify(Array.from(setObj)));
    } catch (_) {}
  }

  const usedNumbers = loadUsedSet(STORAGE_NUMS_KEY);
  const usedSlipIds = loadUsedSet(STORAGE_SLIPS_KEY);

  function drawUniqueFortune(mode) {
    const all = window.SIAMSI_FORTUNES || [];
    const pool = mode === "all" ? all : all.filter((f) => f.category === mode);
    let available = pool.filter((f) => !usedSlipIds.has(f.id));

    if (available.length === 0) {
      pool.forEach((f) => usedSlipIds.delete(f.id));
      available = pool.slice();
    }

    const chosen = available[Math.floor(Math.random() * available.length)];
    usedSlipIds.add(chosen.id);
    saveUsedSet(STORAGE_SLIPS_KEY, usedSlipIds);
    return chosen;
  }

  function drawUniqueWhisperLine() {
    if (usedNumbers.size >= 1050) {
      usedNumbers.clear();
    }

    let numStr = "89";
    let guard = 0;
    while (guard < 500) {
      guard++;
      const isThreeDigit = Math.random() < 0.5;
      if (isThreeDigit) {
        const n = Math.floor(Math.random() * 1000);
        numStr = String(n).padStart(3, "0");
      } else {
        const n = Math.floor(Math.random() * 100);
        numStr = String(n).padStart(2, "0");
      }
      if (!usedNumbers.has(numStr) && numStr !== "00" && numStr !== "000") {
        break;
      }
    }

    usedNumbers.add(numStr);
    saveUsedSet(STORAGE_NUMS_KEY, usedNumbers);

    const isCode = numStr.startsWith("0") ? 1 : 0;
    const templates = isCode
      ? window.WHISPER_TEMPLATES_CODE
      : window.WHISPER_TEMPLATES_GENERAL;
    const tplIdx = Math.floor(Math.random() * templates.length);
    const sentence = templates[tplIdx].replace("{n}", numStr);

    return {
      secretNumber: numStr,
      isCode,
      tplIdx,
      whisperLine: `✦ ${sentence} ✦`
    };
  }

  function buildCardToken(fortuneId, isCode, tplIdx, secretNumber, hospKey) {
    const hCode = (HOSPITAL_MAP[hospKey] || HOSPITAL_MAP.both).code;
    return `${fortuneId}.${isCode}.${tplIdx}.${secretNumber}.${hCode}`;
  }

  function parseCardToken(token) {
    if (!token || typeof token !== "string") return null;
    const parts = token.split(".");
    if (parts.length < 4 || parts.length > 5) return null;
    const fortuneId = parseInt(parts[0], 10);
    const isCode = parts[1] === "1" ? 1 : 0;
    const tplIdx = parseInt(parts[2], 10);
    const secretNumber = parts[3].replace(/[^0-9]/g, "").slice(0, 3);
    const hospKey = parts[4] && HOSPITAL_BY_CODE[parts[4]] ? HOSPITAL_BY_CODE[parts[4]] : "both";
    if (!fortuneId || !secretNumber) return null;

    const all = window.SIAMSI_FORTUNES || [];
    const fortune = all.find((f) => f.id === fortuneId);
    if (!fortune) return null;

    const templates = isCode
      ? window.WHISPER_TEMPLATES_CODE
      : window.WHISPER_TEMPLATES_GENERAL;
    const safeIdx = Math.abs(tplIdx) % templates.length;
    const sentence = templates[safeIdx].replace("{n}", secretNumber);

    return {
      fortune,
      secretNumber,
      hospitalKey: hospKey,
      whisperLine: `✦ ${sentence} ✦`,
      cardToken: buildCardToken(fortune.id, isCode, safeIdx, secretNumber, hospKey)
    };
  }

  // ==================== WEB AUDIO SYNTHESIZER ====================
  function ensureAudio() {
    if (!soundEnabled) return null;
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playTapSound() {
    const ctx = ensureAudio();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(520, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(760, ctx.currentTime + 0.06);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.07);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.075);
  }

  function playBambooRattle(progressRatio) {
    const ctx = ensureAudio();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    const baseFreq = 320 + progressRatio * 240 + (Math.random() * 90 - 45);
    osc.type = "triangle";
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.58, now + 0.055);

    filter.type = "bandpass";
    filter.frequency.setValueAtTime(900 + progressRatio * 400, now);
    filter.Q.setValueAtTime(3.2, now);

    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.065);
  }

  function playRevealFanfare(rarity) {
    const ctx = ensureAudio();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = rarity === "UR"
      ? [523.25, 659.25, 783.99, 1046.5, 1318.5]
      : [523.25, 659.25, 783.99, 1046.5];

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = now + idx * 0.085;
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.13, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.58);
    });
  }

  // ==================== DOM ELEMENTS ====================
  const lineBrowserBanner = document.getElementById("lineBrowserBanner");
  const btnBannerExternal = document.getElementById("btnBannerExternal");
  const btnCopyLink = document.getElementById("btnCopyLink");

  const screenIntro = document.getElementById("screenIntro");
  const screenShake = document.getElementById("screenShake");
  const screenResult = document.getElementById("screenResult");

  const soundToggle = document.getElementById("soundToggle");
  const iconSoundOn = document.getElementById("iconSoundOn");
  const iconSoundOff = document.getElementById("iconSoundOff");

  const hospChips = document.querySelectorAll(".hosp-chip");
  const heroHospitalName = document.getElementById("heroHospitalName");
  const modeChips = document.querySelectorAll(".mode-chip");
  const btnStartShake = document.getElementById("btnStartShake");
  const btnBackIntro = document.getElementById("btnBackIntro");
  const selectedModeBadge = document.getElementById("selectedModeBadge");

  const cylinderTouchZone = document.getElementById("cylinderTouchZone");
  const cylinderWrapper = document.getElementById("cylinderWrapper");
  const chargeRingBar = document.getElementById("chargeRingBar");
  const chargeAura = document.getElementById("chargeAura");
  const chargePercentText = document.getElementById("chargePercentText");
  const chargeBarFill = document.getElementById("chargeBarFill");
  const btnHoldShake = document.getElementById("btnHoldShake");
  const holdBtnLabel = document.getElementById("holdBtnLabel");
  const btnQuickTap = document.getElementById("btnQuickTap");
  const flyingStick = document.getElementById("flyingStick");
  const flyingStickNum = document.getElementById("flyingStickNum");
  const flashOverlay = document.getElementById("flashOverlay");

  const cardStage = document.getElementById("cardStage");
  const cardFlipper = document.getElementById("cardFlipper");
  const fortuneCard = document.getElementById("fortuneCard");
  const holoGlare = document.getElementById("holoGlare");

  const resStickNumber = document.getElementById("resStickNumber");
  const resRarityBadge = document.getElementById("resRarityBadge");
  const resEmoji = document.getElementById("resEmoji");
  const resTitle = document.getElementById("resTitle");
  const resProphecy = document.getElementById("resProphecy");
  const statVal1 = document.getElementById("statVal1");
  const statVal2 = document.getElementById("statVal2");
  const statVal3 = document.getElementById("statVal3");
  const statBar1 = document.getElementById("statBar1");
  const statBar2 = document.getElementById("statBar2");
  const statBar3 = document.getElementById("statBar3");
  const resLuckyItem = document.getElementById("resLuckyItem");
  const resWhisperLine = document.getElementById("resWhisperLine");
  const resHospitalGreeting = document.getElementById("resHospitalGreeting");

  const btnSaveImage = document.getElementById("btnSaveImage");
  const btnPlayAgain = document.getElementById("btnPlayAgain");

  const imagePreviewModal = document.getElementById("imagePreviewModal");
  const modalBackdrop = document.getElementById("modalBackdrop");
  const btnCloseModal = document.getElementById("btnCloseModal");
  const modalCardImg = document.getElementById("modalCardImg");
  const btnOpenCardExternal = document.getElementById("btnOpenCardExternal");

  const toastMsg = document.getElementById("toastMsg");

  function showToast(text) {
    toastMsg.textContent = text;
    toastMsg.classList.add("show");
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => {
      toastMsg.classList.remove("show");
    }, 2700);
  }

  function syncExternalLinks() {
    const token = currentResult ? currentResult.cardToken : null;
    const extUrl = getExternalInviteUrl(token);
    if (btnBannerExternal) btnBannerExternal.href = extUrl;
    if (btnOpenCardExternal) btnOpenCardExternal.href = extUrl;
  }

  function showScreen(target) {
    [screenIntro, screenShake, screenResult].forEach((el) => {
      el.classList.toggle("active", el === target);
    });
    // Lock viewport height cleanly on Result screen so it never overflows bottom
    document.body.classList.toggle("result-mode", target === screenResult);
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  // If user is still inside LINE In-App Browser, display top 1-tap escape bar
  if (isLineBrowser) {
    lineBrowserBanner.classList.remove("hidden");
    document.body.classList.add("has-line-banner");
    syncExternalLinks();
  }

  // Copy / Share Link button (always shares ?openExternalBrowser=1 so recipients open Safari/Chrome directly!)
  btnCopyLink.addEventListener("click", async () => {
    playTapSound();
    const inviteUrl = getExternalInviteUrl(null);
    const hospLabel = (HOSPITAL_MAP[selectedHospital] || HOSPITAL_MAP.both).label;
    const shareText = `✨ SSCH Happy New Year 2027 • เซียมซีคนสู้งาน (${hospLabel})\nมาเขย่าเช็กดวงพลังบวกรับปีใหม่กัน!`;

    if (navigator.share && !isLineBrowser && isMobileDevice) {
      try {
        await navigator.share({
          title: "เซียมซีคนสู้งาน 2027",
          text: shareText,
          url: inviteUrl
        });
        return;
      } catch (e) {
        if (e && e.name === "AbortError") return;
      }
    }

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(inviteUrl);
      } else {
        const ta = document.createElement("textarea");
        ta.value = inviteUrl;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        ta.remove();
      }
      showToast("🔗 คัดลอกลิงก์ชวนเพื่อนแล้ว! (ส่งใน LINE ได้เลย)");
    } catch (_) {
      showToast("คัดลอกลิงก์: " + inviteUrl);
    }
  });

  // ==================== SOUND & MODE CONTROLS ====================
  soundToggle.addEventListener("click", () => {
    soundEnabled = !soundEnabled;
    iconSoundOn.classList.toggle("hidden", !soundEnabled);
    iconSoundOff.classList.toggle("hidden", soundEnabled);
    if (soundEnabled) playTapSound();
    showToast(soundEnabled ? "🔊 เปิดเสียงเอฟเฟกต์แล้ว" : "🔇 ปิดเสียงเอฟเฟกต์แล้ว");
  });

  function applyHospitalSelectionUI(hospKey) {
    selectedHospital = HOSPITAL_MAP[hospKey] ? hospKey : "both";
    hospChips.forEach((c) => {
      c.classList.toggle("selected", c.dataset.hosp === selectedHospital);
    });
    if (heroHospitalName) {
      heroHospitalName.textContent = HOSPITAL_MAP[selectedHospital].label;
    }
  }
  applyHospitalSelectionUI(selectedHospital);

  hospChips.forEach((chip) => {
    chip.addEventListener("click", () => {
      playTapSound();
      const key = chip.dataset.hosp || "both";
      applyHospitalSelectionUI(key);
      try {
        localStorage.setItem(STORAGE_HOSP_KEY, selectedHospital);
      } catch (_) {}
    });
  });

  modeChips.forEach((chip) => {
    chip.addEventListener("click", () => {
      playTapSound();
      modeChips.forEach((c) => c.classList.remove("selected"));
      chip.classList.add("selected");
      selectedMode = chip.dataset.mode || "all";
    });
  });

  btnStartShake.addEventListener("click", () => {
    playTapSound();
    requestMotionPermissionIfNeeded();
    resetShakeStage();
    const modeName = MODE_LABELS[selectedMode] || MODE_LABELS.all;
    const hospShort = (HOSPITAL_MAP[selectedHospital] || HOSPITAL_MAP.both).shortBadge;
    selectedModeBadge.textContent = `${modeName} • ${hospShort}`;
    showScreen(screenShake);
  });

  btnBackIntro.addEventListener("click", () => {
    if (isRevealing) return;
    playTapSound();
    stopHolding();
    showScreen(screenIntro);
  });

  // ==================== SHAKE & CHARGE MECHANICS ====================
  const RING_CIRCUMFERENCE = 2 * Math.PI * 114;

  function updateChargeVisuals() {
    const clamped = Math.max(0, Math.min(100, chargeProgress));
    const ratio = clamped / 100;
    const offset = RING_CIRCUMFERENCE * (1 - ratio);
    chargeRingBar.style.strokeDashoffset = offset.toFixed(1);
    chargeBarFill.style.width = `${clamped.toFixed(0)}%`;
    chargePercentText.textContent = `${Math.round(clamped)}%`;

    chargeAura.style.transform = `scale(${0.75 + ratio * 0.62})`;
    chargeAura.style.opacity = (0.35 + ratio * 0.65).toFixed(2);
  }

  function resetShakeStage() {
    chargeProgress = 0;
    isHolding = false;
    isRevealing = false;
    cylinderWrapper.classList.remove("is-shaking");
    flyingStick.classList.remove("eject");
    btnHoldShake.classList.remove("pressing");
    holdBtnLabel.textContent = "กดค้างเพื่อเขย่าเซียมซี!";
    updateChargeVisuals();
  }

  function tickHoldCharge(timestamp) {
    if (!isHolding || isRevealing) return;

    chargeProgress = Math.min(100, chargeProgress + 1.5);
    updateChargeVisuals();

    const rattleInterval = Math.max(70, 145 - chargeProgress * 0.65);
    if (timestamp - lastRattleTick > rattleInterval) {
      lastRattleTick = timestamp;
      playBambooRattle(chargeProgress / 100);
      if (navigator.vibrate) navigator.vibrate(12);
    }

    if (chargeProgress >= 100) {
      triggerFortuneEject();
      return;
    }

    holdRafId = requestAnimationFrame(tickHoldCharge);
  }

  function startHolding(e) {
    if (isRevealing) return;
    if (e && e.cancelable) e.preventDefault();
    ensureAudio();
    isHolding = true;
    cylinderWrapper.classList.add("is-shaking");
    btnHoldShake.classList.add("pressing");
    holdBtnLabel.textContent = "กำลังเขย่าเรียกความเฮง...";
    cancelAnimationFrame(holdRafId);
    holdRafId = requestAnimationFrame(tickHoldCharge);
  }

  function stopHolding() {
    if (!isHolding) return;
    isHolding = false;
    cancelAnimationFrame(holdRafId);
    if (!isRevealing) {
      cylinderWrapper.classList.remove("is-shaking");
      btnHoldShake.classList.remove("pressing");
      holdBtnLabel.textContent = chargeProgress > 15
        ? "กดค้างต่ออีกนิด ใกล้ได้ใบมงคลแล้ว!"
        : "กดค้างเพื่อเขย่าเซียมซี!";
    }
  }

  function boostChargeByStep(amount) {
    if (isRevealing) return;
    ensureAudio();
    chargeProgress = Math.min(100, chargeProgress + amount);
    updateChargeVisuals();
    playBambooRattle(chargeProgress / 100);
    if (navigator.vibrate) navigator.vibrate(18);

    cylinderWrapper.classList.add("is-shaking");
    clearTimeout(boostChargeByStep._stopTimer);
    boostChargeByStep._stopTimer = setTimeout(() => {
      if (!isHolding && !isRevealing) {
        cylinderWrapper.classList.remove("is-shaking");
      }
    }, 280);

    if (chargeProgress >= 100) {
      triggerFortuneEject();
    }
  }

  [btnHoldShake, cylinderTouchZone].forEach((el) => {
    el.addEventListener("pointerdown", startHolding);
  });
  window.addEventListener("pointerup", stopHolding);
  window.addEventListener("pointercancel", stopHolding);

  btnQuickTap.addEventListener("click", () => {
    boostChargeByStep(25);
  });

  let lastShakeTime = 0;
  function handleDeviceMotion(event) {
    if (!screenShake.classList.contains("active") || isRevealing) return;
    const acc = event.accelerationIncludingGravity;
    if (!acc) return;
    const total = Math.abs(acc.x || 0) + Math.abs(acc.y || 0) + Math.abs(acc.z || 0);
    if (total > 27) {
      const now = performance.now();
      if (now - lastShakeTime > 120) {
        lastShakeTime = now;
        boostChargeByStep(18);
      }
    }
  }

  function requestMotionPermissionIfNeeded() {
    if (
      typeof DeviceMotionEvent !== "undefined" &&
      typeof DeviceMotionEvent.requestPermission === "function"
    ) {
      DeviceMotionEvent.requestPermission()
        .then((res) => {
          if (res === "granted") {
            window.addEventListener("devicemotion", handleDeviceMotion);
          }
        })
        .catch(() => {});
    } else if (typeof DeviceMotionEvent !== "undefined") {
      window.addEventListener("devicemotion", handleDeviceMotion);
    }
  }

  // ==================== WINNING STICK EJECT & CARD REVEAL ====================
  function triggerFortuneEject() {
    if (isRevealing) return;
    isRevealing = true;
    isHolding = false;
    cancelAnimationFrame(holdRafId);

    const fortune = drawUniqueFortune(selectedMode);
    const whisper = drawUniqueWhisperLine();
    currentResult = {
      fortune,
      hospitalKey: selectedHospital,
      whisperLine: whisper.whisperLine,
      secretNumber: whisper.secretNumber,
      cardToken: buildCardToken(fortune.id, whisper.isCode, whisper.tplIdx, whisper.secretNumber, selectedHospital)
    };
    syncExternalLinks();

    holdBtnLabel.textContent = "🎉 ได้ใบมงคลแล้ว!";
    flyingStickNum.textContent = `ใบที่ ${fortune.id}`;
    flyingStick.classList.add("eject");

    if (navigator.vibrate) navigator.vibrate([30, 50, 70]);
    playRevealFanfare(fortune.rarity);
    burstConfetti();

    setTimeout(() => {
      cylinderWrapper.classList.remove("is-shaking");
      flashOverlay.classList.add("flash");
    }, 580);

    setTimeout(() => {
      presentResultScreen(currentResult, true);
      flashOverlay.classList.remove("flash");
    }, 900);
  }

  function presentResultScreen(result, animateFlip) {
    populateResultCard(result);
    showScreen(screenResult);

    cardFlipper.style.transform = "";
    cardFlipper.classList.remove("flip-entrance");
    if (animateFlip) {
      void cardFlipper.offsetWidth;
      cardFlipper.classList.add("flip-entrance");
    }

    setTimeout(() => {
      statBar1.style.width = `${result.fortune.stats[0]}%`;
      statBar2.style.width = `${result.fortune.stats[1]}%`;
      statBar3.style.width = `${result.fortune.stats[2]}%`;
    }, animateFlip ? 280 : 80);
  }

  function populateResultCard(result) {
    const { fortune, whisperLine } = result;
    fortuneCard.dataset.rarity = fortune.rarity;

    resStickNumber.textContent = `เซียมซีใบที่ ${fortune.id}`;
    resRarityBadge.textContent = fortune.rarityLabel;
    resRarityBadge.className = `rarity-badge rarity-${fortune.rarity.toLowerCase()}`;

    resEmoji.textContent = fortune.emoji;
    resTitle.textContent = fortune.title;
    resProphecy.textContent = fortune.prophecy;

    statVal1.textContent = `${fortune.stats[0]}%`;
    statVal2.textContent = `${fortune.stats[1]}%`;
    statVal3.textContent = `${fortune.stats[2]}%`;
    statBar1.style.width = "0%";
    statBar2.style.width = "0%";
    statBar3.style.width = "0%";

    resLuckyItem.textContent = fortune.luckyItem;
    resWhisperLine.textContent = whisperLine;

    const hospKey = result.hospitalKey || selectedHospital || "both";
    const hospLabel = (HOSPITAL_MAP[hospKey] || HOSPITAL_MAP.both).label;
    if (resHospitalGreeting) {
      if (hospKey === "both") {
        resHospitalGreeting.innerHTML = `✿ สวัสดีปีใหม่ 2027 แด่คนสู้งานชาว<br />${hospLabel} ✿`;
      } else {
        resHospitalGreeting.textContent = `✿ สวัสดีปีใหม่ 2027 แด่คนสู้งานชาว ${hospLabel} ✿`;
      }
    }
  }

  btnPlayAgain.addEventListener("click", () => {
    playTapSound();
    resetShakeStage();
    showScreen(screenShake);
  });

  // Restore exact drawn card when jumped from LINE In-App Browser -> Safari/Chrome
  (function restoreCardFromUrlIfPresent() {
    try {
      const url = new URL(window.location.href);
      const token = url.searchParams.get("card");
      if (!token) return;
      const restored = parseCardToken(token);
      if (!restored) return;

      currentResult = restored;
      syncExternalLinks();
      presentResultScreen(currentResult, false);

      // Clean card parameter from URL bar so refresh starts fresh if desired
      url.searchParams.delete("card");
      window.history.replaceState({}, "", url.toString());
    } catch (_) {}
  })();

  // ==================== 3D INTERACTIVE CARD TILT & HOLO GLARE ====================
  function updateCardTilt(clientX, clientY) {
    const rect = cardStage.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = (clientX - rect.left) / rect.width;
    const y = (clientY - rect.top) / rect.height;

    const rotY = (x - 0.5) * 16;
    const rotX = (0.5 - y) * 12;

    cardFlipper.classList.remove("flip-entrance");
    cardFlipper.style.transform = `rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg)`;
    holoGlare.style.setProperty("--glare-x", `${(x * 100).toFixed(1)}%`);
    holoGlare.style.setProperty("--glare-y", `${(y * 100).toFixed(1)}%`);
  }

  function resetCardTilt() {
    cardFlipper.style.transform = "rotateX(0deg) rotateY(0deg)";
    holoGlare.style.setProperty("--glare-x", "50%");
    holoGlare.style.setProperty("--glare-y", "25%");
  }

  cardStage.addEventListener("pointermove", (e) => {
    updateCardTilt(e.clientX, e.clientY);
  });
  cardStage.addEventListener("pointerleave", resetCardTilt);
  cardStage.addEventListener("touchend", resetCardTilt, { passive: true });

  // ==================== HIGH-DPI PNG POSTER RENDERER ====================
  function drawRoundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function wrapThaiText(ctx, text, maxWidth) {
    let tokens = [];
    if (typeof Intl !== "undefined" && Intl.Segmenter) {
      const seg = new Intl.Segmenter("th", { granularity: "word" });
      tokens = Array.from(seg.segment(text), (s) => s.segment);
    } else {
      tokens = text.split(" ");
    }

    const lines = [];
    let current = "";
    for (const tk of tokens) {
      const test = current + tk;
      if (ctx.measureText(test).width > maxWidth && current.length > 0) {
        lines.push(current.trim());
        current = tk.trimStart();
      } else {
        current = test;
      }
    }
    if (current.trim()) lines.push(current.trim());
    return lines;
  }

  async function renderFortuneCardCanvas(result) {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }

    const { fortune, whisperLine } = result;
    const W = 1080;
    const cardX = 66;
    const cardY = 124;
    const cardW = W - 132;
    const propBoxW = cardW - 128;

    const measureCanvas = document.createElement("canvas");
    const mCtx = measureCanvas.getContext("2d");
    mCtx.font = "700 48px 'Mali', 'Kanit', sans-serif";
    const titleLines = wrapThaiText(mCtx, fortune.title, cardW - 140);
    mCtx.font = "400 33px 'Kanit', sans-serif";
    const propLines = wrapThaiText(mCtx, fortune.prophecy, propBoxW - 76);
    mCtx.font = "600 29px 'Kanit', sans-serif";
    const luckyLines = wrapThaiText(mCtx, fortune.luckyItem, propBoxW - 60);

    const propBoxH = Math.max(190, propLines.length * 50 + 58);
    const luckyH = Math.max(132, luckyLines.length * 42 + 86);
    const contentHeight =
      408 +
      titleLines.length * 60 +
      propBoxH +
      54 +
      3 * 78 +
      luckyH +
      230;
    const cardH = Math.max(1460, contentHeight);
    const H = cardY + cardH + 76;

    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");

    // 1. Cozy Festive Outer Background
    const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
    bgGrad.addColorStop(0, "#FFF9F0");
    bgGrad.addColorStop(0.5, "#FFEBD9");
    bgGrad.addColorStop(1, "#FFE0D4");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    const glow = ctx.createRadialGradient(W * 0.5, 220, 40, W * 0.5, 220, 520);
    glow.addColorStop(0, "rgba(255, 212, 118, 0.42)");
    glow.addColorStop(1, "rgba(255, 212, 118, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, 800);

    ctx.fillStyle = "#D23F31";
    ctx.font = "600 31px 'Kanit', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("✨ SSCH Happy New Year 2027 • เซียมซีคนสู้งาน ✨", W / 2, 86);

    // 2. Main Omikuji Card Container
    ctx.save();
    ctx.shadowColor = "rgba(154, 72, 38, 0.18)";
    ctx.shadowBlur = 46;
    ctx.shadowOffsetY = 18;
    drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 48);
    const cardFill = ctx.createLinearGradient(0, cardY, 0, cardY + cardH);
    cardFill.addColorStop(0, "#FFFDF9");
    cardFill.addColorStop(1, "#FFF4E6");
    ctx.fillStyle = cardFill;
    ctx.fill();
    ctx.restore();

    ctx.lineWidth = 6;
    ctx.strokeStyle = fortune.rarity === "UR" ? "#F2A922" : "#EBBF8B";
    drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 48);
    ctx.stroke();

    drawRoundedRect(ctx, cardX + 26, cardY + 26, cardW - 52, cardH - 52, 34);
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#E9C49A";
    ctx.stroke();

    // 3. Header Pills
    drawRoundedRect(ctx, cardX + 64, cardY + 66, 290, 68, 34);
    ctx.fillStyle = "#FFF1DC";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#EBBF88";
    ctx.stroke();

    ctx.fillStyle = "#8E461E";
    ctx.font = "700 32px 'Kanit', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`🎋 เซียมซีใบที่ ${fortune.id}`, cardX + 64 + 145, cardY + 111);

    const badgeW = 320;
    const badgeX = cardX + cardW - 64 - badgeW;
    drawRoundedRect(ctx, badgeX, cardY + 66, badgeW, 68, 34);
    const badgeGrad = ctx.createLinearGradient(badgeX, 0, badgeX + badgeW, 0);
    if (fortune.rarity === "UR") {
      badgeGrad.addColorStop(0, "#FF624E");
      badgeGrad.addColorStop(1, "#F3A71D");
    } else if (fortune.rarity === "SSR") {
      badgeGrad.addColorStop(0, "#FF7A59");
      badgeGrad.addColorStop(1, "#EE4C3F");
    } else {
      badgeGrad.addColorStop(0, "#F5AF31");
      badgeGrad.addColorStop(1, "#E08A1E");
    }
    ctx.fillStyle = badgeGrad;
    ctx.fill();

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "700 29px 'Kanit', sans-serif";
    ctx.fillText(fortune.rarityLabel, badgeX + badgeW / 2, cardY + 110);

    // 4. Emoji Circle & Title
    ctx.beginPath();
    ctx.arc(W / 2, cardY + 225, 72, 0, Math.PI * 2);
    ctx.fillStyle = "#FFF0DB";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#F3C89B";
    ctx.stroke();

    ctx.font = "72px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(fortune.emoji, W / 2, cardY + 250);

    ctx.fillStyle = "#EE5847";
    ctx.font = "600 28px 'Kanit', sans-serif";
    ctx.fillText("ฉายามงคลประจำปี 2027", W / 2, cardY + 344);

    ctx.fillStyle = "#3B231A";
    ctx.font = "700 48px 'Mali', 'Kanit', sans-serif";
    let cursorY = cardY + 408;
    titleLines.forEach((line) => {
      ctx.fillText(line, W / 2, cursorY);
      cursorY += 60;
    });

    // 5. Prophecy Box
    const propBoxX = cardX + 64;
    const propBoxY = cursorY - 12;
    ctx.font = "400 33px 'Kanit', sans-serif";

    drawRoundedRect(ctx, propBoxX, propBoxY, propBoxW, propBoxH, 28);
    ctx.fillStyle = "#FFFFFF";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#F2DEC6";
    ctx.stroke();

    ctx.fillStyle = "#5F4034";
    let propTextY = propBoxY + 56;
    propLines.forEach((line) => {
      ctx.fillText(line, W / 2, propTextY);
      propTextY += 50;
    });

    // 6. 3 Power Bars
    const statsMeta = [
      { label: "⚡ หน้างานราบรื่น เคสชิลล์", val: fortune.stats[0], c1: "#FF866C", c2: "#EE5242" },
      { label: "💪 สุขภาพดี หลังไม่ปวด", val: fortune.stats[1], c1: "#F8C44F", c2: "#E6961F" },
      { label: "🍀 โชคลาภ & ของอร่อยเต็มโต๊ะ", val: fortune.stats[2], c1: "#56C99E", c2: "#2BA37A" }
    ];

    let statY = propBoxY + propBoxH + 54;
    const barX = cardX + 74;
    const barW = cardW - 148;

    statsMeta.forEach((st) => {
      ctx.font = "500 29px 'Kanit', sans-serif";
      ctx.fillStyle = "#5F4034";
      ctx.textAlign = "left";
      ctx.fillText(st.label, barX, statY);

      ctx.font = "700 30px 'Kanit', sans-serif";
      ctx.fillStyle = "#D23F31";
      ctx.textAlign = "right";
      ctx.fillText(`${st.val}%`, barX + barW, statY);

      drawRoundedRect(ctx, barX, statY + 15, barW, 20, 10);
      ctx.fillStyle = "#F4E3CE";
      ctx.fill();

      const fillW = (barW * st.val) / 100;
      drawRoundedRect(ctx, barX, statY + 15, fillW, 20, 10);
      const bGrad = ctx.createLinearGradient(barX, 0, barX + fillW, 0);
      bGrad.addColorStop(0, st.c1);
      bGrad.addColorStop(1, st.c2);
      ctx.fillStyle = bGrad;
      ctx.fill();

      statY += 78;
    });

    // 7. Lucky Item Box
    const luckyY = statY + 6;
    drawRoundedRect(ctx, propBoxX, luckyY, propBoxW, luckyH, 24);
    ctx.fillStyle = "#FFF3E2";
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.setLineDash([10, 8]);
    ctx.strokeStyle = "#E8B486";
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.textAlign = "center";
    ctx.fillStyle = "#B44D27";
    ctx.font = "700 27px 'Kanit', sans-serif";
    ctx.fillText("🎁 ไอเทมเสริมพลังสู้งาน", W / 2, luckyY + 46);

    ctx.fillStyle = "#3B231A";
    ctx.font = "600 29px 'Kanit', sans-serif";
    let luckyTextY = luckyY + 92;
    luckyLines.forEach((line) => {
      ctx.fillText(line, W / 2, luckyTextY);
      luckyTextY += 42;
    });

    // 8. Single-Line Subtle Number Whisper Sentence
    const hospKey = result.hospitalKey || selectedHospital || "both";
    const hospLabel = (HOSPITAL_MAP[hospKey] || HOSPITAL_MAP.both).label;
    const isTwoLineFooter = hospKey === "both";

    const whisperBoxY = cardY + cardH - (isTwoLineFooter ? 204 : 182);
    drawRoundedRect(ctx, propBoxX, whisperBoxY, propBoxW, 64, 18);
    ctx.fillStyle = "rgba(255, 241, 214, 0.8)";
    ctx.fill();

    ctx.fillStyle = "#7F503B";
    ctx.font = "500 26px 'Kanit', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(whisperLine, W / 2, whisperBoxY + 42);

    // 9. Official Hospital Greeting Footer
    ctx.fillStyle = "#D23F31";
    if (isTwoLineFooter) {
      ctx.font = "700 28px 'Kanit', sans-serif";
      ctx.fillText("✿ สวัสดีปีใหม่ 2027 แด่คนสู้งานชาว ✿", W / 2, cardY + cardH - 92);
      ctx.fillText(hospLabel, W / 2, cardY + cardH - 50);
    } else {
      ctx.font = "700 30px 'Kanit', sans-serif";
      ctx.fillText(`สวัสดีปีใหม่ 2027 แด่คนสู้งานชาว ${hospLabel}`, W / 2, cardY + cardH - 64);
    }

    return canvas;
  }

  // ==================== SMART 3-LAYER SAVE & SHARE (SAFARI / CHROME / LINE WEBVIEW) ====================
  function openImagePreviewModal(dataUrl) {
    modalCardImg.src = dataUrl;
    syncExternalLinks();
    imagePreviewModal.classList.remove("hidden");
  }

  function closeImagePreviewModal() {
    imagePreviewModal.classList.add("hidden");
  }

  btnCloseModal.addEventListener("click", closeImagePreviewModal);
  modalBackdrop.addEventListener("click", closeImagePreviewModal);

  btnSaveImage.addEventListener("click", async () => {
    if (!currentResult) return;
    playTapSound();
    const originalText = btnSaveImage.innerHTML;
    btnSaveImage.innerHTML = "<span>⏳ กำลังสร้างรูป...</span>";
    btnSaveImage.disabled = true;

    try {
      const canvas = await renderFortuneCardCanvas(currentResult);
      const dataUrl = canvas.toDataURL("image/png");
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
      const fileName = `siamsi-2027-no${currentResult.fortune.id}.png`;
      const inviteUrl = getExternalInviteUrl(null);

      // 1) Try Native OS Share Sheet with Image File + ?openExternalBrowser=1 link
      if (blob && isMobileDevice && navigator.canShare) {
        const file = new File([blob], fileName, { type: "image/png" });
        if (navigator.canShare({ files: [file] })) {
          try {
            const shareHosp = (HOSPITAL_MAP[currentResult.hospitalKey || selectedHospital] || HOSPITAL_MAP.both).label;
            await navigator.share({
              title: "SSCH Happy New Year 2027 | เซียมซีคนสู้งาน",
              text: `✨ SSCH Happy New Year 2027 (${shareHosp})\nลองเสี่ยงเซียมซีคนสู้งานกัน 👉 ${inviteUrl}`,
              files: [file]
            });
            showToast("🎉 แชร์/บันทึกการ์ดเรียบร้อย!");
            return;
          } catch (shareErr) {
            if (shareErr && shareErr.name === "AbortError") {
              return;
            }
            // Fall through to In-App Long-Press Image Modal if WebView blocked navigator.share!
          }
        }
      }

      // 2) If inside LINE / In-App WebView (or mobile browser without File Share API),
      //    programmatic <a download> is blocked by WebView -> Show Long-Press Real <img> Sheet!
      if (isInAppBrowser || isMobileDevice) {
        openImagePreviewModal(dataUrl);
        return;
      }

      // 3) Desktop Browser: Instant .png file download
      if (blob) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 3000);
        showToast("📸 บันทึกภาพการ์ดลงเครื่องเรียบร้อย!");
      } else {
        openImagePreviewModal(dataUrl);
      }
    } catch (_) {
      showToast("ไม่สามารถสร้างไฟล์อัตโนมัติได้ กรุณาแคปหน้าจอแทนครับ ✨");
    } finally {
      btnSaveImage.innerHTML = originalText;
      btnSaveImage.disabled = false;
    }
  });

  // ==================== AMBIENT FLOATING PETALS & SPARKLES ====================
  const ambientCanvas = document.getElementById("ambientCanvas");
  const confettiCanvas = document.getElementById("confettiCanvas");
  const ambCtx = ambientCanvas.getContext("2d");
  const confCtx = confettiCanvas.getContext("2d");
  let petals = [];

  function resizeCanvases() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    [ambientCanvas, confettiCanvas].forEach((c) => {
      c.width = window.innerWidth * dpr;
      c.height = window.innerHeight * dpr;
      const ctx = c.getContext("2d");
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    });
  }

  function initPetals() {
    const count = Math.min(24, Math.max(12, Math.floor(window.innerWidth / 30)));
    petals = Array.from({ length: count }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      size: 4 + Math.random() * 5.5,
      speedY: 0.35 + Math.random() * 0.6,
      swayAmp: 0.4 + Math.random() * 0.75,
      phase: Math.random() * Math.PI * 2,
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 0.024,
      isGold: Math.random() < 0.42
    }));
  }

  function animateAmbient() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    ambCtx.clearRect(0, 0, w, h);

    for (const p of petals) {
      p.phase += 0.018;
      p.y += p.speedY;
      p.x += Math.sin(p.phase) * p.swayAmp;
      p.rot += p.rotSpeed;

      if (p.y > h + 16) {
        p.y = -14;
        p.x = Math.random() * w;
      }

      ambCtx.save();
      ambCtx.translate(p.x, p.y);
      ambCtx.rotate(p.rot);

      if (p.isGold) {
        ambCtx.fillStyle = "rgba(243, 178, 56, 0.45)";
        ambCtx.beginPath();
        ambCtx.moveTo(0, -p.size * 0.8);
        ambCtx.lineTo(p.size * 0.55, 0);
        ambCtx.lineTo(0, p.size * 0.8);
        ambCtx.lineTo(-p.size * 0.55, 0);
        ambCtx.closePath();
        ambCtx.fill();
      } else {
        ambCtx.fillStyle = "rgba(255, 148, 130, 0.38)";
        ambCtx.beginPath();
        ambCtx.ellipse(0, 0, p.size, p.size * 0.58, 0, 0, Math.PI * 2);
        ambCtx.fill();
      }
      ambCtx.restore();
    }

    requestAnimationFrame(animateAmbient);
  }

  // ==================== CELEBRATION CONFETTI ====================
  let confettiPieces = [];
  let confettiAnimating = false;

  function burstConfetti() {
    const colors = ["#FF6B57", "#F6B333", "#FFD97D", "#45BE93", "#FF9B85", "#FFF0C2"];
    const cx = window.innerWidth / 2;
    const cy = window.innerHeight * 0.4;

    for (let i = 0; i < 80; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 4 + Math.random() * 9.5;
      confettiPieces.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 4.2,
        w: 7 + Math.random() * 6,
        h: 5 + Math.random() * 5,
        color: colors[Math.floor(Math.random() * colors.length)],
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.25,
        alpha: 1
      });
    }

    if (!confettiAnimating) {
      confettiAnimating = true;
      requestAnimationFrame(tickConfetti);
    }
  }

  function tickConfetti() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    confCtx.clearRect(0, 0, w, h);

    confettiPieces = confettiPieces.filter((p) => p.alpha > 0.04 && p.y < h + 40);

    for (const p of confettiPieces) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.24;
      p.vx *= 0.985;
      p.rot += p.vRot;
      p.alpha -= 0.009;

      confCtx.save();
      confCtx.globalAlpha = Math.max(0, p.alpha);
      confCtx.translate(p.x, p.y);
      confCtx.rotate(p.rot);
      confCtx.fillStyle = p.color;
      confCtx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      confCtx.restore();
    }

    if (confettiPieces.length > 0) {
      requestAnimationFrame(tickConfetti);
    } else {
      confettiAnimating = false;
      confCtx.clearRect(0, 0, w, h);
    }
  }

  window.addEventListener("resize", resizeCanvases);
  resizeCanvases();
  initPetals();
  requestAnimationFrame(animateAmbient);
})();
