import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import './UserProfile.css';
import { authAPI, gameAPI } from '../services/api';
import { loadUserAuth, clearUserAuth } from '../utils/storage';

const UserProfile = ({ setUserType }) => {
  const [user, setUser] = useState(null);
  const [gameHistory, setGameHistory] = useState([]);
  const [stats, setStats] = useState({
    totalGames: 0,
    totalWins: 0,
    winRate: 0,
    bestTime: null,
    averageAttempts: 0,
    totalPoints: 0,
    currentLevel: { difficulty: 'easy', level: 1 },
    completedLevels: []
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('overview');
  const navigate = useNavigate();

  useEffect(() => {
    loadUserProfile();
  }, []);

  const loadUserProfile = async () => {
    try {
      setLoading(true);
      const profileData = await authAPI.getProfile();
      
      if (profileData.user) {
        setUser(profileData.user);
        setStats({
          totalGames: profileData.user.totalGamesPlayed || 0,
          totalWins: profileData.user.totalGamesWon || 0,
          winRate: profileData.user.totalGamesPlayed > 0 
            ? ((profileData.user.totalGamesWon / profileData.user.totalGamesPlayed) * 100).toFixed(1)
            : 0,
          bestTime: profileData.user.bestTime,
          averageAttempts: profileData.user.averageAttempts || 0,
          totalPoints: profileData.user.totalPoints || 0,
          currentLevel: profileData.user.currentLevel || { difficulty: 'easy', level: 1 },
          completedLevels: profileData.user.completedLevels || []
        });
      }
    } catch (err) {
      setError(err.message || 'Failed to load profile');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    authAPI.logout();
    clearUserAuth();
    setUserType('guest');
    navigate('/');
  };

  const formatTime = (seconds) => {
    if (!seconds) return 'N/A';
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString();
  };

  if (loading) {
    return (
      <div className="profile-container">
        <div className="loading-screen">
          <div className="spinner"></div>
          <p>Loading profile...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="profile-container">
        <div className="error-screen">
          <h2>⚠️ Error</h2>
          <p>{error}</p>
          <button onClick={() => navigate('/')}>Go Home</button>
        </div>
      </div>
    );
  }

  return (
    <div className="profile-container">
      <div className="profile-header">
        <div className="profile-info">
          <div className="profile-avatar">
            {user?.username?.charAt(0).toUpperCase() || 'U'}
          </div>
          <div className="profile-details">
            <h1>{user?.username || 'User'}</h1>
            <p>{user?.email}</p>
            <span className="profile-role">{user?.role || 'User'}</span>
            <p className="join-date">Joined {formatDate(user?.accountCreated)}</p>
          </div>
        </div>
        
        <div className="profile-actions">
          <button className="play-btn" onClick={() => navigate('/levels')}>
            🎮 Play Game
          </button>
          {user?.role === 'admin' && (
            <button className="admin-btn" onClick={() => navigate('/admin')}>
              ⚡ Admin Panel
            </button>
          )}
          <button className="logout-btn" onClick={handleLogout}>
            🚪 Logout
          </button>
        </div>
      </div>

      <div className="profile-nav">
        <button 
          className={`nav-tab ${activeTab === 'overview' ? 'active' : ''}`}
          onClick={() => setActiveTab('overview')}
        >
          Overview
        </button>
        <button 
          className={`nav-tab ${activeTab === 'stats' ? 'active' : ''}`}
          onClick={() => setActiveTab('stats')}
        >
          Statistics
        </button>
        <button 
          className={`nav-tab ${activeTab === 'achievements' ? 'active' : ''}`}
          onClick={() => setActiveTab('achievements')}
        >
          Achievements
        </button>
      </div>

      <div className="profile-content">
        {activeTab === 'overview' && (
          <div className="profile-section">
            <h2>Quick Stats</h2>
            <div className="stats-grid">
              <div className="stat-card">
                <div className="stat-icon">🎯</div>
                <div className="stat-info">
                  <div className="stat-number">{stats.totalGames}</div>
                  <div className="stat-label">Total Games</div>
                </div>
              </div>
              
              <div className="stat-card">
                <div className="stat-icon">🏆</div>
                <div className="stat-info">
                  <div className="stat-number">{stats.totalWins}</div>
                  <div className="stat-label">Games Won</div>
                </div>
              </div>
              
              <div className="stat-card">
                <div className="stat-icon">📊</div>
                <div className="stat-info">
                  <div className="stat-number">{stats.winRate}%</div>
                  <div className="stat-label">Win Rate</div>
                </div>
              </div>
              
              <div className="stat-card">
                <div className="stat-icon">⚡</div>
                <div className="stat-info">
                  <div className="stat-number">{formatTime(stats.bestTime)}</div>
                  <div className="stat-label">Best Time</div>
                </div>
              </div>
              
              <div className="stat-card">
                <div className="stat-icon">💰</div>
                <div className="stat-info">
                  <div className="stat-number">{stats.totalPoints.toLocaleString()}</div>
                  <div className="stat-label">Total Points</div>
                </div>
              </div>
              
              <div className="stat-card">
                <div className="stat-icon">📈</div>
                <div className="stat-info">
                  <div className="stat-number">{stats.completedLevels.length}</div>
                  <div className="stat-label">Levels Completed</div>
                </div>
              </div>
            </div>

            <div className="recent-activity">
              <h3>Current Progress</h3>
              <div className="progress-info">
                <div className="progress-item">
                  <span className="progress-label">Current Level:</span>
                  <span className="progress-value">
                    {stats.currentLevel.difficulty.toUpperCase()} - Level {stats.currentLevel.level}
                  </span>
                </div>
                <div className="progress-item">
                  <span className="progress-label">Total Points:</span>
                  <span className="progress-value points-highlight">{stats.totalPoints.toLocaleString()}</span>
                </div>
                <div className="progress-item">
                  <span className="progress-label">Levels Completed:</span>
                  <span className="progress-value">{stats.completedLevels.length}</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'stats' && (
          <div className="profile-section">
            <h2>Detailed Statistics</h2>
            <div className="detailed-stats">
              <div className="stats-category">
                <h3>Game Performance</h3>
                <div className="stat-row">
                  <span>Total Games Played:</span>
                  <span>{stats.totalGames}</span>
                </div>
                <div className="stat-row">
                  <span>Games Won:</span>
                  <span>{stats.totalWins}</span>
                </div>
                <div className="stat-row">
                  <span>Win Rate:</span>
                  <span>{stats.winRate}%</span>
                </div>
                <div className="stat-row">
                  <span>Average Attempts:</span>
                  <span>{stats.averageAttempts.toFixed(1)}</span>
                </div>
              </div>
              
              <div className="stats-category">
                <h3>Time Records</h3>
                <div className="stat-row">
                  <span>Best Time:</span>
                  <span>{formatTime(stats.bestTime)}</span>
                </div>
                <div className="stat-row">
                  <span>Last Login:</span>
                  <span>{formatDate(user?.lastLogin)}</span>
                </div>
              </div>
              
              <div className="stats-category">
                <h3>Points & Progress</h3>
                <div className="stat-row">
                  <span>Total Points:</span>
                  <span className="points-highlight">{stats.totalPoints.toLocaleString()}</span>
                </div>
                <div className="stat-row">
                  <span>Current Level:</span>
                  <span>{stats.currentLevel.difficulty.toUpperCase()} - Level {stats.currentLevel.level}</span>
                </div>
                <div className="stat-row">
                  <span>Levels Completed:</span>
                  <span>{stats.completedLevels.length}</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'achievements' && (
          <div className="profile-section">
            <h2>Achievements</h2>
            <div className="achievements-grid">
              <div className={`achievement-card ${stats.totalGames >= 1 ? 'unlocked' : 'locked'}`}>
                <div className="achievement-icon">🎮</div>
                <div className="achievement-info">
                  <h4>First Game</h4>
                  <p>Play your first game</p>
                </div>
              </div>
              
              <div className={`achievement-card ${stats.totalWins >= 1 ? 'unlocked' : 'locked'}`}>
                <div className="achievement-icon">🏆</div>
                <div className="achievement-info">
                  <h4>First Victory</h4>
                  <p>Win your first game</p>
                </div>
              </div>
              
              <div className={`achievement-card ${stats.totalGames >= 10 ? 'unlocked' : 'locked'}`}>
                <div className="achievement-icon">🎯</div>
                <div className="achievement-info">
                  <h4>Dedicated Player</h4>
                  <p>Play 10 games</p>
                </div>
              </div>
              
              <div className={`achievement-card ${stats.winRate >= 50 && stats.totalGames >= 5 ? 'unlocked' : 'locked'}`}>
                <div className="achievement-icon">🌟</div>
                <div className="achievement-info">
                  <h4>Word Master</h4>
                  <p>Achieve 50% win rate</p>
                </div>
              </div>
              
              <div className={`achievement-card ${stats.bestTime && stats.bestTime <= 60 ? 'unlocked' : 'locked'}`}>
                <div className="achievement-icon">⚡</div>
                <div className="achievement-info">
                  <h4>Speed Runner</h4>
                  <p>Win a game in under 1 minute</p>
                </div>
              </div>
              
              <div className={`achievement-card ${stats.totalWins >= 25 ? 'unlocked' : 'locked'}`}>
                <div className="achievement-icon">👑</div>
                <div className="achievement-info">
                  <h4>Champion</h4>
                  <p>Win 25 games</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default UserProfile;