
import { COLORS, GAME_WIDTH, GAME_HEIGHT, GRAVITY, JUMP_FORCE, MOVE_SPEED, CLIMB_SPEED } from './constants';
import { sounds } from './SoundManager';

export class Player {
  x: number = 40;
  y: number = GAME_HEIGHT - 60;
  width: number = 24;
  height: number = 38; 
  vx: number = 0;
  vy: number = 0;
  isJumping: boolean = false;
  isClimbing: boolean = false;
  hasHammer: boolean = false;
  hammerTimer: number = 0;
  facing: number = 1; 
  walkFrame: number = 0;

  constructor() {
    this.reset();
  }

  reset() {
    this.x = 40;
    this.y = GAME_HEIGHT - 78;
    this.vx = 0;
    this.vy = 0;
    this.isJumping = false;
    this.isClimbing = false;
    this.hasHammer = false;
    this.hammerTimer = 0;
  }

  update() {
    if (this.hammerTimer > 0) {
      this.hammerTimer--;
      if (this.hammerTimer === 0) this.hasHammer = false;
    }

    if (!this.isClimbing) {
      this.vy += GRAVITY;
      this.x += this.vx;
      this.y += this.vy;
    } else {
      this.y += this.vy;
    }

    if (Math.abs(this.vx) > 0.1 || (this.isClimbing && Math.abs(this.vy) > 0.1)) {
      this.walkFrame += 0.2;
    } else {
      this.walkFrame = 0;
    }

    if (this.x < 0) this.x = 0;
    if (this.x + this.width > GAME_WIDTH) this.x = GAME_WIDTH - this.width;
  }

  draw(ctx: CanvasRenderingContext2D) {
    ctx.save();
    const p = 2; // Pixel unit
    const bounce = Math.sin(this.walkFrame * 2) * 2;
    const legOffset = Math.sin(this.walkFrame * 2) * 4;

    // Hammer Layer
    if (this.hasHammer) {
      const swing = Math.sin(Date.now() / 80) > 0 ? 1 : -1;
      ctx.save();
      ctx.translate(this.x + (this.facing === 1 ? this.width : 0), this.y + 16);
      if (this.facing === -1) ctx.scale(-1, 1);
      ctx.fillStyle = COLORS.HAMMER_WOOD;
      ctx.fillRect(0, swing === 1 ? -16 : 8, p * 1.5, 20);
      ctx.fillStyle = COLORS.HAMMER_METAL;
      ctx.fillRect(-6, swing === 1 ? -24 : 24, 20, 10);
      ctx.restore();
    }

    ctx.translate(this.x + this.width / 2, this.y + this.height / 2 + (this.isJumping ? 0 : bounce));
    if (this.facing === -1) ctx.scale(-1, 1);

    // Legs - Ken's Legs
    ctx.fillStyle = COLORS.KEN_SKIN;
    ctx.fillRect(-p, 6, p, 10 + (this.isClimbing ? -4 : Math.abs(legOffset)));
    ctx.fillRect(p, 6, p, 10 + (this.isClimbing ? -4 : Math.abs(-legOffset)));
    
    // Shoes - Blue/White Sneakers
    ctx.fillStyle = '#FFF';
    ctx.fillRect(-p - 1, 14 + (this.isClimbing ? -4 : Math.abs(legOffset)), p * 2.5, p * 1.5);
    ctx.fillRect(p - 1, 14 + (this.isClimbing ? -4 : Math.abs(-legOffset)), p * 2.5, p * 1.5);

    // Ken's Blue Shorts
    ctx.fillStyle = COLORS.KEN_SHORTS;
    ctx.fillRect(-p * 2, 0, p * 4, 6);
    ctx.fillRect(-p * 2, 6, p * 1.5, 2);
    ctx.fillRect(p * 0.5, 6, p * 1.5, 2);

    // Shirt - California Blue Tank Top
    ctx.fillStyle = COLORS.KEN_SUIT;
    ctx.fillRect(-p * 2, -10, p * 4, 10);
    // Shoulder straps
    ctx.fillRect(-p * 2, -12, p, 2);
    ctx.fillRect(p, -12, p, 2);

    // Arms
    ctx.fillStyle = COLORS.KEN_SKIN;
    ctx.fillRect(-p * 4, -9, p * 2, p * 6);
    ctx.fillRect(p * 2, -9, p * 2, p * 6);

    // Head
    ctx.fillRect(-p * 2, -20, p * 4, p * 4);

    // Hair - Short Blonde Ken Hair
    ctx.fillStyle = COLORS.KEN_HAIR;
    ctx.fillRect(-p * 2.5, -22, p * 5, p * 3); // Hair top
    ctx.fillRect(-p * 2.5, -19, p, p * 2); // Sideburn
    ctx.fillRect(p * 1.5, -19, p, p * 2);

    // Eye
    ctx.fillStyle = '#000';
    ctx.fillRect(p, -18, p, p);

    ctx.restore();
  }
}

