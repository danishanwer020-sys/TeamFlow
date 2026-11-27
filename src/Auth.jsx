import { useState } from "react";
import { supabase } from "./supabase";
import "./Auth.css";

function Auth() {
  const [isLogin, setIsLogin] = useState(true);
  const [isForgotPassword, setIsForgotPassword] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // Send Password Reset Email
  async function handleForgotPassword(e) {
    e.preventDefault();

    if (loading) return;

    setError("");
    setMessage("");
    setLoading(true);

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        {
          redirectTo: window.location.origin
        }
      );

      if (error) throw error;

      setMessage(
        "If your account exists, check your email for a password reset link."
      );

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  // Login and Signup
  async function handleSubmit(e) {
    e.preventDefault();

    if (loading) return;

    setError("");
    setMessage("");

    if (!isLogin && !name.trim()) {
      setError("Please enter your full name.");
      return;
    }

    if (!isLogin && password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (!isLogin && password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password
        });

        if (error) throw error;

      } else {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              full_name: name.trim()
            }
          }
        });

        if (error) throw error;

        if (!data.session) {
          setMessage(
            "Check your email to confirm your account."
          );

          setPassword("");
          setConfirmPassword("");
          setShowPassword(false);
        }
      }

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  // Clear Form Messages and Passwords
  function clearForm() {
    setError("");
    setMessage("");
    setPassword("");
    setConfirmPassword("");
    setShowPassword(false);
  }

  // Switch between Login and Signup
  function switchMode() {
    setIsLogin((previous) => !previous);
    setIsForgotPassword(false);
    clearForm();
  }

  // Open Forgot Password
  function openForgotPassword() {
    setIsForgotPassword(true);
    clearForm();
  }

  // Return to Login
  function backToLogin() {
    setIsLogin(true);
    setIsForgotPassword(false);
    clearForm();
  }

  return (
    <div className="auth-page">

      {/* =====================================
          LEFT BRANDING SECTION
          ===================================== */}

      <div className="auth-brand">

        <h1>TeamFlow.</h1>

        <h2>
          Plan smarter.
          <br />
          Work better.
          <br />
          Achieve more.
        </h2>

        <p>
          Your all-in-one workspace to manage projects,
          organize tasks, track deadlines and stay productive.
        </p>

        {/* Features */}

        <div className="auth-features">
          <p>✓ Smart Project Management</p>
          <p>✓ Team Member Management</p>
          <p>✓ Task and Deadline Tracking</p>
          <p>✓ Interactive Analytics Dashboard</p>
          <p>✓ Cloud Data Storage</p>
        </div>

        {/* Branding Footer */}

        <div className="auth-footer">
          © 2026 TeamFlow. All rights reserved.
        </div>

      </div>

      {/* =====================================
          RIGHT FORM SECTION
          ===================================== */}

      <div className="auth-container">

        <div className="auth-card">

          {/* Page Heading */}

          <h2>
            {isForgotPassword
              ? "Forgot Password?"
              : isLogin
              ? "Welcome back"
              : "Create your account"}
          </h2>

          <p className="auth-subtitle">
            {isForgotPassword
              ? "Enter your registered email to reset your password."
              : isLogin
              ? "Sign in to your TeamFlow workspace."
              : "Start organizing your work with TeamFlow."}
          </p>

          {/* Error Message */}

          {error && (
            <div className="auth-error" role="alert">
              {error}
            </div>
          )}

          {/* Success Message */}

          {message && (
            <div className="auth-success" role="status">
              {message}
            </div>
          )}

          {/* =====================================
              FORGOT PASSWORD FORM
              ===================================== */}

          {isForgotPassword ? (
            <>
              <form onSubmit={handleForgotPassword}>

                <div className="auth-input-group">

                  <label htmlFor="reset-email">
                    Email Address
                  </label>

                  <input
                    id="reset-email"
                    type="email"
                    placeholder="Enter your registered email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="email"
                    disabled={loading}
                    required
                  />

                </div>

                <button
                  type="submit"
                  className="auth-submit"
                  disabled={loading}
                >
                  {loading ? "Sending..." : "Send Reset Link"}
                </button>

              </form>

              <button
                type="button"
                className="forgot-password"
                onClick={backToLogin}
                disabled={loading}
              >
                ← Back to Login
              </button>
            </>

          ) : (

            /* =====================================
               LOGIN AND SIGNUP FORM
               ===================================== */

            <>
              <form onSubmit={handleSubmit}>

                {/* Full Name */}

                {!isLogin && (
                  <div className="auth-input-group">

                    <label htmlFor="full-name">
                      Full Name
                    </label>

                    <input
                      id="full-name"
                      type="text"
                      placeholder="Enter your full name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      autoComplete="name"
                      disabled={loading}
                      required
                    />

                  </div>
                )}

                {/* Email Address */}

                <div className="auth-input-group">

                  <label htmlFor="email">
                    Email Address
                  </label>

                  <input
                    id="email"
                    type="email"
                    placeholder="Enter your email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="email"
                    disabled={loading}
                    required
                  />

                </div>

                {/* Password */}

                <div className="auth-input-group">

                  <label htmlFor="password">
                    Password
                  </label>

                  <div className="password-wrapper">

                    <input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      placeholder={
                        isLogin
                          ? "Enter your password"
                          : "At least 8 characters"
                      }
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      autoComplete={
                        isLogin ? "current-password" : "new-password"
                      }
                      disabled={loading}
                      required
                    />

                    <button
                      type="button"
                      className="show-password"
                      onClick={() =>
                        setShowPassword((previous) => !previous)
                      }
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                      disabled={loading}
                    >
                      {showPassword ? "Hide" : "Show"}
                    </button>

                  </div>

                </div>

                {/* Confirm Password */}

                {!isLogin && (
                  <div className="auth-input-group">

                    <label htmlFor="confirm-password">
                      Confirm Password
                    </label>

                    <input
                      id="confirm-password"
                      type={showPassword ? "text" : "password"}
                      placeholder="Confirm your password"
                      value={confirmPassword}
                      onChange={(e) =>
                        setConfirmPassword(e.target.value)
                      }
                      autoComplete="new-password"
                      disabled={loading}
                      required
                    />

                  </div>
                )}

                {/* Forgot Password */}

                {isLogin && (
                  <button
                    type="button"
                    className="forgot-password"
                    onClick={openForgotPassword}
                    disabled={loading}
                  >
                    Forgot Password?
                  </button>
                )}

                {/* Submit Button */}

                <button
                  type="submit"
                  className="auth-submit"
                  disabled={loading}
                >
                  {loading
                    ? "Please wait..."
                    : isLogin
                    ? "Sign In"
                    : "Create Account"}
                </button>

              </form>

              {/* Switch Login and Signup */}

              <div className="auth-switch">

                {isLogin
                  ? "Don't have an account?"
                  : "Already have an account?"}

                <button
                  type="button"
                  onClick={switchMode}
                  disabled={loading}
                >
                  {isLogin ? "Sign Up" : "Sign In"}
                </button>

              </div>
            </>
          )}

        </div>

      </div>

    </div>
  );
}

export default Auth;