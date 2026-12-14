import { Link } from 'react-router-dom';

const COPYRIGHT_YEAR = new Date().getFullYear();

function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <span>© {COPYRIGHT_YEAR} Wayfare. Travel made simple.</span>
        <nav className="footer-links" aria-label="Footer navigation">
          <Link to="/">Explore routes</Link>
          <Link to="/tickets">Your tickets</Link>
          <Link to="/account">Account</Link>
        </nav>
      </div>
    </footer>
  );
}

export default Footer;
