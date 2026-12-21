import { useState } from 'react';
import { BedDouble, BellRing, CalendarCheck2, Receipt } from 'lucide-react';
import { DashboardLayout } from '../components/DashboardLayout';
import { BookingsPanel } from '../components/panels/BookingsPanel';
import { RoomsManagerPanel } from '../components/panels/RoomsManagerPanel';
import { RoomServicesPanel } from '../components/panels/RoomServicesPanel';
import { BillingPanel } from '../components/panels/BillingPanel';

const NAV_ITEMS = [
  { id: 'bookings', label: 'Room Bookings', icon: CalendarCheck2 },
  { id: 'rooms', label: 'Room Availability', icon: BedDouble },
  { id: 'services', label: 'Room Service Queue', icon: BellRing },
  { id: 'billing', label: 'Invoices & Payments', icon: Receipt },
];

export const ReceptionistDashboard = () => {
  const [activeTab, setActiveTab] = useState('bookings');

  return (
    <DashboardLayout
      title="Front Desk & Concierge"
      subtitle="Confirm stays, check guests in/out, handle room service, and issue combined bills."
      navItems={NAV_ITEMS}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
    >
      {activeTab === 'bookings' && <BookingsPanel />}
      {activeTab === 'rooms' && <RoomsManagerPanel />}
      {activeTab === 'services' && <RoomServicesPanel />}
      {activeTab === 'billing' && <BillingPanel />}
    </DashboardLayout>
  );
};
