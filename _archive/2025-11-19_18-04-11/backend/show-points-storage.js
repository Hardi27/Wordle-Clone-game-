const mongoose = require('mongoose');

// Connect to MongoDB
mongoose.connect('mongodb://127.0.0.1:27017/wordle_game_db')
  .then(() => console.log('✅ Connected to MongoDB'))
  .catch(err => console.error('❌ MongoDB connection error:', err));

// Define schemas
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
  totalPoints: { type: Number, default: 0 }, // USER TOTAL POINTS STORED HERE
  currentLevel: {
    difficulty: String,
    level: Number
  },
  completedLevels: [{
    difficulty: String,
    level: Number,
    points: Number, // POINTS FOR EACH COMPLETED LEVEL STORED HERE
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
  points: { type: Number, default: 0 }, // INDIVIDUAL GAME POINTS STORED HERE
  startedAt: Date,
  completedAt: Date
}, { timestamps: true });

const User = mongoose.model('User', userSchema);
const Game = mongoose.model('Game', gameSchema);

async function showPointsStorage() {
  try {
    console.log('💎 POINTS STORAGE LOCATIONS IN DATABASE:\n');
    
    // 1. Individual Game Points
    console.log('1️⃣ INDIVIDUAL GAME POINTS:');
    console.log('   Collection: "games"');
    console.log('   Field: "points"');
    console.log('   Description: Points earned for each specific game\n');
    
    const recentGames = await Game.find().sort({ createdAt: -1 }).limit(5);
    console.log('   Recent games with points:');
    recentGames.forEach(game => {
      const player = game.userId ? `User-${game.userId.toString().slice(-6)}` : `Guest-${game.guestId?.slice(-8)}`;
      console.log(`   - ${player}: ${game.word} (${game.difficulty} L${game.level}) = ${game.points || 0} points`);
    });
    
    // 2. User Total Points
    console.log('\n2️⃣ USER TOTAL POINTS:');
    console.log('   Collection: "users"');
    console.log('   Field: "totalPoints"');
    console.log('   Description: Accumulated points across all games\n');
    
    const usersWithGames = await User.find({ totalGamesPlayed: { $gt: 0 } });
    console.log('   Users with total points:');
    if (usersWithGames.length > 0) {
      usersWithGames.forEach(user => {
        console.log(`   - ${user.username}: ${user.totalPoints || 0} total points (${user.totalGamesPlayed} games)`);
      });
    } else {
      console.log('   - No users with completed games yet');
    }
    
    // 3. Completed Level Points
    console.log('\n3️⃣ COMPLETED LEVEL POINTS:');
    console.log('   Collection: "users"');
    console.log('   Field: "completedLevels[].points"');
    console.log('   Description: Points earned for each completed level\n');
    
    const usersWithLevels = await User.find({ 'completedLevels.0': { $exists: true } });
    console.log('   Users with completed levels:');
    if (usersWithLevels.length > 0) {
      usersWithLevels.forEach(user => {
        console.log(`   - ${user.username}:`);
        user.completedLevels.forEach(level => {
          console.log(`     ${level.difficulty} L${level.level}: ${level.points} points`);
        });
      });
    } else {
      console.log('   - No users with completed levels yet');
    }
    
    // 4. Database Statistics
    console.log('\n📊 DATABASE STATISTICS:');
    const totalGames = await Game.countDocuments();
    const gamesWithPoints = await Game.countDocuments({ points: { $gt: 0 } });
    const totalUsers = await User.countDocuments();
    const usersWithPoints = await User.countDocuments({ totalPoints: { $gt: 0 } });
    
    console.log(`   Total games: ${totalGames}`);
    console.log(`   Games with points > 0: ${gamesWithPoints}`);
    console.log(`   Total users: ${totalUsers}`);
    console.log(`   Users with points > 0: ${usersWithPoints}`);
    
    // 5. Collection Names in MongoDB
    console.log('\n🗄️ MONGODB COLLECTION NAMES:');
    console.log('   - "games" → Individual game records with points');
    console.log('   - "users" → User profiles with totalPoints and completedLevels');
    console.log('   - "guestsessions" → Guest user session tracking');
    console.log('   - "words" → Word database for each level');
    
  } catch (error) {
    console.error('❌ Error checking points storage:', error);
  } finally {
    mongoose.connection.close();
  }
}

showPointsStorage();