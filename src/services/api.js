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
    'Content-Type': 'application/json'
  };

  // Only include guest-id if not authenticated OR when auth headers are not requested
  const token = getToken();
  if (!includeAuth || !token) {
    headers['x-guest-id'] = getGuestId();
  }

  // Include auth token if requested and available
  if (includeAuth && token) {
    headers['Authorization'] = `Bearer ${token}`;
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
    if (data.token) {
      setToken(data.token);
      console.log('✅ Login successful, token stored:', data.token.substring(0, 20) + '...');
      console.log('✅ Token in localStorage:', !!localStorage.getItem('auth_token'));
    } else {
      console.error('❌ No token received from login response');
    }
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
      const headers = getHeaders(true);
      const token = getToken();
      
      console.log('🎮 Starting game:', { difficulty, level, hasToken: !!token, headers: Object.keys(headers) });
      
      const res = await fetch(`${API_BASE}/api/game/start`, {
        method: "POST",
        headers: headers,
        body: JSON.stringify({ difficulty, level }),
      });
      
      let data;
      try { data = await res.json(); } catch {}
      
      if (!res.ok) {
        console.error('❌ Game start failed:', { status: res.status, error: data?.error });
        throw new Error(data?.error || `Failed to start game (${res.status})`);
      }
      
      console.log('✅ Game started successfully:', data);
      return data;
    } catch (error) {
      console.error('❌ Game start error:', error);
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
  },

  getUsers: async (page = 1, limit = 20) => {
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    const res = await fetch(`${API_BASE}/api/admin/users?${params.toString()}`, {
      headers: getHeaders(true),
    });
    let data; try { data = await res.json(); } catch {}
    if (!res.ok) throw new Error(data?.error || `Failed to get users (${res.status})`);
    return data;
  },

  deleteUser: async (userId) => {
    const res = await fetch(`${API_BASE}/api/admin/users/${encodeURIComponent(userId)}`, {
      method: 'DELETE',
      headers: getHeaders(true),
    });
    let data; try { data = await res.json(); } catch {}
    if (!res.ok) throw new Error(data?.error || `Failed to delete user (${res.status})`);
    return data;
  },

  deleteWord: async (wordId) => {
    const res = await fetch(`${API_BASE}/api/admin/words/${wordId}`, {
      method: "DELETE",
      headers: getHeaders(true),
    });
    
    let data;
    try { data = await res.json(); } catch {}
    
    if (!res.ok) {
      throw new Error(data?.error || `Failed to delete word (${res.status})`);
    }
    
    return data;
  },

  getStats: async () => {
    const res = await fetch(`${API_BASE}/api/admin/stats`, {
      headers: getHeaders(true),
    });
    
    let data;
    try { data = await res.json(); } catch {}
    
    if (!res.ok) {
      throw new Error(data?.error || `Failed to get stats (${res.status})`);
    }
    
    return data;
  },

  getRecentGames: async (sinceISO, page = 1, limit = 20) => {
    const params = new URLSearchParams({
      since: sinceISO || new Date(Date.now() - 24*60*60*1000).toISOString(),
      page: String(page),
      limit: String(limit)
    });
    const res = await fetch(`${API_BASE}/api/admin/activity/games?${params.toString()}`, {
      headers: getHeaders(true),
    });
    let data; try { data = await res.json(); } catch {}
    if (!res.ok) throw new Error(data?.error || `Failed to get recent games (${res.status})`);
    return data;
  },

  getRecentUsers: async (sinceISO, page = 1, limit = 20) => {
    const params = new URLSearchParams({
      since: sinceISO || new Date(Date.now() - 24*60*60*1000).toISOString(),
      page: String(page),
      limit: String(limit)
    });
    const res = await fetch(`${API_BASE}/api/admin/activity/users?${params.toString()}`, {
      headers: getHeaders(true),
    });
    let data; try { data = await res.json(); } catch {}
    if (!res.ok) throw new Error(data?.error || `Failed to get recent users (${res.status})`);
    return data;
  }
};

// Progress API
export const apiGetProgress = async (userId, difficulty) => {
  try {
    const res = await fetch(`${API_BASE}/api/user/progress/${difficulty}`, {
      headers: getHeaders(true),
    });

    let data;
    try { data = await res.json(); } catch {}

    if (!res.ok) {
      // If not authenticated, return 0 progress
      if (res.status === 401 || res.status === 403) {
        return { highestLevelCompleted: 0 };
      }
      throw new Error(data?.error || `Failed to get progress (${res.status})`);
    }

    return data;
  } catch (error) {
    console.error('Progress API error:', error);
    return { highestLevelCompleted: 0 };
  }
};

// User Progress API
export const apiGetUserProgress = async (difficulty) => {
  try {
    const res = await fetch(`${API_BASE}/api/user/progress/${difficulty}`, {
      headers: getHeaders(true),
    });

    let data;
    try { data = await res.json(); } catch {}

    if (!res.ok) {
      // If not authenticated, return 0 progress
      if (res.status === 401 || res.status === 403) {
        return { highestLevelCompleted: 0 };
      }
      throw new Error(data?.error || `Failed to get progress (${res.status})`);
    }

    return data;
  } catch (error) {
    console.error('User Progress API error:', error);
    return { highestLevelCompleted: 0 };
  }
};

// Demo/Development APIs
export const demoAPI = {
  resetGuestSessions: async () => {
    const res = await fetch(`${API_BASE}/api/demo/reset-guests`, {
      method: "POST",
      headers: getHeaders(false),
    });
    
    let data;
    try { data = await res.json(); } catch {}
    
    if (!res.ok) {
      throw new Error(data?.error || `Failed to reset guest sessions (${res.status})`);
    }
    
    return data;
  },

  resetGuestSession: async (guestId) => {
    const res = await fetch(`${API_BASE}/api/demo/reset-guest`, {
      method: "POST",
      headers: getHeaders(false),
      body: JSON.stringify({ guestId }),
    });
    
    let data;
    try { data = await res.json(); } catch {}
    
    if (!res.ok) {
      throw new Error(data?.error || `Failed to reset guest session (${res.status})`);
    }
    
    return data;
  }
};

// Utility functions
export const isAuthenticated = () => !!getToken();
export const getStoredToken = getToken;
