import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Truck,
  Store,
  Calculator,
  Coins,
  LayoutDashboard,
  FileSpreadsheet,
  LogOut,
  Menu,
  X,
  UserCheck,
  Loader2,
  Route,
  ChevronRight,
  Database,
  Lock,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { excelAPI } from '../services/api';

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const { toast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const [activeVehicleId, setActiveVehicleId] = useState(
    () => localStorage.getItem('vc_active_vehicle_id') || ''
  );
  const [activeCollectionId, setActiveCollectionId] = useState(
    () => localStorage.getItem('vc_active_collection_id') || ''
  );

  useEffect(() => {
    const syncIds = () => {
      setActiveVehicleId(localStorage.getItem('vc_active_vehicle_id') || '');
      setActiveCollectionId(localStorage.getItem('vc_active_collection_id') || '');
    };
    syncIds();
    window.addEventListener('vc:trip-changed', syncIds);
    window.addEventListener('storage', syncIds);
    return () => {
      window.removeEventListener('vc:trip-changed', syncIds);
      window.removeEventListener('storage', syncIds);
    };
  }, [location.pathname]);

  const hasRegisteredTrip = Boolean(activeVehicleId);

  const handleLogout = async () => {
    await logout();
    toast.info('You have been logged out securely.');
    navigate('/login');
  };

  const handleDownloadExcel = async () => {
    try {
      setDownloading(true);
      const response = await excelAPI.download();
      const blob = new Blob([response.data], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'Vehicle_Collections.xlsx');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success('Monthly Excel workbook downloaded.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to download Excel workbook.');
    } finally {
      setDownloading(false);
    }
  };

  // Overview navigation items (Masters always accessible; Dashboard & Plan of the Day require registered trip)
  const mainNavItems = [
    {
      label: 'Masters',
      to: '/masters',
      match: '/masters',
      Icon: Database,
      locked: false,
    },
    {
      label: 'Dashboard',
      to: '/dashboard',
      match: '/dashboard',
      Icon: LayoutDashboard,
      locked: !hasRegisteredTrip,
    },
    {
      label: 'Plan of the Day',
      to: activeVehicleId
        ? `/plan-of-the-day/${encodeURIComponent(activeVehicleId)}`
        : '/plan-of-the-day',
      match: '/plan-of-the-day',
      Icon: Route,
      locked: !hasRegisteredTrip,
    },
  ];

  // Vertical Workflow Steps (Step 1 always accessible; Steps 2-4 require registered trip)
  const workflowSteps = [
    {
      step: 'Step 1',
      name: 'Trip Registration',
      to: activeVehicleId
        ? `/vehicle-registration/${encodeURIComponent(activeVehicleId)}`
        : '/vehicle-registration',
      match: '/vehicle-registration',
      Icon: Truck,
      locked: false,
    },
    {
      step: 'Step 2',
      name: 'Shop Collection',
      to: activeVehicleId
        ? `/collection-details/${encodeURIComponent(activeVehicleId)}`
        : '/collection-details',
      match: '/collection-details',
      Icon: Store,
      locked: !hasRegisteredTrip,
    },
    {
      step: 'Step 3',
      name: 'Material Calculation',
      to:
        activeVehicleId && activeCollectionId
          ? `/material-collection/${encodeURIComponent(activeVehicleId)}/${encodeURIComponent(
              activeCollectionId
            )}`
          : activeVehicleId
          ? `/collection-details/${encodeURIComponent(activeVehicleId)}`
          : '/vehicle-registration',
      match: '/material-collection',
      Icon: Calculator,
      locked: !hasRegisteredTrip,
    },
    {
      step: 'Step 4',
      name: 'Trip Expenses',
      to: activeVehicleId
        ? `/trip-expenses/${encodeURIComponent(activeVehicleId)}`
        : '/trip-expenses',
      match: '/trip-expenses',
      Icon: Coins,
      locked: !hasRegisteredTrip,
    },
  ];

  const handleLockedClick = (label) => {
    toast.info(`Please register a trip first in Trip Registration to access ${label}.`);
    setMobileOpen(false);
    navigate('/vehicle-registration');
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between p-4 sm:p-5">
      <div className="space-y-6">
        {/* App Logo & Header */}
        <Link
          to="/vehicle-registration"
          onClick={() => setMobileOpen(false)}
          className="flex items-center gap-3 px-2 py-1 group"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm transition-transform group-hover:scale-105">
            <Truck className="h-5 w-5" />
          </div>
          <div>
            <span className="block text-base font-black tracking-tight text-brand-950 leading-tight">
              FleetCollect
            </span>
            <span className="block text-[11px] font-semibold text-slate-400">
              Trip &amp; Material Ops
            </span>
          </div>
        </Link>

        {/* Section 1: Overview (Masters, Dashboard, Plan of the Day) */}
        <div className="space-y-1">
          <p className="px-3 text-[10px] font-black uppercase tracking-wider text-slate-400">
            Overview
          </p>
          {mainNavItems.map((item) => {
            const active = location.pathname.startsWith(item.match);
            const Icon = item.Icon;

            if (item.locked) {
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => handleLockedClick(item.label)}
                  title="Register a trip first to unlock"
                  className="w-full flex items-center justify-between rounded-xl px-3 py-2.5 text-xs font-bold text-slate-400 cursor-not-allowed hover:bg-slate-50 transition-all"
                >
                  <span className="flex items-center gap-3">
                    <Icon className="h-4 w-4 text-slate-300" />
                    <span>{item.label}</span>
                  </span>
                  <Lock className="h-3.5 w-3.5 text-slate-300" />
                </button>
              );
            }

            return (
              <Link
                key={item.label}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-bold transition-all ${
                  active
                    ? 'bg-brand-600 text-white shadow-sm'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-brand-900'
                }`}
              >
                <Icon className={`h-4 w-4 ${active ? 'text-white' : 'text-slate-500'}`} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>

        {/* Section 2: Trip Steps */}
        <div className="space-y-1 pt-2 border-t border-slate-100">
          <div className="px-3 pb-1 flex items-center justify-between">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
              Trip Steps
            </span>
            {activeVehicleId && (
              <span className="rounded bg-brand-50 px-1.5 py-0.5 text-[9px] font-bold text-brand-700 font-mono">
                Active Trip
              </span>
            )}
          </div>

          <div className="space-y-1.5">
            {workflowSteps.map((item) => {
              const active = location.pathname.startsWith(item.match);
              const Icon = item.Icon;

              if (item.locked) {
                return (
                  <button
                    key={item.step}
                    type="button"
                    onClick={() => handleLockedClick(item.name)}
                    title="Register a trip first to unlock"
                    className="w-full flex items-center justify-between rounded-xl px-3 py-2.5 text-xs font-bold text-slate-400 cursor-not-allowed hover:bg-slate-50 transition-all text-left"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="flex h-7 w-7 items-center justify-center rounded-lg text-xs font-black shrink-0 bg-slate-100 text-slate-300">
                        <Icon className="h-3.5 w-3.5" />
                      </div>
                      <div className="truncate">
                        <span className="text-[10px] font-extrabold uppercase text-slate-300 block leading-tight">
                          {item.step}
                        </span>
                        <span className="text-xs block font-bold truncate leading-tight text-slate-400">
                          {item.name}
                        </span>
                      </div>
                    </div>
                    <Lock className="h-3.5 w-3.5 text-slate-300 shrink-0" />
                  </button>
                );
              }

              return (
                <Link
                  key={item.step}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center justify-between rounded-xl px-3 py-2.5 text-xs font-bold transition-all ${
                    active
                      ? 'bg-brand-50 text-brand-900 border border-brand-300 shadow-sm'
                      : 'text-slate-700 hover:bg-slate-50 hover:text-brand-900 border border-transparent'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`flex h-7 w-7 items-center justify-center rounded-lg text-xs font-black shrink-0 ${
                        active ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </div>
                    <div className="truncate">
                      <span className="text-[10px] font-extrabold uppercase text-slate-400 block leading-tight">
                        {item.step}
                      </span>
                      <span
                        className={`text-xs block font-bold truncate leading-tight ${
                          active ? 'text-brand-950' : 'text-slate-800'
                        }`}
                      >
                        {item.name}
                      </span>
                    </div>
                  </div>
                  {active && <ChevronRight className="h-4 w-4 text-brand-600 shrink-0" />}
                </Link>
              );
            })}
          </div>
        </div>
      </div>

      {/* Footer / Account / Excel in Sidebar */}
      <div className="pt-4 border-t border-slate-200 space-y-2">
        {hasRegisteredTrip && (
          <button
            type="button"
            onClick={handleDownloadExcel}
            disabled={downloading}
            className="w-full flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 transition-colors disabled:opacity-60"
          >
            {downloading ? (
              <Loader2 className="h-4 w-4 animate-spin text-brand-600" />
            ) : (
              <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
            )}
            Download Excel
          </button>
        )}

        <div className="flex items-center justify-between px-2 pt-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-100 text-brand-800 shrink-0 text-xs font-bold">
              <UserCheck className="h-3.5 w-3.5" />
            </div>
            <p className="text-xs font-bold text-slate-700 truncate max-w-[110px]">
              {user?.name || user?.email}
            </p>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            title="Log Out"
            className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[#F4F8FF] overflow-x-hidden">
      {/* Mobile Top Bar (Sticky) */}
      <header className="md:hidden sticky top-0 z-40 flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 shadow-sm select-none">
        <Link to="/vehicle-registration" className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-white">
            <Truck className="h-4 w-4" />
          </div>
          <span className="font-black text-sm text-brand-950">FleetCollect</span>
        </Link>

        <button
          type="button"
          onClick={() => setMobileOpen(!mobileOpen)}
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </header>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative w-72 max-w-[80vw] bg-white shadow-xl h-full z-10">
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Desktop Sticky Left Sidebar */}
      <aside className="hidden md:flex flex-col w-64 lg:w-72 sticky top-0 h-screen select-none shrink-0 bg-white border-r border-slate-200 z-30 shadow-sm">
        {sidebarContent}
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 max-w-full p-4 sm:p-6 lg:p-8 overflow-y-auto overflow-x-hidden">
        <div className="mx-auto max-w-6xl w-full">{children}</div>
      </main>
    </div>
  );
}
