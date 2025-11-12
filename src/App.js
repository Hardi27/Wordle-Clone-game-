import React, { useState, useEffect } from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import HomePage from "./components/HomePage";
import LoginPage from "./components/LoginPage";
import SignUpPage from "./components/SignUpPage";
import LevelSelectPage from "./components/LevelSelectPage";
import WordleGame from "./components/WordleGame";
import LevelMap from "./components/LevelMap";
import LeaderboardPage from "./components/LeaderboardPage";
import UserProfile from "./components/UserProfile";
import AdminPanel from "./components/AdminPanel";
import { loadUserAuth } from "./utils/storage";
import { isAuthenticated } from "./services/api";

function App() {
  // Track user type and guest games played
  const [userType, setUserType] = useState(null); // "guest" or "user"
  const [guestGames, setGuestGames] = useState(0);
  const [loading, setLoading] = useState(true);

  // Check for existing authentication on app load
  useEffect(() => {
    const checkAuth = () => {
      try {
        if (isAuthenticated()) {
          const userData = loadUserAuth();
          if (userData && userData.email) {
            setUserType("user");
          } else {
            setUserType("guest");
          }
        } else {
          setUserType("guest");
        }
      } catch (error) {
        console.error('Auth check failed:', error);
        setUserType("guest");
      } finally {
        setLoading(false);
      }
    };

    checkAuth();
  }, []);

  if (loading) {
    return (
      <div style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: '#fff'
      }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{
            width: '50px',
            height: '50px',
            border: '4px solid rgba(255, 255, 255, 0.3)',
            borderTop: '4px solid #fff',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite',
            margin: '0 auto 20px'
          }}></div>
          <p>Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <Router>
      <Routes>
        <Route path="/" element={<HomePage setUserType={setUserType} userType={userType} />} />
        <Route path="/login" element={<LoginPage setUserType={setUserType} />} />
        <Route path="/signup" element={<SignUpPage setUserType={setUserType} />} />
        <Route path="/profile" element={<UserProfile setUserType={setUserType} />} />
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
        <Route
          path="/game/:level"
          element={
            <WordleGame
              userType={userType}
              guestGames={guestGames}
              setGuestGames={setGuestGames}
            />
          }
        />
        <Route path="/admin" element={<AdminPanel />} />
      </Routes>
    </Router>
  );
}

export default App;