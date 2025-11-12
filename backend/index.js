require('dotenv').config({ path: './config.env' });
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const helmet = require('helmet');
const { body, validationResult } = require('express-validator');

const app = express();

// Security middleware
app.use(helmet());
app.use(cors());
app.use(express.json());

// Rate limiting
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000, // 15 minutes
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100,
  message: 'Too many requests from this IP, please try again later.'
});
app.use('/api/', limiter);

// MongoDB Connection
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/wordle_game_db';
mongoose
  .connect(MONGO_URI)
  .then(() => console.log('✅ MongoDB connected to: wordle_game_db'))
  .catch((err) => console.error('❌ MongoDB error:', err));

// Schemas
const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, lowercase: true },
  username: { type: String, required: true, unique: true, trim: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ['user', 'admin'], default: 'user' },
  lastLogin: { type: Date, default: Date.now },
  totalGamesPlayed: { type: Number, default: 0 },
  totalGamesWon: { type: Number, default: 0 },
  bestTime: { type: Number, default: null },
  averageAttempts: { type: Number, default: 0 },
  totalPoints: { type: Number, default: 0 },
  currentLevel: {
    difficulty: { type: String, enum: ['easy', 'medium', 'hard'], default: 'easy' },
    level: { type: Number, default: 1 }
  },
  completedLevels: [{
    difficulty: { type: String, enum: ['easy', 'medium', 'hard'] },
    level: { type: Number },
    points: { type: Number },
    completedAt: { type: Date, default: Date.now }
  }],
  accountCreated: { type: Date, default: Date.now },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

 

const wordSchema = new mongoose.Schema({
  word: { type: String, required: true, unique: true, uppercase: true },
  difficulty: { type: String, enum: ['easy', 'medium', 'hard'], required: true },
  level: { type: Number, required: true, min: 1, max: 20 },
  hint: { type: String, required: true },
  category: { type: String, default: 'general' },
  addedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

const gameSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  guestId: { type: String }, // For guest users
  word: { type: String, required: true },
  difficulty: { type: String, enum: ['easy', 'medium', 'hard'], required: true },
  level: { type: Number, default: 1 },
  attempts: [{ type: String, required: true }],
  won: { type: Boolean, required: true },
  attemptsCount: { type: Number, required: true },
  timeTaken: { type: Number, required: true },
  hintsUsed: { type: Number, default: 0 },
  points: { type: Number, default: 0 },
  startedAt: { type: Date, default: Date.now },
  completedAt: { type: Date, default: Date.now }
}, { timestamps: true });

const guestSessionSchema = new mongoose.Schema({
  guestId: { type: String, required: true, unique: true },
  gamesPlayedToday: { type: Number, default: 0 },
  lastGameDate: { type: Date, default: Date.now },
  ipAddress: { type: String }
}, { timestamps: true });

const Models = {
  User: mongoose.model('User', userSchema),
  Word: mongoose.model('Word', wordSchema),
  Game: mongoose.model('Game', gameSchema),
  GuestSession: mongoose.model('GuestSession', guestSessionSchema)
};

// JWT Middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  jwt.verify(token, process.env.JWT_SECRET || 'fallback_secret', (err, user) => {
    if (err) return res.status(403).json({ error: 'Invalid or expired token' });
    req.user = user;
    next();
  });
};

const requireAdmin = (req, res, next) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
};

