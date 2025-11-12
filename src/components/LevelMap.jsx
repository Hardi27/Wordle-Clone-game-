import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { LEVELS } from "../data/levels";
import "./LevelMap.css";
import { apiGetProgress } from "../services/api";
import { loadUserAuth, loadLocalProgress } from "../utils/storage";

function getProgressKey(difficulty) {
  return `progress_${difficulty}`;
}

function readProgress(difficulty) {
  try {
    const raw = localStorage.getItem(getProgressKey(difficulty));
    const num = raw ? parseInt(raw, 10) : 0;
    return Number.isFinite(num) ? num : 0;
  } catch {
    return 0;
  }
}

export default function LevelMap() {
  const { difficulty = "easy" } = useParams();
  const navigate = useNavigate();
  // We have 20 levels per difficulty in the database
  const total = 20;
  const [completed, setCompleted] = useState(0);

  useEffect(() => {
    const loadProgress = async () => {
      const auth = loadUserAuth();
      if (!auth) {
        setCompleted(loadLocalProgress(difficulty));
        return;
      }
      try {
        const progress = await apiGetProgress(auth.userId, difficulty);
        setCompleted(progress.highestLevelCompleted || 0);
      } catch (error) {
        console.error('Failed to load progress:', error);
        setCompleted(loadLocalProgress(difficulty));
      }
    };
    loadProgress();
    
    // Refresh progress when component is focused (returning from game)
    const handleFocus = () => {
      loadProgress();
    };
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [difficulty]);

  return (
    <div className="levelmap-page">
      <div className="levelmap-header">
        <h2>{String(difficulty).toUpperCase()} Levels</h2>
        <div className="levelmap-sub">Completed {completed}/{total}</div>
      </div>
      <div className="level-grid">
        {Array.from({ length: total }, (_, i) => i + 1).map((n) => {
          const unlocked = n <= completed + 1;
          const done = n <= completed;
          return (
            <button
              key={n}
              className={`level-node ${done ? "done" : ""} ${unlocked ? "unlocked" : "locked"}`}
              onClick={() => unlocked && navigate(`/game/${difficulty}/${n}`)}
              disabled={!unlocked}
              aria-label={`Level ${n}`}
            >
              {done ? "✅" : unlocked ? "⭐" : "🔒"}
              <span className="num">{n}</span>
            </button>
          );
        })}
      </div>
      <div className="levelmap-actions">
        <button className="map-back" onClick={() => navigate("/levels")}>⬅ Back</button>
      </div>
    </div>
  );
}