export class Lipstick {
  x: number;
  y: number;
  radius: number = 14; 
  vx: number;
  vy: number = 0;
  active: boolean = true;
  rotation: number = 0;
  isFallingDownLadder: boolean = false;
  ladderX: number = 0;

  constructor(x: number, y: number, direction: number) {
    this.x = x;
    this.y = y;
    this.vx = direction * (2.4 + Math.random() * 0.5);
  }

  update() {
    if (this.isFallingDownLadder) {
      this.vy = 3.0; 
      this.vx = 0;
      this.x = this.ladderX;
    } else {
      this.vy += GRAVITY;
      this.rotation += this.vx * 0.15;
    }

    this.x += this.vx;
    this.y += this.vy;

    if (this.y > GAME_HEIGHT) this.active = false;
    if (this.x < this.radius || this.x > GAME_WIDTH - this.radius) {
      this.vx *= -1;
      this.x = Math.max(this.radius, Math.min(GAME_WIDTH - this.radius, this.x));
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rotation);
    
    const w = this.radius * 1.8;
    const h = this.radius * 1.4;

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-w/2, -h/2, w * 0.6, h);
    ctx.fillStyle = COLORS.LIPSTICK_GOLD;
    ctx.fillRect(w * 0.1, -h/2, w * 0.2, h);
    ctx.fillStyle = COLORS.LIPSTICK_RED;
    ctx.beginPath();
    ctx.moveTo(w * 0.3, -h * 0.45);
    ctx.lineTo(w * 0.65, -h * 0.1);
    ctx.lineTo(w * 0.65, h * 0.1);
    ctx.lineTo(w * 0.3, h * 0.45);
    ctx.fill();
    ctx.strokeStyle = '#00000011';
    ctx.strokeRect(-w/2, -h/2, w, h);

    ctx.restore();
  }
}

export class PowerUp {
  x: number;
  y: number;
  width: number = 24;
  height: number = 24;
  type: 'HEART' | 'ROSE';
  active: boolean = true;

  constructor(x: number, y: number, type: 'HEART' | 'ROSE') {
    this.x = x;
    this.y = y;
    this.type = type;
  }

  draw(ctx: CanvasRenderingContext2D) {
    if (!this.active) return;
    const time = Date.now() / 200;
    const offset = Math.sin(time) * 4;
    
    ctx.save();
    ctx.translate(this.x, this.y + offset);
    
    if (this.type === 'HEART') {
        ctx.fillStyle = COLORS.HAMMER_WOOD;
        ctx.fillRect(10, 8, 4, 16);
        ctx.fillStyle = COLORS.HAMMER_METAL;
        ctx.fillRect(4, 0, 16, 8);
    } else {
        ctx.fillStyle = COLORS.ROSE;
        ctx.fillRect(4, 0, 16, 16);
        ctx.fillStyle = '#059669';
        ctx.fillRect(10, 16, 4, 8);
    }
    ctx.restore();
  }
}
