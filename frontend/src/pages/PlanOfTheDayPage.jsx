import React, { useEffect, useState, useMemo } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import {
  Route,
  Store,
  MapPin,
  Edit2,
  Trash2,
  PlusCircle,
  ArrowRight,
  Loader2,
  Truck,
  CheckCircle2,
  Calendar,
} from 'lucide-react';
import { vehicleAPI, collectionAPI } from '../services/api';
import { useToast } from '../context/ToastContext';
import {
  sortShopsByCoimbatoreProximity,
  calculateDistanceFromCoimbatore,
  formatQuantity,
  formatDisplayDate,
} from '../utils/calculations';

export default function PlanOfTheDayPage() {
  const { recordId: paramRecordId } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();

  const recordId = paramRecordId || localStorage.getItem('vc_active_vehicle_id') || '';

  const [vehicle, setVehicle] = useState(null);
  const [allVehicles, setAllVehicles] = useState([]);
  const [shops, setShops] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function loadData() {
      try {
        setLoading(true);

        if (!recordId) {
          const { data: vListRes } = await vehicleAPI.list();
          if (cancelled) return;
          setAllVehicles(vListRes.data || []);
          setLoading(false);
          return;
        }

        const { data: vRes } = await vehicleAPI.getByRecordId(recordId);
        if (cancelled) return;
        const v = vRes.data;
        setVehicle(v);

        const { data: sRes } = await collectionAPI.listByVehicle(v.recordId);
        if (cancelled) return;
        setShops(sRes.data || []);
      } catch (err) {
        toast.error(err.response?.data?.message || 'Could not load Plan of the Day.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadData();
    return () => {
      cancelled = true;
    };
  }, [recordId, toast]);

  const planOfTheDay = useMemo(() => {
    return sortShopsByCoimbatoreProximity(shops);
  }, [shops]);

  const handleDeleteShop = async (shop) => {
    if (!window.confirm(`Are you sure you want to remove Shop #${shop.shopNumber}?`)) {
      return;
    }

    try {
      await collectionAPI.deleteShop(shop.collectionId);
      toast.success(`Shop #${shop.shopNumber} removed.`);
      setShops((prev) => prev.filter((s) => s.collectionId !== shop.collectionId));
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to remove shop.');
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="card-surface flex items-center gap-3 px-6 py-4">
          <Loader2 className="h-5 w-5 animate-spin text-brand-600" />
          <span className="text-sm font-semibold text-brand-900">Loading Plan of the Day...</span>
        </div>
      </div>
    );
  }

  if (!vehicle) {
    return (
      <div className="card-surface p-8 text-center max-w-lg mx-auto border border-brand-200">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
          <Route className="h-6 w-6" />
        </div>
        <h2 className="text-lg font-bold text-brand-950">Select Trip for Plan of the Day</h2>
        <p className="mt-1 text-xs text-slate-500">
          Choose a registered vehicle trip to view its scheduled shop stops.
        </p>

        {allVehicles.length > 0 ? (
          <div className="mt-5 space-y-2 text-left">
            {allVehicles.slice(0, 5).map((v) => (
              <button
                key={v.recordId}
                type="button"
                onClick={() => navigate(`/plan-of-the-day/${encodeURIComponent(v.recordId)}`)}
                className="w-full flex items-center justify-between p-3 rounded-xl border border-brand-200 hover:border-brand-500 hover:bg-brand-50 transition-colors"
              >
                <div>
                  <span className="font-extrabold text-brand-900 text-sm font-mono">
                    {v.registrationNumber}
                  </span>
                  <span className="ml-2 text-xs text-slate-500">({v.type})</span>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Date: {formatDisplayDate(v.date)} &bull; Driver: {v.driver}
                  </p>
                </div>
                <ArrowRight className="h-4 w-4 text-brand-600" />
              </button>
            ))}
          </div>
        ) : (
          <button
            type="button"
            onClick={() => navigate('/vehicle-registration')}
            className="btn-primary mt-6"
          >
            Register Trip First
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header (Clean, NO unwanted description) */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-brand-950">Plan of the Day</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Trip <strong className="font-mono text-brand-900">{vehicle.recordId}</strong> &bull; Vehicle{' '}
            <strong className="font-mono text-brand-900">{vehicle.registrationNumber}</strong> &bull; Driver{' '}
            <strong className="text-slate-800">{vehicle.driver}</strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to={`/collection-details/${encodeURIComponent(vehicle.recordId)}`}
            className="btn-secondary py-2 px-3 text-xs"
          >
            <PlusCircle className="h-4 w-4 text-brand-600" />
            + Add Shop Stop
          </Link>

          <Link
            to={`/trip-expenses/${encodeURIComponent(vehicle.recordId)}`}
            className="btn-primary py-2 px-3 text-xs"
          >
            Trip Expenses →
          </Link>
        </div>
      </div>

      {/* List of Stops */}
      <div className="card-surface overflow-hidden border border-brand-200">
        <div className="border-b border-brand-100 bg-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Route className="h-5 w-5 text-brand-600" />
            <h2 className="text-sm font-bold uppercase tracking-wide text-brand-950">
              Scheduled Stops ({planOfTheDay.length})
            </h2>
          </div>

          <span className="rounded-full bg-brand-50 border border-brand-200 px-3 py-1 text-xs font-bold text-brand-800">
            {formatDisplayDate(vehicle.date)}
          </span>
        </div>

        <div className="p-6">
          {planOfTheDay.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-500">
              <Store className="h-12 w-12 mx-auto text-slate-300 mb-3" />
              <p className="font-bold text-slate-700 text-sm">No shops entered for this trip yet.</p>
              <p className="mt-1 text-slate-500">
                Go to Shop Collection (Step 2) to add daily shop stops.
              </p>
              <Link
                to={`/collection-details/${encodeURIComponent(vehicle.recordId)}`}
                className="btn-primary mt-4 py-2 px-4 text-xs"
              >
                Go to Shop Collection
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {planOfTheDay.map((sc, index) => {
                const distance =
                  sc.distanceFromCoimbatore !== null && sc.distanceFromCoimbatore !== undefined
                    ? sc.distanceFromCoimbatore
                    : calculateDistanceFromCoimbatore(sc.latitude, sc.longitude);

                return (
                  <div
                    key={sc.collectionId}
                    className="rounded-xl border border-slate-200 bg-white p-4 hover:border-brand-300 transition-all flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
                  >
                    <div className="flex items-start gap-3">
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-600 text-white text-xs font-black shrink-0 mt-0.5">
                        {index + 1}
                      </span>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-black text-sm text-brand-950">
                            Shop #{sc.shopNumber}
                          </h3>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[9px] font-bold ${
                              sc.status === 'submitted'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {sc.status === 'submitted'
                              ? `${formatQuantity(sc.totalCalculatedCollectionKg)} KG`
                              : 'Pending Materials'}
                          </span>
                          {distance !== null && (
                            <span className="flex items-center gap-1 text-[11px] font-semibold text-brand-700 bg-brand-50 px-2 py-0.5 rounded border border-brand-200">
                              <MapPin className="h-3 w-3 text-brand-600" />
                              {distance} km
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-600 mt-1">
                          {sc.areaDetails} &bull; Supervisor: {sc.supervisorName} ({sc.supervisorMobile})
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                      <button
                        type="button"
                        onClick={() =>
                          navigate(
                            `/collection-details/${encodeURIComponent(vehicle.recordId)}/${encodeURIComponent(
                              sc.collectionId
                            )}`
                          )
                        }
                        className="text-xs font-bold text-slate-600 hover:text-brand-700 p-1.5 rounded hover:bg-slate-100 inline-flex items-center gap-1"
                        title="Edit Shop Details"
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                        Edit
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteShop(sc)}
                        className="text-xs font-bold text-red-600 hover:text-red-800 p-1.5 rounded hover:bg-red-50 inline-flex items-center gap-1"
                        title="Delete Shop Stop"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>

                      <Link
                        to={`/material-collection/${encodeURIComponent(vehicle.recordId)}/${encodeURIComponent(
                          sc.collectionId
                        )}`}
                        className="btn-primary py-1.5 px-3 text-xs font-bold"
                      >
                        {sc.status === 'submitted' ? 'View Materials' : 'Enter KG →'}
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

