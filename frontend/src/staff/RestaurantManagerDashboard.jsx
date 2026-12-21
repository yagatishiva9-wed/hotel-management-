import { useState } from 'react';
import { BarChart3, CalendarClock, ClipboardList, UtensilsCrossed } from 'lucide-react';
import { DashboardLayout } from '../components/DashboardLayout';
import { MenuManagerPanel } from '../components/panels/MenuManagerPanel';
import { OrdersPanel } from '../components/panels/OrdersPanel';
import { TablesPanel } from '../components/panels/TablesPanel';
import { AnalyticsPanel } from '../components/panels/AnalyticsPanel';

const NAV_ITEMS = [
  { id: 'orders', label: 'Restaurant Orders', icon: ClipboardList },
  { id: 'menu', label: 'Menu & Categories', icon: UtensilsCrossed },
  { id: 'tables', label: 'Tables & Reservations', icon: CalendarClock },
  { id: 'reports', label: 'Sales Reports', icon: BarChart3 },
];

export const RestaurantManagerDashboard = () => {
  const [activeTab, setActiveTab] = useState('orders');

  return (
    <DashboardLayout
      title="Restaurant Operations"
      subtitle="Manage culinary offerings, live orders, dining floor, and sales reports."
      navItems={NAV_ITEMS}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
    >
      {activeTab === 'orders' && <OrdersPanel />}
      {activeTab === 'menu' && <MenuManagerPanel />}
      {activeTab === 'tables' && <TablesPanel />}
      {activeTab === 'reports' && <AnalyticsPanel restaurantFocused />}
    </DashboardLayout>
  );
};
