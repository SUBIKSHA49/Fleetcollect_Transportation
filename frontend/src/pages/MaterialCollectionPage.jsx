import React, { useEffect, useState, useMemo } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import {
  Calculator,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Loader2,
  PackageCheck,
  Coins,
  Store,
} from 'lucide-react';
import TripDetailsRHS from '../components/TripDetailsRHS';
import { collectionAPI, excelAPI } from '../services/api';
import { useToast } from '../context/ToastContext';
import {
  computeMaterialSummary,
  formatQuantity,
  MATERIAL_CATEGORIES,
} from '../utils/calculations';

export default function MaterialCollectionPage() {
  const { recordId, collectionId } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [vehicle, setVehicle] = useState(null);
  const [collection, setCollection] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submittedResult, setSubmittedResult] = useState(null);

  const [inputs, setInputs] = useState({
    imfs: '',
    beer: '',
    ifl: '',
    wine: '',
    scrap: '',
  });

  useEffect(() => {
    let cancelled = false;
    async function loadDetails() {
      try {
        setLoading(true);
        const { data } = await collectionAPI.getById(collectionId);
        if (cancelled) return;
        const { collection: col, vehicle: veh } = data.data;
        setVehicle(veh);
        setCollection(col);
        localStorage.setItem('vc_active_vehicle_id', veh.recordId);
        localStorage.setItem('vc_active_collection_id', col.collectionId);

        if (col.status === 'submitted') {
          setInputs({
            imfs: col.imfsActual !== undefined ? String(col.imfsActual) : '',
            beer: col.beerActual !== undefined ? String(col.beerActual) : '',
            ifl: col.iflActual !== undefined ? String(col.iflActual) : '',
            wine: col.wineActual !== undefined ? String(col.wineActual) : '',
            scrap: col.scrapActual !== undefined ? String(col.scrapActual) : '',
          });
        }
      } catch (err) {
        toast.error(err.response?.data?.message || 'Unable to load shop details.');
        navigate(`/collection-details/${encodeURIComponent(recordId)}`, { replace: true });
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadDetails();
    return () => {
      cancelled = true;
    };
  }, [recordId, collectionId, navigate, toast]);

  const summary = useMemo(() => computeMaterialSummary(inputs), [inputs]);

  const handleMaterialChange = (key, rawValue) => {
    if (rawValue === '') {
      setInputs((prev) => ({ ...prev, [key]: '' }));
      return;
    }
    const num = Number(rawValue);
    if (Number.isNaN(num) || num < 0) {
      return;
    }
    setInputs((prev) => ({ ...prev, [key]: rawValue }));
  };

  const handleSubmitCollection = async (e) => {
    e.preventDefault();
    if (submitting) return;

    if (summary.totalActual <= 0) {
      toast.error('Please enter a quantity greater than 0 for at least one material category.');
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        imfsActual: inputs.imfs === '' ? 0 : Number(inputs.imfs),
        beerActual: inputs.beer === '' ? 0 : Number(inputs.beer),
        iflActual: inputs.ifl === '' ? 0 : Number(inputs.ifl),
        wineActual: inputs.wine === '' ? 0 : Number(inputs.wine),
        scrapActual: inputs.scrap === '' ? 0 : Number(inputs.scrap),
      };

      const { data } = await collectionAPI.submitMaterials(collectionId, payload);
      setCollection(data.data.collection);
      setSubmittedResult({
        collection: data.data.collection,
        vehicle: data.data.vehicle,
      });

      toast.success('Material calculation submitted successfully!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit material collection.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="card-surface flex items-center gap-3 px-6 py-4">
          <Loader2 className="h-5 w-5 animate-spin text-brand-600" />
          <span className="text-sm font-semibold text-brand-900">Loading details...</span>
        </div>
      </div>
    );
  }

  const isAlreadySubmitted = collection?.status === 'submitted';

  return (
    <div className="space-y-6">
      {/* 2-Column Responsive Layout: Left Calculation Form + Right Trip Details */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column (7 cols): Material Calculation Table */}
        <div className="lg:col-span-7 space-y-4">
          {/* Shop Context Bar */}
          {collection && (
            <div className="card-surface p-3.5 border border-brand-200 bg-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Store className="h-4 w-4 text-brand-600" />
                <span className="font-extrabold text-sm text-brand-950">
                  Shop #{collection.shopNumber}
                </span>
                <span className="text-xs text-slate-500">
                  ({collection.areaDetails})
                </span>
              </div>

              <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                isAlreadySubmitted
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-amber-100 text-amber-800'
              }`}>
                {isAlreadySubmitted ? 'Submitted' : 'Pending'}
              </span>
            </div>
          )}

          <div className="card-surface overflow-hidden border border-brand-200">
            {/* Title: ONLY Material Calculation (No unwanted description) */}
            <div className="border-b border-brand-100 bg-white px-6 py-4">
              <h1 className="text-xl font-black text-brand-950">
                Material Calculation
              </h1>
            </div>

            <form onSubmit={handleSubmitCollection} noValidate>
              {/* Exactly 3 Columns Table: Material Category, User Value, Calculated Value (KG) */}
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                      <th className="px-5 py-3.5 w-5/12">Material Category</th>
                      <th className="px-4 py-3.5 w-4/12 text-center">User Value</th>
                      <th className="px-5 py-3.5 w-3/12 text-right">Calculated Value (KG)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {summary.rows.map((row) => (
                      <tr key={row.key} className="hover:bg-slate-50/60 transition-colors">
                        {/* Column 1: Blue box ONLY (no expansion text near it) */}
                        <td className="px-5 py-3.5">
                          <span className="inline-flex h-9 min-w-[84px] px-4 items-center justify-center rounded-xl bg-brand-600 text-white font-black text-xs tracking-wide shadow-sm">
                            {row.label}
                          </span>
                        </td>

                        {/* Column 2: User Value with small calculating factor value near it */}
                        <td className="px-4 py-3.5">
                          <div className="flex flex-col items-center">
                            <input
                              type="number"
                              min="0"
                              step="any"
                              value={inputs[row.key]}
                              onChange={(e) => handleMaterialChange(row.key, e.target.value)}
                              placeholder="0"
                              className="form-input text-right font-bold text-sm tabular-nums w-full max-w-[140px]"
                            />
                            {/* Very small calculating factor value near the 2nd column */}
                            <span className="text-[10px] text-slate-400 font-semibold mt-1">
                              Factor: &times; {row.factor}
                            </span>
                          </div>
                        </td>

                        {/* Column 3: Calculated Value (KG) */}
                        <td className="px-5 py-3.5 text-right">
                          <span className="text-base font-extrabold text-brand-900 tabular-nums">
                            {formatQuantity(row.calculated)}
                          </span>
                          <span className="text-xs font-bold text-slate-400 ml-1">KG</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Bottom Totals: Separately for Actual and KG weight (ONLY Total, no unwanted descriptions) */}
              <div className="border-t border-slate-200 bg-slate-50/70 p-5 sm:p-6 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Total Actual */}
                  <div className="rounded-xl border border-slate-200 bg-white p-4 flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                      Total Actual:
                    </span>
                    <span className="text-2xl font-black text-slate-900 tabular-nums">
                      {formatQuantity(summary.totalActual)}
                    </span>
                  </div>

                  {/* Total Calculated (KG) */}
                  <div className="rounded-xl border-2 border-brand-600 bg-brand-900 text-white p-4 flex items-center justify-between shadow-sm">
                    <span className="text-xs font-bold uppercase tracking-wider text-blue-100">
                      Total Calculated (KG):
                    </span>
                    <span className="text-2xl font-black text-white tabular-nums">
                      {formatQuantity(summary.totalCalculatedKg)}{' '}
                      <span className="text-sm font-bold text-blue-200">KG</span>
                    </span>
                  </div>
                </div>

                {/* Bottom Actions: Save & Submit / Modify & Resubmit */}
                <div className="pt-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => navigate(`/collection-details/${encodeURIComponent(recordId)}`)}
                    className="btn-secondary text-xs"
                    disabled={submitting}
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Back to Shop Collection
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="submit"
                      disabled={submitting || summary.totalActual <= 0}
                      className="btn-primary py-2.5 px-6 text-sm font-bold shadow-md"
                    >
                      {submitting ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin mr-1" />
                          Saving...
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="h-4 w-4 mr-1" />
                          {isAlreadySubmitted ? 'Modify & Resubmit' : 'Save & Submit'}
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => navigate(`/trip-expenses/${encodeURIComponent(recordId)}`)}
                      className="btn-secondary py-2.5 px-4 text-xs font-bold text-brand-800 border-brand-300 hover:bg-brand-50"
                    >
                      Trip Expenses (Step 4)
                      <ArrowRight className="h-4 w-4 ml-1" />
                    </button>
                  </div>
                </div>
              </div>
            </form>
          </div>
        </div>

        {/* Right Column (5 cols): Trip Details (RHS) with Shop No & Supervisor Name ONLY for this page */}
        <div className="lg:col-span-5 space-y-4">
          <TripDetailsRHS
            vehicle={vehicle}
            shopDetails={
              collection
                ? {
                    shopNumber: collection.shopNumber,
                    supervisorName: collection.supervisorName,
                  }
                : null
            }
          />

          {/* Plan of the day quick button */}
          <div className="card-surface p-4 border border-brand-200 bg-white flex items-center justify-between">
            <span className="text-xs font-bold text-slate-700">
              Check all daily stops:
            </span>
            <Link
              to={`/plan-of-the-day/${encodeURIComponent(vehicle.recordId)}`}
              className="text-xs font-bold text-brand-700 hover:underline"
            >
              Plan of the Day →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
