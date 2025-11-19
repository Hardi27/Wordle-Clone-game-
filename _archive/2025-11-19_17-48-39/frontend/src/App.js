import React, { useState } from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import HomePage from "./components/HomePage";
import LoginPage from "./components/LoginPage";
import SignUpPage from "./components/SignUpPage";
import LevelSelectPage from "./components/LevelSelectPage";
import WordleGame from "./components/WordleGame";
import LevelMap from "./components/LevelMap";
import LeaderboardPage from "./components/LeaderboardPage";

function App() {
  // Track user type and guest games played
  const [userType, setUserType] = useState(null); // "guest" or "user"
  const [guestGames, setGuestGames] = useState(0); // Reset to 0 on browser refresh

  return (
    <Router>
      <Routes>
        <Route path="/" element={<HomePage setUserType={setUserType} />} />
        <Route path="/login" element={<LoginPage setUserType={setUserType} />} />
        <Route path="/signup" element={<SignUpPage setUserType={setUserType} />} />
        <Route
          path="/levels"
          element={
            <LevelSelectPage
              userType={userType}
              guestGames={guestGames}
              setGuestGames={setGuestGames}
            />
          }
        />
        <Route
          path="/game/:difficulty"
          element={
            <WordleGame
              userType={userType}
              guestGames={guestGames}
              setGuestGames={setGuestGames}
            />
          }
        />
        <Route path="/map/:difficulty" element={<LevelMap />} />
        <Route path="/leaderboard" element={<LeaderboardPage />} />
        <Route
          path="/game/:level/:number"
          element={
            <WordleGame
              userType={userType}
              guestGames={guestGames}
              setGuestGames={setGuestGames}
            />
          }
        />
      </Routes>
    </Router>
  );
}

export default App;