import React from "react";
import { useNavigate } from "react-router-dom";
import "./HomePage.css";

function LevelSelectPage({ userType, guestGames, setGuestGames }) {
  const navigate = useNavigate();

  const handleLevel = (level) => {
    if (userType === "guest" && guestGames >= 5) {
      alert("Guest users can only play 5 games per session. Please sign up or log in for unlimited play!");
      navigate("/");
      return;
    }
    if (userType === "guest" && level !== "easy") {
      alert("Guest users can only play Easy level. Please sign up or log in for more!");
      return;
    }
    if (userType === "guest") setGuestGames(guestGames + 1);
    navigate(`/map/${level}`);
  };
  
  const handleQuickPlay = (level) => {
    if (userType === "guest" && guestGames >= 3) {
      alert("Guest users can only play 3 games per day. Please sign up or log in for unlimited play!");
      navigate("/");
      return;
    }
    if (userType === "guest" && level !== "easy") {
      alert("Guest users can only play Easy level. Please sign up or log in for more!");
      return;
    }
    if (userType === "guest") setGuestGames(guestGames + 1);
    // Navigate to level 1 of the selected difficulty
    navigate(`/game/${level}/1`);
  };

  return (
    <div className="container">
      <h2>🎮 Choose Your Game Mode</h2>
      <h4>Play instantly or explore progressive levels</h4>
      
      {/* Quick Play Section */}
      <div style={{ marginBottom: 40 }}>
        <h3 style={{ fontSize: '1.5rem', marginBottom: 20, color: '#22c55e' }}>⚡ Quick Play</h3>
        <div style={{ display: "flex", flexDirection: "column", gap: 12, maxWidth: 300, margin: "0 auto" }}>
          <button className="fancy-btn" onClick={() => handleQuickPlay("easy")}>
            <span>🎯</span> Play Easy Now
          </button>
          <button
            className="fancy-btn"
            onClick={() => handleQuickPlay("medium")}
            disabled={userType === "guest"}
            style={userType === "guest" ? { background: "#ccc", color: "#888", cursor: "not-allowed" } : {}}
          >
            <span>⚡</span> Play Medium Now
          </button>
          <button
            className="fancy-btn"
            onClick={() => handleQuickPlay("hard")}
            disabled={userType === "guest"}
            style={userType === "guest" ? { background: "#ccc", color: "#888", cursor: "not-allowed" } : {}}
          >
            <span>🔥</span> Play Hard Now
          </button>
        </div>
      </div>
      
      {/* Level Progression Section */}
      <div style={{ marginBottom: 40 }}>
        <h3 style={{ fontSize: '1.5rem', marginBottom: 20, color: '#3b82f6' }}>🗺️ Level Progression</h3>
        <div style={{ display: "flex", flexDirection: "column", gap: 12, maxWidth: 300, margin: "0 auto" }}>
          <button className="fancy-btn secondary" onClick={() => handleLevel("easy")}>
            <span>🌿</span> Easy Levels
          </button>
          <button
            className="fancy-btn secondary"
            onClick={() => handleLevel("medium")}
            disabled={userType === "guest"}
            style={userType === "guest" ? { background: "#ccc", color: "#888", cursor: "not-allowed" } : {}}
          >
            <span>⚡</span> Medium Levels
          </button>
          <button
            className="fancy-btn secondary"
            onClick={() => handleLevel("hard")}
            disabled={userType === "guest"}
            style={userType === "guest" ? { background: "#ccc", color: "#888", cursor: "not-allowed" } : {}}
          >
            <span>🔥</span> Hard Levels
          </button>
        </div>
      </div>
      
      {userType === "guest" && (
        <div style={{ marginTop: 24, padding: 20, background: 'rgba(245, 158, 11, 0.1)', borderRadius: 15, border: '1px solid rgba(245, 158, 11, 0.3)' }}>
          <div style={{ color: "#d97706", fontSize: '1.1rem' }}>
            <b>👋 Guest User</b><br />
            • Only Easy difficulty available<br />
            • Games played: {guestGames}/5<br />
            • 💡 <strong>Sign up for unlimited games & all difficulties!</strong>
          </div>
          <button 
            className="fancy-btn" 
            style={{ marginTop: 15 }}
            onClick={() => navigate("/signup")}
          >
            🚀 Sign Up Free
          </button>
        </div>
      )}
      
      <div style={{ marginTop: 30 }}>
        <button 
          className="fancy-btn secondary" 
          onClick={() => navigate("/")}
          style={{ fontSize: '1rem' }}
        >
          🏠 Back to Home
        </button>
      </div>
    </div>
  );
}

export default LevelSelectPage;