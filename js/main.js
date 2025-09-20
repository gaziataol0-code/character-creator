const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const moneyEl = document.getElementById('money');
const livesEl = document.getElementById('lives');
const waveEl = document.getElementById('wave');
const startWaveBtn = document.getElementById('startWave');
const towerCostEl = document.getElementById('towerCost');
const waveListEl = document.getElementById('waveList');
const overlayEl = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlayTitle');
const overlayDescription = document.getElementById('overlayDescription');
const overlayButton = document.getElementById('overlayButton');

const pathPoints = [
  { x: 40, y: 480 },
  { x: 220, y: 480 },
  { x: 320, y: 360 },
  { x: 440, y: 360 },
  { x: 540, y: 480 },
  { x: 720, y: 480 },
  { x: 820, y: 260 },
  { x: 940, y: 260 }
];

const towerSpots = [
  { x: 170, y: 380, occupied: false },
  { x: 260, y: 240, occupied: false },
  { x: 360, y: 220, occupied: false },
  { x: 470, y: 450, occupied: false },
  { x: 600, y: 360, occupied: false },
  { x: 690, y: 200, occupied: false },
  { x: 820, y: 380, occupied: false },
  { x: 520, y: 240, occupied: false }
];

const waves = [
  { name: 'Keşif Timi', count: 8, spawnInterval: 1.2, speed: 45, health: 40, reward: 15 },
  { name: 'Akıncılar', count: 12, spawnInterval: 1.0, speed: 55, health: 60, reward: 18 },
  { name: 'Zırhlı Birlik', count: 14, spawnInterval: 0.9, speed: 65, health: 80, reward: 20 },
  { name: 'Elit Muhafız', count: 16, spawnInterval: 0.8, speed: 70, health: 100, reward: 24 }
];

towerCostEl.textContent = '100';
renderWaveList();

class Path {
  constructor(points) {
    this.points = points;
    this.segmentLengths = [];
    this.totalLength = 0;

    for (let i = 0; i < points.length - 1; i += 1) {
      const len = distance(points[i], points[i + 1]);
      this.segmentLengths.push(len);
      this.totalLength += len;
    }
  }

  getPointAt(dist) {
    if (dist <= 0) return { ...this.points[0] };
    if (dist >= this.totalLength) return { ...this.points[this.points.length - 1] };

    let remaining = dist;
    for (let i = 0; i < this.segmentLengths.length; i += 1) {
      const segmentLength = this.segmentLengths[i];
      if (remaining <= segmentLength) {
        const t = remaining / segmentLength;
        const start = this.points[i];
        const end = this.points[i + 1];
        return {
          x: start.x + (end.x - start.x) * t,
          y: start.y + (end.y - start.y) * t
        };
      }
      remaining -= segmentLength;
    }
    return { ...this.points[this.points.length - 1] };
  }
}

class Enemy {
  constructor(path, config) {
    this.path = path;
    this.speed = config.speed;
    this.maxHealth = config.health;
    this.health = config.health;
    this.reward = config.reward;
    this.distance = 0;
    this.alive = true;
    this.radius = 14;
    this.color = '#ff9470';
    this.x = 0;
    this.y = 0;
  }

  update(dt) {
    this.distance += this.speed * dt;
    const point = this.path.getPointAt(this.distance);
    this.x = point.x;
    this.y = point.y;
    if (this.distance >= this.path.totalLength) {
      this.alive = false;
      return true;
    }
    return false;
  }

  takeDamage(amount) {
    this.health -= amount;
    if (this.health <= 0) {
      this.alive = false;
      return true;
    }
    return false;
  }

  draw(ctx) {
    ctx.save();
    ctx.beginPath();
    ctx.fillStyle = this.color;
    ctx.shadowColor = 'rgba(255,148,112,0.6)';
    ctx.shadowBlur = 12;
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const barWidth = this.radius * 2;
    const barHeight = 6;
    const healthRatio = Math.max(this.health / this.maxHealth, 0);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
    ctx.fillRect(this.x - this.radius, this.y - this.radius - 12, barWidth, barHeight);
    ctx.fillStyle = '#75ff6b';
    ctx.fillRect(this.x - this.radius, this.y - this.radius - 12, barWidth * healthRatio, barHeight);
  }
}

