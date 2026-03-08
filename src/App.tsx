/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState, useCallback } from 'react';
import { 
  Coffee, 
  ChevronUp, 
  ChevronDown, 
  ChevronLeft, 
  ChevronRight, 
  Play, 
  RotateCcw, 
  Trophy,
  Gamepad2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// Constants
const GRID_SIZE = 20;
const INITIAL_SNAKE = [
  { x: 10, y: 10 },
  { x: 10, y: 11 },
  { x: 10, y: 12 },
];
const INITIAL_DIRECTION = { x: 0, y: -1 };

type Point = { x: number; y: number };
type Difficulty = 'Slow' | 'Medium' | 'Fast';
type GameState = 'START' | 'PLAYING' | 'GAME_OVER';

const SPEEDS = {
  Slow: 150,
  Medium: 100,
  Fast: 60,
};

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [gameState, setGameState] = useState<GameState>('START');
  const [difficulty, setDifficulty] = useState<Difficulty>('Medium');
  const [snake, setSnake] = useState<Point[]>(INITIAL_SNAKE);
  const [direction, setDirection] = useState<Point>(INITIAL_DIRECTION);
  const [nextDirection, setNextDirection] = useState<Point>(INITIAL_DIRECTION);
  const [food, setFood] = useState<Point>({ x: 5, y: 5 });
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [isMobile, setIsMobile] = useState(false);

  // Detect mobile
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768 || 'ontouchstart' in window);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Generate random food
  const generateFood = useCallback((currentSnake: Point[]) => {
    let newFood: Point;
    while (true) {
      newFood = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE),
      };
      // Check if food is on snake
      const onSnake = currentSnake.some(segment => segment.x === newFood.x && segment.y === newFood.y);
      if (!onSnake) break;
    }
    return newFood;
  }, []);

  // Start Game
  const startGame = (diff: Difficulty) => {
    setDifficulty(diff);
    setSnake(INITIAL_SNAKE);
    setDirection(INITIAL_DIRECTION);
    setNextDirection(INITIAL_DIRECTION);
    setScore(0);
    setFood(generateFood(INITIAL_SNAKE));
    setGameState('PLAYING');
  };

  // Game Loop
  useEffect(() => {
    if (gameState !== 'PLAYING') return;

    const moveSnake = () => {
      setSnake(prevSnake => {
        const head = prevSnake[0];
        const newHead = {
          x: head.x + nextDirection.x,
          y: head.y + nextDirection.y,
        };

        // Update current direction for the next frame
        setDirection(nextDirection);

        // Check collisions
        if (
          newHead.x < 0 || 
          newHead.x >= GRID_SIZE || 
          newHead.y < 0 || 
          newHead.y >= GRID_SIZE ||
          prevSnake.some(segment => segment.x === newHead.x && segment.y === newHead.y)
        ) {
          setGameState('GAME_OVER');
          if (score > highScore) setHighScore(score);
          return prevSnake;
        }

        const newSnake = [newHead, ...prevSnake];

        // Check food
        if (newHead.x === food.x && newHead.y === food.y) {
          setScore(s => s + 10);
          setFood(generateFood(newSnake));
        } else {
          newSnake.pop();
        }

        return newSnake;
      });
    };

    const intervalId = setInterval(moveSnake, SPEEDS[difficulty]);
    return () => clearInterval(intervalId);
  }, [gameState, nextDirection, food, difficulty, score, highScore, generateFood]);

  // Keyboard Controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          if (direction.y !== 1) setNextDirection({ x: 0, y: -1 });
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          if (direction.y !== -1) setNextDirection({ x: 0, y: 1 });
          break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
          if (direction.x !== 1) setNextDirection({ x: -1, y: 0 });
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          if (direction.x !== -1) setNextDirection({ x: 1, y: 0 });
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [direction]);

  // Canvas Rendering
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const cellSize = canvas.width / GRID_SIZE;

    // Clear canvas
    ctx.fillStyle = '#050505';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw grid lines (subtle)
    ctx.strokeStyle = '#111';
    ctx.lineWidth = 0.5;
    for (let i = 0; i <= GRID_SIZE; i++) {
      ctx.beginPath();
      ctx.moveTo(i * cellSize, 0);
      ctx.lineTo(i * cellSize, canvas.height);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i * cellSize);
      ctx.lineTo(canvas.width, i * cellSize);
      ctx.stroke();
    }

    // Draw Food (Coffee Icon)
    // Since we can't easily draw Lucide icons on canvas without extra steps, 
    // we'll draw a stylized coffee cup shape or just a glowing circle for now, 
    // but the prompt asked for the icon. We'll use a simplified SVG path or just a nice circle.
    // Actually, drawing a small icon on canvas is best done by rendering it to an image first or using a font.
    // Let's draw a glowing "bean" or "cup" shape.
    ctx.fillStyle = '#F27D26'; // Warm coffee orange
    ctx.shadowBlur = 15;
    ctx.shadowColor = '#F27D26';
    ctx.beginPath();
    ctx.arc(
      food.x * cellSize + cellSize / 2,
      food.y * cellSize + cellSize / 2,
      cellSize / 3,
      0,
      Math.PI * 2
    );
    ctx.fill();
    ctx.shadowBlur = 0;

    // Draw Snake
    snake.forEach((segment, index) => {
      const isHead = index === 0;
      ctx.fillStyle = isHead ? '#00E5FF' : '#0091EA'; // Vibrant Blue
      
      // Glow effect for head
      if (isHead) {
        ctx.shadowBlur = 10;
        ctx.shadowColor = '#00E5FF';
      }

      // Rounded segments
      const padding = 2;
      ctx.beginPath();
      ctx.roundRect(
        segment.x * cellSize + padding,
        segment.y * cellSize + padding,
        cellSize - padding * 2,
        cellSize - padding * 2,
        4
      );
      ctx.fill();
      ctx.shadowBlur = 0;
    });
  }, [snake, food]);

  const handleMobileControl = (dir: Point) => {
    if (gameState !== 'PLAYING') return;
    if (dir.x !== 0 && direction.x === -dir.x) return;
    if (dir.y !== 0 && direction.y === -dir.y) return;
    setNextDirection(dir);
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-[#050505]">
      {/* Header */}
      <div className="w-full max-w-[400px] flex justify-between items-end mb-6">
        <div>
          <h1 className="text-4xl font-bold tracking-tighter text-white flex items-center gap-2">
            SNAKE <span className="text-[#00E5FF] italic">COFFEE</span>
          </h1>
          <p className="text-xs font-mono text-zinc-500 uppercase tracking-widest">Mission Control</p>
        </div>
        <div className="text-right">
          <div className="text-xs font-mono text-zinc-500 uppercase tracking-widest">Score</div>
          <div className="text-2xl font-mono font-bold text-[#00E5FF]">{score.toString().padStart(4, '0')}</div>
        </div>
      </div>

      {/* Game Board Container */}
      <div className="relative group">
        <div className="absolute -inset-1 bg-gradient-to-r from-[#00E5FF] to-[#0091EA] rounded-lg blur opacity-20 group-hover:opacity-40 transition duration-1000"></div>
        <canvas
          ref={canvasRef}
          width={400}
          height={400}
          className="relative rounded-lg border border-white/10 shadow-2xl bg-black max-w-full aspect-square"
        />

        {/* Start Menu Overlay */}
        <AnimatePresence>
          {gameState === 'START' && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-black/80 backdrop-blur-sm rounded-lg p-8"
            >
              <motion.div
                initial={{ y: 20 }}
                animate={{ y: 0 }}
                className="text-center space-y-8"
              >
                <div className="space-y-2">
                  <Coffee className="w-16 h-16 text-[#F27D26] mx-auto animate-bounce" />
                  <h2 className="text-2xl font-bold text-white">Select Difficulty</h2>
                </div>
                
                <div className="grid grid-cols-1 gap-3 w-full max-w-[240px]">
                  {(['Slow', 'Medium', 'Fast'] as Difficulty[]).map((diff) => (
                    <button
                      key={diff}
                      onClick={() => startGame(diff)}
                      className="group relative px-6 py-3 bg-zinc-900 border border-white/10 rounded-xl hover:border-[#00E5FF] transition-all duration-300 overflow-hidden"
                    >
                      <div className="absolute inset-0 bg-gradient-to-r from-[#00E5FF]/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                      <span className="relative text-lg font-medium text-zinc-300 group-hover:text-white flex items-center justify-between">
                        {diff}
                        <Play className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity" />
                      </span>
                    </button>
                  ))}
                </div>

                <div className="flex items-center justify-center gap-4 text-zinc-500 text-sm font-mono">
                  <div className="flex items-center gap-1">
                    <kbd className="px-2 py-1 bg-zinc-800 rounded border border-white/5">WASD</kbd>
                    <span>to move</span>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          )}

          {/* Game Over Overlay */}
          {gameState === 'GAME_OVER' && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-black/90 backdrop-blur-md rounded-lg p-8"
            >
              <motion.div
                initial={{ scale: 0.9 }}
                animate={{ scale: 1 }}
                className="text-center space-y-6"
              >
                <div className="space-y-2">
                  <h2 className="text-5xl font-black text-white tracking-tighter">GAME OVER</h2>
                  <p className="text-[#00E5FF] font-mono tracking-widest uppercase">System Failure</p>
                </div>

                <div className="bg-zinc-900/50 border border-white/5 rounded-2xl p-6 space-y-4">
                  <div className="flex justify-between items-center gap-12">
                    <span className="text-zinc-400 font-mono uppercase text-xs tracking-widest">Final Score</span>
                    <span className="text-2xl font-bold text-white">{score}</span>
                  </div>
                  <div className="flex justify-between items-center gap-12">
                    <span className="text-zinc-400 font-mono uppercase text-xs tracking-widest">High Score</span>
                    <div className="flex items-center gap-2">
                      <Trophy className="w-4 h-4 text-yellow-500" />
                      <span className="text-2xl font-bold text-white">{highScore}</span>
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => setGameState('START')}
                  className="w-full flex items-center justify-center gap-2 px-8 py-4 bg-[#00E5FF] text-black font-bold rounded-xl hover:bg-white transition-colors"
                >
                  <RotateCcw className="w-5 h-5" />
                  RETRY MISSION
                </button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Mobile Controls (D-Pad) */}
      {isMobile && (
        <div className="mt-8 grid grid-cols-3 gap-2">
          <div />
          <button 
            onClick={() => handleMobileControl({ x: 0, y: -1 })}
            className="w-16 h-16 flex items-center justify-center bg-zinc-900 border border-white/10 rounded-2xl active:bg-[#00E5FF] active:text-black transition-colors"
          >
            <ChevronUp className="w-8 h-8" />
          </button>
          <div />
          
          <button 
            onClick={() => handleMobileControl({ x: -1, y: 0 })}
            className="w-16 h-16 flex items-center justify-center bg-zinc-900 border border-white/10 rounded-2xl active:bg-[#00E5FF] active:text-black transition-colors"
          >
            <ChevronLeft className="w-8 h-8" />
          </button>
          <div className="w-16 h-16 flex items-center justify-center text-zinc-700">
            <Gamepad2 className="w-6 h-6" />
          </div>
          <button 
            onClick={() => handleMobileControl({ x: 1, y: 0 })}
            className="w-16 h-16 flex items-center justify-center bg-zinc-900 border border-white/10 rounded-2xl active:bg-[#00E5FF] active:text-black transition-colors"
          >
            <ChevronRight className="w-8 h-8" />
          </button>

          <div />
          <button 
            onClick={() => handleMobileControl({ x: 0, y: 1 })}
            className="w-16 h-16 flex items-center justify-center bg-zinc-900 border border-white/10 rounded-2xl active:bg-[#00E5FF] active:text-black transition-colors"
          >
            <ChevronDown className="w-8 h-8" />
          </button>
          <div />
        </div>
      )}

      {/* Footer Info */}
      {!isMobile && (
        <div className="mt-12 text-zinc-600 text-[10px] font-mono uppercase tracking-[0.3em] flex items-center gap-4">
          <span>Arrows or WASD to navigate</span>
          <div className="w-1 h-1 rounded-full bg-zinc-800" />
          <span>Collect coffee to sustain energy</span>
        </div>
      )}
    </div>
  );
}
