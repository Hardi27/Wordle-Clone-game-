import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { leaderboardAPI } from "../services/api";
import "./LeaderboardPage.css";
import { loadUserAuth } from "../utils/storage";

function LeaderboardPage() {
  const navigate = useNavigate();
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [difficulty, setDifficulty] = useState(null); // null for all, or specific difficulty
  const [timeFilter, setTimeFilter] = useState('all'); // all, week, month
  const [sortBy, setSortBy] = useState('winRate'); // winRate, totalGames, bestTime
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [currentUserRank, setCurrentUserRank] = useState(null);

  const fetchLeaderboard = useCallback(async (resetPage = true) => {
    try {
      if (resetPage) {
        setLoading(true);
        setPage(1);
      }
      setError("");
      const currentPage = resetPage ? 1 : page;
      const response = await leaderboardAPI.getLeaderboard(currentPage, 20, difficulty, timeFilter, sortBy);
      
      if (resetPage) {
        setLeaderboard(response.leaderboard || []);
      } else {
        setLeaderboard(prev => [...prev, ...(response.leaderboard || [])]);
      }
      
      const totalPages = response?.pagination?.totalPages || 1;
      const curPage = response?.pagination?.currentPage || currentPage;
      setHasMore(curPage < totalPages);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [difficulty, timeFilter, sortBy, page]);

  useEffect(() => {
    fetchLeaderboard();
  }, [fetchLeaderboard]);

  // Compute current user global rank in background
  useEffect(() => {
    const auth = loadUserAuth();
    if (!auth) { setCurrentUserRank(null); return; }
    let cancelled = false;
    (async () => {
      try {
        let p = 1;
        const limit = 100;
        while (true) {
          const resp = await leaderboardAPI.getLeaderboard(p, limit, difficulty, timeFilter, sortBy);
          const list = resp.leaderboard || [];
          const idx = list.findIndex(u => String(u._id) === String(auth.userId) || u.username === auth.username);
          if (idx !== -1) {
            const rank = (p - 1) * limit + idx + 1;
            if (!cancelled) setCurrentUserRank(rank);
            break;
          }
          const totalPages = resp?.pagination?.totalPages || p;
          if (p >= totalPages) { if (!cancelled) setCurrentUserRank(null); break; }
          p += 1;
        }
      } catch {
        if (!cancelled) setCurrentUserRank(null);
      }
    })();
    return () => { cancelled = true; };
  }, [difficulty, timeFilter, sortBy]);
  
  const loadMore = async () => {
    if (!loading && hasMore) {
      setPage(prev => prev + 1);
      await fetchLeaderboard(false);
    }
  };
  
  const handleFilterChange = (filterType, value) => {
    if (filterType === 'difficulty') {
      setDifficulty(value);
    } else if (filterType === 'time') {
      setTimeFilter(value);
    } else if (filterType === 'sort') {
      setSortBy(value);
    }
    setPage(1);
    fetchLeaderboard(true);
  };

  const formatTime = (seconds) => {
    if (!seconds) return "N/A";
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (loading) {
    return (
      <div className="container">
        <div className="loading-screen">
          <div className="spinner"></div>
          <p>Loading leaderboard...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container">
        <div className="error-screen">
          <h2>⚠️ Error</h2>
          <p>{error}</p>
          <button onClick={fetchLeaderboard}>Try Again</button>
          <button onClick={() => navigate("/")}>Go Home</button>
        </div>
      </div>
    );
  }

  return (
    <div className="leaderboard-container">
      <div className="leaderboard-header">
        <h1>🏆 Leaderboard</h1>
        <p>Compete with players around the world!</p>
        {currentUserRank && (
          <div className="your-rank">Your Rank: #{currentUserRank}</div>
        )}
      </div>

      {/* Enhanced Dropdown Filters */}
      <div className="filter-section">
        <div className="dropdown-filters">
          <div className="filter-dropdown">
            <label>🎯 Difficulty</label>
            <select 
              value={difficulty || 'all'} 
              onChange={(e) => handleFilterChange('difficulty', e.target.value === 'all' ? null : e.target.value)}
              className="filter-select"
            >
              <option value="all">All Difficulties</option>
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </div>

          <div className="filter-dropdown">
            <label>📅 Time Period</label>
            <select 
              value={timeFilter} 
              onChange={(e) => handleFilterChange('time', e.target.value)}
              className="filter-select"
            >
              <option value="all">All Time</option>
              <option value="week">This Week</option>
              <option value="month">This Month</option>
            </select>
          </div>

          <div className="filter-dropdown">
            <label>📊 Sort By</label>
            <select 
              value={sortBy} 
              onChange={(e) => handleFilterChange('sort', e.target.value)}
              className="filter-select"
            >
              <option value="winRate">Win Rate</option>
              <option value="totalGames">Games Played</option>
              <option value="bestTime">Best Time</option>
            </select>
          </div>
        </div>
      </div>

      {/* Leaderboard Table */}
      {leaderboard.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">📊</div>
          <h3>No data available</h3>
          <p>No players match your current filters. Try adjusting your selection!</p>
        </div>
      ) : (
        <>
          <div className="leaderboard-table">
            <div className="table-header">
              <div className="col-rank">Rank</div>
              <div className="col-player">Player</div>
              <div className="col-games">Games</div>
              <div className="col-winrate">Win Rate</div>
              <div className="col-time">Best Time</div>
              <div className="col-attempts">Avg Attempts</div>
            </div>
            
            {leaderboard.map((user, index) => {
              const globalRank = (page - 1) * 20 + index + 1;
              const auth = loadUserAuth();
              const isYou = auth && (String(user._id) === String(auth.userId) || user.username === auth.username);
              return (
                <div key={user._id || index} className={`table-row ${globalRank <= 3 ? 'top-player' : ''} ${isYou ? 'you' : ''}`}>
                  <div className="col-rank">
                    <span className={`rank-badge ${globalRank <= 3 ? 'medal' : ''}`}>
                      {globalRank <= 3 ? ['🥇', '🥈', '🥉'][globalRank - 1] : `#${globalRank}`}
                    </span>
                  </div>
                  <div className="col-player">
                    <div className="player-info">
                      <span className="username">{user.username}{isYou ? ' (You)' : ''}</span>
                      {globalRank <= 10 && <span className="top-badge">TOP 10</span>}
                    </div>
                  </div>
                  <div className="col-games">{user.totalGamesPlayed}</div>
                  <div className="col-winrate">
                    <span className="percentage">{(user.winRate * 100).toFixed(1)}%</span>
                    <div className="progress-bar">
                      <div 
                        className="progress-fill" 
                        style={{ width: `${user.winRate * 100}%` }}
                      ></div>
                    </div>
                  </div>
                  <div className="col-time">{formatTime(user.bestTime)}</div>
                  <div className="col-attempts">{user.averageAttempts.toFixed(1)}</div>
                </div>
              );
            })}
          </div>

          {/* Load More Button */}
          {hasMore && (
            <div className="load-more-section">
              <button 
                className="load-more-btn" 
                onClick={loadMore}
                disabled={loading}
              >
                {loading ? '⏳ Loading...' : '📄 Load More Players'}
              </button>
            </div>
          )}
        </>
      )}

      {/* Navigation */}
      <div className="navigation-section">
        <button className="nav-btn primary" onClick={() => navigate("/")}>
          🏠 Home
        </button>
        <button className="nav-btn" onClick={() => navigate("/levels")}>
          🎮 Play Game
        </button>
      </div>
    </div>
  );
}

export default LeaderboardPage;
