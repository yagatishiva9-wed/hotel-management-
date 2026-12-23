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
import { Download, Printer, TrendingDown, TrendingUp, Users } from 'lucide-react';
import { reportsApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { exportToCsv, formatCurrency, roleLabel } from '../../utils/formatters';

export const AnalyticsPanel = ({ restaurantFocused = false }) => {
  const { user } = useAuth();
  const toast = useToast();
  const isAdmin = user?.role === 'admin' && !restaurantFocused;

  const [dashboard, setDashboard] = useState(null);
  const [period, setPeriod] = useState('monthly');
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
    const headers = [
      'Period',
      'Total Revenue (INR)',
      'Hotel Revenue (INR)',
      'Restaurant Revenue (INR)',
      'Bookings',
      'Orders',
    ];
    if (isAdmin && period === 'monthly') {
      headers.push('Staff Salaries (INR)', 'Net Profit/Loss (INR)');
    }
    const rows = trend.map((r) => {
      const base = [
        r.period,
        r.totalRevenue,
        r.roomRevenue,
        r.restaurantRevenue,
        r.bookings,
        r.orders,
      ];
      if (isAdmin && period === 'monthly') {
        base.push(r.staffSalaries ?? 0, r.netProfit ?? 0);
      }
      return base;
    });
    exportToCsv(`grand-horizon-revenue-${period}.csv`, headers, rows);
    toast.success('CSV report downloaded');
  };

  if (loading || !dashboard) {
    return <p className="text-sm text-navy/60">Loading analytics...</p>;
  }

  const m = dashboard.metrics;
  const adminFin = isAdmin ? dashboard.adminFinancials : null;
  const isProfitable = (adminFin?.monthlyNetProfit || 0) >= 0;

  const kpiCards = restaurantFocused
    ? [
        { label: 'Restaurant Orders', value: m.restaurantOrders },
        { label: 'Restaurant Revenue (Total)', value: formatCurrency(m.totalRestaurantRevenue ?? m.totalRevenue) },
        { label: 'Monthly Restaurant Rev.', value: formatCurrency(m.monthlyRestaurantRevenue ?? m.monthlyRevenue) },
        { label: 'Daily Revenue', value: formatCurrency(m.dailyRevenue) },
      ]
    : [
        { label: 'Total Revenue (Hotel + Dining)', value: formatCurrency(m.totalRevenue) },
        { label: 'Hotel Sales Revenue', value: formatCurrency(m.totalHotelRevenue ?? 0) },
        { label: 'Restaurant Sales Revenue', value: formatCurrency(m.totalRestaurantRevenue ?? 0) },
        { label: 'Monthly Revenue', value: formatCurrency(m.monthlyRevenue) },
        { label: 'Daily Revenue', value: formatCurrency(m.dailyRevenue) },
        { label: 'Total Customers', value: m.totalCustomers },
        { label: 'Active Staff', value: m.totalStaff },
        { label: 'Total Rooms', value: m.totalRooms },
        { label: 'Occupied Rooms', value: `${m.occupiedRooms} (${m.occupancyRate}%)` },
        { label: 'Bookings / Orders', value: `${m.totalBookings} / ${m.restaurantOrders}` },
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

      {/* Admin-Only Month-End Profit / Loss Statement */}
      {adminFin && (
        <div
          className={`card-surface overflow-hidden border-2 ${
            isProfitable ? 'border-emerald-300' : 'border-rose-300'
          }`}
        >
          <div
            className={`flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6 ${
              isProfitable ? 'bg-emerald-50' : 'bg-rose-50'
            }`}
          >
            <div className="flex items-center gap-3">
              <div
                className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                  isProfitable ? 'bg-emerald-600 text-white' : 'bg-rose-600 text-white'
                }`}
              >
                {isProfitable ? (
                  <TrendingUp className="h-5 w-5" />
                ) : (
                  <TrendingDown className="h-5 w-5" />
                )}
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-navy/60">
                  Admin Only • Month-End Profit &amp; Loss ({adminFin.monthLabel})
                </p>
                <h2 className="font-serif text-lg font-bold text-navy sm:text-xl">
                  Monthly Net {adminFin.profitStatus}:{' '}
                  <span className={isProfitable ? 'text-emerald-700' : 'text-rose-700'}>
                    {formatCurrency(adminFin.monthlyNetProfit)}
                  </span>
                </h2>
              </div>
            </div>
            <span
              className={`rounded-full px-3.5 py-1 text-xs font-bold uppercase tracking-wider ${
                isProfitable
                  ? 'bg-emerald-600 text-white'
                  : 'bg-rose-600 text-white'
              }`}
            >
              {adminFin.profitStatus} ({adminFin.profitMarginPercent}%)
            </span>
          </div>

          <div className="grid gap-3 p-4 sm:grid-cols-2 sm:gap-4 sm:p-6 lg:grid-cols-4">
            <div className="rounded-xl bg-cream/70 p-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-navy/55">
                Hotel Revenue (This Month)
              </p>
              <p className="mt-1 font-serif text-xl font-bold text-navy">
                {formatCurrency(adminFin.monthlyHotelRevenue)}
              </p>
              <p className="mt-0.5 text-[11px] text-navy/55">
                Total booked: {formatCurrency(adminFin.monthlyHotelSales)}
              </p>
            </div>
            <div className="rounded-xl bg-cream/70 p-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-navy/55">
                Restaurant Revenue (This Month)
              </p>
              <p className="mt-1 font-serif text-xl font-bold text-navy">
                {formatCurrency(adminFin.monthlyRestaurantRevenue)}
              </p>
              <p className="mt-0.5 text-[11px] text-navy/55">
                Total orders: {formatCurrency(adminFin.monthlyRestaurantSales)}
              </p>
            </div>
            <div className="rounded-xl bg-amber-50/80 p-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-800">
                Less: Staff Salaries ({adminFin.activeStaffCount} Active)
              </p>
              <p className="mt-1 font-serif text-xl font-bold text-amber-900">
                − {formatCurrency(adminFin.monthlyStaffSalaries)}
              </p>
              <p className="mt-0.5 text-[11px] text-amber-800/80">Monthly payroll expense</p>
            </div>
            <div
              className={`rounded-xl p-3.5 ${
                isProfitable ? 'bg-emerald-50' : 'bg-rose-50'
              }`}
            >
              <p className="text-[11px] font-semibold uppercase tracking-wider text-navy/60">
                Net {adminFin.profitStatus} (Revenue − Salaries)
              </p>
              <p
                className={`mt-1 font-serif text-xl font-bold ${
                  isProfitable ? 'text-emerald-700' : 'text-rose-700'
                }`}
              >
                {formatCurrency(adminFin.monthlyNetProfit)}
              </p>
              <p className="mt-0.5 text-[11px] text-navy/60">
                From {formatCurrency(adminFin.monthlyRevenue)} collected revenue
              </p>
            </div>
          </div>

          {adminFin.staffPayroll?.length > 0 && (
            <div className="border-t border-navy/10 px-4 pb-5 pt-4 sm:px-6">
              <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-navy/65">
                <Users className="h-4 w-4 text-gold-dark" /> Active Staff Salary Breakdown
              </h3>
              <div className="-mx-4 mt-3 overflow-x-auto px-4 sm:mx-0 sm:px-0">
                <table className="w-full min-w-[540px] text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-navy/10 text-[11px] uppercase text-navy/55">
                      <th className="py-2 pr-4">Employee ID</th>
                      <th className="py-2 px-4">Name</th>
                      <th className="py-2 px-4">Role</th>
                      <th className="py-2 px-4">Department</th>
                      <th className="py-2 pl-4 text-right">Monthly Salary</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-navy/10">
                    {adminFin.staffPayroll.map((st) => (
                      <tr key={st._id}>
                        <td className="py-2 pr-4 font-mono text-xs text-navy/70">
                          {st.employeeId}
                        </td>
                        <td className="py-2 px-4 font-semibold text-navy">{st.name}</td>
                        <td className="py-2 px-4 text-navy/75">{roleLabel(st.role)}</td>
                        <td className="py-2 px-4 text-navy/70">{st.department}</td>
                        <td className="py-2 pl-4 text-right font-semibold text-navy">
                          {formatCurrency(st.salary)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* KPI Grid */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
        {kpiCards.map((kpi) => (
          <div key={kpi.label} className="card-surface p-3.5 sm:p-4">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-navy/55 sm:text-xs">
              {kpi.label}
            </p>
            <p className="mt-1.5 break-words font-serif text-lg font-bold text-navy sm:mt-2 sm:text-2xl">
              {kpi.value}
            </p>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid gap-4 sm:gap-6 lg:grid-cols-2">
        <div className="card-surface p-4 sm:p-5">
          <h3 className="font-serif text-base font-bold text-navy sm:text-lg">
            Hotel vs Restaurant Revenue ({period})
          </h3>
          <div className="mt-4 h-60 sm:h-72">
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
                  name="Hotel Revenue"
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

        <div className="card-surface p-4 sm:p-5">
          <h3 className="font-serif text-base font-bold text-navy sm:text-lg">
            Restaurant Sales by Category
          </h3>
          <div className="mt-4 h-60 sm:h-72">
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

        {isAdmin && period === 'monthly' && trend.length > 0 && (
          <div className="card-surface p-4 sm:p-5 lg:col-span-2">
            <h3 className="font-serif text-base font-bold text-navy sm:text-lg">
              Monthly Revenue vs Staff Salaries &amp; Net Profit/Loss (Admin Only)
            </h3>
            <div className="mt-4 h-60 sm:h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={trend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#0F1E3620" />
                  <XAxis dataKey="period" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="totalRevenue" name="Total Revenue" fill="#0F1E36" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="staffSalaries" name="Staff Salaries" fill="#F59E0B" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="netProfit" name="Net Profit / Loss" fill="#10B981" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {!restaurantFocused && (
          <div className="card-surface p-4 sm:p-5 lg:col-span-2">
            <h3 className="font-serif text-base font-bold text-navy sm:text-lg">
              Room Inventory &amp; Occupancy by Category
            </h3>
            <div className="mt-4 h-60 sm:h-72">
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
