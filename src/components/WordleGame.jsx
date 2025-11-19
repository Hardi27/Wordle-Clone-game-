import React, { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import "./WordleGame.css";
import { gameAPI, isAuthenticated, authAPI } from "../services/api";
import { clearUserAuth } from "../utils/storage";

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
const MAX_ATTEMPTS = 6;

export default function WordleGame({ userType }) {
  const navigate = useNavigate();
  const { level: urlDifficulty, number: levelNumber } = useParams();
  
  const isGuest = !isAuthenticated();
  const isLoggedIn = isAuthenticated();
  // Handle both /game/easy and /game/easy/1 formats - default to level 1
  const currentLevel = levelNumber ? parseInt(levelNumber) : 1;
  
  // Game state
  const [gameState, setGameState] = useState({
    word: "",
    hint: "",
    difficulty: urlDifficulty || "easy",
    level: currentLevel,
    gameId: null,
    startedAt: null
  });
  
  const [grid, setGrid] = useState(Array(MAX_ATTEMPTS).fill().map(() => Array(5).fill("")));
  const [currentRow, setCurrentRow] = useState(0);
  const [currentCol, setCurrentCol] = useState(0);
  const [colors, setColors] = useState(Array(MAX_ATTEMPTS).fill().map(() => Array(5).fill("")));
  const [keyboard, setKeyboard] = useState({});
  const [gameStatus, setGameStatus] = useState("playing"); // playing, won, lost
  const [message, setMessage] = useState("");
  const [timeElapsed, setTimeElapsed] = useState(0);
  const [hintUsed, setHintUsed] = useState(false);
  const [revealedLetters, setRevealedLetters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [userPoints, setUserPoints] = useState(0); // User's total points from profile
  const [profileLevel, setProfileLevel] = useState(null); // { difficulty, level }
  const [guestPoints, setGuestPoints] = useState(() => {
    try { return parseInt(localStorage.getItem('wordlePoints') || '0', 10); } catch { return 0; }
  });
  const [currentGamePoints, setCurrentGamePoints] = useState(0);
  const [pointsSpent, setPointsSpent] = useState(0); // Points spent on hints in current game

  // Initialize game and load user points
  useEffect(() => {
    let isMounted = true;
    const initializeGame = async () => {
      if (!isMounted) return;
      try {
        await loadUserPoints();
        const difficulty = urlDifficulty || "easy";
        const level = currentLevel || 1;
        console.log('🎮 Initializing game:', { difficulty, level, isAuthenticated: isAuthenticated() });
        if (isMounted) {
          await startNewGame(difficulty, level);
        }
      } catch (error) {
        console.error('Failed to initialize game:', error);
        if (isMounted) {
          setError(error.message || 'Failed to start game');
          setLoading(false);
        }
      }
    };

  // Key press handler at top level
  const pressKey = (key) => {
    if (gameStatus !== "playing" || loading) return;
    if (key === "BACKSPACE") {
      handleBackspace();
    } else if (key === "ENTER") {
      handleSubmit();
    } else if (ALPHABET.includes(key)) {
      handleLetterInput(key);
    }
  };

  // Keyboard event listener
  useEffect(() => {
    const handleKeyDown = (e) => {
      pressKey(e.key.toUpperCase());
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [gameStatus, loading]);

    initializeGame();
    return () => {
      isMounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlDifficulty, levelNumber]);

  // Load user points from profile
  const loadUserPoints = async () => {
    if (isAuthenticated()) {
      try {
        const profile = await authAPI.getProfile();
        setUserPoints(profile.user?.totalPoints || 0);
        setProfileLevel(profile.user?.currentLevel || null);
      } catch (err) {
        console.error('Failed to load user points:', err);
      }
    }
  };

  // Persist guest points
  useEffect(() => {
    if (!isAuthenticated()) {
      try { localStorage.setItem('wordlePoints', String(guestPoints)); } catch {}
    }
  }, [guestPoints]);

  // Timer
  useEffect(() => {
    if (gameStatus === "playing" && gameState.startedAt) {
      const interval = setInterval(() => {
        setTimeElapsed(Math.floor((Date.now() - gameState.startedAt) / 1000));
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [gameStatus, gameState.startedAt]);

  const startNewGame = async (difficulty = "easy", level = currentLevel) => {
    try {
      setLoading(true);
      setError("");
      
      // Debug: Check authentication before starting game
      const isAuth = isAuthenticated();
      console.log('🎮 startNewGame called:', { 
        difficulty, 
        level, 
        isAuthenticated: isAuth,
        userType: userType,
        hasToken: !!localStorage.getItem('auth_token')
      });
      
      const response = await gameAPI.startGame(difficulty, level);
      
      setGameState({
        word: response.word,
        hint: response.hint,
        poeticLine: response.poeticLine,
        difficulty: response.difficulty,
        level: response.level || level,
        gameId: response.gameId,
        startedAt: Date.now()
      });
      
      // Reset game board
      setGrid(Array(MAX_ATTEMPTS).fill().map(() => Array(5).fill("")));
      setColors(Array(MAX_ATTEMPTS).fill().map(() => Array(5).fill("")));
      setCurrentRow(0);
      setCurrentCol(0);
      setGameStatus("playing");
      setMessage("");
      setTimeElapsed(0);
      setHintUsed(false);
      setRevealedLetters([]);
      setPointsSpent(0);
      setCurrentGamePoints(0);
      setKeyboard({});
      
      // Reload user points
      if (isAuthenticated()) {
        // Server will update total based on submitted points. Refresh profile to reflect net change.
        await loadUserPoints();
      }
      
    } catch (err) {
      console.error('Game start error:', err);
      const errorMessage = err.message || 'Unknown error';
      setError(errorMessage);
      
      if (errorMessage.includes("Daily limit reached") || errorMessage.includes("limit reached")) {
        setMessage("Daily limit reached. Please sign up for unlimited play!");
      } else if (errorMessage.includes("Failed to fetch") || errorMessage.includes("Network Error") || errorMessage.includes("Cannot connect")) {
        setError("Cannot connect to server. Please make sure the backend is running.");
        setMessage("🔌 Backend server connection failed. Please start the backend server and try again.");
      } else if (errorMessage.includes("No word found")) {
        setError("No word available for this level. Please contact admin to add words.");
        setMessage("⚠️ This level doesn't have a word yet. Please try a different level or contact admin.");
      } else {
        setMessage(`Error: ${errorMessage}`);
      }
    } finally {
      setLoading(false);
    }
  };

  

  const handleLetterInput = (letter) => {
    if (currentCol < 5) {
      const newGrid = [...grid];
      newGrid[currentRow][currentCol] = letter;
      setGrid(newGrid);
      setCurrentCol(currentCol + 1);
    }
  };

  const handleBackspace = () => {
    if (currentCol > 0) {
      const newGrid = [...grid];
      newGrid[currentRow][currentCol - 1] = "";
      setGrid(newGrid);
      setCurrentCol(currentCol - 1);
    }
  };

  const handleSubmit = async () => {
    if (currentCol !== 5 || loading) return;

    const guess = grid[currentRow].join("");
    const newColors = calculateColors(guess, gameState.word);
    
    // Update colors
    const newColorsGrid = [...colors];
    newColorsGrid[currentRow] = newColors;
    setColors(newColorsGrid);

    // Update keyboard colors
    updateKeyboardColors(guess, newColors);

    const won = guess === gameState.word;
    const gameOver = won || currentRow === MAX_ATTEMPTS - 1;

    if (gameOver) {
      await endGame(won, currentRow + 1);
    } else {
      setCurrentRow(currentRow + 1);
      setCurrentCol(0);
    }
  };

  const calculateColors = (guess, word) => {
    const colors = Array(5).fill("");
    const wordArray = word.split("");
    const guessArray = guess.split("");
    
    // First pass: mark correct letters (green)
    for (let i = 0; i < 5; i++) {
      if (guessArray[i] === wordArray[i]) {
        colors[i] = "green";
        wordArray[i] = null; // Mark as used
      }
    }
    
    // Second pass: mark misplaced letters (yellow)
    for (let i = 0; i < 5; i++) {
      if (colors[i] !== "green") {
        const letterIndex = wordArray.indexOf(guessArray[i]);
        if (letterIndex !== -1) {
          colors[i] = "yellow";
          wordArray[letterIndex] = null; // Mark as used
        } else {
          colors[i] = "gray";
        }
      }
    }
    
    return colors;
  };

  const updateKeyboardColors = (guess, colors) => {
    const newKeyboard = { ...keyboard };
    
    for (let i = 0; i < 5; i++) {
      const letter = guess[i];
      const color = colors[i];
      
      // Only update if new color is better (green > yellow > gray)
      if (!newKeyboard[letter] || 
          (color === "green") || 
          (color === "yellow" && newKeyboard[letter] !== "green")) {
        newKeyboard[letter] = color;
      }
    }
    
    setKeyboard(newKeyboard);
  };

  const useHint = async () => {
    if (gameStatus !== "playing") return;

    // Check if user has at least 20 available points (accounting for already spent this game)
    const available = (isAuthenticated() ? userPoints : guestPoints) - pointsSpent;
    if (available < 20) {
      setMessage(`💡 You need at least 20 points to use a hint. Available now: ${available < 0 ? 0 : available} points.`);
      return;
    }

    // Find an unrevealed letter position
    const word = gameState.word;
    const availablePositions = [];

    for (let i = 0; i < word.length; i++) {
      if (!revealedLetters.includes(i) && !grid[currentRow][i]) {
        availablePositions.push(i);
      }
    }

    if (availablePositions.length === 0) {
      setMessage("💡 No more letters to reveal!");
      return;
    }

    // Reveal a random available letter
    const randomPos = availablePositions[Math.floor(Math.random() * availablePositions.length)];
    const letter = word[randomPos];

    // Update the grid with the revealed letter
    const newGrid = [...grid];
    newGrid[currentRow][randomPos] = letter;
    setGrid(newGrid);

    // Update revealed letters list
    setRevealedLetters([...revealedLetters, randomPos]);

    setHintUsed(true);
    setPointsSpent(prev => prev + 20); // Spend points immediately for UI

    setMessage(`💡 Revealed letter '${letter}' at position ${randomPos + 1}!`);
  };

  const endGame = async (won, attempts) => {
    const finalTime = Math.floor((Date.now() - gameState.startedAt) / 1000);
    const gamePoints = calculatePoints(won, currentRow + 1, finalTime, hintUsed ? 1 : 0, gameState.difficulty);
    
    setCurrentGamePoints(gamePoints);
    setGameStatus(won ? "won" : "lost");
    setMessage(won ? `🎉 Congratulations! You completed the level and earned +${gamePoints} points!` : `Game Over! The word was ${gameState.word}`);
    
    // Submit game results for both authenticated and guest users
    try {
      await gameAPI.submitGame({
        gameId: gameState.gameId,
        word: gameState.word,
        difficulty: gameState.difficulty,
        level: gameState.level,
        attempts: grid.filter(row => row.some(cell => cell !== "")),
        won,
        timeTaken: finalTime,
        hintsUsed: hintUsed ? 1 : 0,
        points: gamePoints
      });
      
      // Update points locally
      if (isAuthenticated()) {
        // Server will update total based on submitted points. Refresh profile to reflect net change.
        await loadUserPoints();
      } else {
        // Guest points are local; add the actual gamePoints earned (already includes deduction)
        setGuestPoints((p) => p + gamePoints);
      }
    } catch (err) {
      console.error("Failed to submit game:", err);
      // For guest users, show a note that progress isn't saved
      if (isGuest) {
        setMessage(prev => prev + " (Progress not saved - sign up to track your stats!)");
      }
    }
  };

  const restartGame = () => {
    startNewGame(gameState.difficulty);
  };

  

  const getNextLevel = () => {
    const currentDifficulty = gameState.difficulty;
    const currentLevelNum = gameState.level;
    
    // Check if there's a next level in current difficulty (max 20 levels per difficulty)
    if (currentLevelNum < 20) {
      return {
        difficulty: currentDifficulty,
        level: currentLevelNum + 1,
        display: `${currentDifficulty.toUpperCase()} LEVEL ${currentLevelNum + 1}`
      };
    }
    
    // If completed all levels in current difficulty, move to next difficulty
    if (currentDifficulty === 'easy') {
      return {
        difficulty: 'medium',
        level: 1,
        display: 'MEDIUM LEVEL 1'
      };
    } else if (currentDifficulty === 'medium') {
      return {
        difficulty: 'hard',
        level: 1,
        display: 'HARD LEVEL 1'
      };
    }
    
    return null; // No more levels after hard level 20
  };

  const playNextLevel = () => {
    const nextLevel = getNextLevel();
    if (nextLevel) {
      navigate(`/game/${nextLevel.difficulty}/${nextLevel.level}`);
    }
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const calculatePoints = (won, attempts, timeTaken, hintsUsed, difficulty) => {
    // Base +10 on win, 0 on loss, minus points spent for hints (20 each)
    const base = won ? 10 : 0;
    const deduction = pointsSpent; // each hint spends 20
    return Math.max(0, base - deduction);
  };

  if (loading) {
    return (
      <div className="game-wrapper">
        <div className="loading-screen">
          <div className="spinner"></div>
          <p>Starting new game...</p>
        </div>
      </div>
    );
  }

  if (error) {
    const isDailyLimit = error.includes("Daily limit reached") || error.includes("limit reached");
    return (
      <div className="game-wrapper">
        <div className="error-screen">
          <div className="error-icon">⚠️</div>
          <h2>Error</h2>
          <p className="error-message">{error}</p>
          {isDailyLimit && (
            <div className="error-suggestion">
              <p>💡 Want unlimited games?</p>
              <p>Sign up for free to play as much as you want!</p>
            </div>
          )}
          <div className="error-actions">
            {!isDailyLimit && (
              <button className="error-btn primary" onClick={() => startNewGame()}>
                Try Again
              </button>
            )}
            {isDailyLimit && (
              <button className="error-btn primary" onClick={() => navigate("/signup")}>
                🚀 Sign Up Free
              </button>
            )}
            <button className="error-btn secondary" onClick={() => navigate("/")}>
              Go Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="game-wrapper">
      <div className="game-header">
        <div className="game-info">
          <h1>Wordle Clone</h1>
          <div className="current-difficulty">
            <span className={`difficulty-badge difficulty-${gameState.difficulty}`}>
              {gameState.difficulty.toUpperCase()} LEVEL {gameState.level}
            </span>
          </div>
          {gameState.poeticLine && (
            <div className="automatic-hint">
              <span className="hint-icon">📜</span>
              <span className="hint-text">{gameState.poeticLine}</span>
            </div>
          )}
          {!gameState.poeticLine && gameState.hint && (
            <div className="automatic-hint">
              <span className="hint-icon">💡</span>
              <span className="hint-text">{gameState.hint}</span>
            </div>
          )}
        </div>
        
        <div className="game-stats">
          <div className="stat">
            <span className="stat-label">Time:</span>
            <span className="stat-value">{formatTime(timeElapsed)}</span>
          </div>
          <div className="stat">
            <span className="stat-label">Attempts:</span>
            <span className="stat-value">{currentRow + 1}/{MAX_ATTEMPTS}</span>
          </div>
          <div className="stat">
            <span className="stat-label">Points:</span>
            <span className="stat-value">{Math.max(0, (isAuthenticated() ? userPoints : guestPoints) - (gameStatus === 'playing' ? pointsSpent : 0))}</span>
          </div>
          {isGuest && (
            <div className="guest-info">
              <span className="guest-badge">Guest</span>
            </div>
          )}
          {isLoggedIn && (
            <div className="user-info">
              <span className="user-badge">Logged In</span>
            </div>
          )}
          {isAuthenticated() && profileLevel && (
            <div className="stat">
              <span className="stat-label">Profile Level:</span>
              <span className="stat-value">{String(profileLevel.difficulty).toUpperCase()} LEVEL {profileLevel.level}</span>
            </div>
          )}
        </div>
      </div>

      {message && (
        <div className={`game-message ${gameStatus !== "playing" ? "game-over" : ""}`}>
          {message}
        </div>
      )}

      <div className="game-board">
        {grid && grid.length > 0 ? (
          grid.map((row, rowIndex) => (
            <div key={rowIndex} className="game-row">
              {row && row.length > 0 ? (
                row.map((letter, colIndex) => (
                  <div
                    key={colIndex}
                    className={`game-cell ${colors[rowIndex] && colors[rowIndex][colIndex] ? colors[rowIndex][colIndex] : ""} ${
                      rowIndex === currentRow && colIndex === currentCol ? "current" : ""
                    }`}
                  >
                    {letter || ""}
                  </div>
                ))
              ) : (
                Array(5).fill(0).map((_, colIndex) => (
                  <div key={colIndex} className="game-cell"></div>
                ))
              )}
            </div>
          ))
        ) : (
          // Fallback: render empty grid if grid is not initialized
          Array(MAX_ATTEMPTS).fill(0).map((_, rowIndex) => (
            <div key={rowIndex} className="game-row">
              {Array(5).fill(0).map((_, colIndex) => (
                <div key={colIndex} className="game-cell"></div>
              ))}
            </div>
          ))
        )}
      </div>

      <div className="game-controls">
        <button
          className={`hint-btn ${userPoints < 20 ? 'disabled' : ''}`}
          onClick={useHint}
          disabled={gameStatus !== "playing" || userPoints < 20}
          title={userPoints < 20 ? `You need 20 points to use a hint. You have ${userPoints} points.` : "Reveal one letter (costs 20 points)"}
        >
          💡 Reveal Letter (-20 pts)
        </button>
        
        <button
          className="restart-btn"
          onClick={restartGame}
        >
          🔄 New Game
        </button>
        
        <button
          className="home-btn"
          onClick={() => navigate("/")}
        >
          🏠 Home
        </button>
        {isAuthenticated() && (
          <button
            className="logout-btn"
            onClick={() => {
              authAPI.logout();
              clearUserAuth();
              navigate("/");
              window.location.reload(); // Reload to reset state
            }}
          >
            🚪 Logout
          </button>
        )}
      </div>

      <div className="virtual-keyboard">
        <div className="keyboard-row">
          {ALPHABET.slice(0, 10).map(letter => (
            <button
              key={letter}
              className={`keyboard-key ${keyboard[letter] || ""}`}
              onClick={() => pressKey(letter)}
            >
              {letter}
            </button>
          ))}
        </div>
        <div className="keyboard-row">
          {ALPHABET.slice(10, 19).map(letter => (
            <button
              key={letter}
              className={`keyboard-key ${keyboard[letter] || ""}`}
              onClick={() => pressKey(letter)}
            >
              {letter}
            </button>
          ))}
        </div>
        <div className="keyboard-row">
          <button
            className="keyboard-key special-key"
            onClick={() => pressKey("ENTER")}
          >
            ENTER
          </button>
          {ALPHABET.slice(19).map(letter => (
            <button
              key={letter}
              className={`keyboard-key ${keyboard[letter] || ""}`}
              onClick={() => pressKey(letter)}
            >
              {letter}
            </button>
          ))}
          <button
            className="keyboard-key special-key"
            onClick={() => pressKey("BACKSPACE")}
          >
            ⌫
          </button>
        </div>
      </div>

      {gameStatus !== "playing" && (
        <div className="game-over-modal">
          <div className="modal-content">
            <h2>{gameStatus === "won" ? "🎉 You Won!" : "😔 Game Over"}</h2>
            <p>Time: {formatTime(timeElapsed)}</p>
            <p>Attempts: {currentRow + 1}</p>
            <p>Word: {gameState.word}</p>
            {gameStatus === "won" && <p className="points-display">Points: {currentGamePoints}</p>}
            <div className="modal-actions">
              <button className="play-again-btn" onClick={restartGame}>Play Again</button>
              {gameStatus === "won" && getNextLevel() && (
                <button className="next-level-btn" onClick={playNextLevel}>
                  {getNextLevel().display}
                </button>
              )}
              <button className="go-home-btn" onClick={() => navigate("/")}>Go Home</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}