// Guest tracking middleware
const trackGuestGame = async (req, res, next) => {
  const guestId = req.headers['x-guest-id'];
  if (!guestId) return next();

  try {
    let guestSession = await Models.GuestSession.findOne({ guestId });
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (!guestSession) {
      try {
        guestSession = new Models.GuestSession({ 
          guestId, 
          ipAddress: req.ip || req.connection?.remoteAddress,
          gamesPlayedToday: 0,
          lastGameDate: today
        });
        await guestSession.save();
      } catch (saveError) {
        // If save fails (e.g., duplicate key due to race condition), try to fetch again
        if (saveError.code === 11000) {
          guestSession = await Models.GuestSession.findOne({ guestId });
        } else {
          throw saveError;
        }
      }
    }

    if (guestSession) {
      // Reset daily count if it's a new day
      const lastGameDate = new Date(guestSession.lastGameDate);
      lastGameDate.setHours(0, 0, 0, 0);
      
      if (lastGameDate.getTime() < today.getTime()) {
        guestSession.gamesPlayedToday = 0;
        guestSession.lastGameDate = today;
        await guestSession.save();
      }

      // Check daily limit (only for game start, not submission)
      // We check limit on start, but allow submission even if over limit
      const dailyLimit = parseInt(process.env.GUEST_DAILY_LIMIT) || 50;
      // Only check limit if this is a game start request (not submit)
      if (req.path === '/api/game/start' && guestSession.gamesPlayedToday >= dailyLimit) {
        return res.status(429).json({ 
          error: `Daily limit reached. Guests can only play ${dailyLimit} games per day. Sign up to play unlimited games!` 
        });
      }

      req.guestSession = guestSession;
    }
    next();
  } catch (error) {
    console.error('❌ Track guest game error:', error);
    // Don't block the request if guest tracking fails
    next();
  }
};

// Routes
app.get('/', (req, res) => res.json({ 
  status: 'ok', 
  message: 'Wordle Clone API - MERN Stack',
  version: '1.0.0'
}));

