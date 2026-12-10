
import { Routes, Route } from 'react-router-dom';

import Home from './pages/Home';
import Booking from './pages/Booking';
import MyTickets from './pages/MyTickets';
import TicketDetails from './pages/TicketDetails';
import Scanner from './pages/Scanner';
import ValidationHistory from './pages/ValidationHistory';

function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/booking" element={<Booking />} />
      <Route path="/tickets" element={<MyTickets />} />
      <Route path="/tickets/:id" element={<TicketDetails />} />
      <Route path="/scanner" element={<Scanner />} />
      <Route path="/history" element={<ValidationHistory />} />
    </Routes>
  );
}

export default App;
