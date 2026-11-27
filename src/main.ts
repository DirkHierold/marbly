import './style.css';
import { Game } from './Game';

let game: Game | null = null;

async function init() {
  const container = document.getElementById('game-container');
  const startScreen = document.getElementById('start-screen');
  const gameScreen = document.getElementById('game-screen');
  const winScreen = document.getElementById('win-screen');
  const startButton = document.getElementById('start-button');
  const restartButton = document.getElementById('restart-button');
  const controlInfo = document.getElementById('control-info');

  if (!container || !startScreen || !gameScreen || !winScreen || !startButton || !restartButton || !controlInfo) {
    console.error('Required DOM elements not found');
    return;
  }

  // Create game instance
  game = new Game(container);
  await game.init();

  // Start button handler
  startButton.addEventListener('click', async () => {
    // Request gyroscope permission on iOS
    if (game) {
      await (game as any).gyroControls.requestPermission();

      // Update control info
      const isGyro = (game as any).gyroControls.isUsingGyroscope();
      controlInfo.textContent = isGyro
        ? '📱 Tilt to control'
        : '⌨️ WASD / Arrows to control';

      // Hide start screen, show game screen
      startScreen.classList.add('hidden');
      gameScreen.classList.remove('hidden');

      // Start game
      game.start();

      // Check win condition
      checkWinCondition();
    }
  });

  // Restart button handler
  restartButton.addEventListener('click', () => {
    winScreen.classList.add('hidden');
    startScreen.classList.remove('hidden');

    // Reset game
    if (game) {
      game.dispose();
    }
    init();
  });

  function checkWinCondition() {
    if (!game || !gameScreen || !winScreen) return;

    const interval = setInterval(() => {
      if (game && game.checkWinCondition() && gameScreen && winScreen) {
        clearInterval(interval);
        gameScreen.classList.add('hidden');
        winScreen.classList.remove('hidden');
        game.stop();
      }
    }, 100);
  }
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
