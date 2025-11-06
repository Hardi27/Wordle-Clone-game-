const mongoose = require('mongoose');

// Connect to MongoDB
mongoose.connect('mongodb://127.0.0.1:27017/wordle_game_db')
  .then(() => console.log('✅ Connected to MongoDB'))
  .catch(err => console.error('❌ MongoDB connection error:', err));

// Define schemas (same as in index.js)
const userSchema = new mongoose.Schema({
  email: String,
  username: String,
  passwordHash: String,
  role: String,
  lastLogin: Date,
  totalGamesPlayed: { type: Number, default: 0 },
  totalGamesWon: { type: Number, default: 0 },
  bestTime: Number,
  averageAttempts: Number,
  totalPoints: { type: Number, default: 0 },
  currentLevel: {
    difficulty: String,
    level: Number
  },
  completedLevels: [{
    difficulty: String,
    level: Number,
    points: Number,
    completedAt: Date
  }],
  accountCreated: Date,
  isActive: Boolean
}, { timestamps: true });

const gameSchema = new mongoose.Schema({
  userId: mongoose.Schema.Types.ObjectId,
  guestId: String,
  word: String,
  difficulty: String,
  level: Number,
  attempts: [String],
  won: Boolean,
  attemptsCount: Number,
  timeTaken: Number,
  hintsUsed: Number,
  points: Number,
  startedAt: Date,
  completedAt: Date
}, { timestamps: true });

const guestSessionSchema = new mongoose.Schema({
  guestId: String,
  gamesPlayedToday: Number,
  lastGameDate: Date,
  ipAddress: String
}, { timestamps: true });

const wordSchema = new mongoose.Schema({
  word: String,
  difficulty: String,
  hint: String,
  category: String,
  addedBy: mongoose.Schema.Types.ObjectId,
  isActive: Boolean
}, { timestamps: true });

// Create models
const User = mongoose.model('User', userSchema);
const Game = mongoose.model('Game', gameSchema);
const GuestSession = mongoose.model('GuestSession', guestSessionSchema);
const Word = mongoose.model('Word', wordSchema);

async function checkData() {
  try {
    console.log('\n📊 CHECKING ALL COLLECTIONS:\n');
    
    // Check Users
    const userCount = await User.countDocuments();
    console.log(`👥 Users: ${userCount} total`);
    if (userCount > 0) {
      const users = await User.find().limit(3);
      users.forEach(user => {
        console.log(`  - ${user.username} (${user.email}): ${user.totalGamesPlayed} games, ${user.totalPoints} points`);
      });
    }
    
    // Check Games
    const gameCount = await Game.countDocuments();
    const userGames = await Game.countDocuments({ userId: { $exists: true, $ne: null } });
    const guestGames = await Game.countDocuments({ guestId: { $exists: true, $ne: null } });
    
    console.log(`\n🎮 Games: ${gameCount} total`);
    console.log(`  - User games: ${userGames}`);
    console.log(`  - Guest games: ${guestGames}`);
    
    if (gameCount > 0) {
      const recentGames = await Game.find().sort({ createdAt: -1 }).limit(5);
      console.log('\n  Recent games:');
      recentGames.forEach(game => {
        const player = game.userId ? 'User' : `Guest-${game.guestId?.slice(-8)}`;
        console.log(`    - ${player}: ${game.difficulty} L${game.level || 1} - ${game.word} (${game.won ? 'WON' : 'LOST'}) - ${game.points || 0} points`);
      });
    }
    
    // Check Guest Sessions
    const guestSessionCount = await GuestSession.countDocuments();
    console.log(`\n👤 Guest Sessions: ${guestSessionCount} total`);
    if (guestSessionCount > 0) {
      const sessions = await GuestSession.find().limit(3);
      sessions.forEach(session => {
        console.log(`  - ${session.guestId}: ${session.gamesPlayedToday} games today`);
      });
    }
    
    // Check Words
    const wordCount = await Word.countDocuments();
    console.log(`\n📝 Words: ${wordCount} total`);
    if (wordCount > 0) {
      const wordsByDifficulty = await Word.aggregate([
        { $group: { _id: '$difficulty', count: { $sum: 1 } } }
      ]);
      wordsByDifficulty.forEach(group => {
        console.log(`  - ${group._id}: ${group.count} words`);
      });
    }
    
    console.log('\n✨ Data check complete!');
    
  } catch (error) {
    console.error('❌ Error checking data:', error);
  } finally {
    mongoose.connection.close();
  }
}

checkData();