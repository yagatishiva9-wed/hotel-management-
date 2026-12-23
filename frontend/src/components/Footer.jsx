import { Link } from 'react-router-dom';
import { Hotel, Mail, MapPin, Phone } from 'lucide-react';

export const Footer = () => {
  return (
    <footer className="no-print border-t border-navy/10 bg-navy text-cream">
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-8 px-4 py-10 sm:gap-10 sm:px-6 sm:py-14 lg:grid-cols-4 lg:px-8">
        <div className="col-span-2 lg:col-span-1">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gold text-navy">
              <Hotel className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-serif text-lg font-bold text-white">Grand Horizon</h3>
              <p className="text-[10px] uppercase tracking-[0.2em] text-gold">
                Hospitality & Dining
              </p>
            </div>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-cream/70">
            Where timeless architectural elegance meets curated regional gastronomy and effortless luxury lodging.
          </p>
        </div>

        <div>
          <h4 className="font-serif text-sm font-semibold uppercase tracking-wider text-gold">
            Explore
          </h4>
          <ul className="mt-4 space-y-2.5 text-sm text-cream/80">
            <li><Link to="/rooms" className="hover:text-gold">Suites & Rooms</Link></li>
            <li><Link to="/menu" className="hover:text-gold">Fine Dining Menu</Link></li>
            <li><Link to="/reserve-table" className="hover:text-gold">Table Reservations</Link></li>
            <li><Link to="/reviews" className="hover:text-gold">Guest Reviews</Link></li>
            <li><Link to="/about" className="hover:text-gold">Our Heritage</Link></li>
            <li><Link to="/about#location" className="hover:text-gold">Location &amp; Nearby</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="font-serif text-sm font-semibold uppercase tracking-wider text-gold">
            Guest Services
          </h4>
          <ul className="mt-4 space-y-2.5 text-sm text-cream/80">
            <li><Link to="/my-bookings" className="hover:text-gold">Manage Room Bookings</Link></li>
            <li><Link to="/my-orders" className="hover:text-gold">Track Food Orders</Link></li>
            <li><Link to="/cart" className="hover:text-gold">Dining Cart</Link></li>
            <li><Link to="/profile" className="hover:text-gold">Profile & Invoices</Link></li>
          </ul>
        </div>

        <div className="col-span-2 lg:col-span-1">
          <h4 className="font-serif text-sm font-semibold uppercase tracking-wider text-gold">
            Concierge Desk
          </h4>
          <ul className="mt-4 space-y-3 text-sm text-cream/80">
            <li className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
              <span>18 Marine Promenade, Colaba, Mumbai 400001</span>
            </li>
            <li className="flex items-center gap-2.5">
              <Phone className="h-4 w-4 shrink-0 text-gold" />
              <span>+91 22 4890 1200</span>
            </li>
            <li className="flex items-center gap-2.5">
              <Mail className="h-4 w-4 shrink-0 text-gold" />
              <span>concierge@grandhorizon.com</span>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 py-5 text-center text-xs text-cream/55">
        © {new Date().getFullYear()} Grand Horizon Hotel & Dining. All rights reserved.
      </div>
    </footer>
  );
};
