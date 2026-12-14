import { NavLink, Link } from 'react-router-dom';

import { useAuth } from '../context/useAuth';

function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();

  return (
    <header className="site-header">
      <div className="container nav-inner">
        <Link className="brand" to="/" aria-label="Wayfare home">
          <span className="brand-mark" aria-hidden="true">W</span>
          <span>Wayfare</span>
        </Link>
        <nav className="nav-links" aria-label="Main navigation">
          <NavLink to="/" end>Find a trip</NavLink>
          <NavLink to="/booking">Book</NavLink>
          <NavLink to="/tickets">My tickets</NavLink>
          <NavLink to="/scanner">Validate</NavLink>
          <NavLink to="/history">History</NavLink>
        </nav>
        <div className="nav-actions">
          {isAuthenticated ? (
            <>
              <span className="nav-user">Hi, {user.full_name?.split(' ')[0] || 'traveler'}</span>
              <button className="button-quiet" onClick={logout} type="button">Sign out</button>
            </>
          ) : (
            <>
              <Link className="button-secondary" to="/account">Sign in</Link>
              <Link className="button" to="/account?mode=register">Join us</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

export default Navbar;
