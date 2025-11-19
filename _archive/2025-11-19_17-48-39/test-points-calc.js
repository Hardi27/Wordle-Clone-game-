// Test the points calculation with the same parameters as shown in screenshot
function calculatePoints(won, attempts, timeTaken, hintsUsed, difficulty) {
  if (!won) return 0;
  
  let basePoints = 10000; // Increased by 10x
  
  // Difficulty multiplier
  const difficultyMultiplier = {
    easy: 1,
    medium: 1.5,
    hard: 2
  };
  basePoints *= difficultyMultiplier[difficulty] || 1;
  
  // Attempt bonus (fewer attempts = more points)
  const attemptBonus = Math.max(0, (7 - attempts) * 1000); // Increased by 10x
  
  // Time bonus (faster = more points, max bonus at 30 seconds)
  const timeBonus = Math.max(0, Math.min(3000, (120 - timeTaken) * 20)); // Increased by 10x
  
  // Hint penalty
  const hintPenalty = hintsUsed * 1500; // Increased by 10x
  
  const totalPoints = Math.max(500, Math.round(basePoints + attemptBonus + timeBonus - hintPenalty)); // Increased by 10x
  return totalPoints;
}

// Test with the parameters from the screenshot
const won = true;
const attempts = 2;
const timeTaken = 32; // 32 seconds
const hintsUsed = 0;
const difficulty = 'easy';

const calculatedPoints = calculatePoints(won, attempts, timeTaken, hintsUsed, difficulty);

console.log('🧮 Points Calculation Test:');
console.log('Parameters:');
console.log('- Won:', won);
console.log('- Attempts:', attempts);
console.log('- Time:', timeTaken, 'seconds');
console.log('- Hints used:', hintsUsed);
console.log('- Difficulty:', difficulty);
console.log('');
console.log('Calculation breakdown:');
console.log('- Base points (easy):', 10000);
console.log('- Attempt bonus (7-2)*1000:', (7-attempts)*1000);
console.log('- Time bonus (120-32)*20:', Math.min(3000, (120-timeTaken)*20));
console.log('- Hint penalty:', hintsUsed * 1500);
console.log('');
console.log('💎 TOTAL POINTS:', calculatedPoints);
console.log('Expected: Around 18,760 points (10x higher than old system)');