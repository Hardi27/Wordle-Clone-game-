import React from "react";
import { useNavigate } from "react-router-dom";
import "./LoginModal.css";

function LoginModal({ onClose, setUserType }) {
  const navigate = useNavigate();

  return (
    <div className="modal-backdrop">
      <div className="modal-box">
        <h3>Choose how to play</h3>
        <button
          onClick={() => {
            setUserType("guest");
            onClose();
            navigate("/levels");
          }}
        >
          Play as Guest
        </button>
        <button
          onClick={() => {
            onClose();
            navigate("/login");
          }}
        >
          Login
        </button>
        <button
          onClick={() => {
            onClose();
            navigate("/signup");
          }}
        >
          Sign Up
        </button>
        <button className="cancel-btn" onClick={onClose}>
          Cancel
        </button>
      </div>
    </div>
  );
}

export default LoginModal;