# Wordle Game Server Setup

## Database Structure

The server now uses a new database called `wordle_game_db` with the following collections:

### 1. `users` Collection
- Stores user login/signup information
- Fields: email, username, passwordHash, lastLogin, totalGamesPlayed, totalGamesWon, accountCreated, isActive
- Each user must have unique email and username

### 2. `progresses` Collection  
- Tracks user progress for each difficulty level (easy/medium/hard)
- Fields: userId, difficulty, highestLevelCompleted, totalScore, totalGamesPlayed, totalGamesWon, levelData[]
- One document per user per difficulty

### 3. `gamehistories` Collection
- Stores individual game sessions
- Fields: userId, difficulty, levelNumber, word, won, attemptsCount, timeTaken, score, hintsUsed, startedAt, completedAt

## Setup Instructions

### 1. Install Dependencies
```bash
cd server
npm install
```

### 2. Start MongoDB
Make sure MongoDB is running on your system:
```bash
# Windows (if installed as service)
# MongoDB should start automatically

# Or start manually
mongod --dbpath C:\data\db
```

### 3. Start the Server
```bash
npm run dev
```

The server will:
- Connect to `mongodb://127.0.0.1:27017/wordle_game_db`
- Create the database and collections automatically
- Listen on port 4000

### 4. Test the API
Visit `http://localhost:4000` - you should see:
```json
{"status": "ok"}
```

## API Endpoints

### Authentication
- `POST /api/auth/signup` - Create new user account
- `POST /api/auth/login` - User login

### Progress Tracking
- `POST /api/progress` - Update game progress
- `GET /api/user/:userId` - Get user profile and progress
- `GET /api/progress/:userId/:difficulty/:levelNumber` - Get specific level progress

### Game History
- `GET /api/games/:userId` - Get user's game history

## Data Flow

1. **User signs up** → Creates user document in `users` collection
2. **User logs in** → Updates lastLogin timestamp
3. **User plays game** → Updates progress in `progresses` collection
4. **Game completes** → Creates record in `gamehistories` collection

## Troubleshooting

- **"MongoDB error"**: Ensure MongoDB is running and accessible
- **"Database not found"**: The database will be created automatically on first connection
- **"Collection not found"**: Collections are created automatically when first document is inserted

## Security Notes

- Passwords are hashed with salt (development only - use bcrypt in production)
- Email and username must be unique
- All API endpoints validate required fields


