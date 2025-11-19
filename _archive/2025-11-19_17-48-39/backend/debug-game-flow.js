const http = require('http');

const guestId = 'guest_' + Date.now() + '_debug';

function testGameStart() {
  return new Promise((resolve, reject) => {
    console.log('🎮 Testing Game Start...');
    
    const postData = JSON.stringify({ difficulty: 'easy', level: 1 });
    
    const options = {
      hostname: 'localhost',
      port: 4000,
      path: '/api/game/start',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-guest-id': guestId,
        'Content-Length': Buffer.byteLength(postData)
      }
    };
    
    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        console.log(`Game Start Status: ${res.statusCode}`);
        if (res.statusCode === 200) {
          const gameData = JSON.parse(data);
          console.log('✅ Game started successfully!');
          console.log('Game Data:', gameData);
          resolve(gameData);
        } else {
          console.log('❌ Game start failed:', data);
          reject(new Error('Game start failed'));
        }
      });
    });
    
    req.on('error', reject);
    req.write(postData);
    req.end();
  });
}

function testGameSubmit(gameData) {
  return new Promise((resolve, reject) => {
    console.log('\n📤 Testing Game Submit...');
    
    const submitData = {
      gameId: gameData.gameId,
      word: gameData.word,
      difficulty: gameData.difficulty,
      level: gameData.level || 1,
      attempts: ['HOUSE', gameData.word], // Simulate winning in 2 attempts
      won: true,
      timeTaken: 30,
      hintsUsed: 0,
      points: 12000
    };
    
    console.log('Submitting:', submitData);
    
    const postData = JSON.stringify(submitData);
    
    const options = {
      hostname: 'localhost',
      port: 4000,
      path: '/api/game/submit',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-guest-id': guestId,
        'Content-Length': Buffer.byteLength(postData)
      }
    };
    
    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        console.log(`Game Submit Status: ${res.statusCode}`);
        console.log('Response:', data);
        if (res.statusCode === 200) {
          console.log('✅ Game submitted successfully!');
          resolve();
        } else {
          console.log('❌ Game submit failed');
          reject(new Error('Game submit failed'));
        }
      });
    });
    
    req.on('error', reject);
    req.write(postData);
    req.end();
  });
}

async function runFullTest() {
  try {
    console.log('🧪 Full Game Flow Test\n');
    console.log(`Guest ID: ${guestId}\n`);
    
    const gameData = await testGameStart();
    await testGameSubmit(gameData);
    
    console.log('\n✨ Test completed successfully!');
    
  } catch (error) {
    console.error('\n❌ Test failed:', error.message);
    console.log('\n💡 Troubleshooting:');
    console.log('1. Make sure backend server is running: npm start');
    console.log('2. Check if port 4000 is available');
    console.log('3. Verify MongoDB is running');
  }
}

runFullTest();