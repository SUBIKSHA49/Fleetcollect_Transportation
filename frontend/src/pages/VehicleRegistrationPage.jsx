import React, { useEffect, useState, useRef } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import {
  ArrowRight,
  Loader2,
  Lock,
  AlertCircle,
  Database,
} from 'lucide-react';
import { vehicleAPI, masterAPI } from '../services/api';
import { useToast } from '../context/ToastContext';
import { toInputDateValue, generateIdempotencyKey } from '../utils/calculations';
import { ROUTE_PATHS, buildStepTwoUrl } from '../utils/routes';

const initialFormState = () => ({
  date: toInputDateValue(new Date()),
  type: '',
  registrationNumber: '',
  ownerName: '',
  area: '',
  driver: '',
  driverMobile: '',
  loaderTLName: '',
  loaderName: '',
  loaderMobile: '',
  loader2Name: '',
  loader2Mobile: '',
  startingKilometer: '',
});

export default function VehicleRegistrationPage() {
  const { recordId: paramRecordId } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [form, setForm] = useState(initialFormState);
  const [errors, setErrors] = useState({});
  const [loadingRecord, setLoadingRecord] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeRecordId, setActiveRecordId] = useState(paramRecordId || '');
  const [isLocked, setIsLocked] = useState(false);

  const [masters, setMasters] = useState({
    areas: [],
    shops: [],
    loaders: [],
    drivers: [],
    vehicles: [],
  });

  const idempotencyKeyRef = useRef(generateIdempotencyKey('veh'));

  useEffect(() => {
    let cancelled = false;

    async function initialize() {
      try {
        setLoadingRecord(true);

        const [mastersRes] = await Promise.all([masterAPI.getAll()]);
        if (cancelled) return;
        setMasters(
          mastersRes.data?.data || {
            areas: [],
            shops: [],
            loaders: [],
            drivers: [],
            vehicles: [],
          }
        );

        if (paramRecordId) {
          const { data } = await vehicleAPI.getByRecordId(paramRecordId);
          if (cancelled) return;
          const v = data.data;
          populateForm(v);
          setActiveRecordId(v.recordId);
          setIsLocked(Boolean(v.isLocked));
          localStorage.setItem('vc_active_vehicle_id', v.recordId);
          window.dispatchEvent(new Event('vc:trip-changed'));
        } else {
          const todayIso = toInputDateValue(new Date());
          const { data } = await vehicleAPI.getActiveTrip(todayIso);
          if (cancelled) return;

          if (data.hasActiveTrip && data.data) {
            const activeV = data.data;
            populateForm(activeV);
            setActiveRecordId(activeV.recordId);
            setIsLocked(true);
            localStorage.setItem('vc_active_vehicle_id', activeV.recordId);
            window.dispatchEvent(new Event('vc:trip-changed'));
          } else {
            setForm(initialFormState());
            setActiveRecordId('');
            setIsLocked(false);
          }
        }
      } catch (err) {
        toast.error(err.response?.data?.message || 'Could not load trip registration.');
      } finally {
        if (!cancelled) setLoadingRecord(false);
      }
    }

    initialize();
    return () => {
      cancelled = true;
    };
  }, [paramRecordId, toast]);

  const populateForm = (v) => {
    setForm({
      date: toInputDateValue(v.date),
      type: v.type || '',
      registrationNumber: v.registrationNumber || '',
      ownerName: v.ownerName || '',
      area: v.area || '',
      driver: v.driver || '',
      driverMobile: v.driverMobile || '',
      loaderTLName: v.loaderTLName || '',
      loaderName: v.loaderName || '',
      loaderMobile: v.loaderMobile || '',
      loader2Name: v.loader2Name || '',
      loader2Mobile: v.loader2Mobile || '',
      startingKilometer: v.startingKilometer ?? '',
    });
  };

  // Master dropdown handlers (no free-typing allowed)
  const handleSelectVehicle = (vehicleId) => {
    if (isLocked) return;
    const found = masters.vehicles.find((v) => v._id === vehicleId);
    if (!found) {
      setForm((p) => ({ ...p, registrationNumber: '', type: '', ownerName: '' }));
      return;
    }
    setForm((p) => ({
      ...p,
      registrationNumber: found.vehicleNumber,
      type: found.vehicleType,
      ownerName: found.ownerName || 'Owner',
    }));
    setErrors((p) => ({ ...p, registrationNumber: '', type: '', ownerName: '' }));
  };

  const handleSelectDriver = (driverId) => {
    if (isLocked) return;
    const found = masters.drivers.find((d) => d._id === driverId);
    if (!found) {
      setForm((p) => ({ ...p, driver: '', driverMobile: '' }));
      return;
    }
    setForm((p) => ({
      ...p,
      driver: found.name,
      driverMobile: found.mobile,
    }));
    setErrors((p) => ({ ...p, driver: '', driverMobile: '' }));
  };

  const handleSelectLoaderTL = (loaderId) => {
    if (isLocked) return;
    const found = masters.loaders.find((l) => l._id === loaderId);
    setForm((p) => ({ ...p, loaderTLName: found ? found.name : '' }));
    setErrors((p) => ({ ...p, loaderTLName: '' }));
  };

  const handleSelectPrimaryLoader = (loaderId) => {
    if (isLocked) return;
    const found = masters.loaders.find((l) => l._id === loaderId);
    if (!found) {
      setForm((p) => ({ ...p, loaderName: '', loaderMobile: '' }));
      return;
    }
    setForm((p) => ({
      ...p,
      loaderName: found.name,
      loaderMobile: found.mobile,
    }));
    setErrors((p) => ({ ...p, loaderName: '', loaderMobile: '' }));
  };

  const handleSelectLoader2 = (loaderId) => {
    if (isLocked) return;
    const found = masters.loaders.find((l) => l._id === loaderId);
    if (!found) {
      setForm((p) => ({ ...p, loader2Name: '', loader2Mobile: '' }));
      return;
    }
    setForm((p) => ({
      ...p,
      loader2Name: found.name,
      loader2Mobile: found.mobile,
    }));
    setErrors((p) => ({ ...p, loader2Name: '', loader2Mobile: '' }));
  };

  const validate = () => {
    const nextErrors = {};

    if (!form.date) nextErrors.date = 'Date is required.';
    if (!form.registrationNumber.trim()) {
      nextErrors.registrationNumber = 'Select a vehicle from Masters.';
    }
    if (!form.area.trim()) nextErrors.area = 'Select an operating area from Masters.';
    if (!form.driver.trim()) nextErrors.driver = 'Select a driver from Masters.';
    if (!form.loaderTLName.trim()) nextErrors.loaderTLName = 'Select Loader TL from Masters.';
    if (!form.loaderName.trim()) nextErrors.loaderName = 'Select Primary Loader from Masters.';

    const km = Number(form.startingKilometer);
    if (form.startingKilometer === '' || !Number.isFinite(km) || km < 0) {
      nextErrors.startingKilometer = 'Enter a valid starting kilometer.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;

    if (isLocked && activeRecordId) {
      localStorage.setItem('vc_active_vehicle_id', activeRecordId);
      window.dispatchEvent(new Event('vc:trip-changed'));
      navigate(buildStepTwoUrl(activeRecordId));
      return;
    }

    if (!validate()) {
      toast.error('Please select all required master details and starting KM.');
      return;
    }

    try {
      setSaving(true);
      const payload = {
        ...form,
        startingKilometer: Number(form.startingKilometer),
        idempotencyKey: activeRecordId ? undefined : idempotencyKeyRef.current,
      };

      const { data } = activeRecordId
        ? await vehicleAPI.update(activeRecordId, payload)
        : await vehicleAPI.create(payload);

      const savedVehicle = data.data;
      localStorage.setItem('vc_active_vehicle_id', savedVehicle.recordId);
      window.dispatchEvent(new Event('vc:trip-changed'));
      setActiveRecordId(savedVehicle.recordId);
      setIsLocked(true);

      toast.success(
        `Trip locked for ${savedVehicle.registrationNumber} (${savedVehicle.area}). All pages are now unlocked.`
      );

      navigate(buildStepTwoUrl(savedVehicle.recordId));
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to save trip registration.';
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  if (loadingRecord) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="card-surface flex items-center gap-3 px-6 py-4">
          <Loader2 className="h-5 w-5 animate-spin text-brand-600" />
          <span className="text-sm font-semibold text-brand-900">Loading trip details...</span>
        </div>
      </div>
    );
  }

  const missingMasters =
    masters.vehicles.length === 0 ||
    masters.drivers.length === 0 ||
    masters.loaders.length === 0 ||
    masters.areas.length === 0;

  const selectedVehicleObj = masters.vehicles.find(
    (v) => v.vehicleNumber === form.registrationNumber
  );
  const selectedDriverObj = masters.drivers.find(
    (d) => d.name === form.driver && d.mobile === form.driverMobile
  );
  const selectedTLObj = masters.loaders.find((l) => l.name === form.loaderTLName);
  const selectedLoader1Obj = masters.loaders.find(
    (l) => l.name === form.loaderName && l.mobile === form.loaderMobile
  );
  const selectedLoader2Obj = masters.loaders.find(
    (l) => l.name === form.loader2Name && l.mobile === form.loader2Mobile
  );

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {missingMasters && !isLocked && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <Database className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-bold text-amber-950">
                Master records required before registering a trip
              </p>
              <p className="text-[11px] text-amber-800 mt-0.5">
                Only details stored in Masters can be selected here. Add Vehicles, Drivers, Loaders, and Areas in Masters first.
              </p>
            </div>
          </div>
          <Link to={ROUTE_PATHS.MASTERS} className="btn-primary py-2 px-3 text-xs shrink-0">
            Open Masters →
          </Link>
        </div>
      )}

      <div className="card-surface overflow-hidden border border-brand-200">
        {/* Header: Title on Left, Trip with Trip ID on Top Right Corner */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-brand-100 bg-white px-6 sm:px-8 py-5">
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-brand-950">
              Trip Registration
            </h1>
          </div>

          <div className="flex flex-col items-start sm:items-end justify-center rounded-xl bg-brand-50 border border-brand-200 px-4 py-2 shrink-0">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
              Trip ID
            </span>
            <span className="text-base sm:text-lg font-black text-brand-900 font-mono">
              {activeRecordId || 'TRIP-NEW'}
            </span>
            {form.registrationNumber && (
              <span className="text-xs font-bold text-brand-700 font-mono">
                {form.registrationNumber}
              </span>
            )}
          </div>
        </div>

        {/* Locked Notice */}
        {isLocked && (
          <div className="border-b border-blue-200 bg-blue-50/80 px-6 sm:px-8 py-3 flex items-center gap-2.5">
            <Lock className="h-4 w-4 text-brand-700 shrink-0" />
            <p className="text-xs font-bold text-brand-950">
              Trip &amp; area ({form.area}) are locked for today. Click Save &amp; Continue to proceed.
            </p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-6" noValidate>
          {/* Section 1: Vehicle and Trip Info in BOLD ONLY */}
          <div className="rounded-2xl border border-brand-200 bg-white p-5 sm:p-6 space-y-4 shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-sm font-bold text-brand-950 uppercase tracking-wide">
                Vehicle and Trip Info
              </h2>
              {!isLocked && (
                <Link to={ROUTE_PATHS.MASTERS} className="text-[11px] font-bold text-brand-700 hover:underline">
                  + Add in Masters
                </Link>
              )}
            </div>

            {/* 1. Date */}
            <div>
              <label htmlFor="veh-date" className="form-label">
                Registration Date <span className="text-red-500">*</span>
              </label>
              <input
                id="veh-date"
                type="date"
                disabled={isLocked}
                value={form.date}
                onChange={(e) => {
                  setForm((p) => ({ ...p, date: e.target.value }));
                  if (errors.date) setErrors((p) => ({ ...p, date: '' }));
                }}
                className={`form-input ${errors.date ? 'form-input-error' : ''}`}
                required
              />
              <FieldError message={errors.date} />
            </div>

            {/* 2. Vehicle Selection from Masters ONLY */}
            <div>
              <label htmlFor="veh-master-select" className="form-label">
                Select Vehicle (from Masters) <span className="text-red-500">*</span>
              </label>
              <select
                id="veh-master-select"
                disabled={isLocked}
                value={selectedVehicleObj?._id || ''}
                onChange={(e) => handleSelectVehicle(e.target.value)}
                className={`form-input font-bold ${
                  errors.registrationNumber ? 'form-input-error' : ''
                }`}
                required
              >
                <option value="">
                  {isLocked && form.registrationNumber
                    ? `${form.registrationNumber} (${form.type})`
                    : 'Select registered vehicle'}
                </option>
                {masters.vehicles.map((v) => (
                  <option key={v._id} value={v._id}>
                    {v.vehicleNumber} — {v.vehicleType}
                    {v.ownerName ? ` (Owner: ${v.ownerName})` : ''}
                  </option>
                ))}
              </select>
              <FieldError message={errors.registrationNumber} />
            </div>

            {/* Auto-populated read-only Vehicle Details */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs">
              <div>
                <span className="text-[10px] font-bold uppercase text-slate-400 block">
                  Vehicle Type
                </span>
                <span className="font-bold text-slate-900">{form.type || '—'}</span>
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase text-slate-400 block">
                  Vehicle Number
                </span>
                <span className="font-bold font-mono text-brand-900">
                  {form.registrationNumber || '—'}
                </span>
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase text-slate-400 block">
                  Owner Name
                </span>
                <span className="font-bold text-slate-900">{form.ownerName || '—'}</span>
              </div>
            </div>

            {/* 3. Area Selection from Masters ONLY */}
            <div>
              <label htmlFor="veh-area-select" className="form-label">
                Operating Area (from Masters) <span className="text-red-500">*</span>
              </label>
              <select
                id="veh-area-select"
                disabled={isLocked}
                value={form.area}
                onChange={(e) => {
                  setForm((p) => ({ ...p, area: e.target.value }));
                  if (errors.area) setErrors((p) => ({ ...p, area: '' }));
                }}
                className={`form-input font-semibold ${errors.area ? 'form-input-error' : ''}`}
                required
              >
                <option value="">Select operating area</option>
                {masters.areas.map((a) => (
                  <option key={a._id} value={a.name}>
                    {a.name}
                  </option>
                ))}
                {isLocked &&
                  form.area &&
                  !masters.areas.some((a) => a.name.toLowerCase() === form.area.toLowerCase()) && (
                    <option value={form.area}>{form.area}</option>
                  )}
              </select>
              <FieldError message={errors.area} />
            </div>

            {/* 4. Starting Kilometer */}
            <div>
              <label htmlFor="veh-km" className="form-label">
                Starting Kilometer <span className="text-red-500">*</span>
              </label>
              <input
                id="veh-km"
                type="number"
                min="0"
                step="any"
                disabled={isLocked}
                value={form.startingKilometer}
                onChange={(e) => {
                  setForm((p) => ({ ...p, startingKilometer: e.target.value }));
                  if (errors.startingKilometer) setErrors((p) => ({ ...p, startingKilometer: '' }));
                }}
                placeholder="e.g. 45200"
                className={`form-input tabular-nums ${
                  errors.startingKilometer ? 'form-input-error' : ''
                }`}
                required
              />
              <FieldError message={errors.startingKilometer} />
            </div>
          </div>

          {/* Section 2: Driver and Loading Crew Details in BOLD ONLY */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-5 sm:p-6 space-y-4 shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
                Driver and Loading Crew Details
              </h2>
              {!isLocked && (
                <Link to={ROUTE_PATHS.MASTERS} className="text-[11px] font-bold text-brand-700 hover:underline">
                  + Add Crew in Masters
                </Link>
              )}
            </div>

            {/* Driver Selection from Masters ONLY */}
            <div>
              <label htmlFor="veh-driver-select" className="form-label">
                Driver Name (from Masters) <span className="text-red-500">*</span>
              </label>
              <select
                id="veh-driver-select"
                disabled={isLocked}
                value={selectedDriverObj?._id || ''}
                onChange={(e) => handleSelectDriver(e.target.value)}
                className={`form-input ${errors.driver ? 'form-input-error' : ''}`}
                required
              >
                <option value="">
                  {isLocked && form.driver ? `${form.driver} (${form.driverMobile})` : 'Select driver'}
                </option>
                {masters.drivers.map((d) => (
                  <option key={d._id} value={d._id}>
                    {d.name} — {d.mobile}
                  </option>
                ))}
              </select>
              <FieldError message={errors.driver} />
            </div>

            <div>
              <label className="form-label">Driver Mobile Number</label>
              <input
                type="text"
                readOnly
                disabled
                value={form.driverMobile || 'Auto-filled from Masters'}
                className="form-input bg-slate-100 text-slate-600 font-mono"
              />
            </div>

            {/* Loader TL Selection from Masters ONLY */}
            <div>
              <label htmlFor="veh-tl-select" className="form-label">
                Loader Team Leader (TL) Name (from Masters) <span className="text-red-500">*</span>
              </label>
              <select
                id="veh-tl-select"
                disabled={isLocked}
                value={selectedTLObj?._id || ''}
                onChange={(e) => handleSelectLoaderTL(e.target.value)}
                className={`form-input ${errors.loaderTLName ? 'form-input-error' : ''}`}
                required
              >
                <option value="">
                  {isLocked && form.loaderTLName ? form.loaderTLName : 'Select Loader TL'}
                </option>
                {masters.loaders.map((l) => (
                  <option key={l._id} value={l._id}>
                    {l.name} — {l.mobile}
                  </option>
                ))}
              </select>
              <FieldError message={errors.loaderTLName} />
            </div>

            {/* Primary Loader Selection from Masters ONLY */}
            <div>
              <label htmlFor="veh-l1-select" className="form-label">
                Primary Loader Name (from Masters) <span className="text-red-500">*</span>
              </label>
              <select
                id="veh-l1-select"
                disabled={isLocked}
                value={selectedLoader1Obj?._id || ''}
                onChange={(e) => handleSelectPrimaryLoader(e.target.value)}
                className={`form-input ${errors.loaderName ? 'form-input-error' : ''}`}
                required
              >
                <option value="">
                  {isLocked && form.loaderName
                    ? `${form.loaderName} (${form.loaderMobile})`
                    : 'Select Primary Loader'}
                </option>
                {masters.loaders.map((l) => (
                  <option key={l._id} value={l._id}>
                    {l.name} — {l.mobile}
                  </option>
                ))}
              </select>
              <FieldError message={errors.loaderName} />
            </div>

            <div>
              <label className="form-label">Primary Loader Mobile Number</label>
              <input
                type="text"
                readOnly
                disabled
                value={form.loaderMobile || 'Auto-filled from Masters'}
                className="form-input bg-slate-100 text-slate-600 font-mono"
              />
            </div>

            {/* Loader 2 Selection from Masters ONLY */}
            <div>
              <label htmlFor="veh-l2-select" className="form-label">
                Loader 2 Name (from Masters){' '}
                <span className="text-xs font-normal text-slate-400">(Optional)</span>
              </label>
              <select
                id="veh-l2-select"
                disabled={isLocked}
                value={selectedLoader2Obj?._id || ''}
                onChange={(e) => handleSelectLoader2(e.target.value)}
                className="form-input"
              >
                <option value="">
                  {isLocked && form.loader2Name
                    ? `${form.loader2Name} (${form.loader2Mobile})`
                    : 'None / Select Loader 2'}
                </option>
                {masters.loaders.map((l) => (
                  <option key={l._id} value={l._id}>
                    {l.name} — {l.mobile}
                  </option>
                ))}
              </select>
            </div>

            {form.loader2Name && (
              <div>
                <label className="form-label">Loader 2 Mobile Number</label>
                <input
                  type="text"
                  readOnly
                  disabled
                  value={form.loader2Mobile}
                  className="form-input bg-slate-100 text-slate-600 font-mono"
                />
              </div>
            )}
          </div>

          {/* Action: Save & Continue ONLY */}
          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="btn-primary w-full sm:w-auto px-8 py-3.5 text-sm font-bold shadow-md"
            >
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-1" />
                  Saving &amp; Locking...
                </>
              ) : (
                <>
                  Save &amp; Continue
                  <ArrowRight className="h-4 w-4 ml-1" />
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function FieldError({ message }) {
  if (!message) return null;
  return (
    <p className="mt-1 flex items-center gap-1 text-xs font-medium text-red-600">
      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
      <span>{message}</span>
    </p>
  );
}
