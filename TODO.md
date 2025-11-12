# Wordle Clone Bug Fixes

## Issues to Fix
- [x] User treated as guest in game modal even when logged in
- [ ] Points calculation not working properly (10 points per level completion)
- [ ] Level map not updating after completing levels
- [ ] Leaderboard not displaying/working correctly

## Files to Edit
- [x] src/components/WordleGame.jsx - Fix authentication detection and game submission
- [ ] src/components/LevelMap.jsx - Add progress refresh after game completion
- [ ] src/components/LeaderboardPage.jsx - Fix data fetching and display
- [ ] src/services/api.js - Ensure proper API calls
- [x] server/index.js - Add totalPoints, completedLevels, and currentLevel fields to user schema

## Testing Steps
- [ ] Test authentication flow (login/logout)
- [ ] Test game completion and points awarding
- [ ] Test level map updates after completion
- [ ] Test leaderboard data display
