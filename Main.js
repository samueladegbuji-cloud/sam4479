// Simple Bots 'n Bolts clone using Phaser 3
// Player: blue bot — use arrow keys / touch to move
// Collect bolts (yellow) for score; avoid red enemies (bots).
// When all bolts are collected, spawn more with increased difficulty.

const GAME_WIDTH = Math.min(window.innerWidth, 900);
const GAME_HEIGHT = Math.min(window.innerHeight, 1600);

const config = {
  type: Phaser.AUTO,
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  parent: 'game-container',
  backgroundColor: '#08121f',
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH
  },
  physics: {
    default: 'arcade',
    arcade: { debug: false, gravity: { y: 0 } }
  },
  dom: { createContainer: true },
  scene: {
    preload,
    create,
    update
  }
};

const game = new Phaser.Game(config);

function preload() {
  // Simple generated assets
  this.load.image('bg', createRectDataURL(800, 1200, '#08121f'));
  this.load.image('player', createCircleDataURL(48, '#3aa0ff', '#083b5a'));
  this.load.image('bolt', createCircleDataURL(18, '#ffd166', '#b37b14'));
  this.load.image('enemy', createCircleDataURL(40, '#ff6b6b', '#7b2d2d'));
  this.load.image('box', createRectDataURL(120, 80, '#0f1a2b'));
}

let player, cursors, bolts, enemies, scoreText, score = 0, level = 1, spawnTimer;

function create() {
  // background
  this.add.tileSprite(0, 0, GAME_WIDTH, GAME_HEIGHT, 'bg').setOrigin(0).setAlpha(1);

  // UI top-left box
  const ui = this.add.image(12, 12, 'box').setOrigin(0).setScrollFactor(0).setScale(1);
  ui.x = 12; ui.y = 12;
  scoreText = this.add.text(22, 20, `Score: ${score}`, { fontSize: '18px', fill: '#fff' }).setOrigin(0);
  const levelText = this.add.text(22, 42, `Level: ${level}`, { fontSize: '14px', fill: '#9fb0c8' });

  // Player
  player = this.physics.add.sprite(GAME_WIDTH/2, GAME_HEIGHT - 140, 'player').setScale(1);
  player.setCollideWorldBounds(true);
  player.speed = 180;

  // Collections
  bolts = this.physics.add.group();
  enemies = this.physics.add.group();

  // Spawn initial bolts & enemies
  spawnBolts(this, 6);
  spawnEnemies(this, 2);

  // Collisions
  this.physics.add.overlap(player, bolts, collectBolt, null, this);
  this.physics.add.overlap(player, enemies, hitEnemy, null, this);

  // Controls
  cursors = this.input.keyboard.createCursorKeys();

  // Touch controls (simple)
  this.input.on('pointerdown', function (pointer) {
    // move player toward pointer x
    this.tweens.killTweensOf(player);
    this.tweens.add({
      targets: player,
      x: pointer.x,
      ease: 'Power2',
      duration: 300
    });
  }, this);

  // Score pop
  this.scoreTweenGroup = this.add.group();

  // Periodic difficulty increase
  spawnTimer = this.time.addEvent({
    delay: 20000,
    callback: () => {
      level++;
      spawnEnemies(this, 1 + Math.floor(level/2));
      levelText.setText(`Level: ${level}`);
    },
    loop: true
  });

  // Small mobile instruction text
  this.add.text(GAME_WIDTH/2, GAME_HEIGHT - 28, 'Tap to move • Collect bolts • Avoid red bots', { fontSize: '12px', fill: '#9fb0c8' }).setOrigin(0.5);
}

