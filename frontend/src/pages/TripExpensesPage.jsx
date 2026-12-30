import React, { useEffect, useState, useMemo } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import {
  Coins,
  CheckCircle2,
  Loader2,
  Calculator,
  ArrowLeft,
  LayoutDashboard,
  LogOut,
} from 'lucide-react';
import TripDetailsRHS from '../components/TripDetailsRHS';
import { vehicleAPI } from '../services/api';
import { useToast } from '../context/ToastContext';
import {
  computeTripExpenses,
  formatQuantity,
  formatCurrency,
} from '../utils/calculations';
import { ROUTE_PATHS, buildStepFourUrl } from '../utils/routes';

export default function TripExpensesPage() {
  const { recordId: paramRecordId } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();

  const recordId = paramRecordId || localStorage.getItem('vc_active_vehicle_id') || '';

  const [vehicle, setVehicle] = useState(null);
  const [allVehicles, setAllVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [releasingLock, setReleasingLock] = useState(false);

  const [form, setForm] = useState({
    rentForVehicle: '',
    driverSalary: '',
    loader1Salary: '',
    loader2Salary: '',
    startingKm: '',
    endingKm: '',
    perKmRate: '',
  });

  const [errors, setErrors] = useState({});

  useEffect(() => {
    let cancelled = false;

    async function loadVehicleData() {
      try {
        setLoading(true);

        if (!recordId) {
          const { data: vListRes } = await vehicleAPI.list();
          if (cancelled) return;
          setAllVehicles(vListRes.data || []);
          setLoading(false);
          return;
        }

        const { data } = await vehicleAPI.getByRecordId(recordId);
        if (cancelled) return;
        const v = data.data;
        setVehicle(v);
        localStorage.setItem('vc_active_vehicle_id', v.recordId);

        const exp = v.tripExpense || {};
        setForm({
          rentForVehicle: exp.rentForVehicle !== undefined && exp.rentForVehicle > 0 ? String(exp.rentForVehicle) : '',
          driverSalary: exp.driverSalary !== undefined && exp.driverSalary > 0 ? String(exp.driverSalary) : '',
          loader1Salary: exp.loader1Salary !== undefined && exp.loader1Salary > 0 ? String(exp.loader1Salary) : '',
          loader2Salary: exp.loader2Salary !== undefined && exp.loader2Salary > 0 ? String(exp.loader2Salary) : '',
          startingKm: exp.startingKm !== undefined && exp.startingKm !== 0 ? String(exp.startingKm) : String(v.startingKilometer ?? 0),
          endingKm: exp.endingKm !== undefined && exp.endingKm > 0 ? String(exp.endingKm) : '',
          perKmRate: exp.perKmRate !== undefined && exp.perKmRate > 0 ? String(exp.perKmRate) : '',
        });
      } catch (err) {
        toast.error(err.response?.data?.message || 'Unable to load trip expenses.');
        navigate(ROUTE_PATHS.STEP_ONE, { replace: true });
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadVehicleData();
    return () => {
      cancelled = true;
    };
  }, [recordId, navigate, toast]);

  const computed = useMemo(() => computeTripExpenses(form), [form]);

  // Total Crew Salary alone (Driver + Loader 1 + Loader 2)
  const totalCrewSalary = useMemo(() => {
    return computed.driverSalary + computed.loader1Salary + computed.loader2Salary;
  }, [computed]);

  const handleChange = (field, value) => {
    if (value === '') {
      setForm((prev) => ({ ...prev, [field]: '' }));
      if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }));
      return;
    }
    const num = Number(value);
    if (Number.isNaN(num) || num < 0) return;

    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }));
  };

  const validate = () => {
    const nextErrors = {};
    const start = Number(form.startingKm || 0);
    const end = Number(form.endingKm || 0);

    if (form.endingKm !== '' && end < start) {
      nextErrors.endingKm = `Ending KM (${end}) cannot be less than Starting KM (${start}).`;
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;

    if (!validate()) {
      toast.error('Please fix the validation errors.');
      return;
    }

    try {
      setSaving(true);
      const payload = {
        rentForVehicle: form.rentForVehicle === '' ? 0 : Number(form.rentForVehicle),
        driverSalary: form.driverSalary === '' ? 0 : Number(form.driverSalary),
        loader1Salary: form.loader1Salary === '' ? 0 : Number(form.loader1Salary),
        loader2Salary: form.loader2Salary === '' ? 0 : Number(form.loader2Salary),
        startingKm: form.startingKm === '' ? Number(vehicle.startingKilometer) : Number(form.startingKm),
        endingKm: form.endingKm === '' ? 0 : Number(form.endingKm),
        perKmRate: form.perKmRate === '' ? 0 : Number(form.perKmRate),
      };

      const { data } = await vehicleAPI.saveExpenses(vehicle.recordId, payload);
      setVehicle(data.data);
      toast.success('Trip expenses saved successfully and synced with Excel!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save trip expenses.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAndExit = async () => {
    if (!vehicle?.recordId) return;
    try {
      setReleasingLock(true);
      const { data } = await vehicleAPI.releaseLock(vehicle.recordId);
      localStorage.removeItem('vc_active_vehicle_id');
      localStorage.removeItem('vc_active_collection_id');
      window.dispatchEvent(new Event('vc:trip-changed'));
      toast.success(data.message || 'Trip completed and lock released.');
      navigate(ROUTE_PATHS.STEP_ONE);
    } catch (err) {
      toast.error('Failed to release trip lock.');
    } finally {
      setReleasingLock(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="card-surface flex items-center gap-3 px-6 py-4">
          <Loader2 className="h-5 w-5 animate-spin text-brand-600" />
          <span className="text-sm font-semibold text-brand-900">Loading trip details...</span>
        </div>
      </div>
    );
  }

  if (!vehicle) {
    return (
      <div className="card-surface p-8 text-center max-w-lg mx-auto border border-brand-200">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
          <Coins className="h-6 w-6" />
        </div>
        <h2 className="text-lg font-bold text-brand-950">Select Trip for Expenses</h2>
        <p className="mt-1 text-xs text-slate-500">
          Select an active trip to record vehicle rent, crew salary, and KM expenses.
        </p>

        {allVehicles.length > 0 ? (
          <div className="mt-5 space-y-2 text-left">
            {allVehicles.slice(0, 5).map((v) => (
              <button
                key={v.recordId}
                type="button"
                onClick={() => navigate(buildStepFourUrl(v.recordId))}
                className="w-full flex items-center justify-between p-3 rounded-xl border border-brand-200 hover:border-brand-500 hover:bg-brand-50 transition-colors"
              >
                <div>
                  <span className="font-extrabold text-brand-900 text-sm font-mono">{v.registrationNumber}</span>
                  <span className="ml-2 text-xs text-slate-500">({v.type})</span>
                  <p className="text-xs text-slate-500 mt-0.5">Driver: {v.driver}</p>
                </div>
                <Coins className="h-4 w-4 text-brand-600" />
              </button>
            ))}
          </div>
        ) : (
          <button
            type="button"
            onClick={() => navigate(ROUTE_PATHS.STEP_ONE)}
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
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column (7 cols): Trip Expenses Form */}
        <div className="lg:col-span-7">
          <div className="card-surface overflow-hidden border border-brand-200">
            {/* Title: ONLY Trip Expenses (No unwanted description) */}
            <div className="border-b border-brand-100 bg-white px-6 py-4">
              <h1 className="text-xl font-black text-brand-950">
                Trip Expenses
              </h1>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-6" noValidate>
              {/* 1. Vehicle Rent */}
              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Vehicle Rent
                </h2>
                <div>
                  <label htmlFor="exp-rent" className="form-label">
                    Rent for Vehicle (₹)
                  </label>
                  <input
                    id="exp-rent"
                    type="number"
                    min="0"
                    step="any"
                    value={form.rentForVehicle}
                    onChange={(e) => handleChange('rentForVehicle', e.target.value)}
                    placeholder="e.g. 2500"
                    className="form-input text-right font-bold tabular-nums"
                  />
                </div>
              </div>

              {/* 2. Crew Salary */}
              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Crew Salary
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label htmlFor="exp-driver" className="form-label">
                      Driver Salary (₹)
                    </label>
                    <input
                      id="exp-driver"
                      type="number"
                      min="0"
                      step="any"
                      value={form.driverSalary}
                      onChange={(e) => handleChange('driverSalary', e.target.value)}
                      placeholder="0"
                      className="form-input text-right font-bold tabular-nums"
                    />
                  </div>

                  <div>
                    <label htmlFor="exp-l1" className="form-label">
                      Loader 1 Salary (₹)
                    </label>
                    <input
                      id="exp-l1"
                      type="number"
                      min="0"
                      step="any"
                      value={form.loader1Salary}
                      onChange={(e) => handleChange('loader1Salary', e.target.value)}
                      placeholder="0"
                      className="form-input text-right font-bold tabular-nums"
                    />
                  </div>

                  <div>
                    <label htmlFor="exp-l2" className="form-label">
                      Loader 2 Salary (₹)
                    </label>
                    <input
                      id="exp-l2"
                      type="number"
                      min="0"
                      step="any"
                      value={form.loader2Salary}
                      onChange={(e) => handleChange('loader2Salary', e.target.value)}
                      placeholder="0"
                      className="form-input text-right font-bold tabular-nums"
                    />
                  </div>
                </div>

                {/* Highlighted box for Crew Salary Total */}
                <div className="rounded-xl border-2 border-brand-200 bg-brand-50/60 p-3 flex items-center justify-between">
                  <span className="text-xs font-bold uppercase text-brand-900">
                    Total Crew Salary:
                  </span>
                  <span className="text-base font-black text-brand-950 font-mono">
                    {formatCurrency(totalCrewSalary)}
                  </span>
                </div>
              </div>

              {/* 3. Trip Expense (KM & Rates) */}
              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Trip Expense
                </h2>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="exp-start-km" className="form-label">
                      Starting KM
                    </label>
                    <input
                      id="exp-start-km"
                      type="number"
                      min="0"
                      step="any"
                      value={form.startingKm}
                      onChange={(e) => handleChange('startingKm', e.target.value)}
                      className="form-input text-right font-bold tabular-nums"
                    />
                  </div>

                  <div>
                    <label htmlFor="exp-end-km" className="form-label">
                      Ending KM
                    </label>
                    <input
                      id="exp-end-km"
                      type="number"
                      min="0"
                      step="any"
                      value={form.endingKm}
                      onChange={(e) => handleChange('endingKm', e.target.value)}
                      placeholder="0"
                      className={`form-input text-right font-bold tabular-nums ${
                        errors.endingKm ? 'form-input-error' : ''
                      }`}
                    />
                    {errors.endingKm && (
                      <p className="mt-1 text-xs text-red-600 font-semibold">{errors.endingKm}</p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="form-label">Total KM Traveled</label>
                    <div className="flex h-[42px] items-center justify-end rounded-xl border border-slate-200 bg-slate-50 px-3">
                      <span className="text-sm font-extrabold text-slate-900 font-mono">
                        {formatQuantity(computed.totalKm)} KM
                      </span>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="exp-rate" className="form-label">
                      Per KM Rate (₹/KM)
                    </label>
                    <input
                      id="exp-rate"
                      type="number"
                      min="0"
                      step="any"
                      value={form.perKmRate}
                      onChange={(e) => handleChange('perKmRate', e.target.value)}
                      placeholder="0"
                      className="form-input text-right font-bold tabular-nums"
                    />
                  </div>
                </div>

                {/* Highlighted box for Trip / KM Expense Total */}
                <div className="rounded-xl border-2 border-brand-200 bg-brand-50/60 p-3 flex items-center justify-between">
                  <span className="text-xs font-bold uppercase text-brand-900">
                    Total Trip Expense (KM):
                  </span>
                  <span className="text-base font-black text-brand-950 font-mono">
                    {formatCurrency(computed.totalKmExpense)}
                  </span>
                </div>
              </div>

              {/* Highlighted Box for Total for the Trip (Grand Total) */}
              <div className="rounded-2xl border-2 border-brand-600 bg-brand-900 text-white p-5 flex items-center justify-between shadow-md">
                <div>
                  <span className="text-xs font-black uppercase tracking-wider text-blue-100 block">
                    Total for the Trip
                  </span>
                  <span className="text-[11px] text-blue-200">
                    Rent + Crew Salary + Trip Expense
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-2xl sm:text-3xl font-black font-mono text-white">
                    {formatCurrency(computed.totalExpense)}
                  </span>
                </div>
              </div>

              {/* Bottom Actions */}
              <div className="pt-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={handleSaveAndExit}
                  disabled={releasingLock}
                  className="btn-secondary text-xs py-2.5 px-4"
                >
                  {releasingLock ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-1" />
                  ) : (
                    <LogOut className="h-4 w-4 mr-1 text-slate-600" />
                  )}
                  Save &amp; Exit Combo
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => navigate(ROUTE_PATHS.OVERVIEW)}
                    className="btn-secondary text-xs py-2.5 px-4"
                  >
                    Dashboard
                  </button>

                  <button
                    type="submit"
                    disabled={saving}
                    className="btn-primary py-2.5 px-6 text-sm font-bold shadow-md"
                  >
                    {saving ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin mr-1" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="h-4 w-4 mr-1" />
                        Save Trip Expenses
                      </>
                    )}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>

        {/* Right Column (5 cols): Trip Details (RHS) with Loader Name & highlighted totals */}
        <div className="lg:col-span-5 space-y-4">
          <TripDetailsRHS
            vehicle={vehicle}
            showLoaders={true}
            crewSalaryTotal={totalCrewSalary}
            tripExpenseTotal={computed.totalKmExpense}
            grandTotal={computed.totalExpense}
          />
        </div>
      </div>
    </div>
  );
}