class Tower {
  constructor(spot) {
    this.x = spot.x;
    this.y = spot.y;
    this.range = 160;
    this.damage = 25;
    this.fireRate = 1.1; // atış per saniye
    this.cooldown = 0;
    this.projectileSpeed = 360;
    this.lastTargetAngle = 0;
  }

  update(dt, enemies, projectiles, game) {
    if (this.cooldown > 0) {
      this.cooldown -= dt;
    }

    let target = null;
    let nearestDistance = Infinity;
    for (const enemy of enemies) {
      if (!enemy.alive) continue;
      const dist = distance(this, enemy);
      if (dist <= this.range && dist < nearestDistance) {
        nearestDistance = dist;
        target = enemy;
      }
    }

    if (target && this.cooldown <= 0) {
      this.cooldown = 1 / this.fireRate;
      this.lastTargetAngle = Math.atan2(target.y - this.y, target.x - this.x);
      projectiles.push(new Projectile(this.x, this.y, target, this.damage, this.projectileSpeed, game));
    }
  }

  draw(ctx, highlight = false) {
    ctx.save();
    ctx.fillStyle = '#1c243d';
    ctx.shadowColor = 'rgba(74,213,255,0.25)';
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.arc(this.x, this.y, 26, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = highlight ? 'rgba(74,213,255,0.35)' : 'rgba(74,213,255,0.15)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.range, 0, Math.PI * 2);
    ctx.stroke();

    ctx.translate(this.x, this.y);
    ctx.rotate(this.lastTargetAngle);
    ctx.fillStyle = '#4ad5ff';
    ctx.beginPath();
    ctx.moveTo(10, 0);
    ctx.lineTo(-12, 10);
    ctx.lineTo(-12, -10);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

class Projectile {
  constructor(x, y, target, damage, speed, game) {
    this.x = x;
    this.y = y;
    this.target = target;
    this.damage = damage;
    this.speed = speed;
    this.alive = true;
    this.game = game;
  }

  update(dt) {
    if (!this.target.alive) {
      this.alive = false;
      return;
    }

    const dx = this.target.x - this.x;
    const dy = this.target.y - this.y;
    const dist = Math.hypot(dx, dy);

    if (dist < this.speed * dt) {
      const killed = this.target.takeDamage(this.damage);
      if (killed) {
        if (this.target.reward && this.game.state !== 'defeat') {
          this.game.addMoney(this.target.reward);
          this.game.updateHUD();
        }
        this.target = null;
      }
      this.alive = false;
      return;
    }

    const nx = dx / dist;
    const ny = dy / dist;
    this.x += nx * this.speed * dt;
    this.y += ny * this.speed * dt;
  }

  draw(ctx) {
    ctx.save();
    ctx.fillStyle = '#4ad5ff';
    ctx.shadowColor = 'rgba(74,213,255,0.9)';
    ctx.shadowBlur = 20;
    ctx.beginPath();
    ctx.arc(this.x, this.y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

class Game {
  constructor() {
    this.path = new Path(pathPoints);
    this.towers = [];
    this.projectiles = [];
    this.enemies = [];
    this.money = 250;
    this.lives = 20;
    this.waveIndex = 0;
    this.enemiesToSpawn = 0;
    this.spawnTimer = 0;
    this.state = 'building';
    this.hoverSpot = null;
    this.towerCost = 100;

    this.updateHUD();
  }

  reset() {
    for (const spot of towerSpots) {
      spot.occupied = false;
    }
    this.towers = [];
    this.projectiles = [];
    this.enemies = [];
    this.money = 250;
    this.lives = 20;
    this.waveIndex = 0;
    this.enemiesToSpawn = 0;
    this.spawnTimer = 0;
    this.state = 'building';
    this.hoverSpot = null;
    overlayEl.classList.add('hidden');
    startWaveBtn.disabled = false;
    this.updateHUD();
  }

  startWave() {
    if (this.state !== 'building') return;
    if (this.waveIndex >= waves.length) return;

    this.state = 'running';
    const config = waves[this.waveIndex];
    this.enemiesToSpawn = config.count;
    this.spawnTimer = 0.4;
    startWaveBtn.disabled = true;
  }

  handleEnemyEnd(enemy) {
    this.lives -= 1;
    if (this.lives <= 0) {
      this.lives = 0;
      this.state = 'defeat';
      this.showOverlay('Kaybettin!', 'Düşman ordusu savunma hattını geçti. Yeniden deneyip farklı kule yerleşimleri dene.');
    }
  }

  showOverlay(title, description) {
    overlayTitle.textContent = title;
    overlayDescription.textContent = description;
    overlayEl.classList.remove('hidden');
  }

  update(dt) {
    if (this.state === 'running') {
      if (this.enemiesToSpawn > 0) {
        this.spawnTimer -= dt;
        if (this.spawnTimer <= 0) {
          this.spawnEnemy();
          const config = waves[this.waveIndex];
          this.spawnTimer = config.spawnInterval;
        }
      }
    }

    for (const enemy of this.enemies) {
      if (!enemy.alive) continue;
      const finished = enemy.update(dt);
      if (finished) {
        this.handleEnemyEnd(enemy);
      }
    }

    this.enemies = this.enemies.filter((enemy) => enemy.alive);

    for (const tower of this.towers) {
      tower.update(dt, this.enemies, this.projectiles, this);
    }

    for (const projectile of this.projectiles) {
      projectile.update(dt);
    }

    this.projectiles = this.projectiles.filter((projectile) => projectile.alive);

    if (this.state === 'running') {
      const activeEnemies = this.enemies.length;
      if (this.enemiesToSpawn === 0 && activeEnemies === 0) {
        this.waveIndex += 1;
        if (this.waveIndex >= waves.length) {
          this.state = 'victory';
          this.showOverlay('Zafer!', 'Tüm düşman dalgalarını durdurdun. Yeni kule tasarımları ile sahneyi zenginleştirebilirsin.');
          startWaveBtn.disabled = true;
        } else {
          this.state = 'building';
          startWaveBtn.disabled = false;
        }
      }
    }

    this.updateHUD();
  }

  spawnEnemy() {
    if (this.enemiesToSpawn <= 0 || this.waveIndex >= waves.length) return;
    this.enemiesToSpawn -= 1;
    const config = waves[this.waveIndex];
    const enemy = new Enemy(this.path, config);
    this.enemies.push(enemy);
  }

  addMoney(amount) {
    this.money += amount;
  }

  placeTower(spot) {
    if (spot.occupied || this.money < this.towerCost || this.state === 'defeat') return;
    spot.occupied = true;
    this.money -= this.towerCost;
    const tower = new Tower(spot);
    this.towers.push(tower);
    this.updateHUD();
  }

  updateHover(position) {
    if (!position) {
      this.hoverSpot = null;
      return;
    }
    let candidate = null;
    for (const spot of towerSpots) {
      const dist = distance(position, spot);
      if (dist < 30) {
        candidate = spot;
        break;
      }
    }
    this.hoverSpot = candidate;
  }

  updateHUD() {
    moneyEl.textContent = this.money;
    livesEl.textContent = this.lives;
    waveEl.textContent = Math.min(this.waveIndex + 1, waves.length);
    if (this.state === 'running' || this.waveIndex >= waves.length) {
      startWaveBtn.disabled = true;
    } else if (this.state === 'building') {
      startWaveBtn.disabled = false;
    }
    if (this.waveIndex >= waves.length) {
      startWaveBtn.textContent = 'Dalga Tamam';
      startWaveBtn.disabled = true;
    } else {
      startWaveBtn.textContent = this.state === 'running' ? 'Dalga Devam Ediyor' : 'Dalga Başlat';
    }
  }

  draw(ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawBackground(ctx);
    drawPath(ctx, this.path);
    drawTowerSpots(ctx, towerSpots, this.hoverSpot, this.money >= this.towerCost);

    for (const tower of this.towers) {
      const highlight = this.hoverSpot && this.hoverSpot.occupied && this.hoverSpot.x === tower.x && this.hoverSpot.y === tower.y;
      tower.draw(ctx, highlight);
    }

    for (const projectile of this.projectiles) {
      projectile.draw(ctx);
    }

    for (const enemy of this.enemies) {
      enemy.draw(ctx);
    }

    if (this.state === 'building' && this.waveIndex < waves.length) {
      ctx.save();
      ctx.fillStyle = 'rgba(12,13,26,0.55)';
      ctx.fillRect(20, 20, 280, 90);
      ctx.fillStyle = '#f1f5ff';
      ctx.font = '20px "Segoe UI", sans-serif';
      ctx.fillText('Hazırlık aşaması', 36, 52);
      ctx.font = '16px "Segoe UI", sans-serif';
      ctx.fillStyle = 'rgba(241,245,255,0.85)';
      ctx.fillText('Kule yuvalarına tıklayarak savunmayı kur.', 36, 78);
      ctx.restore();
    }
  }
}

function drawBackground(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(20, 26, 42, 0.7)';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = 'rgba(255,255,255,0.05)';
  ctx.lineWidth = 1;
  for (let x = 0; x < canvas.width; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, canvas.height);
    ctx.stroke();
  }
  for (let y = 0; y < canvas.height; y += 40) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPath(ctx, path) {
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 180, 110, 0.85)';
  ctx.lineWidth = 36;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(path.points[0].x, path.points[0].y);
  for (let i = 1; i < path.points.length; i += 1) {
    const point = path.points[i];
    ctx.lineTo(point.x, point.y);
  }
  ctx.stroke();
  ctx.restore();
}

function drawTowerSpots(ctx, spots, hoverSpot, canAfford) {
  for (const spot of spots) {
    ctx.save();
    const baseColor = spot.occupied ? 'rgba(74,213,255,0.8)' : 'rgba(74,213,255,0.25)';
    ctx.fillStyle = baseColor;
    ctx.beginPath();
    ctx.arc(spot.x, spot.y, 22, 0, Math.PI * 2);
    ctx.fill();

    if (!spot.occupied) {
      ctx.strokeStyle = 'rgba(74,213,255,0.35)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    if (hoverSpot === spot) {
      ctx.strokeStyle = canAfford && !spot.occupied ? '#75ff6b' : '#ff6b6b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(spot.x, spot.y, 28, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function renderWaveList() {
  waveListEl.innerHTML = '';
  waves.forEach((wave, index) => {
    const li = document.createElement('li');
    li.innerHTML = `<strong>${index + 1}. ${wave.name}</strong> — ${wave.count} düşman, ${wave.health} can, ${wave.speed} hız.`;
    waveListEl.appendChild(li);
  });
}

const game = new Game();
let lastTime = performance.now();

function loop(now) {
  const dt = Math.min((now - lastTime) / 1000, 0.033);
  lastTime = now;
  game.update(dt);
  game.draw(ctx);
  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);

canvas.addEventListener('mousemove', (event) => {
  const rect = canvas.getBoundingClientRect();
  const position = {
    x: ((event.clientX - rect.left) / rect.width) * canvas.width,
    y: ((event.clientY - rect.top) / rect.height) * canvas.height
  };
  game.updateHover(position);
});

canvas.addEventListener('mouseleave', () => {
  game.updateHover(null);
});

canvas.addEventListener('click', () => {
  if (!game.hoverSpot) return;
  if (game.hoverSpot.occupied) return;
  if (game.money < game.towerCost) return;
  game.placeTower(game.hoverSpot);
});

startWaveBtn.addEventListener('click', () => {
  game.startWave();
});

overlayButton.addEventListener('click', () => {
  game.reset();
});
