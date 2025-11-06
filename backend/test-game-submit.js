const http = require('http');

function testGameSubmission() {
  console.log('🧪 Testing Game Submission...\n');
  
  // Generate a guest ID
  const guestId = 'guest_' + Date.now() + '_test123';
  console.log(`Using guest ID: ${guestId}`);
  
  // Test data
  const gameData = {
    gameId: Date.now().toString(),
    word: 'GAMES',
    difficulty: 'easy',
    level: 1,
    attempts: ['HOUSE', 'GAMES'],
    won: true,
    timeTaken: 45,
    hintsUsed: 0,
    points: 1200
  };
  
  console.log('Submitting game data:', gameData);
  
  const postData = JSON.stringify(gameData);
  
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
    console.log(`\nResponse Status: ${res.statusCode}`);
    console.log('Response Headers:', res.headers);
    
    let data = '';
    res.on('data', (chunk) => {
      data += chunk;
    });
    
    res.on('end', () => {
      console.log(`Response Body:`, data);
      
      if (res.statusCode === 200) {
        console.log('✅ Game submission successful!');
      } else {
        console.log('❌ Game submission failed!');
      }
    });
  });
  
  req.on('error', (error) => {
    console.error('❌ Test error:', error.message);
  });
  
  req.write(postData);
  req.end();
}

testGameSubmission();