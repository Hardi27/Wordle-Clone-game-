import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import "../styles/Auth.css";
import { authAPI } from "../services/api";
import { saveUserAuth } from "../utils/storage";

function LoginPage({ setUserType }) {
  const [formData, setFormData] = useState({
    email: "",
    password: ""
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
    setError(""); // Clear error when user types
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const response = await authAPI.login({
        email: formData.email,
        password: formData.password
      });

      // Save user data to localStorage
      saveUserAuth({
        userId: response.user.userId,
        email: response.user.email,
        username: response.user.username,
        role: response.user.role
      });

      setUserType("user");
      navigate("/levels");
      
    } catch (err) {
      setError(err.message || "Login failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h2 className="auth-title">Welcome Back</h2>
        <p className="auth-subtitle">Continue your Wordle journey!</p>
        
        {error && (
          <div className="auth-error">
            {error}
          </div>
        )}

        <form className="auth-form" onSubmit={handleLogin}>
          <div className="form-group">
            <input
              className="auth-input"
              type="email"
              name="email"
              placeholder="Email"
              required
              value={formData.email}
              onChange={handleChange}
              disabled={loading}
            />
          </div>

          <div className="form-group">
            <input
              className="auth-input"
              type="password"
              name="password"
              placeholder="Password"
              required
              value={formData.password}
              onChange={handleChange}
              disabled={loading}
            />
          </div>

          <button 
            className={`auth-submit ${loading ? 'loading' : ''}`} 
            type="submit"
            disabled={loading}
          >
            {loading ? 'Signing In...' : 'Login'}
          </button>
        </form>

        <div className="auth-links">
          <button 
            className="auth-secondary" 
            onClick={() => navigate("/signup")}
            disabled={loading}
          >
            Don't have an account? Sign Up
          </button>
          
          <button 
            className="auth-guest" 
            onClick={() => {
              setUserType("guest");
              navigate("/levels");
            }}
            disabled={loading}
          >
            Play as Guest
          </button>
        </div>
      </div>
    </div>
  );
}

export default LoginPage;