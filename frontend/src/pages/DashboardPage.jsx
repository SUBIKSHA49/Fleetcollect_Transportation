import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Truck,
  Store,
  Scale,
  Coins,
  FileSpreadsheet,
  RefreshCw,
  Download,
  PlusCircle,
  Search,
  Loader2,
  MapPin,
  Calendar,
  ArrowRight,
  Route,
} from 'lucide-react';
import { vehicleAPI, excelAPI } from '../services/api';
import { useToast } from '../context/ToastContext';
import {
  formatQuantity,
  formatCurrency,
  formatDisplayDate,
  MATERIAL_CATEGORIES,
} from '../utils/calculations';

export default function DashboardPage() {
  const navigate = useNavigate();
  const { toast } = useToast();

  const [stats, setStats] = useState(null);
  const [vehicles, setVehicles] = useState([]);
  const [excelStatus, setExcelStatus] = useState(null);
  const [search, setSearch] = useState('');
  const [selectedMonth, setSelectedMonth] = useState('');
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const loadDashboard = useCallback(async () => {
    try {
      setLoading(true);
      const [statsRes, vehiclesRes, excelRes] = await Promise.all([
        vehicleAPI.stats(),
        vehicleAPI.list({ search, month: selectedMonth }),
        excelAPI.status(),
      ]);
      setStats(statsRes.data.data);
      setVehicles(vehiclesRes.data.data || []);
      setExcelStatus(excelRes.data.data);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load dashboard records.');
    } finally {
      setLoading(false);
    }
  }, [search, selectedMonth, toast]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadDashboard();
    }, 200);
    return () => clearTimeout(timer);
  }, [loadDashboard]);

  const handleManualSync = async () => {
    try {
      setSyncing(true);
      const { data } = await excelAPI.sync();
      toast.success(
        `Excel synced! Active monthly sheets: ${data.data.sheets?.join(', ') || 'Updated'}`
      );
      await loadDashboard();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Excel synchronization failed.');
    } finally {
      setSyncing(false);
    }
  };

  const handleDownload = async () => {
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
    } catch {
      toast.error('Failed to download Excel file.');
    } finally {
      setDownloading(false);
    }
  };

  // Flatten all shop collections for the right column
  const allShopCollections = useMemo(() => {
    const list = [];
    vehicles.forEach((veh) => {
      (veh.shopCollections || []).forEach((sc) => {
        list.push({
          ...sc,
          vehicleRecordId: veh.recordId,
          vehicleNumber: veh.registrationNumber,
          vehicleDate: veh.date,
          vehicleType: veh.type,
          driver: veh.driver,
        });
      });
    });
    return list;
  }, [vehicles]);

  return (
    <div className="space-y-6">
      {/* Top Header: Title is ONLY Dashboard + Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-brand-950">
            Dashboard
          </h1>
        </div>

        {/* Compact Excel & Trip Action Bar */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Compact Excel Widget */}
          <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs">
            <FileSpreadsheet className="h-4 w-4 text-emerald-600 shrink-0" />
            <span className="font-bold text-slate-700">Excel:</span>
            <span className="text-[11px] font-semibold text-slate-500">
              {stats?.pendingExcelSyncCount > 0 ? 'Sync Pending' : 'Synced'}
            </span>
            <button
              type="button"
              onClick={handleManualSync}
              disabled={syncing}
              title="Sync Excel"
              className="p-1 text-brand-700 hover:bg-brand-50 rounded"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={handleDownload}
              disabled={downloading}
              title="Download Excel"
              className="p-1 text-emerald-700 hover:bg-emerald-50 rounded"
            >
              {downloading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Download className="h-3.5 w-3.5" />
              )}
            </button>
          </div>

          <button
            type="button"
            onClick={() => navigate('/vehicle-registration')}
            className="btn-primary py-2 px-3 text-xs"
          >
            <PlusCircle className="h-3.5 w-3.5" />
            Register Trip
          </button>
        </div>
      </div>

      {/* KPI Metric Cards: ONLY Titles and Values (No Unwanted Short Descriptions) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Card 1: Vehicles Registered */}
        <div className="card-surface p-5 border border-slate-200">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Vehicles Registered
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-brand-600">
              <Truck className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-black text-slate-900 tabular-nums">
            {stats ? formatQuantity(stats.totalVehicles) : '0'}
          </p>
        </div>

        {/* Card 2: Submitted Collections */}
        <div className="card-surface p-5 border border-slate-200">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Submitted Collections
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-brand-600">
              <Store className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-black text-slate-900 tabular-nums">
            {stats ? formatQuantity(stats.totalSubmittedCollections) : '0'}
          </p>
        </div>

        {/* Card 3: Total Collected Weight */}
        <div className="card-surface p-5 border-2 border-brand-600 bg-brand-900 text-white shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-100">
              Total Collected Weight
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/20 text-white">
              <Scale className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-black text-white tabular-nums">
            {stats ? `${formatQuantity(stats.totalCalculatedCollectionKg)} KG` : '0 KG'}
          </p>
        </div>

        {/* Card 4: Total Trip Expenses */}
        <div className="card-surface p-5 border border-slate-200">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Total Trip Expenses
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-brand-600">
              <Coins className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-black text-slate-900 tabular-nums">
            {stats?.expenseTotals ? formatCurrency(stats.expenseTotals.grandTotalExpense) : '₹0'}
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="card-surface p-3.5 border border-slate-200 bg-white flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search trips, vehicles, shops, drivers..."
            className="form-input pl-9 text-xs py-2"
          />
        </div>

        <div className="flex items-center gap-2">
          <Calendar className="h-3.5 w-3.5 text-slate-500" />
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="form-input text-xs py-1.5 w-36"
            aria-label="Filter by month"
          >
            <option value="">All Months</option>
            {(stats?.months || []).map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* 2-Column Records Layout: One side Trip Records, other side Material Records */}
      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="h-6 w-6 animate-spin text-brand-600 mr-2" />
          <span className="text-sm font-semibold text-brand-900">Loading records...</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {/* Column 1: Trip / Vehicle Records (Vertically Listed) */}
          <div className="card-surface overflow-hidden border border-slate-200">
            <div className="border-b border-slate-100 bg-white px-5 py-3.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Truck className="h-4 w-4 text-brand-600" />
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                  Trip &amp; Vehicle Records ({vehicles.length})
                </h2>
              </div>

              <button
                type="button"
                onClick={() => navigate('/vehicle-registration')}
                className="text-xs font-bold text-brand-700 hover:underline"
              >
                + New Trip
              </button>
            </div>

            <div className="p-4 divide-y divide-slate-100 max-h-[700px] overflow-y-auto">
              {vehicles.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-400">
                  No trips registered yet.
                </div>
              ) : (
                vehicles.map((veh) => {
                  const exp = veh.tripExpense || {};
                  const hasExpense = exp.totalExpense !== undefined && exp.totalExpense > 0;

                  return (
                    <div key={veh.recordId} className="py-3.5 first:pt-0 last:pb-0 space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="rounded-md bg-brand-700 px-2.5 py-0.5 text-xs font-black font-mono text-white">
                            {veh.registrationNumber}
                          </span>
                          <span className="text-xs font-bold text-slate-600 font-mono">
                            {veh.recordId}
                          </span>
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                            {veh.type}
                          </span>
                        </div>
                        <span className="text-[11px] font-semibold text-slate-400">
                          {formatDisplayDate(veh.date)}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-xs text-slate-600">
                        <p>Driver: <strong className="text-slate-900">{veh.driver}</strong></p>
                        <p>Area: <strong className="text-slate-900">{veh.area}</strong></p>
                        <p>Shops: <strong className="text-brand-900">{veh.shopCount} stops</strong></p>
                        <p>Expense: <strong className="text-brand-900">{hasExpense ? formatCurrency(exp.totalExpense) : 'Pending'}</strong></p>
                      </div>

                      <div className="flex items-center justify-end gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => navigate(`/plan-of-the-day/${encodeURIComponent(veh.recordId)}`)}
                          className="text-[11px] font-bold text-slate-600 hover:text-brand-700 p-1"
                        >
                          Day Plan
                        </button>
                        <button
                          type="button"
                          onClick={() => navigate(`/collection-details/${encodeURIComponent(veh.recordId)}`)}
                          className="text-[11px] font-bold text-brand-700 hover:underline p-1"
                        >
                          + Add Shop
                        </button>
                        <button
                          type="button"
                          onClick={() => navigate(`/trip-expenses/${encodeURIComponent(veh.recordId)}`)}
                          className="text-[11px] font-bold text-slate-700 hover:underline p-1"
                        >
                          Expenses
                        </button>
                        <button
                          type="button"
                          onClick={() => navigate(`/vehicle-registration/${encodeURIComponent(veh.recordId)}`)}
                          className="btn-secondary py-1 px-2 text-[11px]"
                        >
                          Edit
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Column 2: Material & Collection Records (Vertically Listed) */}
          <div className="card-surface overflow-hidden border border-slate-200">
            <div className="border-b border-slate-100 bg-white px-5 py-3.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Store className="h-4 w-4 text-brand-600" />
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                  Material &amp; Shop Collections ({allShopCollections.length})
                </h2>
              </div>
            </div>

            <div className="p-4 divide-y divide-slate-100 max-h-[700px] overflow-y-auto">
              {allShopCollections.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-400">
                  No shop collections submitted yet.
                </div>
              ) : (
                allShopCollections.map((sc) => (
                  <div key={sc.collectionId} className="py-3.5 first:pt-0 last:pb-0 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-black text-sm text-slate-900">
                          Shop #{sc.shopNumber}
                        </span>
                        <span className="rounded bg-brand-50 border border-brand-200 px-1.5 py-0.5 text-[10px] font-bold text-brand-700 font-mono">
                          {sc.vehicleNumber}
                        </span>
                      </div>
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        sc.status === 'submitted'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}>
                        {sc.status === 'submitted'
                          ? `${formatQuantity(sc.totalCalculatedCollectionKg)} KG`
                          : 'Pending'}
                      </span>
                    </div>

                    <p className="text-xs text-slate-500">
                      {sc.areaDetails} &bull; Supervisor: {sc.supervisorName}
                    </p>

                    {/* Breakdown pill tags */}
                    <div className="flex flex-wrap gap-1 text-[10px] font-semibold">
                      <span className="bg-slate-100 px-1.5 py-0.5 rounded text-slate-700">
                        IMFS: {formatQuantity(sc.imfsCalculated || 0)} KG
                      </span>
                      <span className="bg-slate-100 px-1.5 py-0.5 rounded text-slate-700">
                        BEER: {formatQuantity(sc.beerCalculated || 0)} KG
                      </span>
                      <span className="bg-slate-100 px-1.5 py-0.5 rounded text-slate-700">
                        IFL: {formatQuantity(sc.iflCalculated || 0)} KG
                      </span>
                      <span className="bg-slate-100 px-1.5 py-0.5 rounded text-slate-700">
                        WINE: {formatQuantity(sc.wineCalculated || 0)} KG
                      </span>
                      <span className="bg-slate-100 px-1.5 py-0.5 rounded text-slate-700">
                        SCRAP: {formatQuantity(sc.scrapCalculated || 0)} KG
                      </span>
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          navigate(
                            `/material-collection/${encodeURIComponent(sc.vehicleRecordId)}/${encodeURIComponent(
                              sc.collectionId
                            )}`
                          )
                        }
                        className="btn-primary py-1 px-2.5 text-[11px]"
                      >
                        {sc.status === 'submitted' ? 'View / Edit KG' : 'Enter KG →'}
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
