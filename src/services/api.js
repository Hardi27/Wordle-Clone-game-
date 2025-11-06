const API_BASE = process.env.REACT_APP_API_BASE || "http://localhost:4000";

// JWT Token management
const getToken = () => localStorage.getItem('auth_token');
const setToken = (token) => localStorage.setItem('auth_token', token);
const removeToken = () => localStorage.removeItem('auth_token');

// Guest ID management
const getGuestId = () => {
  let guestId = localStorage.getItem('guest_id');
  if (!guestId) {
    guestId = 'guest_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    localStorage.setItem('guest_id', guestId);
  }
  return guestId;
};

// API Headers
const getHeaders = (includeAuth = true) => {
  const headers = {
    'Content-Type': 'application/json',
    'x-guest-id': getGuestId()
  };
  
  if (includeAuth) {
    const token = getToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
  }
  
  return headers;
};

// Authentication APIs
export const authAPI = {
  signup: async ({ email, username, password }) => {
    const res = await fetch(`${API_BASE}/api/auth/signup`, {
      method: "POST",
      headers: getHeaders(false),
      body: JSON.stringify({ email, username, password }),
    });
    
    let data;
    try { data = await res.json(); } catch {}
    
    if (!res.ok) {
      throw new Error(data?.error || `Signup failed (${res.status})`);
    }
    
    // Store token
    setToken(data.token);
    return data;
  },

  login: async ({ email, password }) => {
    const res = await fetch(`${API_BASE}/api/auth/login`, {
      method: "POST",
      headers: getHeaders(false),
      body: JSON.stringify({ email, password }),
    });
    
    let data;
    try { data = await res.json(); } catch {}
    
    if (!res.ok) {
      throw new Error(data?.error || `Login failed (${res.status})`);
    }
    
    // Store token
    setToken(data.token);
    return data;
  },

  logout: () => {
    removeToken();
    localStorage.removeItem('auth_user');
  },

  getProfile: async () => {
    const res = await fetch(`${API_BASE}/api/user/profile`, {
      headers: getHeaders(true),
    });
    
    let data;
    try { data = await res.json(); } catch {}
    
    if (!res.ok) {
      throw new Error(data?.error || `Failed to get profile (${res.status})`);
    }
    
    return data;
  }
};

// Game APIs
export const gameAPI = {
  startGame: async (difficulty = 'easy', level = 1) => {
    try {
      const res = await fetch(`${API_BASE}/api/game/start`, {
        method: "POST",
        headers: getHeaders(false),
        body: JSON.stringify({ difficulty, level }),
      });
      
      let data;
      try { data = await res.json(); } catch {}
      
      if (!res.ok) {
        throw new Error(data?.error || `Failed to start game (${res.status})`);
      }
      
      return data;
    } catch (error) {
      if (error.name === 'TypeError' && error.message.includes('fetch')) {
        throw new Error('Cannot connect to server. Please make sure the backend server is running on port 4000.');
      }
      throw error;
    }
  },

  submitGame: async (gameData) => {
    const res = await fetch(`${API_BASE}/api/game/submit`, {
      method: "POST",
      headers: getHeaders(true), // Include both guest and auth headers when available
      body: JSON.stringify(gameData),
    });
    
    let data;
    try { data = await res.json(); } catch {}
    
    if (!res.ok) {
      throw new Error(data?.error || `Failed to submit game (${res.status})`);
    }
    
    return data;
  }
};

// Leaderboard API
export const leaderboardAPI = {
  getLeaderboard: async (page = 1, limit = 20, difficulty = null, timeFilter = 'all', sortBy = 'winRate') => {
    const params = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString(),
      timeFilter,
      sortBy
    });
    
    if (difficulty) params.append('difficulty', difficulty);
    
    const res = await fetch(`${API_BASE}/api/leaderboard?${params}`, {
      headers: getHeaders(false),
    });
    
    let data;
    try { data = await res.json(); } catch {}
    
    if (!res.ok) {
      throw new Error(data?.error || `Failed to get leaderboard (${res.status})`);
    }
    
    return data;
  }
};

// Admin APIs
export const adminAPI = {
  addWord: async (wordData) => {
    const res = await fetch(`${API_BASE}/api/admin/words`, {
      method: "POST",
      headers: getHeaders(true),
      body: JSON.stringify(wordData),
    });
    
    let data;
    try { data = await res.json(); } catch {}
    
    if (!res.ok) {
      throw new Error(data?.error || `Failed to add word (${res.status})`);
    }
    
    return data;
  },

  getWords: async (page = 1, limit = 50, difficulty = null, category = null) => {
    const params = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString()
    });
    
    if (difficulty) params.append('difficulty', difficulty);
    if (category) params.append('category', category);
    
    const res = await fetch(`${API_BASE}/api/admin/words?${params}`, {
      headers: getHeaders(true),
    });
    
    let data;
    try { data = await res.json(); } catch {}
    
    if (!res.ok) {
      throw new Error(data?.error || `Failed to get words (${res.status})`);
    }
    
    return data;
  }
};

// Progress API (placeholder - implement on server if needed)
export const apiGetProgress = async (userId, difficulty) => {
  // Placeholder implementation - returns default progress
  // TODO: Implement actual API call when server endpoint is ready
  return { highestLevelCompleted: 0 };
};

// Utility functions
export const isAuthenticated = () => !!getToken();
export const getStoredToken = getToken;
