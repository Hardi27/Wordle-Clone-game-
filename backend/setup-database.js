// Comprehensive Database Setup Script
// This script creates a fresh database with all necessary data

require('dotenv').config({ path: './config.env' });
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/wordle_game_db';

// Schemas (must match backend/index.js)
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
  guestId: { type: String },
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

const User = mongoose.model('User', userSchema);
const Word = mongoose.model('Word', wordSchema);
const Game = mongoose.model('Game', gameSchema);
const GuestSession = mongoose.model('GuestSession', guestSessionSchema);

// Level words data (20 levels for each difficulty)
const levelWords = {
  easy: [
    { level: 1, word: 'WORLD', hint: 'Our planet Earth', category: 'nature' },
    { level: 2, word: 'HOUSE', hint: 'A place where people live', category: 'building' },
    { level: 3, word: 'CHAIR', hint: 'Furniture for sitting', category: 'furniture' },
    { level: 4, word: 'TABLE', hint: 'Furniture for eating or working', category: 'furniture' },
    { level: 5, word: 'WATER', hint: 'Clear liquid essential for life', category: 'nature' },
    { level: 6, word: 'BREAD', hint: 'Basic food made from flour', category: 'food' },
    { level: 7, word: 'LIGHT', hint: 'Brightness that lets us see', category: 'physics' },
    { level: 8, word: 'PHONE', hint: 'Device for making calls', category: 'technology' },
    { level: 9, word: 'MONEY', hint: 'Currency used for buying things', category: 'finance' },
    { level: 10, word: 'HAPPY', hint: 'Feeling of joy and contentment', category: 'emotion' },
    { level: 11, word: 'SMILE', hint: 'Expression of happiness', category: 'emotion' },
    { level: 12, word: 'HEART', hint: 'Organ that pumps blood', category: 'body' },
    { level: 13, word: 'BEACH', hint: 'Sandy area by the ocean', category: 'nature' },
    { level: 14, word: 'GREEN', hint: 'Color of grass and leaves', category: 'color' },
    { level: 15, word: 'MUSIC', hint: 'Sounds arranged in harmony', category: 'art' },
    { level: 16, word: 'PEACE', hint: 'State of calm and quiet', category: 'concept' },
    { level: 17, word: 'DREAM', hint: 'Images seen while sleeping', category: 'mind' },
    { level: 18, word: 'CLEAR', hint: 'Easy to see through', category: 'description' },
    { level: 19, word: 'FIELD', hint: 'Large open area of land', category: 'nature' },
    { level: 20, word: 'SWEET', hint: 'Having a sugary taste', category: 'taste' }
  ],
  medium: [
    { level: 1, word: 'LEARN', hint: 'To gain knowledge or skills', category: 'education' },
    { level: 2, word: 'THINK', hint: 'To use your mind to consider', category: 'mind' },
    { level: 3, word: 'BUILD', hint: 'To construct or create', category: 'action' },
    { level: 4, word: 'QUICK', hint: 'Moving with speed', category: 'speed' },
    { level: 5, word: 'VOICE', hint: 'Sound made when speaking', category: 'sound' },
    { level: 6, word: 'WRITE', hint: 'To put words on paper', category: 'action' },
    { level: 7, word: 'POWER', hint: 'Strength or energy', category: 'force' },
    { level: 8, word: 'BRAVE', hint: 'Showing courage', category: 'character' },
    { level: 9, word: 'MAGIC', hint: 'Supernatural powers', category: 'fantasy' },
    { level: 10, word: 'FRESH', hint: 'Recently made or picked', category: 'condition' },
    { level: 11, word: 'STORM', hint: 'Violent weather condition', category: 'weather' },
    { level: 12, word: 'DANCE', hint: 'Moving to music rhythmically', category: 'art' },
    { level: 13, word: 'ROBOT', hint: 'Mechanical artificial being', category: 'technology' },
    { level: 14, word: 'OCEAN', hint: 'Large body of salt water', category: 'nature' },
    { level: 15, word: 'PRIDE', hint: 'Feeling of self-respect', category: 'emotion' },
    { level: 16, word: 'FOCUS', hint: 'To concentrate attention', category: 'mind' },
    { level: 17, word: 'GLOBE', hint: 'Spherical model of Earth', category: 'geography' },
    { level: 18, word: 'NOVEL', hint: 'A long fictional book', category: 'literature' },
    { level: 19, word: 'FEAST', hint: 'Large elaborate meal', category: 'food' },
    { level: 20, word: 'PHASE', hint: 'Distinct stage of development', category: 'concept' }
  ],
  hard: [
    { level: 1, word: 'SYSTEM', hint: 'A set of connected parts', category: 'concept' },
    { level: 2, word: 'RHYTHM', hint: 'Regular pattern of beats', category: 'music' },
    { level: 3, word: 'BREATH', hint: 'Air taken into the lungs', category: 'body' },
    { level: 4, word: 'WISDOM', hint: 'Deep knowledge and insight', category: 'mind' },
    { level: 5, word: 'FINGER', hint: 'One of five digits on hand', category: 'body' },
    { level: 6, word: 'BROKEN', hint: 'Damaged or not working', category: 'condition' },
    { level: 7, word: 'FROZEN', hint: 'Turned to ice by cold', category: 'condition' },
    { level: 8, word: 'SMOOTH', hint: 'Having an even surface', category: 'texture' },
    { level: 9, word: 'MIRROR', hint: 'Reflective glass surface', category: 'object' },
    { level: 10, word: 'PUZZLE', hint: 'Problem designed to test skill', category: 'game' },
    { level: 11, word: 'BRIDGE', hint: 'Structure spanning over water', category: 'architecture' },
    { level: 12, word: 'FLIGHT', hint: 'Journey through the air', category: 'travel' },
    { level: 13, word: 'SHADOW', hint: 'Dark area blocked from light', category: 'physics' },
    { level: 14, word: 'FILTER', hint: 'Device that removes impurities', category: 'technology' },
    { level: 15, word: 'TRIBAL', hint: 'Relating to a social group', category: 'society' },
    { level: 16, word: 'THREAT', hint: 'Statement of harmful intent', category: 'danger' },
    { level: 17, word: 'SCRIPT', hint: 'Written text for performance', category: 'literature' },
    { level: 18, word: 'BASKET', hint: 'Container made of woven material', category: 'container' },
    { level: 19, word: 'FLAMES', hint: 'Hot glowing gases from fire', category: 'physics' },
    { level: 20, word: 'TWELVE', hint: 'The number after eleven', category: 'number' }
  ]
};

