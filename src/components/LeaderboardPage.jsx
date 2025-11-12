import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { leaderboardAPI } from "../services/api";
import "./LeaderboardPage.css";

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
      
      // Check if there are more pages
      const totalPages = response.pagination?.totalPages || 1;
      setHasMore(currentPage < totalPages);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [difficulty, timeFilter, sortBy, page]);

  useEffect(() => {
    fetchLeaderboard();
  }, [fetchLeaderboard]);
  
  const loadMore = async () => {
    if (!loading && hasMore) {
      const nextPage = page + 1;
      setPage(nextPage);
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
      </div>

      {/* Enhanced Filters */}
      <div className="filter-section">
        <div className="filter-group">
          <label>🎯 Difficulty:</label>
          <div className="filter-buttons">
            <button
              className={`filter-btn ${difficulty === null ? 'active' : ''}`}
              onClick={() => handleFilterChange('difficulty', null)}
            >
              All
            </button>
            {["easy", "medium", "hard"].map(diff => (
              <button
                key={diff}
                className={`filter-btn ${difficulty === diff ? 'active' : ''}`}
                onClick={() => handleFilterChange('difficulty', diff)}
              >
                {diff.charAt(0).toUpperCase() + diff.slice(1)}
              </button>
            ))}
          </div>
        </div>

        <div className="filter-group">
          <label>📅 Time Period:</label>
          <div className="filter-buttons">
            <button
              className={`filter-btn ${timeFilter === 'all' ? 'active' : ''}`}
              onClick={() => handleFilterChange('time', 'all')}
            >
              All Time
            </button>
            <button
              className={`filter-btn ${timeFilter === 'week' ? 'active' : ''}`}
              onClick={() => handleFilterChange('time', 'week')}
            >
              This Week
            </button>
            <button
              className={`filter-btn ${timeFilter === 'month' ? 'active' : ''}`}
              onClick={() => handleFilterChange('time', 'month')}
            >
              This Month
            </button>
          </div>
        </div>

        <div className="filter-group">
          <label>📊 Sort By:</label>
          <div className="filter-buttons">
            <button
              className={`filter-btn ${sortBy === 'winRate' ? 'active' : ''}`}
              onClick={() => handleFilterChange('sort', 'winRate')}
            >
              Win Rate
            </button>
            <button
              className={`filter-btn ${sortBy === 'totalGames' ? 'active' : ''}`}
              onClick={() => handleFilterChange('sort', 'totalGames')}
            >
              Games Played
            </button>
            <button
              className={`filter-btn ${sortBy === 'bestTime' ? 'active' : ''}`}
              onClick={() => handleFilterChange('sort', 'bestTime')}
            >
              Best Time
            </button>
            <button
              className={`filter-btn ${sortBy === 'totalPoints' ? 'active' : ''}`}
              onClick={() => handleFilterChange('sort', 'totalPoints')}
            >
              Points
            </button>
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
              <div className="col-points">Points</div>
              <div className="col-winrate">Win Rate</div>
              <div className="col-time">Best Time</div>
              <div className="col-attempts">Avg Attempts</div>
            </div>
            
            {leaderboard.map((user, index) => {
              // Calculate rank based on current page and index
              const currentPage = page || 1;
              const globalRank = (currentPage - 1) * 20 + index + 1;
              const winRate = user.winRate || (user.totalGamesPlayed > 0 ? user.totalGamesWon / user.totalGamesPlayed : 0);
              return (
                <div key={user._id || user.username || index} className={`table-row ${globalRank <= 3 ? 'top-player' : ''}`}>
                  <div className="col-rank">
                    <span className={`rank-badge ${globalRank <= 3 ? 'medal' : ''}`}>
                      {globalRank <= 3 ? ['🥇', '🥈', '🥉'][globalRank - 1] : `#${globalRank}`}
                    </span>
                  </div>
                  <div className="col-player">
                    <div className="player-info">
                      <span className="username">{user.username || 'Anonymous'}</span>
                      {globalRank <= 10 && <span className="top-badge">TOP 10</span>}
                    </div>
                  </div>
                  <div className="col-games">{user.totalGamesPlayed || 0}</div>
                  <div className="col-points">{user.totalPoints || 0}</div>
                  <div className="col-winrate">
                    <span className="percentage">{(winRate * 100).toFixed(1)}%</span>
                    <div className="progress-bar">
                      <div 
                        className="progress-fill" 
                        style={{ width: `${Math.min(100, winRate * 100)}%` }}
                      ></div>
                    </div>
                  </div>
                  <div className="col-time">{formatTime(user.bestTime)}</div>
                  <div className="col-attempts">{(user.averageAttempts || 0).toFixed(1)}</div>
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