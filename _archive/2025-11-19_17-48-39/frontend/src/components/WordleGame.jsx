import React, { useState, useEffect, useCallback } from "react";
import { useNavigate, useParams } from "react-router-dom";
import "./WordleGame.css";
import { gameAPI, isAuthenticated, authAPI } from "../services/api";
import { loadUserAuth, loadLocalProgress, saveLocalProgress } from "../utils/storage";
import { getWordForLevel } from "../data/levels";

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
const MAX_ATTEMPTS = 6;

export default function WordleGame() {
  const navigate = useNavigate();
  const { difficulty, number } = useParams();
  const auth = loadUserAuth();
  const isGuest = !isAuthenticated();

  // Game state
  const [gameState, setGameState] = useState({
    word: "",
    hint: "",
    difficulty: difficulty || "easy",
    gameId: null,
    startedAt: null,
  });

  const [grid, setGrid] = useState(
    Array(MAX_ATTEMPTS)
      .fill()
      .map(() => Array(5).fill(""))
  );
  const [currentRow, setCurrentRow] = useState(0);
  const [currentCol, setCurrentCol] = useState(0);
  const [colors, setColors] = useState(
    Array(MAX_ATTEMPTS)
      .fill()
      .map(() => Array(5).fill(""))
  );
  const [keyboard, setKeyboard] = useState({});
  const [gameStatus, setGameStatus] = useState("playing"); // playing, won, lost
  const [message, setMessage] = useState("");
  const [timeElapsed, setTimeElapsed] = useState(0);
  const [hintUsed, setHintUsed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [points, setPoints] = useState(() => {
    const saved = localStorage.getItem("wordlePoints");
    return saved ? parseInt(saved, 10) : 0;
  });
  const [userTotalPoints, setUserTotalPoints] = useState(null);

  // Initialize game
  useEffect(() => {
    startNewGame();
  }, []);

  // Timer
  useEffect(() => {
    if (gameStatus === "playing" && gameState.startedAt) {
      const interval = setInterval(() => {
        setTimeElapsed(Math.floor((Date.now() - gameState.startedAt) / 1000));
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [gameStatus, gameState.startedAt]);

  // Save points to localStorage
  useEffect(() => {
    localStorage.setItem("wordlePoints", points);
  }, [points]);

  // Load profile points when authenticated
  useEffect(() => {
    if (isAuthenticated()) {
      authAPI.getProfile().then(r => setUserTotalPoints(r?.user?.totalPoints ?? 0)).catch(() => {});
    }
  }, []);

  const startNewGame = async (difficulty = "easy") => {
    try {
      setLoading(true);
      setError("");

      if (number) {
        const levelData = getWordForLevel(difficulty, parseInt(number));
        setGameState({
          word: levelData.word,
          hint: levelData.hint,
          difficulty,
          gameId: null,
          startedAt: Date.now(),
        });
      } else {
        const response = await gameAPI.startGame(difficulty, null);
        setGameState({
          word: response.word,
          hint: response.hint,
          difficulty: response.difficulty,
          gameId: response.gameId,
          startedAt: Date.now(),
        });
      }

      // Reset board
      setGrid(Array(MAX_ATTEMPTS).fill().map(() => Array(5).fill("")));
      setColors(Array(MAX_ATTEMPTS).fill().map(() => Array(5).fill("")));
      setCurrentRow(0);
      setCurrentCol(0);
      setGameStatus("playing");
      setMessage("");
      setTimeElapsed(0);
      setHintUsed(false);
      setKeyboard({});
    } catch (err) {
      setError(err.message);
      if (err.message.includes("Daily limit reached")) {
        setMessage("Guest daily limit reached. Please sign up for unlimited play!");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = useCallback(
    (key) => {
      if (gameStatus !== "playing" || loading) return;

      if (key === "BACKSPACE") {
        handleBackspace();
      } else if (key === "ENTER") {
        handleSubmit();
      } else if (ALPHABET.includes(key)) {
        handleLetterInput(key);
      }
    },
    [gameStatus, loading, currentRow, currentCol]
  );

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

    const newColorsGrid = [...colors];
    newColorsGrid[currentRow] = newColors;
    setColors(newColorsGrid);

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

    for (let i = 0; i < 5; i++) {
      if (guessArray[i] === wordArray[i]) {
        colors[i] = "green";
        wordArray[i] = null;
      }
    }

    for (let i = 0; i < 5; i++) {
      if (colors[i] !== "green") {
        const letterIndex = wordArray.indexOf(guessArray[i]);
        if (letterIndex !== -1) {
          colors[i] = "yellow";
          wordArray[letterIndex] = null;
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
      if (
        !newKeyboard[letter] ||
        color === "green" ||
        (color === "yellow" && newKeyboard[letter] !== "green")
      ) {
        newKeyboard[letter] = color;
      }
    }
    setKeyboard(newKeyboard);
  };

  const useHint = () => {
    if (hintUsed || gameStatus !== "playing") return;
    setHintUsed(true);
    setMessage(`💡 Hint: ${gameState.hint}`);
  };

  const calculatePoints = (won, attempts, time, hints, difficulty) => {
    if (!won) return 0;

    const difficultyMultiplier = {
      easy: 1,
      medium: 1.5,
      hard: 2,
    };

    const basePoints = 1000;
    const attemptBonus = (MAX_ATTEMPTS - attempts) * 100;
    const timeBonus = Math.max(0, 60 - time) * 10;
    const hintPenalty = hints * 200;

    const totalPoints =
      (basePoints + attemptBonus + timeBonus - hintPenalty) *
      (difficultyMultiplier[difficulty] || 1);

    return Math.max(10, Math.floor(totalPoints));
  };

  const endGame = async (won, attempts) => {
    const finalTime = Math.floor((Date.now() - gameState.startedAt) / 1000);
    setGameStatus(won ? "won" : "lost");
    setMessage(won ? "🎉 Congratulations! You won!" : `Game Over! The word was ${gameState.word}`);

    // ✅ Award points if won
    if (won) {
      setPoints((prev) => prev + 10);
      // Update local progress for level map when playing a numbered level
      if (number) {
        const n = parseInt(number, 10) || 1;
        const prevCompleted = loadLocalProgress(gameState.difficulty);
        if (n > prevCompleted) {
          saveLocalProgress(gameState.difficulty, n, points + 10);
        }
      }
    }

    // ✅ Submit to backend if logged in
    if (isAuthenticated()) {
      try {
        await gameAPI.submitGame({
          gameId: gameState.gameId,
          word: gameState.word,
          difficulty: gameState.difficulty,
          level: number ? parseInt(number, 10) : undefined,
          attempts: grid.filter((row) => row.some((cell) => cell !== "")),
          won,
          timeTaken: finalTime,
          hintsUsed: hintUsed ? 1 : 0,
          points: won ? 10 : 0,
        });
      } catch (err) {
        console.error("Failed to submit game:", err);
      }
    }
  };

  const restartGame = () => startNewGame(gameState.difficulty);
  const changeDifficulty = (difficulty) => startNewGame(difficulty);

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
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
          <div className="difficulty-selector">
            {["easy", "medium", "hard"].map((diff) => (
              <button
                key={diff}
                className={`difficulty-btn ${gameState.difficulty === diff ? "active" : ""}`}
                onClick={() => changeDifficulty(diff)}
              >
                {diff.toUpperCase()}
              </button>
            ))}
          </div>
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
            <span className="stat-value">{isAuthenticated() ? (userTotalPoints ?? 0) : points}</span>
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
        <button className="hint-btn" onClick={useHint} disabled={hintUsed || gameStatus !== "playing"}>
          💡 Hint {hintUsed && "(Used)"}
        </button>

        <button className="restart-btn" onClick={restartGame}>
          🔄 New Game
        </button>

        <button className="home-btn" onClick={() => navigate("/")}>
          🏠 Home
        </button>

        {isAuthenticated() && (
          <button
            className="logout-btn"
            onClick={() => {
              authAPI.logout();
              navigate("/");
            }}
          >
            🚪 Logout
          </button>
        )}
      </div>

      <div className="virtual-keyboard">
        <div className="keyboard-row">
          {ALPHABET.slice(0, 10).map((letter) => (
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
          {ALPHABET.slice(10, 19).map((letter) => (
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
          <button className="keyboard-key special-key" onClick={() => handleKeyPress("ENTER")}>
            ENTER
          </button>
          {ALPHABET.slice(19).map((letter) => (
            <button
              key={letter}
              className={`keyboard-key ${keyboard[letter] || ""}`}
              onClick={() => handleKeyPress(letter)}
            >
              {letter}
            </button>
          ))}
          <button className="keyboard-key special-key" onClick={() => handleKeyPress("BACKSPACE")}>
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
            <p>Points Earned: {gameStatus === "won" ? "+10" : "0"}</p>
            <div className="modal-actions">
              <button onClick={restartGame}>Play Again</button>
              <button onClick={() => navigate("/")}>Go Home</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
