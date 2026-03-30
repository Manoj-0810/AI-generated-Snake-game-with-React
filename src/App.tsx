import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, SkipForward, SkipBack, Trophy, Volume2, VolumeX, Terminal, Activity, Zap } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// --- Constants & Types ---
const GRID_SIZE = 20;
const CELL_SIZE = 20; // Base size for calculation
const INITIAL_SNAKE = [{ x: 10, y: 10 }];
const INITIAL_DIRECTION = { x: 0, y: -1 };

type Difficulty = 'EASY' | 'MEDIUM' | 'HARD';

const SPEEDS: Record<Difficulty, number> = {
  EASY: 150,
  MEDIUM: 100,
  HARD: 60,
};

const TRACKS = [
  {
    id: 1,
    title: 'NEURAL_VOID.MP3',
    artist: 'CYBER_PUNK',
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
  },
  {
    id: 2,
    title: 'DATA_GHOST.WAV',
    artist: 'BIT_CRUSHER',
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3',
  },
  {
    id: 3,
    title: 'VOID_WALKER.OGG',
    artist: 'GLITCH_CORE',
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3',
  },
];

export default function App() {
  // --- Game State ---
  const [difficulty, setDifficulty] = useState<Difficulty>('MEDIUM');
  const [snake, setSnake] = useState(INITIAL_SNAKE);
  const [direction, setDirection] = useState(INITIAL_DIRECTION);
  const [food, setFood] = useState({ x: 15, y: 5 });
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [isGamePaused, setIsGamePaused] = useState(false);
  const [gameStarted, setGameStarted] = useState(false);
  const [trail, setTrail] = useState<{ x: number; y: number; opacity: number }[]>([]);
  const [glitchEffect, setGlitchEffect] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const lastDirectionRef = useRef(INITIAL_DIRECTION);
  const gameLoopRef = useRef<number>(null);
  const lastUpdateRef = useRef<number>(0);

  // --- Music Player State ---
  const [currentTrackIdx, setCurrentTrackIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);

  // --- Game Logic ---
  const spawnFood = useCallback((currentSnake: { x: number; y: number }[]) => {
    let newFood;
    while (true) {
      newFood = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE),
      };
      if (!currentSnake.some((segment) => segment.x === newFood.x && segment.y === newFood.y)) {
        break;
      }
    }
    setFood(newFood);
  }, []);

  const triggerGlitch = () => {
    setGlitchEffect(true);
    setTimeout(() => setGlitchEffect(false), 150);
  };

  const resetGame = () => {
    setSnake(INITIAL_SNAKE);
    setDirection(INITIAL_DIRECTION);
    lastDirectionRef.current = INITIAL_DIRECTION;
    setScore(0);
    setGameOver(false);
    setIsGamePaused(false);
    setGameStarted(true);
    setTrail([]);
    spawnFood(INITIAL_SNAKE);
    triggerGlitch();
  };

  const handleGameOver = () => {
    setGameOver(true);
    setGameStarted(false);
    triggerGlitch();
    if (score > highScore) {
      setHighScore(score);
    }
  };

  const update = useCallback((timestamp: number) => {
    if (gameOver || isGamePaused || !gameStarted) return;

    if (timestamp - lastUpdateRef.current < SPEEDS[difficulty]) {
      gameLoopRef.current = requestAnimationFrame(update);
      return;
    }
    lastUpdateRef.current = timestamp;

    setSnake((prev) => {
      const head = prev[0];
      const newHead = { x: head.x + direction.x, y: head.y + direction.y };

      // Update trail
      setTrail((t) => [
        { x: head.x, y: head.y, opacity: 1 },
        ...t.map(p => ({ ...p, opacity: p.opacity * 0.8 }))
      ].slice(0, 15));

      if (newHead.x < 0 || newHead.x >= GRID_SIZE || newHead.y < 0 || newHead.y >= GRID_SIZE) {
        handleGameOver();
        return prev;
      }

      if (prev.some((segment) => segment.x === newHead.x && segment.y === newHead.y)) {
        handleGameOver();
        return prev;
      }

      const newSnake = [newHead, ...prev];

      if (newHead.x === food.x && newHead.y === food.y) {
        setScore((s) => s + 10);
        spawnFood(newSnake);
        triggerGlitch();
      } else {
        newSnake.pop();
      }

      lastDirectionRef.current = direction;
      return newSnake;
    });

    gameLoopRef.current = requestAnimationFrame(update);
  }, [direction, food, gameOver, isGamePaused, gameStarted, spawnFood, difficulty, score, highScore]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const cellSize = w / GRID_SIZE;

    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, w, h);

    // Trail
    trail.forEach((t) => {
      ctx.fillStyle = `rgba(255, 0, 255, ${t.opacity * 0.4})`;
      ctx.fillRect(t.x * cellSize + 2, t.y * cellSize + 2, cellSize - 4, cellSize - 4);
    });

    // Food
    ctx.fillStyle = '#ff00ff';
    ctx.shadowBlur = 10;
    ctx.shadowColor = '#ff00ff';
    ctx.fillRect(food.x * cellSize + 4, food.y * cellSize + 4, cellSize - 8, cellSize - 8);
    ctx.shadowBlur = 0;

    // Snake
    snake.forEach((segment, i) => {
      ctx.fillStyle = i === 0 ? '#00ffff' : 'rgba(0, 255, 255, 0.6)';
      ctx.fillRect(segment.x * cellSize + 1, segment.y * cellSize + 1, cellSize - 2, cellSize - 2);
      
      if (i === 0) {
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.strokeRect(segment.x * cellSize + 4, segment.y * cellSize + 4, cellSize - 8, cellSize - 8);
      }
    });

    if (glitchEffect) {
      ctx.fillStyle = 'rgba(255, 0, 0, 0.2)';
      ctx.fillRect(Math.random() * w, 0, Math.random() * 50, h);
      ctx.fillStyle = 'rgba(0, 0, 255, 0.2)';
      ctx.fillRect(0, Math.random() * h, w, Math.random() * 50);
    }
  }, [snake, food, trail, glitchEffect]);

  useEffect(() => {
    gameLoopRef.current = requestAnimationFrame(update);
    return () => { if (gameLoopRef.current) cancelAnimationFrame(gameLoopRef.current); };
  }, [update]);

  useEffect(() => { draw(); }, [draw]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((!gameStarted || gameOver) && e.key === 'Enter') { resetGame(); return; }
      if (!gameStarted || gameOver) return;

      const lastDir = lastDirectionRef.current;
      switch (e.key.toLowerCase()) {
        case 'arrowup': case 'w': if (lastDir.y !== 1) setDirection({ x: 0, y: -1 }); break;
        case 'arrowdown': case 's': if (lastDir.y !== -1) setDirection({ x: 0, y: 1 }); break;
        case 'arrowleft': case 'a': if (lastDir.x !== 1) setDirection({ x: -1, y: 0 }); break;
        case 'arrowright': case 'd': if (lastDir.x !== -1) setDirection({ x: 1, y: 0 }); break;
        case ' ': setIsGamePaused((p) => !p); break;
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameStarted, gameOver]);

  // --- Music Player Logic ---
  const togglePlay = () => setIsPlaying(!isPlaying);
  const nextTrack = () => setCurrentTrackIdx((i) => (i + 1) % TRACKS.length);
  const prevTrack = () => setCurrentTrackIdx((i) => (i - 1 + TRACKS.length) % TRACKS.length);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = 0.5;
      if (isPlaying) { audioRef.current.play().catch(() => {}); } 
      else { audioRef.current.pause(); }
    }
  }, [isPlaying, currentTrackIdx]);

  return (
    <div className="min-h-screen relative flex flex-col items-center justify-center p-4 overflow-hidden">
      {/* Background Effects */}
      <div className="absolute inset-0 static-noise pointer-events-none" />
      <div className="absolute inset-0 crt-lines pointer-events-none" />
      <div className="scanline-glitch" />

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative z-10 w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8"
      >
        {/* Left Column: Stats & Controls */}
        <div className="lg:col-span-3 flex flex-col gap-6">
          <div className="pixel-border bg-black/80 p-6 flex flex-col gap-4">
            <div className="flex items-center gap-2 text-neon-magenta">
              <Terminal size={18} />
              <span className="font-pixel text-[10px]">SYSTEM_STATS</span>
            </div>
            <div className="flex flex-col">
              <span className="font-mono text-xs opacity-60">SCORE</span>
              <span className="font-pixel text-2xl text-neon-cyan">{score.toString().padStart(5, '0')}</span>
            </div>
            <div className="flex flex-col">
              <span className="font-mono text-xs opacity-60">HIGH_SCORE</span>
              <span className="font-pixel text-lg text-neon-magenta">{highScore.toString().padStart(5, '0')}</span>
            </div>
          </div>

          <div className="pixel-border bg-black/80 p-6 flex flex-col gap-4">
            <span className="font-pixel text-[10px] text-neon-magenta">DIFFICULTY</span>
            <div className="flex flex-col gap-2">
              {(['EASY', 'MEDIUM', 'HARD'] as Difficulty[]).map((d) => (
                <button
                  key={d}
                  onClick={() => !gameStarted && setDifficulty(d)}
                  className={`pixel-button ${difficulty === d ? 'bg-neon-cyan text-black' : ''}`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Center Column: Game Canvas */}
        <div className="lg:col-span-6 flex flex-col items-center gap-6">
          <h1 className="glitch-text font-pixel text-4xl text-center tracking-tighter" data-text="NEON_SNAKE.EXE">
            NEON_SNAKE.EXE
          </h1>

          <div className="relative pixel-border bg-black p-2 aspect-square w-full max-w-[500px]">
            <canvas 
              ref={canvasRef} 
              width={500} 
              height={500} 
              className="w-full h-full"
            />

            <AnimatePresence>
              {(!gameStarted || gameOver) && (
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 bg-black/90 flex flex-col items-center justify-center p-8 text-center"
                >
                  <h2 className="glitch-text font-pixel text-2xl mb-8" data-text={gameOver ? 'SYSTEM_CRASH' : 'INITIALIZE_CORE'}>
                    {gameOver ? 'SYSTEM_CRASH' : 'INITIALIZE_CORE'}
                  </h2>
                  <button 
                    onClick={resetGame}
                    className="pixel-button text-lg px-8 py-4"
                  >
                    {gameOver ? 'REBOOT_SYSTEM' : 'START_SEQUENCE'}
                  </button>
                  <p className="mt-8 font-mono text-[10px] opacity-40 uppercase tracking-widest">
                    [ WASD ] TO NAVIGATE // [ SPACE ] TO PAUSE
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Right Column: Music & Status */}
        <div className="lg:col-span-3 flex flex-col gap-6">
          <div className="pixel-border bg-black/80 p-6 flex flex-col gap-4">
            <div className="flex items-center gap-2 text-neon-magenta">
              <Zap size={18} />
              <span className="font-pixel text-[10px]">AUDIO_SYNC</span>
            </div>
            
            <div className="flex flex-col gap-2">
              <span className="font-mono text-[10px] text-neon-cyan truncate">{TRACKS[currentTrackIdx].title}</span>
              <div className="flex items-center justify-between">
                <div className="flex gap-2">
                  <button onClick={prevTrack} className="text-neon-cyan hover:text-white transition-colors"><SkipBack size={16} /></button>
                  <button onClick={togglePlay} className="text-neon-cyan hover:scale-110 transition-transform">
                    {isPlaying ? <Pause size={20} /> : <Play size={20} />}
                  </button>
                  <button onClick={nextTrack} className="text-neon-cyan hover:text-white transition-colors"><SkipForward size={16} /></button>
                </div>
                <button onClick={() => setIsMuted(!isMuted)} className="text-neon-cyan">
                  {isMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
                </button>
              </div>
            </div>

            <div className="flex gap-1 h-8 items-end">
              {Array.from({ length: 15 }).map((_, i) => (
                <motion.div 
                  key={i}
                  animate={{ height: isPlaying ? [`${Math.random() * 100}%`, `${Math.random() * 100}%`] : '10%' }}
                  transition={{ duration: 0.5, repeat: Infinity }}
                  className="flex-1 bg-neon-magenta/40"
                />
              ))}
            </div>
          </div>

          <div className="pixel-border bg-black/80 p-6 flex flex-col gap-4">
            <div className="flex items-center gap-2 text-neon-magenta">
              <Activity size={18} />
              <span className="font-pixel text-[10px]">SYSTEM_LOG</span>
            </div>
            <div className="font-mono text-[9px] flex flex-col gap-1 opacity-60">
              <span>{'>'} MEMORY_LOAD: 42%</span>
              <span>{'>'} GRID_SYNC: OK</span>
              <span>{'>'} ENTITY_COUNT: {snake.length}</span>
              <motion.span 
                animate={{ opacity: [1, 0] }}
                transition={{ duration: 0.5, repeat: Infinity }}
              >
                {'>'} AWAITING_INPUT_
              </motion.span>
            </div>
          </div>
        </div>
      </motion.div>

      <audio ref={audioRef} src={TRACKS[currentTrackIdx].url} onEnded={nextTrack} muted={isMuted} />
    </div>
  );
}
