import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import LoginModal from "./LoginModal";
import "./HomePage.css";
import { isAuthenticated } from "../services/api";
import { loadUserAuth } from "../utils/storage";

function HomePage({ setUserType, userType }) {
  const [showModal, setShowModal] = useState(false);
  const navigate = useNavigate();
  const userData = loadUserAuth();
  const isLoggedIn = isAuthenticated() && userType === "user";

  return (
    <div className="container">
      {isLoggedIn && (
        <div className="user-header">
          <span className="welcome-text">Welcome back, {userData?.username || 'User'}!</span>
          <button className="profile-btn" onClick={() => navigate('/profile')}>
            👤 Profile
          </button>
        </div>
      )}
      
      <span className="logo" role="img" aria-label="Wordle">🟩🟨⬛</span>
      <h2>Wordle Clone</h2>
      <h4>Test your vocabulary with our challenging word game!<br />Get 6 chances to guess a 5-letter word.</h4>
      
      <div className="button-container">
        <button 
          className="fancy-btn" 
          onClick={() => {
            if (isLoggedIn) {
              navigate('/levels');
            } else {
              setShowModal(true);
            }
          }}
        >
          <span>🎮</span> Start Playing
        </button>
        <button className="fancy-btn secondary" onClick={() => navigate('/leaderboard')}>
          <span>🏆</span> Leaderboard
        </button>
        {isLoggedIn && userData?.role === 'admin' && (
          <button className="fancy-btn secondary" onClick={() => navigate('/admin')}>
            <span>⚡</span> Admin Panel
          </button>
        )}
      </div>
      
      {showModal && (
        <LoginModal
          onClose={() => setShowModal(false)}
          setUserType={setUserType}
        />
      )}
    </div>
  );
}

export default HomePage;