const mongoose = require('mongoose');

// Connect to MongoDB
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

async function testPointsStorage() {
  try {
    console.log('🧪 Testing Points Storage...\n');
    
    // Create a test game with points
    const testGame = new Game({
      guestId: 'test_points_guest',
      word: 'TEST',
      difficulty: 'easy',
      level: 1,
      attempts: ['HOUSE', 'TEST'],
      won: true,
      attemptsCount: 2,
      timeTaken: 45,
      hintsUsed: 0,
      points: 15000
    });
    
    console.log('Saving game with points:', testGame.points);
    
    const savedGame = await testGame.save();
    console.log('✅ Game saved successfully!');
    console.log('Saved game ID:', savedGame._id);
    console.log('Saved points:', savedGame.points);
    
    // Retrieve the game from database
    const retrievedGame = await Game.findById(savedGame._id);
    console.log('\n📦 Retrieved from database:');
    console.log('Points in DB:', retrievedGame.points);
    console.log('Full game object:', JSON.stringify(retrievedGame, null, 2));
    
    // Clean up
    await Game.deleteOne({ _id: savedGame._id });
    console.log('\n🗑️ Test game cleaned up');
    
  } catch (error) {
    console.error('❌ Error testing points:', error);
  } finally {
    mongoose.connection.close();
  }
}

testPointsStorage();