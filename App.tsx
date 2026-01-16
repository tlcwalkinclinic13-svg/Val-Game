
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { GameState, Rect, Platform } from './types';
import { COLORS, GAME_WIDTH, GAME_HEIGHT, JUMP_FORCE, MOVE_SPEED, CLIMB_SPEED } from './constants';
import { Player, Lipstick, PowerUp } from './GameClasses';
import { sounds } from './SoundManager';
import { generateStandaloneHTML } from './ExportUtility';

const App: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [gameState, setGameState] = useState<GameState>('START');
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [bonus, setBonus] = useState(5000);
  const [copied, setCopied] = useState(false);
  
  const playerRef = useRef(new Player());
  const lipsticksRef = useRef<Lipstick[]>([]);
  const powerUpsRef = useRef<PowerUp[]>([]);
  const platformsRef = useRef<Platform[]>([]);
  const laddersRef = useRef<Rect[]>([]);
  const keysRef = useRef<Set<string>>(new Set());
  const lastSpawnRef = useRef(0);

  const initLevel = useCallback(() => {
    const platforms: Platform[] = [
      { x: 0, y: GAME_HEIGHT - 40, width: GAME_WIDTH, height: 16, angle: 0 },
      { x: 0, y: GAME_HEIGHT - 110, width: GAME_WIDTH - 60, height: 12, angle: 0.038 },
      { x: 60, y: GAME_HEIGHT - 180, width: GAME_WIDTH - 60, height: 12, angle: -0.038 },
      { x: 0, y: GAME_HEIGHT - 250, width: GAME_WIDTH - 60, height: 12, angle: 0.038 },
      { x: 60, y: GAME_HEIGHT - 320, width: GAME_WIDTH - 60, height: 12, angle: -0.038 },
      { x: 0, y: GAME_HEIGHT - 390, width: GAME_WIDTH - 60, height: 12, angle: 0.038 },
      { x: 140, y: 80, width: 180, height: 12, angle: 0 }, 
    ];

    const lw = 32; 
    const ladders: Rect[] = [
      { x: 340, y: GAME_HEIGHT - 110, width: lw, height: 70 },
      { x: 160, y: GAME_HEIGHT - 110, width: lw, height: 70 }, 
      { x: 80, y: GAME_HEIGHT - 180, width: lw, height: 70 },
      { x: 240, y: GAME_HEIGHT - 180, width: lw, height: 70 }, 
      { x: 340, y: GAME_HEIGHT - 250, width: lw, height: 70 },
      { x: 140, y: GAME_HEIGHT - 250, width: lw, height: 70 }, 
      { x: 80, y: GAME_HEIGHT - 320, width: lw, height: 70 },
      { x: 220, y: GAME_HEIGHT - 320, width: lw, height: 70 }, 
      { x: 340, y: GAME_HEIGHT - 390, width: lw, height: 70 },
      { x: 100, y: GAME_HEIGHT - 390, width: lw, height: 70 }, 
      { x: 208, y: 80, width: lw, height: 60 },
    ];

    platformsRef.current = platforms;
    laddersRef.current = ladders;
    powerUpsRef.current = pUps;
    lipsticksRef.current = [];
    playerRef.current.reset();
    setBonus(5000);
  }, []);

  const startGame = () => {
    sounds.init();
    initLevel();
    setScore(0);
    setLives(3);
    setGameState('PLAYING');
  };

  const pUps: PowerUp[] = [
    new PowerUp(400, GAME_HEIGHT - 140, 'HEART'),
    new PowerUp(30, GAME_HEIGHT - 280, 'HEART'),
    new PowerUp(200, GAME_HEIGHT - 80, 'ROSE'),
    new PowerUp(350, GAME_HEIGHT - 210, 'ROSE'),
  ];

  const handleDeath = () => {
    sounds.playDeath();
    setLives(prev => {
        if (prev <= 1) {
            setGameState('GAMEOVER');
            return 0;
        }
        playerRef.current.reset();
        lipsticksRef.current = [];
        return prev - 1;
    });
  };

  const copyToClipboard = () => {
    const html = generateStandaloneHTML();
    navigator.clipboard.writeText(html).then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    });
  };

  useEffect(() => {
    if (gameState !== 'PLAYING') return;
    const timer = setInterval(() => {
      setBonus(b => Math.max(0, b - 100));
    }, 1000);
    return () => clearInterval(timer);
  }, [gameState]);

  useEffect(() => {
    if (gameState !== 'PLAYING') return;

    let animationFrameId: number;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const loop = (time: number) => {
      const p = playerRef.current;
      const keys = keysRef.current;

      p.vx = 0;
      if (keys.has('ArrowLeft') || keys.has('a')) { p.vx = -MOVE_SPEED; p.facing = -1; }
      if (keys.has('ArrowRight') || keys.has('d')) { p.vx = MOVE_SPEED; p.facing = 1; }

      const onLadder = laddersRef.current.some(l => 
        p.x + p.width/2 > l.x && p.x + p.width/2 < l.x + l.width &&
        p.y + p.height > l.y - 12 && p.y < l.y + l.height + 12
      );

      if (onLadder && (keys.has('ArrowUp') || keys.has('w'))) {
        p.isClimbing = true; p.vy = -CLIMB_SPEED;
      } else if (onLadder && (keys.has('ArrowDown') || keys.has('s'))) {
        p.isClimbing = true; p.vy = CLIMB_SPEED;
      } else if (p.isClimbing) {
        p.vy = 0;
        // Auto-exit if we are horizontal off the ladder or at the ends
        if (!onLadder || Math.abs(p.vx) > 0.5) p.isClimbing = false;
      }

      if (!p.isClimbing && p.isJumping === false && (keys.has(' ') || (keys.has('ArrowUp') || keys.has('w')) && !onLadder)) {
        p.vy = JUMP_FORCE;
        p.isJumping = true;
        sounds.playJump();
      }

      p.update();

      platformsRef.current.forEach(plat => {
        const angleY = Math.tan(plat.angle) * (p.x + p.width / 2 - plat.x);
        const top = plat.y + angleY;
        if (p.vy >= 0 && p.x + p.width > plat.x && p.x < plat.x + plat.width &&
            p.y + p.height >= top && p.y + p.height <= top + 15) {
          p.y = top - p.height;
          p.vy = 0;
          p.isJumping = false;
          // Only stop climbing if we aren't actively trying to climb further
          if (!keys.has('ArrowUp') && !keys.has('w') && !keys.has('ArrowDown') && !keys.has('s')) {
            p.isClimbing = false;
          }
        }
      });

      if (time - lastSpawnRef.current > 2000) {
        lipsticksRef.current.push(new Lipstick(80, 80, 1));
        lastSpawnRef.current = time;
      }

      lipsticksRef.current.forEach(l => {
        l.update();
        if (!l.isFallingDownLadder) {
          const overLadder = laddersRef.current.find(lad => 
            l.x > lad.x && l.x < lad.x + lad.width &&
            Math.abs(l.y + l.radius - lad.y) < 10
          );
          if (overLadder && Math.random() < 0.12) { 
             l.isFallingDownLadder = true;
             l.ladderX = overLadder.x + overLadder.width / 2;
             l.vy = 3.0;
             l.vx = 0;
          }
        }
        platformsRef.current.forEach(plat => {
          const angleY = Math.tan(plat.angle) * (l.x - plat.x);
          const top = plat.y + angleY;
          if (l.vy >= 0 && l.x > plat.x && l.x < plat.x + plat.width &&
              l.y + l.radius >= top && l.y + l.radius <= top + 15) {
            if (l.isFallingDownLadder) {
              l.isFallingDownLadder = false;
              l.vx = (Math.random() > 0.5 ? 2.5 : -2.5);
            }
            l.y = top - l.radius;
            l.vy = 0;
            const slopeForce = plat.angle * 1.8;
            l.vx += slopeForce;
            const maxRoll = 4.0;
            if (Math.abs(l.vx) > maxRoll) l.vx = Math.sign(l.vx) * maxRoll;
          }
        });
        const dx = (p.x + p.width/2) - l.x;
        const dy = (p.y + p.height/2) - l.y;
        const dist = Math.sqrt(dx*dx + dy*dy);
        if (dist < p.width/2 + l.radius - 2) {
          if (p.hasHammer) {
            l.active = false;
            setScore(s => s + 500);
            sounds.playSmash();
          } else {
            handleDeath();
          }
        }
      });
      lipsticksRef.current = lipsticksRef.current.filter(l => l.active);

      powerUpsRef.current.forEach(pu => {
        if (!pu.active) return;
        if (p.x < pu.x + pu.width && p.x + p.width > pu.x &&
            p.y < pu.y + pu.height && p.y + p.height > pu.y) {
          pu.active = false;
          sounds.playScore();
          if (pu.type === 'HEART') {
            p.hasHammer = true;
            p.hammerTimer = 400; 
          } else {
            setScore(s => s + 300);
          }
        }
      });

      if (p.y < 90 && p.x > 140 && p.x < 320) {
        setScore(s => s + bonus);
        setGameState('WON');
        sounds.playWin();
      }

      ctx.fillStyle = COLORS.BACKGROUND;
      ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

      ctx.fillStyle = '#FFB7CE33';
      const tileSize = 32;
      for (let x = 0; x < GAME_WIDTH; x += tileSize) {
        for (let y = 0; y < GAME_HEIGHT; y += tileSize) {
          if ((x / tileSize + y / tileSize) % 2 === 0) {
            ctx.fillRect(x, y, tileSize, tileSize);
          }
        }
      }

      platformsRef.current.forEach(plat => {
        ctx.save();
        ctx.translate(plat.x, plat.y);
        ctx.rotate(plat.angle);
        const blockW = 16;
        for (let bx = 0; bx < plat.width; bx += blockW) {
          ctx.fillStyle = (bx / blockW) % 2 === 0 ? COLORS.PLATFORM : COLORS.PLATFORM_LIGHT;
          ctx.fillRect(bx, 0, blockW, plat.height);
          ctx.strokeStyle = '#00000022';
          ctx.lineWidth = 1;
          ctx.strokeRect(bx, 0, blockW, plat.height);
        }
        ctx.restore();
      });

      laddersRef.current.forEach(lad => {
        ctx.strokeStyle = COLORS.LADDER;
        ctx.lineWidth = 4;
        ctx.strokeRect(lad.x, lad.y, lad.width, lad.height);
        ctx.lineWidth = 2;
        for(let ly = lad.y + 8; ly < lad.y + lad.height; ly += 12) {
            ctx.beginPath(); 
            ctx.moveTo(lad.x, ly); 
            ctx.lineTo(lad.x + lad.width, ly); 
            ctx.stroke();
        }
      });

      // Goal Character: BARBIE
      ctx.save();
      const goalX = 260;
      const goalY = 45;
      ctx.translate(goalX, goalY);
      const px = 2;
      ctx.fillStyle = '#ffdbac';
      ctx.fillRect(-px, 6, px, 10);
      ctx.fillRect(px, 6, px, 10);
      ctx.fillStyle = COLORS.BARBIE_DRESS;
      ctx.beginPath();
      ctx.moveTo(-px * 2, -2);
      ctx.lineTo(px * 2, -2);
      ctx.lineTo(px * 6, 8);
      ctx.lineTo(-px * 6, 8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-px * 2, -10, px * 4, 8);
      ctx.fillStyle = '#ffdbac';
      ctx.fillRect(-px * 2, -20, px * 4, px * 4);
      ctx.fillStyle = '#FFD700';
      ctx.fillRect(-px * 2, -21, px * 4.5, px * 2);
      ctx.save();
      ctx.translate(-px * 2, -19);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-px * 6, -px * 2, -px * 5, px * 6);
      ctx.lineTo(-px * 2, px * 5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      ctx.restore();
      
      ctx.save();
      const mogulX = 60 + Math.sin(time/600) * 20;
      ctx.translate(mogulX, 45);
      ctx.fillStyle = COLORS.MOGUL_SUIT;
      ctx.fillRect(-12, 10, 24, 28);
      ctx.fillStyle = '#e5c298';
      ctx.fillRect(-8, -4, 16, 14);
      ctx.fillStyle = '#000';
      ctx.fillRect(-10, 2, 20, 3);
      ctx.restore();

      powerUpsRef.current.forEach(pu => pu.draw(ctx));
      lipsticksRef.current.forEach(l => l.draw(ctx));
      p.draw(ctx);

      animationFrameId = requestAnimationFrame(loop);
    };

    animationFrameId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animationFrameId);
  }, [gameState, initLevel, bonus]);

  useEffect(() => {
    const down = (e: KeyboardEvent) => keysRef.current.add(e.key);
    const up = (e: KeyboardEvent) => keysRef.current.delete(e.key);
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);

  const handleTouch = (key: string, isDown: boolean) => {
    if (isDown) keysRef.current.add(key);
    else keysRef.current.delete(key);
  };

  return (
    <div className="flex flex-col items-center justify-center h-screen w-screen overflow-hidden bg-[#FFD1DC] text-[#E0218A] font-mono">
      <div className="w-[448px] max-w-full flex justify-between px-2 mb-1 z-10 text-sm font-bold bg-white/50 py-1 border-b-2 border-[#E0218A]">
        <div className="flex flex-col">
          <span>1UP-{score.toString().padStart(6, '0')}</span>
          <span>LIVES {lives}</span>
        </div>
        <div className="flex flex-col text-right">
          <span>TOP-{score.toString().padStart(6, '0')}</span>
          <span className="text-pink-600">BONUS {bonus}</span>
        </div>
      </div>

      <div className="relative border-8 border-white shadow-2xl rounded-lg">
        <canvas 
          ref={canvasRef} 
          width={GAME_WIDTH} 
          height={GAME_HEIGHT}
          className="max-h-[80vh] max-w-[95vw] bg-white block"
        />

        {gameState === 'START' && (
          <div className="absolute inset-0 bg-white/95 flex flex-col items-center justify-center p-8 text-center border-4 border-pink-500 rounded">
            <h1 className="text-3xl font-bold text-pink-600 mb-6 tracking-tighter uppercase italic">Ken's Valentine Rescue</h1>
            <div className="bg-pink-100 p-4 border-2 border-pink-400 mb-8 rounded shadow-inner">
              <p className="text-xs leading-loose text-pink-800 uppercase font-bold">
                Ken, save Barbie from the Mogul!<br/>
                Climb the ladders to reach the top.<br/>
                Smash obstacles with the Heart Hammer.<br/>
                <br/>
                Arrows: Move/Climb<br/>
                Space/Up: Jump
              </p>
            </div>
            <div className="flex flex-col gap-2">
                <button 
                  onClick={startGame}
                  className="bg-pink-500 hover:bg-pink-400 text-white px-10 py-3 rounded-full text-xl font-black transition-all border-b-4 border-pink-700 active:border-b-0"
                >
                  PLAY GAME
                </button>
                <button 
                  onClick={copyToClipboard}
                  className="text-[10px] text-pink-400 hover:text-pink-600 uppercase font-bold tracking-widest mt-2"
                >
                  {copied ? "COPIED TO CLIPBOARD!" : "EXPORT STANDALONE HTML"}
                </button>
            </div>
          </div>
        )}

        {gameState === 'WON' && (
          <div className="absolute inset-0 bg-pink-400/95 flex flex-col items-center justify-center p-8 text-center animate-in zoom-in duration-300">
            <h2 className="text-4xl font-black text-white mb-2 drop-shadow-lg">FABULOUS!</h2>
            <div className="text-6xl my-4">💕</div>
            <p className="text-xl font-bold text-white mb-8 uppercase tracking-widest italic drop-shadow-md">"Will you be my Valentine?"</p>
            <button 
              onClick={startGame}
              className="bg-white text-pink-600 px-12 py-4 rounded-full text-2xl font-black shadow-xl hover:bg-gray-100 transition-transform active:scale-95 border-2 border-pink-600"
            >
              YES!
            </button>
          </div>
        )}

        {gameState === 'GAMEOVER' && (
          <div className="absolute inset-0 bg-white/90 flex flex-col items-center justify-center p-8 text-center border-4 border-pink-600">
            <h2 className="text-5xl font-black text-pink-600 mb-4 tracking-tighter">OH NO!</h2>
            <p className="text-xl mb-8 font-bold text-pink-800">SCORE: {score}</p>
            <button 
              onClick={startGame}
              className="bg-pink-600 hover:bg-pink-500 text-white px-10 py-3 rounded text-xl font-bold border-b-4 border-pink-900"
            >
              TRY AGAIN
            </button>
          </div>
        )}
      </div>

      <div className="mt-4 flex w-full max-w-[400px] justify-between px-4 sm:hidden pb-4">
        <div className="grid grid-cols-3 gap-1">
          <div />
          <button className="w-14 h-14 bg-white/80 rounded border-2 border-pink-300 active:bg-pink-200 text-2xl" onPointerDown={() => handleTouch('ArrowUp', true)} onPointerUp={() => handleTouch('ArrowUp', false)}>↑</button>
          <div />
          <button className="w-14 h-14 bg-white/80 rounded border-2 border-pink-300 active:bg-pink-200 text-2xl" onPointerDown={() => handleTouch('ArrowLeft', true)} onPointerUp={() => handleTouch('ArrowLeft', false)}>←</button>
          <button className="w-14 h-14 bg-white/80 rounded border-2 border-pink-300 active:bg-pink-200 text-2xl" onPointerDown={() => handleTouch('ArrowDown', true)} onPointerUp={() => handleTouch('ArrowDown', false)}>↓</button>
          <button className="w-14 h-14 bg-white/80 rounded border-2 border-pink-300 active:bg-pink-200 text-2xl" onPointerDown={() => handleTouch('ArrowRight', true)} onPointerUp={() => handleTouch('ArrowRight', false)}>→</button>
        </div>
        <button className="w-24 h-24 bg-pink-600 rounded-full border-4 border-pink-200 active:bg-pink-400 text-white font-black text-xl shadow-lg" onPointerDown={() => handleTouch(' ', true)} onPointerUp={() => handleTouch(' ', false)}>JUMP</button>
      </div>

      <footer className="mt-2 text-[10px] text-pink-400 uppercase tracking-widest font-bold">
        Ken's Valentine Rescue © 1984 
      </footer>
    </div>
  );
};

export default App;
