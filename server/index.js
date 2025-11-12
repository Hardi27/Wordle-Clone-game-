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
  totalPoints: { type: Number, default: 0 },
  bestTime: { type: Number, default: null },
  averageAttempts: { type: Number, default: 0 },
  completedLevels: [{
    difficulty: { type: String, enum: ['easy', 'medium', 'hard'] },
    level: { type: Number },
    points: { type: Number },
    completedAt: { type: Date, default: Date.now }
  }],
  currentLevel: {
    difficulty: { type: String, enum: ['easy', 'medium', 'hard'], default: 'easy' },
    level: { type: Number, default: 1 }
  },
  accountCreated: { type: Date, default: Date.now },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

const wordSchema = new mongoose.Schema({
  word: { type: String, required: true, unique: true, uppercase: true },
  difficulty: { type: String, enum: ['easy', 'medium', 'hard'], required: true },
  level: { type: Number, required: true, min: 1, max: 20, default: 1 },
  hint: { type: String, required: true },
  poeticLine: { type: String }, // Poetic line associated with this level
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

// JWT Middleware - optional (doesn't fail if no token)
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

// Optional JWT Middleware - doesn't fail if no token (for guest access)
const optionalAuth = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (token) {
    jwt.verify(token, process.env.JWT_SECRET || 'fallback_secret', (err, user) => {
      if (!err && user) {
        req.user = user;
        console.log('✅ Token verified successfully for user:', user.userId);
      } else {
        console.log('⚠️ Token verification failed:', err?.message);
      }
      next();
    });
  } else {
    console.log('ℹ️ No auth token provided');
    next();
  }
};

const requireAdmin = (req, res, next) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
};

// Guest tracking middleware - only applies to guests, not authenticated users
const trackGuestGame = async (req, res, next) => {
  // Debug: Log authentication status
  console.log('🔍 trackGuestGame - Checking auth status:', {
    hasUser: !!req.user,
    userId: req.user?.userId,
    hasAuthHeader: !!req.headers['authorization'],
    authHeader: req.headers['authorization'] ? req.headers['authorization'].substring(0, 30) + '...' : 'none'
  });
  
  // Skip guest tracking if user is authenticated
  if (req.user && req.user.userId) {
    console.log('✅ User authenticated, skipping guest limit check:', req.user.userId);
    return next();
  }

  console.log('👤 Guest user detected, checking daily limit...');
  const guestId = req.headers['x-guest-id'];
  if (!guestId) {
    console.log('⚠️ No guest ID found, allowing access');
    return next();
  }

  try {
    let guestSession = await Models.GuestSession.findOne({ guestId });
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (!guestSession) {
      guestSession = new Models.GuestSession({ 
        guestId, 
        ipAddress: req.ip,
        gamesPlayedToday: 0,
        lastGameDate: today
      });
    }

    // Reset daily count if it's a new day
    if (guestSession.lastGameDate < today) {
      guestSession.gamesPlayedToday = 0;
      guestSession.lastGameDate = today;
    }

    // Check daily limit - guests can only play 3 games per day
    const dailyLimit = parseInt(process.env.GUEST_DAILY_LIMIT) || 3;
    console.log(`📊 Guest ${guestId}: ${guestSession.gamesPlayedToday}/${dailyLimit} games today`);
    
    if (guestSession.gamesPlayedToday >= dailyLimit) {
      console.log('❌ Guest limit reached');
      return res.status(429).json({ 
        error: `Daily limit reached. Guests can only play ${dailyLimit} games per day. Sign up for unlimited play!` 
      });
    }

    req.guestSession = guestSession;
    next();
  } catch (error) {
    console.error('Error in trackGuestGame:', error);
    next(error);
  }
};

// Routes
app.get('/', (req, res) => res.json({ 
  status: 'ok', 
  message: 'Wordle Clone API - MERN Stack',
  version: '1.0.0'
}));

