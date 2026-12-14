
import { Link, Routes, Route } from 'react-router-dom';

import Footer from './components/Footer';
import Navbar from './components/Navbar';
import AuthProvider from './context/AuthContext';
import Home from './pages/Home';
import Booking from './pages/Booking';
import MyTickets from './pages/MyTickets';
import TicketDetails from './pages/TicketDetails';
import Scanner from './pages/Scanner';
import ValidationHistory from './pages/ValidationHistory';
import Account from './pages/Account';

function App() {
  return (
    <AuthProvider>
      <div className="site-shell">
        <Navbar />
        <main>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/booking" element={<Booking />} />
            <Route path="/account" element={<Account />} />
            <Route path="/tickets" element={<MyTickets />} />
            <Route path="/tickets/:id" element={<TicketDetails />} />
            <Route path="/scanner" element={<Scanner />} />
            <Route path="/history" element={<ValidationHistory />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </main>
        <Footer />
      </div>
    </AuthProvider>
  );
}

function NotFound() {
  return (
    <section className="page-section">
      <div className="container empty-state">
        <h3>We could not find that page</h3>
        <p>It may have moved, or the link may be incorrect.</p>
        <Link className="button" to="/">Back to home</Link>
      </div>
    </section>
  );
}

export default App;
