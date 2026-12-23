import { Link } from 'react-router-dom';
import { Award, Clock, Compass, HeartHandshake } from 'lucide-react';
import { LocationSection } from '../components/LocationSection';

export const AboutPage = () => {
  return (
    <div>
      <section className="bg-navy py-10 text-white sm:py-16">
        <div className="mx-auto max-w-5xl px-4 text-center sm:px-6">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">
            Our Heritage
          </p>
          <h1 className="mt-2 font-serif text-3xl font-bold sm:text-5xl">
            Timeless Hospitality, Unified Experience
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm text-cream/80 sm:mt-4 sm:text-base">
            Founded along Mumbai’s historic Marine Promenade, Grand Horizon pairs boutique coastal lodging with an award-winning culinary atelier.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-16">
        <div className="grid items-center gap-6 sm:gap-10 md:grid-cols-2">
          <img
            src="https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=1200&q=80"
            alt="Grand Horizon Lobby"
            className="h-56 w-full rounded-2xl object-cover shadow-soft sm:h-80"
          />
          <div>
            <h2 className="font-serif text-2xl font-bold text-navy sm:text-3xl">
              One Destination for Stay, Dining & Concierge
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-navy/75 sm:mt-4">
              Whether you are checking in for an executive retreat, hosting a family celebration in our Penthouse Pavilion, or enjoying slow-simmered Awadhi delicacies on our rooftop patio, every touchpoint at Grand Horizon is connected.
            </p>
            <p className="mt-3 text-sm leading-relaxed text-navy/75">
              In-house guests enjoy instant room service, direct culinary billing merged into one unified checkout invoice, and 24-hour front-desk support.
            </p>
            <div className="mt-6 grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap sm:gap-3">
              <Link to="/rooms" className="btn-primary w-full sm:w-auto">
                Browse Suites
              </Link>
              <Link to="/reserve-table" className="btn-outline w-full sm:w-auto">
                Reserve a Table
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-10 grid gap-4 sm:mt-16 sm:grid-cols-2 sm:gap-6 lg:grid-cols-4">
          {[
            { icon: Award, title: 'Boutique Craft', desc: 'Handpicked linens, teakwood suites, and attentive concierge service.' },
            { icon: Compass, title: 'Prime Promenade', desc: 'Steps from cultural landmarks, galleries, and coastal walks.' },
            { icon: Clock, title: '24/7 Operations', desc: 'Round-the-clock check-in, housekeeping, and late-night dining.' },
            { icon: HeartHandshake, title: 'Transparent Billing', desc: 'GST-compliant sequential invoices and Razorpay-verified checkout.' },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="card-surface p-6">
                <div className="inline-flex rounded-xl bg-sand p-3 text-navy">
                  <Icon className="h-5 w-5 text-gold-dark" />
                </div>
                <h3 className="mt-4 font-serif text-lg font-bold text-navy">{item.title}</h3>
                <p className="mt-2 text-xs leading-relaxed text-navy/70">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      <LocationSection mutedBg />
    </div>
  );
};