async function setupDatabase() {
  try {
    console.log('🔌 Connecting to MongoDB...');
    await mongoose.connect(MONGO_URI);
    console.log('✅ Connected to MongoDB\n');

    // Clear existing data
    console.log('🗑️  Clearing existing data...');
    await User.deleteMany({});
    await Word.deleteMany({});
    await Game.deleteMany({});
    await GuestSession.deleteMany({});
    console.log('✅ Cleared all existing data\n');

    // Create indexes
    console.log('🔍 Creating database indexes...');
    await User.collection.createIndex({ email: 1 }, { unique: true });
    await User.collection.createIndex({ username: 1 }, { unique: true });
    await Word.collection.createIndex({ word: 1 }, { unique: true });
    await Word.collection.createIndex({ difficulty: 1, level: 1 });
    await Game.collection.createIndex({ userId: 1, createdAt: -1 });
    await Game.collection.createIndex({ guestId: 1 });
    await GuestSession.collection.createIndex({ guestId: 1 }, { unique: true });
    console.log('✅ Indexes created\n');

    // Insert words
    console.log('📝 Inserting words for all levels...\n');
    let totalWords = 0;
    
    for (const [difficulty, words] of Object.entries(levelWords)) {
      console.log(`Adding ${difficulty.toUpperCase()} words (${words.length} levels):`);
      
      for (const wordData of words) {
        const word = new Word({
          word: wordData.word,
          difficulty: difficulty,
          level: wordData.level,
          hint: wordData.hint,
          category: wordData.category,
          isActive: true
        });
        
        await word.save();
        totalWords++;
      }
      console.log(`  ✅ Added ${words.length} ${difficulty} words\n`);
    }
    
    console.log(`✅ Total words inserted: ${totalWords}\n`);

    // Create test users
    console.log('👤 Creating test users...\n');
    
    // Admin user
    const adminPasswordHash = await bcrypt.hash('admin123', 12);
    const admin = await User.create({
      email: 'admin@wordle.com',
      username: 'admin',
      passwordHash: adminPasswordHash,
      role: 'admin',
      totalPoints: 1000,
      totalGamesPlayed: 10,
      totalGamesWon: 8,
      bestTime: 45,
      averageAttempts: 3.5,
      currentLevel: { difficulty: 'hard', level: 5 }
    });
    console.log('  ✅ Admin user created:');
    console.log('     Email: admin@wordle.com');
    console.log('     Username: admin');
    console.log('     Password: admin123\n');

    // Test user 1
    const user1PasswordHash = await bcrypt.hash('user123', 12);
    const user1 = await User.create({
      email: 'testuser@wordle.com',
      username: 'testuser',
      passwordHash: user1PasswordHash,
      role: 'user',
      totalPoints: 500,
      totalGamesPlayed: 5,
      totalGamesWon: 3,
      bestTime: 60,
      averageAttempts: 4.2,
      currentLevel: { difficulty: 'medium', level: 3 },
      completedLevels: [
        { difficulty: 'easy', level: 1, points: 100 },
        { difficulty: 'easy', level: 2, points: 95 },
        { difficulty: 'easy', level: 3, points: 90 }
      ]
    });
    console.log('  ✅ Test user created:');
    console.log('     Email: testuser@wordle.com');
    console.log('     Username: testuser');
    console.log('     Password: user123\n');

    // Test user 2
    const user2PasswordHash = await bcrypt.hash('player123', 12);
    const user2 = await User.create({
      email: 'player@wordle.com',
      username: 'player',
      passwordHash: user2PasswordHash,
      role: 'user',
      totalPoints: 250,
      totalGamesPlayed: 3,
      totalGamesWon: 2,
      bestTime: 75,
      averageAttempts: 4.5,
      currentLevel: { difficulty: 'easy', level: 5 }
    });
    console.log('  ✅ Player user created:');
    console.log('     Email: player@wordle.com');
    console.log('     Username: player');
    console.log('     Password: player123\n');

    // Summary
    console.log('📊 Database Setup Summary:');
    console.log('════════════════════════════════════════');
    const wordCount = await Word.countDocuments();
    const userCount = await User.countDocuments();
    console.log(`  Words: ${wordCount} (20 easy + 20 medium + 20 hard)`);
    console.log(`  Users: ${userCount} (1 admin + 2 regular users)`);
    console.log(`  Games: 0 (ready for new games)`);
    console.log(`  Guest Sessions: 0 (cleared)`);
    console.log('════════════════════════════════════════\n');

    console.log('🎉 Database setup completed successfully!');
    console.log('\n💡 Test Accounts:');
    console.log('   Admin: admin@wordle.com / admin123');
    console.log('   User:  testuser@wordle.com / user123');
    console.log('   User:  player@wordle.com / player123\n');

  } catch (error) {
    console.error('❌ Database setup failed:', error);
    throw error;
  } finally {
    await mongoose.disconnect();
    console.log('🔌 Disconnected from MongoDB');
  }
}

// Run if called directly
if (require.main === module) {
  setupDatabase()
    .then(() => {
      console.log('\n✅ Setup complete! You can now start the backend server.');
      process.exit(0);
    })
    .catch((error) => {
      console.error('\n❌ Setup failed:', error);
      process.exit(1);
    });
}

module.exports = { setupDatabase };

