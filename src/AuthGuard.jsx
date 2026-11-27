import { useState, useEffect } from "react";
import { supabase } from "./supabase";
import Auth from "./Auth";
import App from "./App";
import ResetPassword from "./ResetPassword";

function AuthGuard() {
  const [session, setSession] = useState(null);
  const [isRecovery, setIsRecovery] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    // Listen for authentication changes
    const { data: { subscription } } =
      supabase.auth.onAuthStateChange(
        (event, session) => {
          if (!active) return;

          // Detect password recovery
          if (event === "PASSWORD_RECOVERY") {
            setIsRecovery(true);
          }

          // Reset recovery state after logout
          if (event === "SIGNED_OUT") {
            setIsRecovery(false);
          }

          setSession(session);
          setError("");
          setLoading(false);
        }
      );

    // Check existing login session
    supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;

      if (error) {
        setError(error.message);
      } else {
        setSession(data.session);
      }

      setLoading(false);
    }).catch((err) => {
      if (!active) return;

      setError(err.message);
      setLoading(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  // Loading screen
  if (loading) {
    return (
      <div className="auth-loading">
        <div className="auth-spinner"></div>
        <h2>TeamFlow.</h2>
        <p>Loading your workspace...</p>
      </div>
    );
  }

  // Error screen
  if (error && !session) {
    return (
      <div className="auth-loading">
        <p>{error}</p>

        <button onClick={() => window.location.reload()}>
          Try Again
        </button>
      </div>
    );
  }

  // Show login if user is not logged in
  if (!session) {
    return <Auth />;
  }

  // Show Reset Password page
  if (isRecovery) {
    return <ResetPassword />;
  }

  // Show TeamFlow after login
  return <App key={session.user.id} user={session.user} />;
}

export default AuthGuard;