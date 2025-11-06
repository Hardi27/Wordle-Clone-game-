# Wordle Clone - MERN Stack Project

A full-stack Wordle clone game built with React (frontend) and Node.js/Express/MongoDB (backend).

## Project Structure

```
wordle-clone/
├── backend/          # Express.js API server
├── frontend/         # React application
├── db-backup/        # Database backup files
├── README.md         # This file
└── .gitignore        # Git ignore rules
```

## Features

- **User Authentication**: Sign up and login functionality
- **Guest Mode**: Play without registration (limited games)
- **Multiple Difficulty Levels**: Easy, Medium, Hard
- **Progress Tracking**: Level-based progression system
- **Game Statistics**: Track wins, attempts, time, etc.
- **Leaderboard**: Global rankings
- **Admin Panel**: Word management (admin users only)

## Tech Stack

### Frontend
- React 18.2.0
- React Router DOM 6.8.0
- CSS3 for styling

### Backend
- Node.js with Express.js
- MongoDB with Mongoose
- JWT for authentication
- bcryptjs for password hashing
- express-rate-limit for rate limiting
- helmet for security

## Installation & Setup

### Prerequisites
- Node.js (v16 or higher)
- MongoDB (local or MongoDB Atlas)
- npm or yarn

### 1. Clone the Repository
```bash
git clone <repository-url>
cd wordle-clone
```

### 2. Backend Setup
```bash
cd backend
npm install
```

Create a `.env` file in the backend directory (copy from `.env.example`):
```env
MONGO_URI=mongodb://127.0.0.1:27017/wordle_game_db
JWT_SECRET=your_jwt_secret_here
JWT_EXPIRES_IN=7d
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
GUEST_DAILY_LIMIT=3
PORT=4000
```

Start the backend server:
```bash
npm start
```

### 3. Frontend Setup
```bash
cd ../frontend
npm install
```

Create a `.env` file in the frontend directory (copy from `.env.example`):
```env
REACT_APP_API_BASE=http://localhost:4000
```

Start the frontend development server:
```bash
npm start
```

### 4. Database Setup
If you have existing data, restore from backup:
```bash
mongorestore --db wordle_game_db ./db-backup/wordle_game_db
```

The application will automatically initialize with default words if the database is empty.

## Usage

1. Open your browser and navigate to `http://localhost:3000`
2. Choose to play as a guest or sign up for an account
3. Select a difficulty level
4. Play the Wordle game with 6 attempts to guess the 5-letter word
5. Use hints if needed (limited per game)
6. Track your progress through levels

## API Endpoints

### Authentication
- `POST /api/auth/signup` - User registration
- `POST /api/auth/login` - User login

### Game
- `POST /api/game/start` - Start a new game
- `POST /api/game/submit` - Submit game results

### User
- `GET /api/user/profile` - Get user profile

### Leaderboard
- `GET /api/leaderboard` - Get global rankings

### Admin (Admin users only)
- `POST /api/admin/words` - Add new words
- `GET /api/admin/words` - Get all words

## Game Rules

- Guess the 5-letter word in 6 attempts or fewer
- Each guess must be a valid 5-letter word
- After each guess, tiles will change color:
  - 🟩 Green: Correct letter in correct position
  - 🟨 Yellow: Correct letter in wrong position
  - ⬛ Gray: Letter not in the word
- Guest users can only play Easy level and are limited to 3 games per day
- Registered users have unlimited access to all difficulty levels

## Development

### Running Tests
```bash
cd frontend
npm test
```

### Building for Production
```bash
cd frontend
npm run build
```

### Backend Development
The backend server supports hot reloading during development.

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is for educational purposes.

## Support

For issues or questions, please create an issue in the repository.
