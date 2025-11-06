import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import "../styles/Auth.css";
import { authAPI } from "../services/api";
import { saveUserAuth } from "../utils/storage";

function SignUpPage({ setUserType }) {
  const [formData, setFormData] = useState({
    email: "",
    username: "",
    password: "",
    confirmPassword: ""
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

  const handleSignUp = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    // Validation
    if (formData.password !== formData.confirmPassword) {
      setError("Passwords don't match");
      setLoading(false);
      return;
    }

    if (formData.password.length < 6) {
      setError("Password must be at least 6 characters");
      setLoading(false);
      return;
    }

    try {
      const response = await authAPI.signup({
        email: formData.email,
        username: formData.username,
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
      setError(err.message || "Sign up failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h2 className="auth-title">Create Account</h2>
        <p className="auth-subtitle">Join the Wordle challenge!</p>
        
        {error && (
          <div className="auth-error">
            {error}
          </div>
        )}

        <form className="auth-form" onSubmit={handleSignUp}>
          <div className="form-group">
            <input
              className="auth-input"
              type="text"
              name="username"
              placeholder="Username"
              required
              value={formData.username}
              onChange={handleChange}
              disabled={loading}
            />
          </div>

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

          <div className="form-group">
            <input
              className="auth-input"
              type="password"
              name="confirmPassword"
              placeholder="Confirm Password"
              required
              value={formData.confirmPassword}
              onChange={handleChange}
              disabled={loading}
            />
          </div>

          <button 
            className={`auth-submit ${loading ? 'loading' : ''}`} 
            type="submit"
            disabled={loading}
          >
            {loading ? 'Creating Account...' : 'Sign Up'}
          </button>
        </form>

        <div className="auth-links">
          <button 
            className="auth-secondary" 
            onClick={() => navigate("/login")}
            disabled={loading}
          >
            Already have an account? Login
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

export default SignUpPage;