function update(time, delta) {
  // Keyboard movement
  const maxSpeed = player.speed;
  player.setVelocity(0);
  if (cursors.left.isDown) { player.setVelocityX(-maxSpeed); }
  if (cursors.right.isDown) { player.setVelocityX(maxSpeed); }
  if (cursors.up.isDown) { player.setVelocityY(-maxSpeed); }
  if (cursors.down.isDown) { player.setVelocityY(maxSpeed); }

  // Enemies AI: chase nearest bolt or wander
  enemies.getChildren().forEach(e => {
    // simple homing to player with slight randomness
    const angle = Phaser.Math.Angle.Between(e.x, e.y, player.x, player.y);
    const speed = 60 + Math.min(level*6, 160);
    e.body.velocity.x = Math.cos(angle) * speed;
    e.body.velocity.y = Math.sin(angle) * speed;
  });

  // If no bolts left, spawn a new wave
  if (bolts.countActive(true) === 0) {
    level++;
    spawnBolts(this, 5 + Math.min(level * 2, 12));
    spawnEnemies(this, 1 + Math.floor(level/2));
  }
}

function collectBolt(player, bolt) {
  bolt.disableBody(true, true);
  score += 10;
  scoreText.setText(`Score: ${score}`);

  // small pop effect
  const s = this.add.text(bolt.x, bolt.y - 10, '+10', { fontSize: '14px', fill: '#ffd166' }).setOrigin(0.5);
  this.tweens.add({ targets: s, y: s.y - 30, alpha: 0, duration: 700, onComplete: () => s.destroy() });
}

function hitEnemy(player, enemy) {
  // simple hit: reduce score and knockback
  score = Math.max(0, score - 20);
  scoreText.setText(`Score: ${score}`);

  // knockback
  const dx = player.x - enemy.x;
  const dy = player.y - enemy.y;
  const mag = Math.sqrt(dx*dx + dy*dy) || 1;
  player.x += (dx / mag) * 40;
  player.y += (dy / mag) * 40;

  // flash player
  this.tweens.add({
    targets: player,
    alpha: 0.3,
    yoyo: true,
    duration: 160,
    repeat: 2,
    onComplete: () => player.setAlpha(1)
  });
}

function spawnBolts(scene, count=6) {
  for (let i=0;i<count;i++){
    const x = Phaser.Math.Between(40, GAME_WIDTH - 40);
    const y = Phaser.Math.Between(80, GAME_HEIGHT - 180);
    const b = bolts.create(x,y,'bolt');
    b.setCircle(18);
    b.setBounce(0.6);
    b.setCollideWorldBounds(true);
    b.body.allowGravity = false;

    // gentle bob
    scene.tweens.add({
      targets: b,
      y: b.y + Phaser.Math.Between(6, 18),
      yoyo: true,
      duration: Phaser.Math.Between(700, 1500),
      repeat: -1,
      ease: 'Sine.easeInOut'
    });
  }
}

function spawnEnemies(scene, count=1) {
  for (let i=0;i<count;i++){
    const x = Phaser.Math.Between(40, GAME_WIDTH - 40);
    const y = Phaser.Math.Between(80, GAME_HEIGHT/2);
    const e = enemies.create(x,y,'enemy');
    e.setCircle(20);
    e.setCollideWorldBounds(true);
    e.setBounce(1);
    e.body.allowGravity = false;
    e.setVelocity(Phaser.Math.Between(-60,60), Phaser.Math.Between(-20,60));
  }
}

/* --- Utility functions to create simple in-memory images (no assets needed) --- */
function createRectDataURL(w,h, color){
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  ctx.fillStyle = color;
  ctx.fillRect(0,0,w,h);
  return c.toDataURL();
}
function createCircleDataURL(d, fill, stroke){
  const c = document.createElement('canvas');
  c.width = d; c.height = d;
  const ctx = c.getContext('2d');
  const r = d/2;
  // shadow
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(r, r, r-1, 0, Math.PI*2);
  ctx.fill();
  // inner highlight
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.beginPath();
  ctx.ellipse(r - r*0.2, r - r*0.25, r*0.4, r*0.25, 0, 0, Math.PI*2);
  ctx.fill();
  return c.toDataURL();
}
