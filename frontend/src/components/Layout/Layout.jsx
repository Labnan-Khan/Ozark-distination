import './Layout.css';
import { Outlet } from 'react-router-dom';
import { Footer } from '../Footer/Footer.jsx';
import { Navbar } from '../Navbar/Navbar.jsx';

export function Layout() {
  return (
    <div className="app-shell">
      <Navbar />
      <main className="page">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
