const mongoose = require('mongoose');

mongoose.connect('mongodb://127.0.0.1:27017/wordle_game_db')
  .then(() => console.log('✅ Connected to MongoDB'))
  .catch(err => console.error('❌ MongoDB connection error:', err));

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
  points: { type: Number, default: 0 },
  startedAt: Date,
  completedAt: Date
}, { timestamps: true });

const Game = mongoose.model('Game', gameSchema);

async function inspectRecentGame() {
  try {
    console.log('🔍 Inspecting most recent game...\n');
    
    const recentGame = await Game.findOne().sort({ createdAt: -1 });
    
    if (recentGame) {
      console.log('Most recent game:');
      console.log('- Word:', recentGame.word);
      console.log('- Points field exists:', 'points' in recentGame);
      console.log('- Points value:', recentGame.points);
      console.log('- Points type:', typeof recentGame.points);
      console.log('\nFull document:');
      console.log(JSON.stringify(recentGame.toObject(), null, 2));
    } else {
      console.log('No games found');
    }
    
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    mongoose.connection.close();
  }
}

inspectRecentGame();