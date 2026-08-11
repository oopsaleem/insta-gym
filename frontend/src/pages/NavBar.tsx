import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

export default function NavBar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate('/login');
  }

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="navbar-logo">
          Insta<span>Gym</span>
        </Link>
        <nav className="navbar-links">
          <Link to="/">Dashboard</Link>
          <Link to="/programs">Programs</Link>
        </nav>
        <div className="navbar-user">
          <span>{user?.username}</span>
          <button className="btn btn-ghost" onClick={handleLogout}>
            Log out
          </button>
        </div>
      </div>
    </header>
  );
}
