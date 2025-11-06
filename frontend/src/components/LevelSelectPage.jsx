import React from "react";
import { useNavigate } from "react-router-dom";
import "./HomePage.css";

function LevelSelectPage({ userType, guestGames, setGuestGames }) {
  const navigate = useNavigate();

  const handleLevel = (level) => {
    if (userType === "guest" && guestGames >= 2) {
      alert("Guest users can only play 2 games. Please sign up or log in!");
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

  return (
    <div className="container">
      <h2>Select Level</h2>
      <div style={{ display: "flex", flexDirection: "column", gap: 16, maxWidth: 260, margin: "0 auto" }}>
        <button className="fancy-btn" onClick={() => handleLevel("easy")}><span>🌿</span> Easy</button>
        <button
          className="fancy-btn"
          onClick={() => handleLevel("medium")}
          disabled={userType === "guest"}
          style={userType === "guest" ? { background: "#ccc", color: "#888", cursor: "not-allowed" } : {}}
        >
          <span>⚡</span> Medium
        </button>
        <button
          className="fancy-btn"
          onClick={() => handleLevel("hard")}
          disabled={userType === "guest"}
          style={userType === "guest" ? { background: "#ccc", color: "#888", cursor: "not-allowed" } : {}}
        >
          <span>🔥</span> Hard
        </button>
      </div>
      {userType === "guest" && (
        <div style={{ marginTop: 24, color: "#d97706" }}>
          <b>Guest user:</b> Only Easy level is available.<br />
          Games played: {guestGames}/2
        </div>
      )}
    </div>
  );
}

export default LevelSelectPage;