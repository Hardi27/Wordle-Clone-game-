import React, { useState, useEffect, useCallback } from "react";
import { useNavigate, useParams } from "react-router-dom";
import "./WordleGame.css";
import { gameAPI, isAuthenticated, getGuestId } from "../services/api";
import { loadUserAuth } from "../utils/storage";

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
const MAX_ATTEMPTS = 6;

export default function WordleGame() {
  const navigate = useNavigate();
  const { level: urlDifficulty, number: levelNumber } = useParams();
  const auth = loadUserAuth();
  const isGuest = !isAuthenticated();
  const currentLevel = parseInt(levelNumber) || 1;
  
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
  const [points, setPoints] = useState(10000); // Start with base points for hints
  const [currentGamePoints, setCurrentGamePoints] = useState(0);

  // Initialize game
  useEffect(() => {
    startNewGame(urlDifficulty || "easy");
  }, [urlDifficulty]);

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
      
      const response = await gameAPI.startGame(difficulty, level);
      
      setGameState({
        word: response.word,
        hint: response.hint,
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
      setCurrentGamePoints(0);
      setPoints(10000); // Reset session points for hints
      setKeyboard({});
      
    } catch (err) {
      console.error('Game start error:', err);
      setError(err.message);
      
      if (err.message.includes("Daily limit reached") || err.message.includes("limit reached")) {
        setMessage("Daily limit reached. Please sign up for unlimited play!");
      } else if (err.message.includes("Failed to fetch") || err.message.includes("Network Error")) {
        setError("Cannot connect to server. Please make sure the backend is running.");
        setMessage("🔌 Backend server connection failed. Please start the backend server and try again.");
      } else {
        setMessage(`Error: ${err.message}`);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = useCallback((key) => {
    if (gameStatus !== "playing" || loading) return;

    if (key === "BACKSPACE") {
      handleBackspace();
    } else if (key === "ENTER") {
      handleSubmit();
    } else if (ALPHABET.includes(key)) {
      handleLetterInput(key);
    }
  }, [gameStatus, loading, currentRow, currentCol]);

  // Keyboard event listener
  useEffect(() => {
    const handleKeyDown = (e) => {
      handleKeyPress(e.key.toUpperCase());
    };
    
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyPress]);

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

  const useHint = () => {
    if (gameStatus !== "playing" || points < 20) return;
    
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
    
    // Deduct points
    setPoints(points - 20);
    setHintUsed(true);
    
    setMessage(`💡 Revealed letter '${letter}' at position ${randomPos + 1}! (-20 points)`);
  };

  const endGame = async (won, attempts) => {
    const finalTime = Math.floor((Date.now() - gameState.startedAt) / 1000);
    const gamePoints = calculatePoints(won, currentRow + 1, finalTime, hintUsed ? 1 : 0, gameState.difficulty);
    
    setCurrentGamePoints(gamePoints);
    setGameStatus(won ? "won" : "lost");
    setMessage(won ? `🎉 Congratulations! You won ${gamePoints} points!` : `Game Over! The word was ${gameState.word}`);
    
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

  const changeDifficulty = (difficulty) => {
    startNewGame(difficulty);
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
    if (!won) return 0;
    
    let basePoints = 10000; // Increased by 10x
    
    // Difficulty multiplier
    const difficultyMultiplier = {
      easy: 1,
      medium: 1.5,
      hard: 2
    };
    basePoints *= difficultyMultiplier[difficulty] || 1;
    
    // Attempt bonus (fewer attempts = more points)
    const attemptBonus = Math.max(0, (7 - attempts) * 1000); // Increased by 10x
    
    // Time bonus (faster = more points, max bonus at 30 seconds)
    const timeBonus = Math.max(0, Math.min(3000, (120 - timeTaken) * 20)); // Increased by 10x
    
    // Hint penalty
    const hintPenalty = hintsUsed * 1500; // Increased by 10x
    
    const totalPoints = Math.max(500, Math.round(basePoints + attemptBonus + timeBonus - hintPenalty)); // Increased by 10x
    return totalPoints;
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
    return (
      <div className="game-wrapper">
        <div className="error-screen">
          <h2>⚠️ Error</h2>
          <p>{error}</p>
          <button onClick={() => startNewGame()}>Try Again</button>
          <button onClick={() => navigate("/")}>Go Home</button>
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
          {gameState.hint && (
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
            <span className="stat-value">{points}</span>
          </div>
          {isGuest && (
            <div className="guest-info">
              <span className="guest-badge">Guest</span>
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
        {grid.map((row, rowIndex) => (
          <div key={rowIndex} className="game-row">
            {row.map((letter, colIndex) => (
              <div
                key={colIndex}
                className={`game-cell ${colors[rowIndex][colIndex]} ${
                  rowIndex === currentRow && colIndex === currentCol ? "current" : ""
                }`}
              >
                {letter}
              </div>
            ))}
          </div>
        ))}
      </div>

      <div className="game-controls">
        <button
          className={`hint-btn ${points < 20 ? 'disabled' : ''}`}
          onClick={useHint}
          disabled={gameStatus !== "playing" || points < 20}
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
      </div>

      <div className="virtual-keyboard">
        <div className="keyboard-row">
          {ALPHABET.slice(0, 10).map(letter => (
            <button
              key={letter}
              className={`keyboard-key ${keyboard[letter] || ""}`}
              onClick={() => handleKeyPress(letter)}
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
              onClick={() => handleKeyPress(letter)}
            >
              {letter}
            </button>
          ))}
        </div>
        <div className="keyboard-row">
          <button
            className="keyboard-key special-key"
            onClick={() => handleKeyPress("ENTER")}
          >
            ENTER
          </button>
          {ALPHABET.slice(19).map(letter => (
            <button
              key={letter}
              className={`keyboard-key ${keyboard[letter] || ""}`}
              onClick={() => handleKeyPress(letter)}
            >
              {letter}
            </button>
          ))}
          <button
            className="keyboard-key special-key"
            onClick={() => handleKeyPress("BACKSPACE")}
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