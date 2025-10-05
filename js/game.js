document.addEventListener('DOMContentLoaded', () => {
  // ==== عناصر الصفحات ====
  const welcomePage = document.getElementById('welcome-page');
  const levelSelectionPage = document.getElementById('level-selection-page');
  const gameplayPage = document.getElementById('gameplay-page');
  const gameOverPage = document.getElementById('game-over-page');

  // ==== الأزرار ====
  const startGameBtn = document.getElementById('start-game-btn');
  const levelButtons = document.querySelectorAll('.level-btn');
  const backToWelcomeBtn = document.getElementById('back-to-welcome-btn');
  const fireBtn = document.getElementById('fire-btn');
  const backToLevelsBtn = document.getElementById('back-to-levels-btn');
  const retryBtn = document.getElementById('retry-btn');
  const nextLevelBtn = document.getElementById('next-level-btn');
  const chooseLevelBtn = document.getElementById('choose-level-btn');
  const returnToWelcomeBtn = document.getElementById('return-to-welcome-btn');

  // ==== عرض القيم ====
  const gameOverMessage = document.getElementById('game-over-message');
  const chancesLeftSpan = document.getElementById('chances-left');
  const currentLevelDisplay = document.getElementById('current-level-display');
  const angleSlider = document.getElementById('angle-slider');
  const angleValue = document.getElementById('angle-value');

  // ==== Canvas ====
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  canvas.width = 700;
  canvas.height = 400;

  // ==== حالة اللعبة ====
  let currentLevel = 1;
  let chances = 3;
  let gameWon = false;
  const completedLevels = new Set();
  let angle = 45;
  let isFiring = false;
  let ball = null;
  let currentBallTypeKey = null;
  let animationId = null;

  // ==== إخفاء أزرار اختيار الكرة ====
  const ballTypeButtonsContainer = document.getElementById('ball-type-buttons');
  if (ballTypeButtonsContainer) ballTypeButtonsContainer.style.display = 'none';

  // ==== خصائص الكرات ====
  const ballTypes = {
    steel: { name: 'Steel', weight: 2.0, radius: 12, color: '#6e6e6e' },
    wood:  { name: 'Wood',  weight: 1.4, radius: 9,  color: '#b5651d' }, // أبطأ من قبل
    paper: { name: 'Paper', weight: 0.6, radius: 6,  color: '#ffffff' }
  };

  // ==== سرعات المروحة ====
  let selectedSpeed = 'low';
  const fanSpeeds = { low: 0.6, medium: 1.0, high: 1.8 };

  document.querySelectorAll('.fan-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.fan-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      selectedSpeed = btn.dataset.speed || 'low';
      updateHUD();
    });
  });

  // ==== إعداد المستويات ====
  const levels = [
    { targetX: 550, targetY: 300, targetWidth: 50, targetHeight: 70, obstacleX: null },
    { targetX: 500, targetY: 280, targetWidth: 50, targetHeight: 70, obstacleX: 300 },
    { targetX: 600, targetY: 250, targetWidth: 40, targetHeight: 60, obstacleX: 350 },
    { targetX: 450, targetY: 320, targetWidth: 45, targetHeight: 65, obstacleX: 250 },
    { targetX: 620, targetY: 200, targetWidth: 35, targetHeight: 50, obstacleX: 400 }
  ];

  const cannon = { x: 50, y: canvas.height - 50, width: 70, height: 50, barrelLength: 50 };
  const GRAVITY = 0.35;

  // ==== HUD ====
  let hud = document.getElementById('game-hud');
  if (!hud) {
    hud = document.createElement('div');
    hud.id = 'game-hud';
    hud.style.position = 'absolute';
    hud.style.right = '24px';
    hud.style.top = '18px';
    hud.style.padding = '8px 12px';
    hud.style.borderRadius = '8px';
    hud.style.background = 'rgba(0,0,0,0.4)';
    hud.style.color = 'white';
    hud.style.fontSize = '16px';
    hud.style.zIndex = '50';
    gameplayPage.appendChild(hud);
  }

  // ==== عرض أنواع الكرات في أسفل الشاشة ====
  const typeDisplay = document.createElement('div');
  typeDisplay.id = 'ball-type-display';
  typeDisplay.style.position = 'absolute';
  typeDisplay.style.bottom = '15px';
  typeDisplay.style.left = '50%';
  typeDisplay.style.transform = 'translateX(-50%)';
  typeDisplay.style.display = 'flex';
  typeDisplay.style.gap = '30px';
  typeDisplay.style.fontSize = '18px';
  typeDisplay.style.color = 'white';
  gameplayPage.appendChild(typeDisplay);

  Object.values(ballTypes).forEach(bt => {
    const el = document.createElement('div');
    el.textContent = bt.name;
    el.style.transition = '0.3s';
    el.dataset.key = bt.name.toLowerCase();
    el.style.opacity = '0.5';
    typeDisplay.appendChild(el);
  });

  const updateTypeDisplay = () => {
    document.querySelectorAll('#ball-type-display div').forEach(el => {
      if (el.dataset.key === currentBallTypeKey) {
        el.style.opacity = '1';
        el.style.color = '#ffd966';
        el.style.textShadow = '0 0 6px #ffd966';
      } else {
        el.style.opacity = '0.5';
        el.style.color = 'white';
        el.style.textShadow = 'none';
      }
    });
  };

  function updateHUD() {
    const typeName = currentBallTypeKey ? ballTypes[currentBallTypeKey].name : '-';
    hud.innerHTML = `Ball: <b>${typeName}</b> &nbsp; | &nbsp; Fan: <b>${capitalize(selectedSpeed)}</b>`;
    updateTypeDisplay();
  }

  function capitalize(s) { return s[0].toUpperCase() + s.slice(1); }

  // ==== تبديل الصفحات ====
  const showPage = (pageToShow) => {
    [welcomePage, levelSelectionPage, gameplayPage, gameOverPage].forEach(p => p.classList.remove('active'));
    pageToShow.classList.add('active');
  };

  // ==== تهيئة ====
  const initializeGame = () => {
    currentLevel = 1;
    chances = 3;
    gameWon = false;
    completedLevels.clear();
    updateLevelButtons();
    showPage(welcomePage);
    chancesLeftSpan.textContent = chances;
    angle = parseInt(angleSlider.value || 45, 10);
    angleValue.textContent = angle;
  };

  const updateLevelButtons = () => {
    levelButtons.forEach(button => {
      const lvl = parseInt(button.dataset.level, 10);
      if (completedLevels.has(lvl)) button.classList.add('completed');
      else button.classList.remove('completed');
    });
  };

  const startLevel = (level) => {
    currentLevel = level;
    chances = 3;
    gameWon = false;
    isFiring = false;
    ball = null;
    chancesLeftSpan.textContent = chances;
    currentLevelDisplay.textContent = `Level ${currentLevel}`;

    const keys = Object.keys(ballTypes);
    currentBallTypeKey = keys[Math.floor(Math.random() * keys.length)];

    updateHUD();
    fireBtn.disabled = false;
    showPage(gameplayPage);
    drawGame();
  };

  // ==== الرسم ====
  const drawGame = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const cfg = levels[currentLevel - 1];

    ctx.fillStyle = '#654321';
    ctx.fillRect(0, canvas.height - 30, canvas.width, 30);

    ctx.fillStyle = '#555';
    ctx.fillRect(cannon.x - 10, cannon.y, cannon.width, cannon.height);

    ctx.save();
    ctx.translate(cannon.x + 30, cannon.y + 10);
    ctx.rotate(-angle * Math.PI / 180);
    ctx.fillStyle = '#333';
    ctx.fillRect(0, -8, cannon.barrelLength, 16);
    ctx.restore();

    if (cfg.obstacleX !== null) {
      ctx.fillStyle = '#8B4513';
      ctx.fillRect(cfg.obstacleX, canvas.height - 130, 20, 100);
    }

    ctx.fillStyle = '#ff0000';
    ctx.fillRect(cfg.targetX, cfg.targetY, cfg.targetWidth, cfg.targetHeight);
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(cfg.targetX + cfg.targetWidth / 2, cfg.targetY + 20, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff0000';
    ctx.beginPath();
    ctx.arc(cfg.targetX + cfg.targetWidth / 2, cfg.targetY + 20, 5, 0, Math.PI * 2);
    ctx.fill();

    if (ball) {
      const t = ballTypes[currentBallTypeKey];
      ctx.fillStyle = t.color;
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, t.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.2)';
      ctx.stroke();
    } else {
      const t = ballTypes[currentBallTypeKey];
      const startX = cannon.x + 30 + Math.cos(angle * Math.PI / 180) * cannon.barrelLength;
      const startY = cannon.y + 10 - Math.sin(angle * Math.PI / 180) * cannon.barrelLength;
      ctx.fillStyle = t.color;
      ctx.beginPath();
      ctx.arc(startX, startY, t.radius, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  // ==== إطلاق ====
  const fireCannon = () => {
    if (isFiring || chances === 0 || gameWon) return;

    const cfg = levels[currentLevel - 1];
    const t = ballTypes[currentBallTypeKey];

    isFiring = true;
    fireBtn.disabled = true;
    chances--;
    chancesLeftSpan.textContent = chances;

    const basePower = 80;
    const speedMultiplier = fanSpeeds[selectedSpeed] || 1.0;
    const finalPower = basePower * speedMultiplier / t.weight;

    const velocity = finalPower / 5;
    const angleRad = angle * Math.PI / 180;
    const vx = Math.cos(angleRad) * velocity;
    const vy = -Math.sin(angleRad) * velocity;

    ball = {
      x: cannon.x + 30 + Math.cos(angleRad) * cannon.barrelLength,
      y: cannon.y + 10 - Math.sin(angleRad) * cannon.barrelLength,
      vx, vy
    };

    playSound('fire');
    animateBall();
    drawGame();
  };

  // ==== حركة الكرة ====
  const animateBall = () => {
    if (!ball) return;
    ball.vy += GRAVITY;
    ball.x += ball.vx;
    ball.y += ball.vy;
    drawGame();

    const cfg = levels[currentLevel - 1];
    const t = ballTypes[currentBallTypeKey];

    // اصطدام بالهدف
    if (
      ball.x + t.radius >= cfg.targetX &&
      ball.x - t.radius <= cfg.targetX + cfg.targetWidth &&
      ball.y + t.radius >= cfg.targetY &&
      ball.y - t.radius <= cfg.targetY + cfg.targetHeight
    ) {
      playSound('hit');
      gameWon = true;
      completedLevels.add(currentLevel);
      updateLevelButtons();
      setTimeout(() => {
        gameOverMessage.textContent = `🎯 Level ${currentLevel} Complete! (${t.name})`;
        nextLevelBtn.style.display = currentLevel < levels.length ? 'inline-block' : 'none';
        if (currentLevel === levels.length) {
          gameOverMessage.textContent = `🏆 You completed all levels!`;
          nextLevelBtn.style.display = 'none';
        }
        showPage(gameOverPage);
      }, 500);
      cancelAnimationFrame(animationId);
      isFiring = false;
      ball = null;
      return;
    }

    // اصطدام بالعقبة
    if (cfg.obstacleX !== null) {
      if (
        ball.x + t.radius >= cfg.obstacleX &&
        ball.x - t.radius <= cfg.obstacleX + 20 &&
        ball.y + t.radius >= canvas.height - 130
      ) {
        playSound('miss');
        cancelAnimationFrame(animationId);
        ball = null;
        isFiring = false;
        fireBtn.disabled = false;
        checkGameOver();
        return;
      }
    }

    // خروج من الشاشة
    if (ball.y - t.radius > canvas.height || ball.x - t.radius > canvas.width || ball.x + t.radius < 0) {
      playSound('miss');
      cancelAnimationFrame(animationId);
      ball = null;
      isFiring = false;
      fireBtn.disabled = false;
      checkGameOver();
      return;
    }

    animationId = requestAnimationFrame(animateBall);
  };

  const checkGameOver = () => {
    if (chances === 0 && !gameWon) {
      gameOverMessage.textContent = `Nice try! ${currentLevel} Try again! (${ballTypes[currentBallTypeKey].name})`;
      nextLevelBtn.style.display = 'none';
      showPage(gameOverPage);
    }
  };

  const playSound = (type) => {
    try {
      const audioContext = new (window.AudioContext || window.webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);

      if (type === 'fire') {
        oscillator.frequency.value = 200;
        gainNode.gain.setValueAtTime(0.25, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + 0.18);
        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + 0.18);
      } else if (type === 'hit') {
        oscillator.frequency.value = 900;
        gainNode.gain.setValueAtTime(0.25, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + 0.26);
        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + 0.26);
      } else if (type === 'miss') {
        oscillator.frequency.value = 120;
        gainNode.gain.setValueAtTime(0.18, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + 0.35);
        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + 0.35);
      }
    } catch {}
  };

  // ==== الأحداث ====
  startGameBtn.addEventListener('click', () => {
    showPage(levelSelectionPage);
    updateLevelButtons();
  });

  levelButtons.forEach(button => button.addEventListener('click', () => startLevel(parseInt(button.dataset.level, 10))));
  backToWelcomeBtn.addEventListener('click', () => showPage(welcomePage));
  fireBtn.addEventListener('click', () => fireCannon());
  backToLevelsBtn.addEventListener('click', () => { showPage(levelSelectionPage); updateLevelButtons(); });
  retryBtn.addEventListener('click', () => startLevel(currentLevel));
  nextLevelBtn.addEventListener('click', () => { if (currentLevel < levels.length) startLevel(currentLevel + 1); else showPage(welcomePage); });
  chooseLevelBtn.addEventListener('click', () => { showPage(levelSelectionPage); updateLevelButtons(); });
  returnToWelcomeBtn.addEventListener('click', () => showPage(welcomePage));

  angleSlider.addEventListener('input', (e) => {
    angle = parseInt(e.target.value, 10);
    angleValue.textContent = angle;
    if (!isFiring) drawGame();
  });

  initializeGame();
  updateHUD();
});