// Debug endpoint to check authentication
app.get('/api/debug/auth', optionalAuth, (req, res) => {
  res.json({
    authenticated: !!req.user,
    user: req.user || null,
    hasToken: !!req.headers['authorization']
  });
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
app.post('/api/game/start', optionalAuth, trackGuestGame, async (req, res) => {
  try {
    const { difficulty = 'easy', level = 1 } = req.body;
    const guestId = req.headers['x-guest-id'];
    const userId = req.user?.userId;
    
    console.log('🎮 Game start request:', { 
      difficulty, 
      level, 
      userId: userId || 'guest', 
      guestId: guestId ? guestId.substring(0, 10) + '...' : 'none',
      hasAuth: !!req.user 
    });
    
    // Get specific word for difficulty and level (same word for same level)
    let word = await Models.Word.findOne({ 
      difficulty, 
      level: parseInt(level), 
      isActive: true 
    });

    // If no word found for specific level, try to get any word for that difficulty
    if (!word) {
      console.log(`⚠️ No word found for ${difficulty} level ${level}, trying to get any word for difficulty...`);
      word = await Models.Word.findOne({ 
        difficulty, 
        isActive: true 
      });
    }

    if (!word) {
      console.error(`❌ No words available for difficulty: ${difficulty}`);
      return res.status(404).json({ 
        error: `No word found for ${difficulty} level ${level}. Please contact admin to add words.` 
      });
    }

    const selectedWord = word;
    
    res.json({
      gameId: Date.now().toString(),
      word: selectedWord.word,
      hint: selectedWord.hint,
      poeticLine: selectedWord.poeticLine || selectedWord.hint, // Use poetic line if available
      difficulty: selectedWord.difficulty,
      level: parseInt(level),
      maxAttempts: 6
    });

  } catch (error) {
    console.error('Game start error:', error);
    res.status(500).json({ error: 'Server error starting game' });
  }
});

app.post('/api/game/submit', optionalAuth, trackGuestGame, async (req, res) => {
  try {
    const { gameId, word, difficulty, level = 1, attempts, won, timeTaken, hintsUsed, points } = req.body;
    const guestId = req.headers['x-guest-id'];
    const userId = req.user?.userId;

    // Validate game data
    if (!word || !difficulty || !Array.isArray(attempts)) {
      return res.status(400).json({ error: 'Invalid game data' });
    }

    // Create game record
    const game = await Models.Game.create({
      userId,
      guestId,
      word,
      difficulty,
      level: parseInt(level),
      attempts,
      won,
      attemptsCount: attempts.length,
      timeTaken,
      hintsUsed,
      points: points || 0
    });

    // Update guest session if applicable
    if (guestId && req.guestSession && !userId) {
      req.guestSession.gamesPlayedToday += 1;
      await req.guestSession.save();
    }

    // Update user stats if logged in
    if (userId) {
      const user = await Models.User.findById(userId);
      if (user) {
        user.totalGamesPlayed += 1;
        if (won) {
          user.totalGamesWon += 1;
          // Award 10 points for completing a level (minus hint costs)
          const levelPoints = points || 10;
          user.totalPoints = (user.totalPoints || 0) + levelPoints;
          
          // Add completed level
          const completedLevel = {
            difficulty,
            level: parseInt(level),
            points: levelPoints,
            completedAt: new Date()
          };
          
          // Check if level already completed
          const existingLevel = user.completedLevels?.find(
            cl => cl.difficulty === difficulty && cl.level === parseInt(level)
          );
          
          if (!existingLevel) {
            if (!user.completedLevels) user.completedLevels = [];
            user.completedLevels.push(completedLevel);
            
            // Update current level (progression logic - unlock next level)
            if (!user.currentLevel) {
              user.currentLevel = { difficulty: 'easy', level: 1 };
            }
            
            if (user.currentLevel.difficulty === difficulty) {
              // Unlock next level in same difficulty
              if (parseInt(level) >= user.currentLevel.level) {
                user.currentLevel.level = parseInt(level) + 1;
              }
            } else if (difficulty === 'easy' && user.currentLevel.difficulty === 'easy') {
              // If starting from easy, unlock next easy level
              user.currentLevel.level = Math.max(user.currentLevel.level, parseInt(level) + 1);
            }
          }
        }
        
        // Update best time
        if (won && (!user.bestTime || timeTaken < user.bestTime)) {
          user.bestTime = timeTaken;
        }
        
        // Update average attempts
        const totalAttempts = user.averageAttempts * (user.totalGamesPlayed - 1) + attempts.length;
        user.averageAttempts = totalAttempts / user.totalGamesPlayed;
        
        await user.save();
      }
    }

    res.json({ 
      success: true, 
      gameId: game._id,
      message: won ? 'Congratulations! You won!' : 'Game over. Better luck next time!'
    });

  } catch (error) {
    console.error('Game submit error:', error);
    res.status(500).json({ error: 'Server error submitting game' });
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

// Leaderboard
app.get('/api/leaderboard', async (req, res) => {
  try {
    const { page = 1, limit = 20, difficulty } = req.query;
    const skip = (page - 1) * limit;

    let matchStage = { isActive: true };
    if (difficulty) matchStage.difficulty = difficulty;

    const leaderboard = await Models.User.aggregate([
      { $match: { isActive: true, totalGamesPlayed: { $gt: 0 } } },
      { $project: {
          username: 1,
          totalGamesPlayed: 1,
          totalGamesWon: 1,
          winRate: { $divide: ['$totalGamesWon', '$totalGamesPlayed'] },
          bestTime: 1,
          averageAttempts: 1
        }
      },
      { $sort: { winRate: -1, bestTime: 1 } },
      { $skip: skip },
      { $limit: parseInt(limit) }
    ]);

    const total = await Models.User.countDocuments({ isActive: true, totalGamesPlayed: { $gt: 0 } });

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

// Admin Routes
app.post('/api/admin/words', authenticateToken, requireAdmin, [
  body('word').isLength({ min: 5, max: 5 }),
  body('difficulty').isIn(['easy', 'medium', 'hard']),
  body('hint').notEmpty(),
  body('level').optional().isInt({ min: 1, max: 20 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { word, difficulty, hint, poeticLine, category = 'general', level = 1 } = req.body;
    
    // Check if word exists
    const existingWord = await Models.Word.findOne({ word: word.toUpperCase() });
    if (existingWord) {
      return res.status(400).json({ error: 'Word already exists' });
    }

    const newWord = await Models.Word.create({
      word: word.toUpperCase(),
      difficulty,
      level: parseInt(level) || 1,
      hint,
      poeticLine: poeticLine || hint, // Use poetic line if provided, otherwise use hint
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

app.delete('/api/admin/words/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    
    const word = await Models.Word.findByIdAndDelete(id);
    
    if (!word) {
      return res.status(404).json({ error: 'Word not found' });
    }

    res.json({
      message: 'Word deleted successfully',
      word
    });

  } catch (error) {
    console.error('Delete word error:', error);
    res.status(500).json({ error: 'Server error deleting word' });
  }
});

app.get('/api/admin/stats', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const totalUsers = await Models.User.countDocuments();
    const totalGames = await Models.Game.countDocuments();
    const totalWords = await Models.Word.countDocuments({ isActive: true });
    const activeUsers = await Models.User.countDocuments({ 
      lastLogin: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } 
    });

    res.json({
      stats: {
        totalUsers,
        totalGames,
        totalWords,
        activeUsers
      }
    });

  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({ error: 'Server error getting stats' });
  }
});

// Initialize default words if none exist
async function initializeDefaultWords() {
  try {
    const wordCount = await Models.Word.countDocuments();
    if (wordCount === 0) {
      const defaultWords = [
        { word: 'HELLO', difficulty: 'easy', level: 1, hint: 'A friendly greeting', poeticLine: 'Say hello to a new day' },
        { word: 'WORLD', difficulty: 'easy', level: 2, hint: 'Our planet', poeticLine: 'Explore the world around you' },
        { word: 'GAMES', difficulty: 'easy', level: 3, hint: 'Fun activities', poeticLine: 'Play games and have fun' },
        { word: 'LEARN', difficulty: 'medium', level: 1, hint: 'To gain knowledge', poeticLine: 'Learn something new today' },
        { word: 'CREATE', difficulty: 'medium', level: 2, hint: 'To make something new', poeticLine: 'Create your own path' },
        { word: 'SYSTEM', difficulty: 'hard', level: 1, hint: 'A set of connected things', poeticLine: 'System of interconnected parts' }
      ];

      await Models.Word.insertMany(defaultWords);
      console.log('✅ Default words initialized');
    } else {
      // Check if words have level field, if not update them
      const wordsWithoutLevel = await Models.Word.find({ level: { $exists: false } });
      if (wordsWithoutLevel.length > 0) {
        console.log(`📝 Updating ${wordsWithoutLevel.length} words to include level field...`);
        for (let i = 0; i < wordsWithoutLevel.length; i++) {
          await Models.Word.updateOne(
            { _id: wordsWithoutLevel[i]._id },
            { $set: { level: i + 1 } }
          );
        }
        console.log('✅ Words updated with level field');
      }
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


