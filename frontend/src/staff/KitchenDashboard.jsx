import { useState } from 'react';
import { Flame } from 'lucide-react';
import { DashboardLayout } from '../components/DashboardLayout';
import { OrdersPanel } from '../components/panels/OrdersPanel';

const NAV_ITEMS = [{ id: 'orders', label: 'Kitchen Order Queue', icon: Flame }];

export const KitchenDashboard = () => {
  const [activeTab, setActiveTab] = useState('orders');

  return (
    <DashboardLayout
      title="Kitchen Display System"
      subtitle="Monitor incoming orders and update preparation readiness."
      navItems={NAV_ITEMS}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
    >
      <OrdersPanel kitchenMode />
    </DashboardLayout>
  );
};