// Temporary route to clear guest sessions for demo
app.post('/api/demo/reset-guests', async (req, res) => {
  try {
    await Models.GuestSession.deleteMany({});
    res.json({ message: 'Guest sessions cleared for demo' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to clear guest sessions' });
  }
});

// Admin: Recent games activity
app.get('/api/admin/activity/games', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { since, limit = 20, page = 1 } = req.query;
    const parsedSince = since ? new Date(since) : new Date(Date.now() - 24 * 60 * 60 * 1000);
    const lim = parseInt(limit) || 20;
    const p = parseInt(page) || 1;
    const skip = (p - 1) * lim;

    const filter = { createdAt: { $gte: parsedSince } };
    const total = await Models.Game.countDocuments(filter);
    const games = await Models.Game.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(lim)
      .populate('userId', 'username email');

    res.json({
      games: games.map(g => ({
        id: g._id,
        user: g.userId ? { username: g.userId.username, email: g.userId.email, id: g.userId._id } : null,
        guestId: g.guestId || null,
        word: g.word,
        difficulty: g.difficulty,
        level: g.level,
        attemptsCount: g.attemptsCount,
        won: g.won,
        points: g.points,
        completedAt: g.completedAt,
        createdAt: g.createdAt
      })),
      pagination: { currentPage: p, totalPages: Math.ceil(total / lim), total }
    });
  } catch (error) {
    console.error('Admin activity games error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Admin: Recent users activity (registrations)
app.get('/api/admin/activity/users', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { since, limit = 20, page = 1 } = req.query;
    const parsedSince = since ? new Date(since) : new Date(Date.now() - 24 * 60 * 60 * 1000);
    const lim = parseInt(limit) || 20;
    const p = parseInt(page) || 1;
    const skip = (p - 1) * lim;

    const filter = { createdAt: { $gte: parsedSince } };
    const total = await Models.User.countDocuments(filter);
    const users = await Models.User.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(lim)
      .select('username email role createdAt currentLevel totalPoints totalGamesPlayed');

    res.json({
      users,
      pagination: { currentPage: p, totalPages: Math.ceil(total / lim), total }
    });
  } catch (error) {
    console.error('Admin activity users error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});
// Reset specific guest session by guest ID
app.post('/api/demo/reset-guest', async (req, res) => {
  try {
    const { guestId } = req.body;
    if (!guestId) {
      return res.status(400).json({ error: 'Guest ID is required' });
    }
    await Models.GuestSession.deleteOne({ guestId });
    res.json({ message: 'Guest session cleared' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to clear guest session' });
  }
});

// Authentication Routes
app.post('/api/auth/signup', [
  body('email').isEmail().normalizeEmail(),
  body('username').isLength({ min: 3, max: 20 }).trim(),
  body('password').isLength({ min: 6 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { email, username, password } = req.body;
    
    // Check existing user
    const existingUser = await Models.User.findOne({ 
      $or: [{ email }, { username }] 
    });
    
    if (existingUser) {
      return res.status(400).json({ 
        error: existingUser.email === email ? 'Email already registered' : 'Username already taken' 
      });
    }

    // Hash password
    const saltRounds = 12;
    const passwordHash = await bcrypt.hash(password, saltRounds);
    
    // Create user
    const user = await Models.User.create({
      email,
      username,
      passwordHash
    });

    // Generate JWT
    const token = jwt.sign(
      { userId: user._id, email: user.email, role: user.role },
      process.env.JWT_SECRET || 'fallback_secret',
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    res.status(201).json({
      message: 'User created successfully',
      user: {
        userId: user._id,
        email: user.email,
        username: user.username,
        role: user.role
      },
      token
    });

  } catch (error) {
    console.error('Signup error:', error);
    res.status(500).json({ error: 'Server error during signup' });
  }
});

app.post('/api/auth/login', [
  body('email').isEmail().normalizeEmail(),
  body('password').notEmpty()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { email, password } = req.body;
    
    // Find user
    const user = await Models.User.findOne({ email });
    if (!user || !user.isActive) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.passwordHash);
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Update last login
    user.lastLogin = new Date();
    await user.save();

    // Generate JWT
    const token = jwt.sign(
      { userId: user._id, email: user.email, role: user.role },
      process.env.JWT_SECRET || 'fallback_secret',
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    res.json({
      message: 'Login successful',
      user: {
        userId: user._id,
        email: user.email,
        username: user.username,
        role: user.role
      },
      token
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Server error during login' });
  }
});

// Game Routes
app.post('/api/game/start', trackGuestGame, async (req, res) => {
  try {
    const { difficulty = 'easy', level = 1 } = req.body;
    const guestId = req.headers['x-guest-id'];
    
    // Get specific word for difficulty and level
    const word = await Models.Word.findOne({ 
      difficulty, 
      level: parseInt(level), 
      isActive: true 
    });

    if (!word) {
      return res.status(404).json({ error: `No word found for ${difficulty} level ${level}` });
    }

    const selectedWord = word;
    
    res.json({
      gameId: Date.now().toString(),
      word: selectedWord.word,
      hint: selectedWord.hint,
      difficulty: selectedWord.difficulty,
      level: parseInt(level),
      maxAttempts: 6
    });

  } catch (error) {
    console.error('Game start error:', error);
    res.status(500).json({ error: 'Server error starting game' });
  }
});

// Optional auth middleware for game submission (allows both authenticated and guest users)
const optionalAuth = (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (token) {
      jwt.verify(token, process.env.JWT_SECRET || 'fallback_secret', (err, user) => {
        if (!err && user) {
          req.user = user;
        }
        next();
      });
    } else {
      next();
    }
  } catch (error) {
    console.error('Optional auth error:', error);
    next(); // Continue even if auth fails
  }
};

app.post('/api/game/submit', optionalAuth, trackGuestGame, async (req, res) => {
  try {
    const { gameId, word, difficulty, level = 1, attempts, won, timeTaken, hintsUsed, points } = req.body;
    const guestId = req.headers['x-guest-id'];
    const userId = req.user?.userId;

    // Debug logging
    console.log('🎮 Game submission received:');
    console.log('- User ID:', userId);
    console.log('- Guest ID:', guestId);
    console.log('- Won:', won);
    console.log('- Points:', points, typeof points);
    console.log('- Full body:', JSON.stringify(req.body, null, 2));

    // Validate game data
    if (!word || !difficulty || !Array.isArray(attempts)) {
      return res.status(400).json({ error: 'Invalid game data' });
    }

    // Create game record
    let game;
    try {
      // Convert userId to ObjectId if it exists, otherwise set to null
      const userIdObj = userId && mongoose.Types.ObjectId.isValid(userId) 
        ? new mongoose.Types.ObjectId(userId) 
        : null;
      
      // Ensure attempts are strings
      const attemptsArray = Array.isArray(attempts) 
        ? attempts.map(a => String(a)).filter(a => a.length > 0)
        : [];
      
      game = await Models.Game.create({
        userId: userIdObj,
        guestId: guestId || undefined,
        word: String(word).toUpperCase(),
        difficulty: String(difficulty),
        level: parseInt(level) || 1,
        attempts: attemptsArray,
        won: Boolean(won),
        attemptsCount: attemptsArray.length || 0,
        timeTaken: parseInt(timeTaken) || 0,
        hintsUsed: parseInt(hintsUsed) || 0,
        points: parseInt(points) || 0
      });
      console.log('✅ Game record created:', game._id);
    } catch (gameError) {
      console.error('❌ Error creating game record:', gameError);
      console.error('Game error details:', {
        message: gameError.message,
        name: gameError.name,
        errors: gameError.errors
      });
      throw gameError;
    }

    // Update guest session if applicable (only for guest users, not logged in users)
    if (guestId && req.guestSession && !userId) {
      try {
        req.guestSession.gamesPlayedToday += 1;
        await req.guestSession.save();
        console.log('✅ Guest session updated:', req.guestSession.gamesPlayedToday);
      } catch (error) {
        console.error('❌ Error updating guest session:', error);
        // Don't fail the request if guest session update fails
      }
    }

    // Update user stats if logged in
    if (userId && mongoose.Types.ObjectId.isValid(userId)) {
      try {
        const user = await Models.User.findById(userId);
        if (!user) {
          console.warn('⚠️ User not found:', userId);
          // Continue even if user not found
        } else {
          user.totalGamesPlayed += 1;
          if (won) {
            user.totalGamesWon += 1;
            // Add points (ensure it's a number)
            const pointsToAdd = parseInt(points) || 0;
            user.totalPoints = (user.totalPoints || 0) + pointsToAdd;
            
            // Add completed level
            const completedLevel = {
              difficulty,
              level: parseInt(level),
              points: pointsToAdd,
              completedAt: new Date()
            };
            
            // Initialize completedLevels if it doesn't exist
            if (!user.completedLevels) {
              user.completedLevels = [];
            }
            
            // Check if level already completed
            const existingLevel = user.completedLevels.find(
              cl => cl.difficulty === difficulty && cl.level === parseInt(level)
            );
            
            if (!existingLevel) {
              user.completedLevels.push(completedLevel);
              
              // Initialize currentLevel if it doesn't exist
              if (!user.currentLevel) {
                user.currentLevel = { difficulty: 'easy', level: 1 };
              }
              
              // Update current level (progression logic - unlock next level)
              if (user.currentLevel.difficulty === difficulty) {
                // Unlock next level in same difficulty
                user.currentLevel.level = Math.max(user.currentLevel.level, parseInt(level) + 1);
              } else if (difficulty === 'easy') {
                // If completing easy levels, ensure easy progression
                if (!user.currentLevel.difficulty || user.currentLevel.difficulty === 'easy') {
                  user.currentLevel = { difficulty: 'easy', level: Math.max(user.currentLevel.level || 1, parseInt(level) + 1) };
                }
              }
            }
          }
          
          // Update best time
          if (won && (!user.bestTime || timeTaken < user.bestTime)) {
            user.bestTime = timeTaken;
          }
          
          // Update average attempts (use saved game.attemptsCount)
          if (user.totalGamesPlayed > 0) {
            const totalAttempts = (user.averageAttempts || 0) * (user.totalGamesPlayed - 1) + (game?.attemptsCount || 0);
            user.averageAttempts = totalAttempts / user.totalGamesPlayed;
          } else {
            user.averageAttempts = game?.attemptsCount || 0;
          }
          
          await user.save();
          console.log('✅ User stats updated:', {
            totalPoints: user.totalPoints,
            totalGamesPlayed: user.totalGamesPlayed,
            currentLevel: user.currentLevel
          });
        }
      } catch (userError) {
        console.error('❌ Error updating user stats:', userError);
        console.error('User error stack:', userError.stack);
        // Don't fail the request if user update fails
      }
    }

    res.json({ 
      success: true, 
      gameId: game._id,
      message: won ? 'Congratulations! You won!' : 'Game over. Better luck next time!'
    });

  } catch (error) {
    console.error('❌ Game submit error:', error);
    console.error('Error stack:', error.stack);
    res.status(500).json({ 
      error: 'Server error submitting game',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// User Profile
app.get('/api/user/profile', authenticateToken, async (req, res) => {
  try {
    const user = await Models.User.findById(req.user.userId)
      .select('-passwordHash');
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({ user });
  } catch (error) {
    console.error('Profile error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// User Progress API
app.get('/api/user/progress/:difficulty', authenticateToken, async (req, res) => {
  try {
    const { difficulty } = req.params;
    const user = await Models.User.findById(req.user.userId);
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Find highest completed level for this difficulty
    const completedLevels = (user.completedLevels || []).filter(
      cl => cl.difficulty === difficulty
    );
    
    let highestLevelCompleted = 0;
    if (completedLevels.length > 0) {
      highestLevelCompleted = Math.max(...completedLevels.map(cl => cl.level));
    }

    res.json({
      difficulty,
      highestLevelCompleted,
      totalCompleted: completedLevels.length
    });
  } catch (error) {
    console.error('Progress error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Leaderboard
app.get('/api/leaderboard', async (req, res) => {
  try {
    const { page = 1, limit = 20, difficulty, timeFilter = 'all', sortBy = 'winRate' } = req.query;
    const skip = (page - 1) * limit;

    // Build match stage
    let matchStage = { isActive: true, totalGamesPlayed: { $gt: 0 } };

    const leaderboard = await Models.User.aggregate([
      { $match: matchStage },
      { $project: {
          username: 1,
          totalGamesPlayed: 1,
          totalGamesWon: 1,
          totalPoints: 1,
          winRate: {
            $cond: [
              { $gt: ['$totalGamesPlayed', 0] },
              { $divide: ['$totalGamesWon', '$totalGamesPlayed'] },
              0
            ]
          },
          bestTime: 1,
          averageAttempts: 1,
          _id: 1
        }
      },
      { $sort: getSortStage(sortBy) },
      { $skip: skip },
      { $limit: parseInt(limit) }
    ]);

    const total = await Models.User.countDocuments(matchStage);

    res.json({
      leaderboard,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / limit),
        totalUsers: total
      }
    });
  } catch (error) {
    console.error('Leaderboard error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Helper function for sorting
function getSortStage(sortBy) {
  switch (sortBy) {
    case 'totalGames':
      return { totalGamesPlayed: -1, winRate: -1 };
    case 'bestTime':
      return { bestTime: 1, winRate: -1 };
    case 'totalPoints':
      return { totalPoints: -1, winRate: -1 };
    case 'winRate':
    default:
      return { winRate: -1, totalGamesPlayed: -1, bestTime: 1 };
  }
}

// Admin Dashboard: Stats
app.get('/api/admin/stats', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const [totalUsers, totalGames, totalWords] = await Promise.all([
      Models.User.countDocuments({}),
      Models.Game.countDocuments({}),
      Models.Word.countDocuments({ isActive: true })
    ]);

    const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const activeUsers = await Models.User.countDocuments({ lastLogin: { $gte: since } });

    res.json({ stats: { totalUsers, totalGames, totalWords, activeUsers } });
  } catch (error) {
    console.error('Admin stats error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Admin: Users list
app.get('/api/admin/users', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const total = await Models.User.countDocuments({});
    const users = await Models.User.aggregate([
      { $project: {
          username: 1,
          email: 1,
          role: 1,
          isActive: 1,
          lastLogin: 1,
          totalGamesPlayed: 1,
          totalGamesWon: 1,
          totalPoints: 1,
          currentLevel: 1,
          winRate: {
            $cond: [ { $gt: [ '$totalGamesPlayed', 0 ] }, { $divide: [ '$totalGamesWon', '$totalGamesPlayed' ] }, 0 ]
          }
        }
      },
      { $sort: { lastLogin: -1 } },
      { $skip: skip },
      { $limit: limit }
    ]);

    res.json({
      users,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(total / limit),
        totalUsers: total
      }
    });
  } catch (error) {
    console.error('Admin users error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Admin: Delete user (and their games)
app.delete('/api/admin/users/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid user id' });
    }

    const user = await Models.User.findById(id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    await Promise.all([
      Models.Game.deleteMany({ userId: user._id }),
      Models.User.deleteOne({ _id: user._id })
    ]);

    res.json({ success: true, message: 'User and related games deleted' });
  } catch (error) {
    console.error('Admin delete user error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Admin Routes
app.post('/api/admin/words', authenticateToken, requireAdmin, [
  body('word').isLength({ min: 5, max: 5 }).isUppercase(),
  body('difficulty').isIn(['easy', 'medium', 'hard']),
  body('hint').notEmpty()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { word, difficulty, hint, category = 'general' } = req.body;
    
    // Check if word exists
    const existingWord = await Models.Word.findOne({ word });
    if (existingWord) {
      return res.status(400).json({ error: 'Word already exists' });
    }

    const newWord = await Models.Word.create({
      word: word.toUpperCase(),
      difficulty,
      hint,
      category,
      addedBy: req.user.userId
    });

    res.status(201).json({
      message: 'Word added successfully',
      word: newWord
    });

  } catch (error) {
    console.error('Add word error:', error);
    res.status(500).json({ error: 'Server error adding word' });
  }
});

app.get('/api/admin/words', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { page = 1, limit = 50, difficulty, category } = req.query;
    const skip = (page - 1) * limit;

    let filter = { isActive: true };
    if (difficulty) filter.difficulty = difficulty;
    if (category) filter.category = category;

    const words = await Models.Word.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .populate('addedBy', 'username');

    const total = await Models.Word.countDocuments(filter);

    res.json({
      words,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / limit),
        totalWords: total
      }
    });

  } catch (error) {
    console.error('Get words error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Initialize default words if none exist
async function initializeDefaultWords() {
  try {
    const wordCount = await Models.Word.countDocuments();
    if (wordCount === 0) {
      const defaultWords = [
        { word: 'HELLO', difficulty: 'easy', hint: 'A friendly greeting' },
        { word: 'WORLD', difficulty: 'easy', hint: 'Our planet' },
        { word: 'GAMES', difficulty: 'easy', hint: 'Fun activities' },
        { word: 'LEARN', difficulty: 'medium', hint: 'To gain knowledge' },
        { word: 'CREATE', difficulty: 'medium', hint: 'To make something new' },
        { word: 'SYSTEM', difficulty: 'hard', hint: 'A set of connected things' }
      ];

      await Models.Word.insertMany(defaultWords);
      console.log('✅ Default words initialized');
    }
  } catch (error) {
    console.error('❌ Error initializing default words:', error);
  }
}

// Start server
const port = process.env.PORT || 4000;
app.listen(port, () => {
  console.log(`🚀 API listening on port ${port}`);
  initializeDefaultWords();
});


