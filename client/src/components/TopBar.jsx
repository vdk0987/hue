import { useAuth } from '../AuthContext';

export default function TopBar() {
  const { user, logout } = useAuth();

  return (
    <header className="topbar">
      <div className="topbar-inner">
        {/* Same wordmark as the auth pages; a span so the page keeps a single h1. */}
        <span className="auth-logo">
          hue<span>.</span>
        </span>

        <div className="topbar-right">
          <span className="topbar-username">{user?.username}</span>
          {user?.streak >= 1 && <span className="streak-pill">🔥 {user.streak}</span>}
          {/* Clearing the user re-renders RequireAuth, which sends the visitor to /login. */}
          <button type="button" className="link-btn" onClick={logout}>
            Log out
          </button>
        </div>
      </div>
    </header>
  );
}
