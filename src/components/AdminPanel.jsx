import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { adminAPI, authAPI } from '../services/api';
import { loadUserAuth } from '../utils/storage';
import './AdminPanel.css';

const AdminPanel = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  // States for different sections
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalGames: 0,
    totalWords: 0,
    activeUsers: 0
  });
  
  const [words, setWords] = useState([]);
  const [users, setUsers] = useState([]);
  const [games, setGames] = useState([]);
  
  // New word form
  const [newWord, setNewWord] = useState({
    word: '',
    difficulty: 'easy',
    hint: '',
    category: 'general'
  });

  // Check admin access
  useEffect(() => {
    const auth = loadUserAuth();
    if (!auth || auth.role !== 'admin') {
      navigate('/');
      return;
    }
    
    fetchDashboardData();
  }, [navigate]);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      // Fetch admin dashboard data
      const [wordsData, statsData] = await Promise.all([
        adminAPI.getWords(1, 50),
        adminAPI.getStats()
      ]);
      
      setWords(wordsData.words || []);
      setStats(statsData.stats || {});
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleAddWord = async (e) => {
    e.preventDefault();
    if (!newWord.word || !newWord.hint) {
      setError('Word and hint are required');
      return;
    }

    try {
      setLoading(true);
      await adminAPI.addWord(newWord);
      setNewWord({ word: '', difficulty: 'easy', hint: '', category: 'general' });
      fetchDashboardData(); // Refresh data
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteWord = async (wordId) => {
    if (!window.confirm('Are you sure you want to delete this word?')) return;
    
    try {
      await adminAPI.deleteWord(wordId);
      fetchDashboardData();
    } catch (err) {
      setError(err.message);
    }
  };

  const renderDashboard = () => (
    <div className="admin-section">
      <h2>📊 Dashboard Overview</h2>
      
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon">👥</div>
          <div className="stat-info">
            <div className="stat-number">{stats.totalUsers || 0}</div>
            <div className="stat-label">Total Users</div>
          </div>
        </div>
        
        <div className="stat-card">
          <div className="stat-icon">🎮</div>
          <div className="stat-info">
            <div className="stat-number">{stats.totalGames || 0}</div>
            <div className="stat-label">Games Played</div>
          </div>
        </div>
        
        <div className="stat-card">
          <div className="stat-icon">📝</div>
          <div className="stat-info">
            <div className="stat-number">{words.length}</div>
            <div className="stat-label">Total Words</div>
          </div>
        </div>
        
        <div className="stat-card">
          <div className="stat-icon">⭐</div>
          <div className="stat-info">
            <div className="stat-number">{stats.activeUsers || 0}</div>
            <div className="stat-label">Active Users</div>
          </div>
        </div>
      </div>

      <div className="recent-activity">
        <h3>Recent Activity</h3>
        <div className="activity-list">
          <div className="activity-item">
            <span className="activity-icon">🎯</span>
            <span className="activity-text">15 new games played today</span>
            <span className="activity-time">2 hours ago</span>
          </div>
          <div className="activity-item">
            <span className="activity-icon">👤</span>
            <span className="activity-text">3 new users registered</span>
            <span className="activity-time">4 hours ago</span>
          </div>
          <div className="activity-item">
            <span className="activity-icon">🏆</span>
            <span className="activity-text">New leaderboard leader: John Doe</span>
            <span className="activity-time">1 day ago</span>
          </div>
        </div>
      </div>
    </div>
  );

  const renderWordManagement = () => (
    <div className="admin-section">
      <h2>📝 Word Management</h2>
      
      {/* Add New Word Form */}
      <div className="add-word-section">
        <h3>Add New Word</h3>
        <form onSubmit={handleAddWord} className="word-form">
          <div className="form-row">
            <input
              type="text"
              placeholder="Enter 5-letter word"
              value={newWord.word}
              onChange={(e) => setNewWord({...newWord, word: e.target.value.toUpperCase()})}
              maxLength={5}
              className="form-input"
              required
            />
            <select
              value={newWord.difficulty}
              onChange={(e) => setNewWord({...newWord, difficulty: e.target.value})}
              className="form-select"
            >
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </div>
          
          <input
            type="text"
            placeholder="Hint for the word"
            value={newWord.hint}
            onChange={(e) => setNewWord({...newWord, hint: e.target.value})}
            className="form-input"
            required
          />
          
          <input
            type="text"
            placeholder="Category (optional)"
            value={newWord.category}
            onChange={(e) => setNewWord({...newWord, category: e.target.value})}
            className="form-input"
          />
          
          <button type="submit" className="submit-btn" disabled={loading}>
            {loading ? '⏳ Adding...' : '✨ Add Word'}
          </button>
        </form>
      </div>

      {/* Words List */}
      <div className="words-list">
        <h3>Existing Words ({words.length})</h3>
        <div className="words-table">
          <div className="table-header">
            <div>Word</div>
            <div>Difficulty</div>
            <div>Hint</div>
            <div>Category</div>
            <div>Actions</div>
          </div>
          
          {words.map((word, index) => (
            <div key={word._id || index} className="table-row">
              <div className="word-cell">{word.word}</div>
              <div className={`difficulty-cell ${word.difficulty}`}>
                {word.difficulty.toUpperCase()}
              </div>
              <div className="hint-cell">{word.hint}</div>
              <div className="category-cell">{word.category}</div>
              <div className="actions-cell">
                <button 
                  onClick={() => handleDeleteWord(word._id)}
                  className="delete-btn"
                  title="Delete word"
                >
                  🗑️
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  const renderUserActivity = () => (
    <div className="admin-section">
      <h2>👥 User Activity</h2>
      
      <div className="activity-filters">
        <select className="filter-select">
          <option>All Users</option>
          <option>Active Today</option>
          <option>New Users</option>
        </select>
        
        <select className="filter-select">
          <option>Last 7 Days</option>
          <option>Last 30 Days</option>
          <option>All Time</option>
        </select>
      </div>

      <div className="users-table">
        <div className="table-header">
          <div>User</div>
          <div>Email</div>
          <div>Games Played</div>
          <div>Win Rate</div>
          <div>Last Active</div>
          <div>Status</div>
        </div>
        
        {/* Sample user data - replace with real data */}
        <div className="table-row">
          <div className="user-cell">
            <div className="user-avatar">JD</div>
            <div>John Doe</div>
          </div>
          <div>john@example.com</div>
          <div>25</div>
          <div>78%</div>
          <div>2 hours ago</div>
          <div><span className="status-active">Active</span></div>
        </div>
        
        <div className="table-row">
          <div className="user-cell">
            <div className="user-avatar">JS</div>
            <div>Jane Smith</div>
          </div>
          <div>jane@example.com</div>
          <div>18</div>
          <div>65%</div>
          <div>1 day ago</div>
          <div><span className="status-active">Active</span></div>
        </div>
      </div>
    </div>
  );

  if (loading && activeTab === 'dashboard') {
    return (
      <div className="admin-container">
        <div className="loading-screen">
          <div className="spinner"></div>
          <p>Loading admin panel...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-container">
      <div className="admin-header">
        <div className="admin-title">
          <h1>⚡ Admin Panel</h1>
          <p>Manage your Wordle application</p>
        </div>
        
        <button 
          onClick={() => navigate('/')} 
          className="back-btn"
        >
          🏠 Back to Home
        </button>
      </div>

      {error && (
        <div className="error-banner">
          <span>⚠️ {error}</span>
          <button onClick={() => setError('')}>✕</button>
        </div>
      )}

      <div className="admin-nav">
        <button 
          className={`nav-tab ${activeTab === 'dashboard' ? 'active' : ''}`}
          onClick={() => setActiveTab('dashboard')}
        >
          📊 Dashboard
        </button>
        <button 
          className={`nav-tab ${activeTab === 'words' ? 'active' : ''}`}
          onClick={() => setActiveTab('words')}
        >
          📝 Word Management
        </button>
        <button 
          className={`nav-tab ${activeTab === 'users' ? 'active' : ''}`}
          onClick={() => setActiveTab('users')}
        >
          👥 User Activity
        </button>
      </div>

      <div className="admin-content">
        {activeTab === 'dashboard' && renderDashboard()}
        {activeTab === 'words' && renderWordManagement()}
        {activeTab === 'users' && renderUserActivity()}
      </div>
    </div>
  );
};

export default AdminPanel;