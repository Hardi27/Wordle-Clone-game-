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
  const [usersPage, setUsersPage] = useState(1);
  const [usersHasMore, setUsersHasMore] = useState(true);
  const [activityModal, setActivityModal] = useState({ open: false, type: null, since: null, items: [], page: 1, hasMore: true });
  
  // New word form
  const [newWord, setNewWord] = useState({
    word: '',
    difficulty: 'easy',
    level: 1,
    hint: '',
    poeticLine: '',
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
        adminAPI.getWords(1, 50).catch(() => ({ words: [] })),
        adminAPI.getStats().catch(() => ({ stats: {} }))
      ]);
      
      setWords(wordsData.words || []);
      setStats(statsData.stats || {
        totalUsers: 0,
        totalGames: 0,
        totalWords: wordsData.words?.length || 0,
        activeUsers: 0
      });
      setError('');
    } catch (err) {
      console.error('Error fetching dashboard data:', err);
      setError(err.message);
      // Set default stats if API fails
      setStats({
        totalUsers: 0,
        totalGames: 0,
        totalWords: words.length,
        activeUsers: 0
      });
    } finally {
      setLoading(false);
    }
  };

  // Activity modal UI
  const renderActivityModal = () => {
    if (!activityModal.open) return null;
    const isGames = activityModal.type === 'games';
    const title = isGames ? 'Games' : 'New Users';
    const count = (activityModal.items || []).length;
    const setRange = async (days) => {
      const d = new Date();
      d.setHours(0,0,0,0);
      if (days > 1) d.setDate(d.getDate() - (days - 1));
      setActivityModal(prev => ({ ...prev, since: d.toISOString(), items: [], page: 1, hasMore: true }));
      await loadActivity(activityModal.type, d.toISOString(), 1, true);
    };
    return (
      <div className="modal-backdrop" style={{position:'fixed', inset:0, zIndex:9999, background:'rgba(10,10,20,0.55)', backdropFilter:'blur(3px)'}}>
        <div className="drawer-panel" style={{position:'fixed', right:0, top:0, height:'100vh', width:'min(720px,92vw)', background:'linear-gradient(180deg, rgba(35,36,78,0.98) 0%, rgba(28,29,63,0.98) 100%)', boxShadow:'-12px 0 35px rgba(0,0,0,0.35)', color:'#fff', overflow:'hidden', borderLeft:'1px solid rgba(255,255,255,0.08)'}}>
          <div className="modal-header" style={{display:'flex', alignItems:'center', justifyContent:'space-between', padding:'16px 20px', borderBottom:'1px solid rgba(255,255,255,0.08)'}}>
            <h3>{title} <span className="chip">{count} shown</span></h3>
            <button type="button" className="close-btn" onClick={() => setActivityModal({ open: false, type: null, since: null, items: [], page: 1, hasMore: true })}>✕</button>
          </div>
          <div className="modal-body" style={{padding:'12px 20px 4px 20px', maxHeight:'calc(100vh - 140px)', overflow:'auto'}}>
            <div className="filters-bar" style={{display:'flex', gap:8, padding:'8px 4px 12px 4px'}}>
              <button type="button" className={`btn-filter ${'active'}`} onClick={() => setRange(1)}>Today</button>
              <button type="button" className="btn-filter" onClick={() => setRange(7)}>Last 7 days</button>
              <button type="button" className="btn-filter" onClick={() => setRange(30)}>Last 30 days</button>
            </div>
            {isGames ? (
              <div className="list-table">
                <div className="list-header">
                  <div>Player</div>
                  <div>Difficulty</div>
                  <div>Level</div>
                  <div>Won</div>
                  <div>Points</div>
                  <div>When</div>
                </div>
                {loading && count === 0 && (
                  <>
                    <div className="skeleton-row"/>
                    <div className="skeleton-row"/>
                    <div className="skeleton-row"/>
                  </>
                )}
                {(activityModal.items || []).map((g, idx) => (
                  <div key={g.id || idx} className="list-row">
                    <div>{g.user ? g.user.username : (g.guestId ? `Guest (${g.guestId.slice(0,6)})` : '—')}</div>
                    <div>{String(g.difficulty).toUpperCase()}</div>
                    <div>{g.level}</div>
                    <div>{g.won ? 'Yes' : 'No'}</div>
                    <div>{g.points}</div>
                    <div>{new Date(g.createdAt || g.completedAt).toLocaleString()}</div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="list-table users">
                <div className="list-header">
                  <div>Username</div>
                  <div>Email</div>
                  <div>Joined</div>
                  <div>Level</div>
                  <div>Points</div>
                </div>
                {loading && count === 0 && (
                  <>
                    <div className="skeleton-row"/>
                    <div className="skeleton-row"/>
                    <div className="skeleton-row"/>
                  </>
                )}
                {(activityModal.items || []).map((u, idx) => (
                  <div key={u._id || idx} className="list-row">
                    <div>{u.username}</div>
                    <div>{u.email}</div>
                    <div>{new Date(u.createdAt).toLocaleString()}</div>
                    <div>{u.currentLevel ? `${String(u.currentLevel.difficulty).toUpperCase()} ${u.currentLevel.level}` : '—'}</div>
                    <div>{u.totalPoints ?? 0}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="modal-footer" style={{display:'flex', gap:10, justifyContent:'flex-end', padding:'12px 20px 16px 20px', borderTop:'1px solid rgba(255,255,255,0.08)'}}>
            {activityModal.hasMore && (
              <button
                type="button"
                className="load-more-btn"
                onClick={() => loadActivity(activityModal.type, activityModal.since, activityModal.page + 1, false)}
                disabled={loading}
              >
                {loading ? '⏳ Loading...' : 'Load More'}
              </button>
            )}
            <button type="button" className="close-btn" onClick={() => setActivityModal({ open: false, type: null, since: null, items: [], page: 1, hasMore: true })}>Close</button>
          </div>
        </div>
      </div>
    );
  };

  const handleAddWord = async (e) => {
    e.preventDefault();
    if (!newWord.word || !newWord.hint) {
      setError('Word and hint are required');
      return;
    }

    if (newWord.word.length !== 5) {
      setError('Word must be exactly 5 letters');
      return;
    }

    try {
      setLoading(true);
      const response = await adminAPI.addWord({
        ...newWord,
        word: newWord.word.toUpperCase(),
        level: parseInt(newWord.level) || 1,
        poeticLine: newWord.poeticLine || undefined
      });
      setNewWord({ word: '', difficulty: 'easy', level: 1, hint: '', poeticLine: '', category: 'general' });
      // Add new word to local state
      setWords([response.word, ...words]);
      setStats(prev => ({ ...prev, totalWords: prev.totalWords + 1 }));
      setError('');
    } catch (err) {
      setError(err.message || 'Failed to add word');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteWord = async (wordId) => {
    if (!window.confirm('Are you sure you want to delete this word? This action cannot be undone.')) return;
    
    try {
      setLoading(true);
      await adminAPI.deleteWord(wordId);
      // Remove word from local state immediately
      setWords(words.filter(w => w._id !== wordId));
      setStats(prev => ({ ...prev, totalWords: Math.max(0, prev.totalWords - 1) }));
      setError('');
    } catch (err) {
      setError(err.message || 'Failed to delete word');
    } finally {
      setLoading(false);
    }
  };

  const fetchUsers = async (reset = true) => {
    try {
      setLoading(true);
      const page = reset ? 1 : usersPage;
      const res = await adminAPI.getUsers(page, 20);
      setUsers(reset ? (res.users || []) : [...users, ...(res.users || [])]);
      const totalPages = res?.pagination?.totalPages || 1;
      setUsersHasMore(page < totalPages);
      setUsersPage(page);
    } catch (err) {
      setError(err.message || 'Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'users') fetchUsers(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  const handleDeleteUser = async (userId) => {
    if (!window.confirm('Delete this user and all their games?')) return;
    try {
      setLoading(true);
      await adminAPI.deleteUser(userId);
      setUsers(users.filter(u => (u._id || u.id) !== userId));
    } catch (err) {
      setError(err.message || 'Failed to delete user');
    } finally {
      setLoading(false);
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
          <button type="button" className="activity-item clickable" onClick={() => openActivity('games')}>
            <span className="activity-icon">🎯</span>
            <span className="activity-text">View games played today</span>
            <span className="activity-time">today</span>
          </button>
          <button type="button" className="activity-item clickable" onClick={() => openActivity('users')}>
            <span className="activity-icon">👤</span>
            <span className="activity-text">View new users registered today</span>
            <span className="activity-time">today</span>
          </button>
        </div>
      </div>
    </div>
  );

  const openActivity = async (type) => {
    const midnight = new Date();
    midnight.setHours(0,0,0,0);
    setActivityModal({ open: true, type, since: midnight.toISOString(), items: [], page: 1, hasMore: true });
    await loadActivity(type, midnight.toISOString(), 1, true);
  };

  const loadActivity = async (type, sinceISO, page, reset) => {
    try {
      setLoading(true);
      if (type === 'games') {
        const res = await adminAPI.getRecentGames(sinceISO, page, 20);
        setActivityModal(prev => ({
          ...prev,
          items: reset ? (res.games || []) : [...prev.items, ...(res.games || [])],
          page,
          hasMore: page < (res?.pagination?.totalPages || 1)
        }));
      } else if (type === 'users') {
        const res = await adminAPI.getRecentUsers(sinceISO, page, 20);
        setActivityModal(prev => ({
          ...prev,
          items: reset ? (res.users || []) : [...prev.items, ...(res.users || [])],
          page,
          hasMore: page < (res?.pagination?.totalPages || 1)
        }));
      }
    } catch (err) {
      setError(err.message || 'Failed to load activity');
    } finally {
      setLoading(false);
    }
  };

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
            <input
              type="number"
              placeholder="Level (1-20)"
              value={newWord.level}
              onChange={(e) => setNewWord({...newWord, level: parseInt(e.target.value) || 1})}
              min="1"
              max="20"
              className="form-input"
              style={{ maxWidth: '120px' }}
            />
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
            placeholder="Poetic Line (optional - shown as level hint)"
            value={newWord.poeticLine}
            onChange={(e) => setNewWord({...newWord, poeticLine: e.target.value})}
            className="form-input"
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

      <div className="users-table">
        <div className="table-header">
          <div>User</div>
          <div>Email</div>
          <div>Games Played</div>
          <div>Win Rate</div>
          <div>Points</div>
          <div>Level</div>
          <div>Last Active</div>
          <div>Actions</div>
        </div>

        {(users || []).map((u, idx) => (
          <div key={u._id || idx} className="table-row">
            <div className="user-cell">
              <div className="user-avatar">{String(u.username || '?').slice(0,2).toUpperCase()}</div>
              <div>{u.username}</div>
            </div>
            <div>{u.email}</div>
            <div>{u.totalGamesPlayed || 0}</div>
            <div>{((u.winRate || 0) * 100).toFixed(1)}%</div>
            <div>{u.totalPoints || 0}</div>
            <div>{u.currentLevel ? `${String(u.currentLevel.difficulty).toUpperCase()} ${u.currentLevel.level}` : '—'}</div>
            <div>{u.lastLogin ? new Date(u.lastLogin).toLocaleString() : '—'}</div>
            <div>
              <button className="delete-btn" onClick={() => handleDeleteUser(u._id)}>🗑️</button>
            </div>
          </div>
        ))}
      </div>

      {usersHasMore && (
        <div className="load-more-section">
          <button className="load-more-btn" disabled={loading} onClick={async () => { await fetchUsers(false); setUsersPage(p => p + 1); }}>
            {loading ? '⏳ Loading...' : 'Load More'}
          </button>
        </div>
      )}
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
      {renderActivityModal()}
    </div>
  );
};

export default AdminPanel;