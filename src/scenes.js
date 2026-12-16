import Phaser from 'phaser';

const imageKeys = ['bedroom', 'jungle', 'hero-idle', 'hero-blink', 'hero-eat', 'hero-cheer', 'hero-run-0', 'hero-run-1', 'hero-run-2', 'hero-run-3', 'bird-idle', 'bird-happy', 'bird-fly', 'bird-sleep', 'ui-star'];
export class Boot extends Phaser.Scene {
  constructor() { super('Boot'); }
  preload() {
    const base = import.meta.env.BASE_URL;
    for (const key of imageKeys) this.load.image(key, `${base}assets/${key}.${['bedroom', 'jungle'].includes(key) ? 'webp' : 'png'}`);
    for (const key of ['chirp', 'tap', 'celebrate']) this.load.audio(key, `${base}assets/${key}.wav`);
    this.load.on('progress', progress => { const el = document.querySelector('#loading progress'); if (el) el.value = progress; });
    this.load.on('loaderror', file => { const el = document.querySelector('#loading span'); if (el) el.textContent = `تعذّر تحميل ${file.key}. جرّب تحديث الصفحة.`; });
  }
  create() { this.game.events.emit('world:ready'); this.scene.start('Home'); }
}
class CharacterWorld extends Phaser.Scene {
  constructor(key) { super(key); }
  createWorld(room) {
    this.app = this.game.registry.get('app');
    this.isRoom = room; this.busy = false; this.birdBusy = false; this.playing = false;
    this.background = this.add.image(0, 0, 'bedroom').setOrigin(.5);
    this.shade = this.add.rectangle(0, 0, 1, 1, 0x101d48, 1).setOrigin(0).setDepth(1).setAlpha(0);
    this.floorShadow = this.add.ellipse(0, 0, 180, 24, 0x13213b, .23).setDepth(2);
    this.hero = this.add.image(0, 0, this.heroPose()).setOrigin(.5, .975).setDepth(3);
    this.orb = this.add.graphics().setDepth(4);
    this.bird = this.add.image(0, 0, 'bird-idle').setOrigin(.5, .85).setDepth(5);
    this.star = this.add.image(0, 0, 'ui-star').setDepth(10).setVisible(false).setInteractive({ useHandCursor: true });
    this.star.on('pointerdown', () => this.catchStar());
    this.layout(); this.scale.on('resize', this.layout, this);
    this.bind('hero:tap', this.heroReact); this.bind('bird:tap', this.birdReact);
    this.bind('preferences:change', this.motion);
    this.bind('pose:change', () => this.hero.setTexture(this.heroPose()));
    this.bind('lamp:change', this.light);
    this.bind('modal', opened => { this.star.disableInteractive(); if (!opened && this.playing) this.star.setInteractive({ useHandCursor: true }); });
    if (room) {
      this.bind('room:play', this.startPlay);
      this.bind('room:star', this.catchStar);
      this.bind('hud:ready', () => { if (this.playing) { this.positionStar(); this.updateHint(`نجوم اللعب: ${this.caught} / 5`); } });
    }
    this.blink = this.time.addEvent({ delay: 4500, loop: true, callback: () => {
      if (this.busy || this.heroPose() !== 'hero-idle' || this.app.save.settings.reducedMotion) return;
      this.hero.setTexture('hero-blink'); this.time.delayedCall(170, () => { if (!this.busy) this.hero.setTexture(this.heroPose()); });
    } });
    this.motion(); this.light();
    this.events.once('shutdown', () => {
      this.scale.off('resize', this.layout, this);
      for (const [name, callback] of this.bindings) this.game.events.off(name, callback, this);
      this.bindings = [];
    });
  }
  bind(name, callback) { this.bindings ||= []; this.game.events.on(name, callback, this); this.bindings.push([name, callback]); }
  heroPose() { return this.isRoom && this.app.save.equippedItems.includes('pose-cheer') ? 'hero-cheer' : 'hero-idle'; }
  layout() {
    const { width: w, height: h } = this.scale;
    const scale = Math.max(w / 1024, h / 1536);
    this.background.setPosition(w / 2, h / 2).setDisplaySize(1024 * scale, 1536 * scale); this.shade.setSize(w, h);
    const heroHeight = Math.min(h * .485, w * 1.14);
    this.heroBase = { x: w * .43, y: h - 222, scale: heroHeight / 480 };
    this.hero.setPosition(this.heroBase.x, this.heroBase.y).setScale(this.heroBase.scale);
    this.floorShadow.setPosition(this.heroBase.x, this.heroBase.y - 2).setDisplaySize(heroHeight * .53, heroHeight * .07);
    const radius = w * .105;
    this.birdBase = { x: w * .642, y: this.heroBase.y - heroHeight * .36 };
    this.orb.clear();
    this.orb.fillStyle(0x9a62ff, .09).fillCircle(this.birdBase.x, this.birdBase.y - radius * .24, radius * 1.36);
    this.orb.fillStyle(0x28265e, .7).fillCircle(this.birdBase.x, this.birdBase.y - radius * .24, radius);
    this.orb.lineStyle(2, 0xffd88c, .95).strokeCircle(this.birdBase.x, this.birdBase.y - radius * .24, radius);
    this.orb.lineStyle(5, 0xd4a7ff, .23).strokeCircle(this.birdBase.x, this.birdBase.y - radius * .24, radius * 1.08);
    this.bird.setPosition(this.birdBase.x, this.birdBase.y + radius * .42).setDisplaySize(radius * 1.9, radius * 1.9);
    this.star.setDisplaySize(64, 64); if (this.playing) this.positionStar();
  }
  motion() {
    this.tweens.killTweensOf(this.bird);
    if (!this.app.save.settings.reducedMotion) this.tweens.add({ targets: this.bird, angle: 3, duration: 1800, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    else this.bird.setAngle(0);
  }
  light() {
    const night = this.isRoom && this.app.save.roomLayout.night;
    this.tweens.add({ targets: this.shade, alpha: night ? .6 : 0, duration: this.app.save.settings.reducedMotion ? 0 : 500 });
  }
  heroReact() {
    if (this.busy) return;
    this.busy = true; this.hero.setTexture('hero-cheer'); this.app.effect('celebrate');
    if (!this.app.save.settings.reducedMotion) {
      this.tweens.add({ targets: this.hero, y: this.heroBase.y - 16, duration: 250, yoyo: true, ease: 'Sine.out' });
      this.sparkles(this.hero.x, this.hero.y - this.hero.displayHeight * .8, 7);
    }
    this.time.delayedCall(1000, () => { this.busy = false; this.hero.setTexture(this.heroPose()); });
  }
  birdReact() {
    if (this.birdBusy) return;
    this.birdBusy = true; this.bird.setTexture('bird-happy'); this.app.effect('chirp');
    if (!this.app.save.settings.reducedMotion) {
      this.tweens.add({ targets: this.bird, y: this.bird.y - 12, duration: 190, yoyo: true, repeat: 2, ease: 'Sine.inOut' });
      this.sparkles(this.bird.x, this.bird.y - 35, 5);
    }
    this.time.delayedCall(1200, () => { this.birdBusy = false; this.bird.setTexture('bird-idle'); });
  }
  sparkles(x, y, count) {
    if (this.app.save.settings.reducedMotion) return;
    for (let i = 0; i < count; i++) {
      const angle = i * Math.PI * 2 / count;
      const particle = this.add.image(x, y, 'ui-star').setDisplaySize(16, 16).setDepth(12);
      this.tweens.add({ targets: particle, x: x + Math.cos(angle) * 75, y: y + Math.sin(angle) * 65, alpha: 0, angle: 90, duration: 750, onComplete: () => particle.destroy() });
    }
  }
  startPlay() {
    if (this.playing) return;
    this.playing = true; this.caught = 0; this.star.setVisible(true).setInteractive({ useHandCursor: true });
    this.positionStar(); this.app.effect('chirp'); this.updateHint('المس النجمة اللامعة!');
  }
  updateHint(text) { const hint = document.getElementById('interaction-hint'); if (hint) hint.textContent = text; }
  positionStar() {
    this.tweens.killTweensOf(this.star);
    const positions = [[.8, .48], [.25, .39], [.78, .62], [.27, .54], [.76, .5]];
    const [x, y] = positions[(this.caught || 0) % positions.length];
    this.star.setPosition(this.scale.width * x, this.scale.height * y).setAlpha(1).setAngle(0);
    const target = document.getElementById('room-star');
    if (target) {
      target.hidden = false;
      target.style.left = `${this.star.x - 36}px`;
      target.style.top = `${this.star.y - 36}px`;
    }
    if (!this.app.save.settings.reducedMotion) this.tweens.add({ targets: this.star, angle: 12, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
  }
  catchStar() {
    if (!this.playing) return;
    this.app.effect('tap'); this.sparkles(this.star.x, this.star.y, 8); this.caught++;
    if (this.caught >= 5) {
      this.star.setVisible(false).disableInteractive(); this.playing = false;
      const target = document.getElementById('room-star'); if (target) target.hidden = true;
      this.updateHint('أحسنت يا يوسف! نلعب تاني؟'); this.heroReact(); this.birdReact();
      this.app.save.roomLayout.starGames = (this.app.save.roomLayout.starGames || 0) + 1; this.app.saveNow();
    } else { this.updateHint(`نجوم اللعب: ${this.caught} / 5`); this.positionStar(); }
  }
}
export class Home extends CharacterWorld {
  constructor() { super('Home'); }
  create() { this.createWorld(false); }
}
export class HeroRoom extends CharacterWorld {
  constructor() { super('HeroRoom'); }
  create() { this.createWorld(true); }
}
