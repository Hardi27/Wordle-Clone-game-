import React, { useState } from "react";
import LoginModal from "./LoginModal";
import "./HomePage.css";

function HomePage({ setUserType }) {
  const [showModal, setShowModal] = useState(false);

  return (
    <div className="container">
      <span className="logo" role="img" aria-label="Wordle">🟩🟨⬛</span>
      <h2>Wordle Clone</h2>
      <h4>Get 6 chances to guess a 5-letter word.</h4>
      <button className="fancy-btn" onClick={() => setShowModal(true)}>
        <span>▶</span> Play
      </button>
      <button className="fancy-btn" onClick={() => window.location.href = "/leaderboard"}>
        🏆 Leaderboard
      </button>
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