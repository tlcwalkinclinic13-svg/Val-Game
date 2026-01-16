
/**
 * Generates a self-contained HTML file for the game.
 * Bundles React, Tailwind, and all logic into one file.
 */
export function generateStandaloneHTML(): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
    <title>Ken's Valentine Rescue - Standalone</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <style>
        body { margin: 0; padding: 0; overflow: hidden; background-color: #1a050a; user-select: none; -webkit-tap-highlight-color: transparent; font-family: monospace; }
        canvas { display: block; touch-action: none; margin: auto; }
    </style>
    <script type="importmap">
    {
      "imports": {
        "react-dom/": "https://esm.sh/react-dom@^19.2.3/",
        "react/": "https://esm.sh/react@^19.2.3/",
        "react": "https://esm.sh/react@^19.2.3"
      }
    }
    </script>
</head>
<body>
    <div id="root"></div>
    <script type="module">
        import React, { useState, useEffect, useRef, useCallback } from 'react';
        import ReactDOM from 'react-dom/client';

        const COLORS = {
            BACKGROUND: '#FFD1DC', PLATFORM: '#E0218A', PLATFORM_LIGHT: '#FFFFFF',
            LADDER: '#FFFFFF', KEN_SUIT: '#00BFFF', KEN_SHORTS: '#1E90FF',
            KEN_HAIR: '#FFD700', KEN_SKIN: '#FFDBAC', BARBIE_DRESS: '#E0218A',
            MOGUL_SUIT: '#5D3FD3', LIPSTICK_BODY: '#FFFFFF', LIPSTICK_GOLD: '#FFD700',
            LIPSTICK_RED: '#FF007F', HEART: '#FF1493', ROSE: '#F43F5E',
            TEXT: '#E0218A', HAMMER_WOOD: '#8B4513', HAMMER_METAL: '#BCC6CC'
        };

        const GAME_WIDTH = 448; const GAME_HEIGHT = 512;
        const GRAVITY = 0.35; const JUMP_FORCE = -6.2;
        const MOVE_SPEED = 2.0; const CLIMB_SPEED = 1.8;

        class SoundManager {
            constructor() { this.ctx = null; }
            init() { if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)(); }
            playTone(freq, type, duration, volume = 0.1) {
                if (!this.ctx) return;
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();
                osc.type = type; osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
                gain.gain.setValueAtTime(volume, this.ctx.currentTime);
                gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + duration);
                osc.connect(gain); gain.connect(this.ctx.destination);
                osc.start(); osc.stop(this.ctx.currentTime + duration);
            }
            playJump() { this.playTone(400, 'square', 0.15); setTimeout(() => this.playTone(600, 'square', 0.15), 50); }
            playDeath() { this.playTone(300, 'sawtooth', 0.3); setTimeout(() => this.playTone(200, 'sawtooth', 0.3), 100); }
            playScore() { this.playTone(800, 'sine', 0.1, 0.05); }
            playWin() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.playTone(f, 'triangle', 0.5, 0.1), i * 150)); }
            playSmash() { this.playTone(150, 'sawtooth', 0.1, 0.2); }
        }
        const sounds = new SoundManager();

        class Player {
            constructor() { this.reset(); this.width = 24; this.height = 38; this.facing = 1; this.walkFrame = 0; }
            reset() { this.x = 40; this.y = GAME_HEIGHT - 78; this.vx = 0; this.vy = 0; this.isJumping = false; this.isClimbing = false; this.hasHammer = false; this.hammerTimer = 0; }
            update() {
                if (this.hammerTimer > 0) { this.hammerTimer--; if (this.hammerTimer === 0) this.hasHammer = false; }
                if (!this.isClimbing) { this.vy += GRAVITY; this.x += this.vx; this.y += this.vy; } else { this.y += this.vy; }
                if (Math.abs(this.vx) > 0.1 || (this.isClimbing && Math.abs(this.vy) > 0.1)) this.walkFrame += 0.2; else this.walkFrame = 0;
                if (this.x < 0) this.x = 0; if (this.x + this.width > GAME_WIDTH) this.x = GAME_WIDTH - this.width;
            }
            draw(ctx) {
                const p = 2; const bounce = Math.sin(this.walkFrame * 2) * 2; const legOffset = Math.sin(this.walkFrame * 2) * 4;
                ctx.save();
                if (this.hasHammer) {
                    const swing = Math.sin(Date.now() / 80) > 0 ? 1 : -1;
                    ctx.save(); ctx.translate(this.x + (this.facing === 1 ? this.width : 0), this.y + 16); if (this.facing === -1) ctx.scale(-1, 1);
                    ctx.fillStyle = COLORS.HAMMER_WOOD; ctx.fillRect(0, swing === 1 ? -16 : 8, p * 1.5, 20);
                    ctx.fillStyle = COLORS.HAMMER_METAL; ctx.fillRect(-6, swing === 1 ? -24 : 24, 20, 10);
                    ctx.restore();
                }
                ctx.translate(this.x + this.width / 2, this.y + this.height / 2 + (this.isJumping ? 0 : bounce));
                if (this.facing === -1) ctx.scale(-1, 1);
                ctx.fillStyle = COLORS.KEN_SKIN; ctx.fillRect(-p, 6, p, 10 + (this.isClimbing ? -4 : Math.abs(legOffset))); ctx.fillRect(p, 6, p, 10 + (this.isClimbing ? -4 : Math.abs(-legOffset)));
                ctx.fillStyle = '#FFF'; ctx.fillRect(-p-1, 14+(this.isClimbing?-4:Math.abs(legOffset)), p*2.5, p*1.5); ctx.fillRect(p-1, 14+(this.isClimbing?-4:Math.abs(-legOffset)), p*2.5, p*1.5);
                ctx.fillStyle = COLORS.KEN_SHORTS; ctx.fillRect(-p*2, 0, p*4, 6);
                ctx.fillStyle = COLORS.KEN_SUIT; ctx.fillRect(-p*2, -10, p*4, 10);
                ctx.fillStyle = COLORS.KEN_SKIN; ctx.fillRect(-p*4, -9, p*2, p*6); ctx.fillRect(p*2, -9, p*2, p*6);
                ctx.fillRect(-p*2, -20, p*4, p*4);
                ctx.fillStyle = COLORS.KEN_HAIR; ctx.fillRect(-p*2.5, -22, p*5, p*3);
                ctx.fillStyle = '#000'; ctx.fillRect(p, -18, p, p);
                ctx.restore();
            }
        }

        class Lipstick {
            constructor(x, y, direction) { this.x = x; this.y = y; this.radius = 14; this.vx = direction * (2.4 + Math.random() * 0.5); this.vy = 0; this.active = true; this.rotation = 0; this.isFallingDownLadder = false; this.ladderX = 0; }
            update() {
                if (this.isFallingDownLadder) { this.vy = 3.0; this.vx = 0; this.x = this.ladderX; } else { this.vy += GRAVITY; this.rotation += this.vx * 0.15; }
                this.x += this.vx; this.y += this.vy;
                if (this.y > GAME_HEIGHT) this.active = false;
                if (this.x < this.radius || this.x > GAME_WIDTH - this.radius) { this.vx *= -1; this.x = Math.max(this.radius, Math.min(GAME_WIDTH - this.radius, this.x)); }
            }
            draw(ctx) {
                ctx.save(); ctx.translate(this.x, this.y); ctx.rotate(this.rotation);
                const w = this.radius * 1.8; const h = this.radius * 1.4;
                ctx.fillStyle = '#FFFFFF'; ctx.fillRect(-w/2, -h/2, w * 0.6, h);
                ctx.fillStyle = COLORS.LIPSTICK_GOLD; ctx.fillRect(w * 0.1, -h/2, w * 0.2, h);
                ctx.fillStyle = COLORS.LIPSTICK_RED; ctx.beginPath(); ctx.moveTo(w * 0.3, -h * 0.45); ctx.lineTo(w * 0.65, -h * 0.1); ctx.lineTo(w * 0.65, h * 0.1); ctx.lineTo(w * 0.3, h * 0.45); ctx.fill();
                ctx.restore();
            }
        }

        class PowerUp {
            constructor(x, y, type) { this.x = x; this.y = y; this.width = 24; this.height = 24; this.type = type; this.active = true; }
            draw(ctx) {
                if (!this.active) return;
                ctx.save(); ctx.translate(this.x, this.y + Math.sin(Date.now() / 200) * 4);
                if (this.type === 'HEART') { ctx.fillStyle = COLORS.HAMMER_WOOD; ctx.fillRect(10, 8, 4, 16); ctx.fillStyle = COLORS.HAMMER_METAL; ctx.fillRect(4, 0, 16, 8); }
                else { ctx.fillStyle = COLORS.ROSE; ctx.fillRect(4, 0, 16, 16); ctx.fillStyle = '#059669'; ctx.fillRect(10, 16, 4, 8); }
                ctx.restore();
            }
        }

        const App = () => {
            const canvasRef = useRef(null);
            const [gameState, setGameState] = useState('START');
            const [score, setScore] = useState(0);
            const [lives, setLives] = useState(3);
            const [bonus, setBonus] = useState(5000);
            const playerRef = useRef(new Player());
            const lipsticksRef = useRef([]);
            const powerUpsRef = useRef([]);
            const platformsRef = useRef([]);
            const laddersRef = useRef([]);
            const keysRef = useRef(new Set());
            const lastSpawnRef = useRef(0);

            const initLevel = useCallback(() => {
                platformsRef.current = [
                    { x: 0, y: GAME_HEIGHT - 40, width: GAME_WIDTH, height: 16, angle: 0 },
                    { x: 0, y: GAME_HEIGHT - 110, width: GAME_WIDTH - 60, height: 12, angle: 0.038 },
                    { x: 60, y: GAME_HEIGHT - 180, width: GAME_WIDTH - 60, height: 12, angle: -0.038 },
                    { x: 0, y: GAME_HEIGHT - 250, width: GAME_WIDTH - 60, height: 12, angle: 0.038 },
                    { x: 60, y: GAME_HEIGHT - 320, width: GAME_WIDTH - 60, height: 12, angle: -0.038 },
                    { x: 0, y: GAME_HEIGHT - 390, width: GAME_WIDTH - 60, height: 12, angle: 0.038 },
                    { x: 140, y: 80, width: 180, height: 12, angle: 0 },
                ];
                laddersRef.current = [
                    { x: 340, y: GAME_HEIGHT - 110, width: 32, height: 70 },
                    { x: 160, y: GAME_HEIGHT - 110, width: 32, height: 70 },
                    { x: 80, y: GAME_HEIGHT - 180, width: 32, height: 70 },
                    { x: 240, y: GAME_HEIGHT - 180, width: 32, height: 70 },
                    { x: 340, y: GAME_HEIGHT - 250, width: 32, height: 70 },
                    { x: 140, y: GAME_HEIGHT - 250, width: 32, height: 70 },
                    { x: 80, y: GAME_HEIGHT - 320, width: 32, height: 70 },
                    { x: 220, y: GAME_HEIGHT - 320, width: 32, height: 70 },
                    { x: 340, y: GAME_HEIGHT - 390, width: 32, height: 70 },
                    { x: 100, y: GAME_HEIGHT - 390, width: 32, height: 70 },
                    { x: 208, y: 80, width: 32, height: 60 },
                ];
                powerUpsRef.current = [
                    new PowerUp(400, GAME_HEIGHT - 140, 'HEART'),
                    new PowerUp(30, GAME_HEIGHT - 280, 'HEART'),
                    new PowerUp(200, GAME_HEIGHT - 80, 'ROSE'),
                    new PowerUp(350, GAME_HEIGHT - 210, 'ROSE'),
                ];
                lipsticksRef.current = [];
                playerRef.current.reset();
                setBonus(5000);
            }, []);

            useEffect(() => {
                if (gameState !== 'PLAYING') return;
                const canvas = canvasRef.current; const ctx = canvas.getContext('2d');
                const loop = (time) => {
                    const p = playerRef.current; const keys = keysRef.current;
                    p.vx = (keys.has('ArrowLeft') || keys.has('a')) ? -MOVE_SPEED : (keys.has('ArrowRight') || keys.has('d')) ? MOVE_SPEED : 0;
                    if (p.vx !== 0) p.facing = Math.sign(p.vx);
                    const onLadder = laddersRef.current.some(l => p.x + p.width/2 > l.x && p.x + p.width/2 < l.x + l.width && p.y + p.height > l.y - 12 && p.y < l.y + l.height + 12);
                    if (onLadder && (keys.has('ArrowUp') || keys.has('w'))) { p.isClimbing = true; p.vy = -CLIMB_SPEED; }
                    else if (onLadder && (keys.has('ArrowDown') || keys.has('s'))) { p.isClimbing = true; p.vy = CLIMB_SPEED; }
                    else if (p.isClimbing) { p.vy = 0; if (!onLadder || Math.abs(p.vx) > 0.5) p.isClimbing = false; }
                    if (!p.isClimbing && !p.isJumping && (keys.has(' ') || (keys.has('ArrowUp') || keys.has('w')) && !onLadder)) { p.vy = JUMP_FORCE; p.isJumping = true; sounds.playJump(); }
                    p.update();
                    platformsRef.current.forEach(plat => {
                        const top = plat.y + Math.tan(plat.angle) * (p.x + p.width/2 - plat.x);
                        if (p.vy >= 0 && p.x + p.width > plat.x && p.x < plat.x + plat.width && p.y + p.height >= top && p.y + p.height <= top + 15) {
                            p.y = top - p.height; p.vy = 0; p.isJumping = false;
                            if (!keys.has('ArrowUp') && !keys.has('ArrowDown')) p.isClimbing = false;
                        }
                    });
                    if (time - lastSpawnRef.current > 2000) { lipsticksRef.current.push(new Lipstick(80, 80, 1)); lastSpawnRef.current = time; }
                    lipsticksRef.current.forEach(l => {
                        l.update();
                        platformsRef.current.forEach(plat => {
                            const top = plat.y + Math.tan(plat.angle) * (l.x - plat.x);
                            if (l.vy >= 0 && l.x > plat.x && l.x < plat.x + plat.width && l.y + l.radius >= top && l.y + l.radius <= top + 15) { l.y = top - l.radius; l.vy = 0; l.vx += plat.angle * 1.8; }
                        });
                        const dist = Math.hypot((p.x + p.width/2) - l.x, (p.y + p.height/2) - l.y);
                        if (dist < p.width/2 + l.radius - 2) { if (p.hasHammer) { l.active = false; setScore(s => s + 500); sounds.playSmash(); } else { sounds.playDeath(); setLives(l => l - 1); if (lives <= 1) setGameState('GAMEOVER'); else p.reset(); } }
                    });
                    lipsticksRef.current = lipsticksRef.current.filter(l => l.active);
                    powerUpsRef.current.forEach(pu => {
                        if (pu.active && p.x < pu.x + pu.width && p.x + p.width > pu.x && p.y < pu.y + pu.height && p.y + p.height > pu.y) { pu.active = false; sounds.playScore(); if (pu.type === 'HEART') { p.hasHammer = true; p.hammerTimer = 400; } else setScore(s => s + 300); }
                    });
                    if (p.y < 90 && p.x > 140 && p.x < 320) { setScore(s => s + bonus); setGameState('WON'); sounds.playWin(); }
                    ctx.fillStyle = COLORS.BACKGROUND; ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
                    platformsRef.current.forEach(plat => {
                        ctx.save(); ctx.translate(plat.x, plat.y); ctx.rotate(plat.angle);
                        for (let bx = 0; bx < plat.width; bx += 16) { ctx.fillStyle = (bx / 16) % 2 === 0 ? COLORS.PLATFORM : COLORS.PLATFORM_LIGHT; ctx.fillRect(bx, 0, 16, plat.height); }
                        ctx.restore();
                    });
                    laddersRef.current.forEach(lad => { ctx.strokeStyle = COLORS.LADDER; ctx.strokeRect(lad.x, lad.y, lad.width, lad.height); });
                    // Goal Barbie
                    ctx.save(); ctx.translate(260, 45); const px = 2; ctx.fillStyle = COLORS.BARBIE_DRESS; ctx.beginPath(); ctx.moveTo(-px * 2, -2); ctx.lineTo(px * 2, -2); ctx.lineTo(px * 6, 8); ctx.lineTo(-px * 6, 8); ctx.fill(); ctx.restore();
                    powerUpsRef.current.forEach(pu => pu.draw(ctx)); lipsticksRef.current.forEach(l => l.draw(ctx)); p.draw(ctx);
                    requestAnimationFrame(loop);
                };
                requestAnimationFrame(loop);
            }, [gameState]);

            useEffect(() => {
                const down = (e) => keysRef.current.add(e.key); const up = (e) => keysRef.current.delete(e.key);
                window.addEventListener('keydown', down); window.addEventListener('keyup', up);
                return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
            }, []);

            return React.createElement('div', { className: 'flex flex-col items-center justify-center h-screen' },
                React.createElement('div', { className: 'w-[448px] flex justify-between bg-white/50 p-2' },
                    React.createElement('div', null, '1UP-' + score.toString().padStart(6, '0'), React.createElement('br'), 'LIVES ' + lives),
                    React.createElement('div', null, 'BONUS ' + bonus)
                ),
                React.createElement('div', { className: 'relative border-8 border-white' },
                    React.createElement('canvas', { ref: canvasRef, width: GAME_WIDTH, height: GAME_HEIGHT, className: 'bg-white' }),
                    gameState === 'START' && React.createElement('div', { className: 'absolute inset-0 bg-white/95 flex flex-col items-center justify-center' },
                        React.createElement('h1', { className: 'text-2xl font-bold text-pink-500 mb-4' }, "KEN'S RESCUE"),
                        React.createElement('button', { onClick: () => { sounds.init(); initLevel(); setGameState('PLAYING'); }, className: 'bg-pink-500 text-white px-8 py-2 rounded-full font-bold' }, 'PLAY')
                    ),
                    gameState === 'GAMEOVER' && React.createElement('div', { className: 'absolute inset-0 bg-white/90 flex flex-col items-center justify-center' }, React.createElement('h2', { className: 'text-4xl font-bold' }, 'GAME OVER'), React.createElement('button', { onClick: () => setGameState('START'), className: 'bg-black text-white px-4 py-2 mt-4' }, 'RETRY'))
                )
            );
        };

        const root = ReactDOM.createRoot(document.getElementById('root'));
        root.render(React.createElement(App));
    </script>
</body>
</html>`;
}
