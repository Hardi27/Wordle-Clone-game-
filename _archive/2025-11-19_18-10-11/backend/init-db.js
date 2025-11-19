// Database Initialization Script
// Run this to set up the initial database structure

const mongoose = require('mongoose');

const MONGO_URI = 'mongodb://127.0.0.1:27017/wordle_game_db';

async function initDatabase() {
  try {
    console.log('🔌 Connecting to MongoDB...');
    await mongoose.connect(MONGO_URI);
    console.log('✅ Connected to MongoDB');

    const db = mongoose.connection.db;
    
    // List all collections
    const collections = await db.listCollections().toArray();
    console.log('\n📚 Current collections:');
    collections.forEach(col => console.log(`  - ${col.name}`));

    // Create indexes for better performance
    console.log('\n🔍 Creating database indexes...');
    
    // Users collection indexes
    await db.collection('users').createIndex({ email: 1 }, { unique: true });
    await db.collection('users').createIndex({ username: 1 }, { unique: true });
    console.log('  ✅ Users indexes created');

    // Progresses collection indexes
    await db.collection('progresses').createIndex({ userId: 1, difficulty: 1 }, { unique: true });
    console.log('  ✅ Progresses indexes created');

    // Game histories collection indexes
    await db.collection('gamehistories').createIndex({ userId: 1, createdAt: -1 });
    await db.collection('gamehistories').createIndex({ difficulty: 1, won: 1 });
    console.log('  ✅ Game histories indexes created');

    console.log('\n🎉 Database initialization complete!');
    console.log('\n📊 Database structure:');
    console.log('  - users: User accounts and authentication');
    console.log('  - progresses: User progress per difficulty');
    console.log('  - gamehistories: Individual game sessions');
    
  } catch (error) {
    console.error('❌ Database initialization failed:', error);
  } finally {
    await mongoose.disconnect();
    console.log('\n🔌 Disconnected from MongoDB');
  }
}

// Run if called directly
if (require.main === module) {
  initDatabase();
}

module.exports = { initDatabase };
