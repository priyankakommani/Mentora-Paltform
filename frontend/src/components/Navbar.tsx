import { Link } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

export default function Navbar() {
  const { user, logout } = useAuth();

  return (
    <nav>
      <div className="inner">
        <Link to="/" className="brand">Mentora</Link>
        <div className="nav-links">
          {user ? (
            <>
              <span style={{ fontSize: ".875rem", color: "var(--muted)" }}>
                {user.name}
                <span
                  className={`badge ${user.role === "PARENT" ? "badge-parent" : "badge-mentor"}`}
                  style={{ marginLeft: ".5rem" }}
                >
                  {user.role}
                </span>
              </span>
              <button className="btn btn-outline btn-sm" onClick={logout}>
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-outline btn-sm">Login</Link>
              <Link to="/signup" className="btn btn-primary btn-sm">Sign Up</Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
