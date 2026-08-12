import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../auth/AuthContext';
import { ThemeToggle } from '@/components/ThemeToggle';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';

export default function NavBar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { t } = useTranslation();

  async function handleLogout() {
    await logout();
    navigate('/login');
  }

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="navbar-logo">
          {t('app.name')}
        </Link>
        <nav className="navbar-links">
          <Link to="/">{t('nav.dashboard')}</Link>
          <Link to="/programs">{t('nav.programs')}</Link>
        </nav>
        <div className="navbar-user">
          <span>{user?.username}</span>
          <ThemeToggle />
          <LanguageSwitcher />
          <button className="btn btn-ghost" onClick={handleLogout}>
            {t('nav.logout')}
          </button>
        </div>
      </div>
    </header>
  );
}
