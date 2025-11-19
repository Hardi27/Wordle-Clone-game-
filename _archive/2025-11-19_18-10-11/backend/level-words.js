const mongoose = require('mongoose');

// Connect to MongoDB
mongoose.connect('mongodb://127.0.0.1:27017/wordle_game_db')
  .then(() => console.log('✅ Connected to MongoDB'))
  .catch(err => console.error('❌ MongoDB connection error:', err));

// Word schema
const wordSchema = new mongoose.Schema({
  word: { type: String, required: true, unique: true, uppercase: true },
  difficulty: { type: String, enum: ['easy', 'medium', 'hard'], required: true },
  level: { type: Number, required: true }, // Level within difficulty (1-20)
  hint: { type: String, required: true },
  category: { type: String, default: 'general' },
  addedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

const Word = mongoose.model('Word', wordSchema);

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

async function insertLevelWords() {
  try {
    console.log('🗑️ Clearing existing words...');
    await Word.deleteMany({});
    
    console.log('📝 Inserting level-specific words...\n');
    
    for (const [difficulty, words] of Object.entries(levelWords)) {
      console.log(`Adding ${difficulty.toUpperCase()} words:`);
      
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
        console.log(`  Level ${wordData.level}: ${wordData.word} - ${wordData.hint}`);
      }
      console.log('');
    }
    
    console.log('✅ Successfully inserted all level words!');
    
    // Verify insertion
    const counts = await Word.aggregate([
      { $group: { _id: { difficulty: '$difficulty', level: '$level' }, count: { $sum: 1 } } },
      { $sort: { '_id.difficulty': 1, '_id.level': 1 } }
    ]);
    
    console.log('\n📊 Verification:');
    counts.forEach(count => {
      console.log(`${count._id.difficulty} Level ${count._id.level}: ${count.count} word(s)`);
    });
    
    const totalCount = await Word.countDocuments();
    console.log(`\nTotal words: ${totalCount}`);
    
  } catch (error) {
    console.error('❌ Error inserting words:', error);
  } finally {
    mongoose.connection.close();
  }
}

insertLevelWords();