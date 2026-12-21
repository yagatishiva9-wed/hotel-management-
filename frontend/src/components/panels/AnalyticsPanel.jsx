import { useCallback, useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download, Printer } from 'lucide-react';
import { reportsApi } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { exportToCsv, formatCurrency } from '../../utils/formatters';

export const AnalyticsPanel = ({ restaurantFocused = false }) => {
  const toast = useToast();
  const [dashboard, setDashboard] = useState(null);
  const [period, setPeriod] = useState('daily');
  const [trend, setTrend] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadReports = useCallback(async () => {
    try {
      const [dash, rev] = await Promise.all([
        reportsApi.getDashboard(),
        reportsApi.getRevenue(period),
      ]);
      setDashboard(dash);
      setTrend(rev.series || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [period, toast]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const handleExportCsv = () => {
    exportToCsv(
      `grand-horizon-revenue-${period}.csv`,
      ['Period', 'Total Revenue (INR)', 'Room Revenue (INR)', 'Restaurant Revenue (INR)', 'Bookings', 'Orders'],
      trend.map((r) => [
        r.period,
        r.totalRevenue,
        r.roomRevenue,
        r.restaurantRevenue,
        r.bookings,
        r.orders,
      ])
    );
    toast.success('CSV report downloaded');
  };

  if (loading || !dashboard) {
    return <p className="text-sm text-navy/60">Loading analytics...</p>;
  }

  const m = dashboard.metrics;

  const kpiCards = restaurantFocused
    ? [
        { label: 'Restaurant Orders', value: m.restaurantOrders },
        { label: 'Daily Revenue', value: formatCurrency(m.dailyRevenue) },
        { label: 'Monthly Revenue', value: formatCurrency(m.monthlyRevenue) },
        { label: 'Total Revenue', value: formatCurrency(m.totalRevenue) },
      ]
    : [
        { label: 'Total Revenue', value: formatCurrency(m.totalRevenue) },
        { label: 'Monthly Revenue', value: formatCurrency(m.monthlyRevenue) },
        { label: 'Daily Revenue', value: formatCurrency(m.dailyRevenue) },
        { label: 'Total Customers', value: m.totalCustomers },
        { label: 'Active Staff', value: m.totalStaff },
        { label: 'Total Rooms', value: m.totalRooms },
        { label: 'Available Rooms', value: m.availableRooms },
        { label: 'Occupied Rooms', value: `${m.occupiedRooms} (${m.occupancyRate}%)` },
        { label: 'Total Bookings', value: m.totalBookings },
        { label: 'Restaurant Orders', value: m.restaurantOrders },
      ];

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          {['daily', 'monthly'].map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPeriod(p)}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold capitalize ${
                period === p ? 'bg-navy text-gold' : 'border border-navy/15 bg-white text-navy'
              }`}
            >
              {p} Trend
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={handleExportCsv} className="btn-outline py-1.5 text-xs">
            <Download className="h-3.5 w-3.5" /> Export CSV
          </button>
          <button type="button" onClick={() => window.print()} className="btn-primary py-1.5 text-xs">
            <Printer className="h-3.5 w-3.5" /> Print / PDF
          </button>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {kpiCards.map((kpi) => (
          <div key={kpi.label} className="card-surface p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-navy/55">
              {kpi.label}
            </p>
            <p className="mt-2 font-serif text-2xl font-bold text-navy">{kpi.value}</p>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card-surface p-5">
          <h3 className="font-serif text-lg font-bold text-navy">
            Revenue Over Time ({period})
          </h3>
          <div className="mt-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#0F1E3620" />
                <XAxis dataKey="period" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Area
                  type="monotone"
                  dataKey="roomRevenue"
                  name="Room Revenue"
                  stroke="#0F1E36"
                  fill="#0F1E3630"
                />
                <Area
                  type="monotone"
                  dataKey="restaurantRevenue"
                  name="Restaurant Revenue"
                  stroke="#C9A24D"
                  fill="#C9A24D50"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card-surface p-5">
          <h3 className="font-serif text-lg font-bold text-navy">
            Restaurant Sales by Category
          </h3>
          <div className="mt-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dashboard.salesByCategory}>
                <CartesianGrid strokeDasharray="3 3" stroke="#0F1E3620" />
                <XAxis dataKey="category" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="revenue" name="Sales (INR)" fill="#C9A24D" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {!restaurantFocused && (
          <div className="card-surface p-5 lg:col-span-2">
            <h3 className="font-serif text-lg font-bold text-navy">
              Room Inventory & Occupancy by Category
            </h3>
            <div className="mt-4 h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dashboard.roomOccupancyByCategory}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#0F1E3620" />
                  <XAxis dataKey="category" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="available" name="Available" fill="#10B981" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="occupied" name="Occupied" fill="#0F1E36" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
