import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import {
  Store,
  ArrowRight,
  Loader2,
  AlertCircle,
  Crosshair,
  MapPin,
  PlusCircle,
  LogOut,
  Route,
  Lock,
  RefreshCw,
} from 'lucide-react';
import TripDetailsRHS from '../components/TripDetailsRHS';
import { vehicleAPI, collectionAPI, masterAPI } from '../services/api';
import { useToast } from '../context/ToastContext';
import {
  generateIdempotencyKey,
  calculateDistanceFromCoimbatore,
} from '../utils/calculations';

const MOBILE_REGEX = /^[6-9][0-9]{9}$/;

const emptyShopForm = (areaDefault = '') => ({
  shopNumber: '',
  areaDetails: areaDefault || '',
  supervisorName: '',
  supervisorMobile: '',
  latitude: '',
  longitude: '',
});

export default function CollectionDetailsPage() {
  const { recordId: paramRecordId, collectionId: paramCollectionId } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();

  const recordId = paramRecordId || localStorage.getItem('vc_active_vehicle_id') || '';
  const [editingCollectionId, setEditingCollectionId] = useState(paramCollectionId || '');

  const [vehicle, setVehicle] = useState(null);
  const [allVehicles, setAllVehicles] = useState([]);
  const [shopCount, setShopCount] = useState(0);
  const [latestCollectionId, setLatestCollectionId] = useState('');
  const [areaShops, setAreaShops] = useState([]);
  const [masterAreas, setMasterAreas] = useState([]);

  const [changingArea, setChangingArea] = useState(false);
  const [selectedNewArea, setSelectedNewArea] = useState('');
  const [updatingArea, setUpdatingArea] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [releasingLock, setReleasingLock] = useState(false);
  const [capturingGps, setCapturingGps] = useState(false);
  const [gpsStatus, setGpsStatus] = useState('');
  const [errors, setErrors] = useState({});
  const idempotencyKeyRef = useRef(generateIdempotencyKey('col'));

  const [form, setForm] = useState(emptyShopForm());

  const loadShopsForArea = useCallback(async (areaName) => {
    try {
      const { data } = await masterAPI.getShopsByArea(areaName);
      setAreaShops(data.data || []);
    } catch {
      setAreaShops([]);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function fetchData() {
      try {
        setLoading(true);

        if (!recordId) {
          const { data: vListRes } = await vehicleAPI.list();
          if (cancelled) return;
          setAllVehicles(vListRes.data || []);
          setLoading(false);
          return;
        }

        const [vRes, mastersRes] = await Promise.all([
          vehicleAPI.getByRecordId(recordId),
          masterAPI.getAll(),
        ]);
        if (cancelled) return;

        const v = vRes.data.data;
        setVehicle(v);
        setSelectedNewArea(v.area || '');
        setMasterAreas(mastersRes.data?.data?.areas || []);
        localStorage.setItem('vc_active_vehicle_id', v.recordId);

        // Fetch mapped shops in Masters for this locked area
        const shopsForZone = await masterAPI.getShopsByArea(v.area);
        if (cancelled) return;
        setAreaShops(shopsForZone.data?.data || []);

        // Fetch existing trip stops count
        const { data: shopsRes } = await collectionAPI.listByVehicle(v.recordId);
        if (cancelled) return;
        const shopsList = shopsRes.data || [];
        setShopCount(shopsList.length);
        if (shopsList.length > 0) {
          setLatestCollectionId(shopsList[shopsList.length - 1].collectionId);
        }

        if (paramCollectionId) {
          const { data: cRes } = await collectionAPI.getById(paramCollectionId);
          if (cancelled) return;
          const col = cRes.data.collection;
          setEditingCollectionId(col.collectionId);
          setForm({
            shopNumber: col.shopNumber || '',
            areaDetails: col.areaDetails || '',
            supervisorName: col.supervisorName || '',
            supervisorMobile: col.supervisorMobile || '',
            latitude: col.latitude !== null && col.latitude !== undefined ? String(col.latitude) : '',
            longitude: col.longitude !== null && col.longitude !== undefined ? String(col.longitude) : '',
          });
        } else {
          setEditingCollectionId('');
          setForm(emptyShopForm(v.area));
        }
      } catch (err) {
        toast.error(err.response?.data?.message || 'Unable to load vehicle details.');
        navigate('/vehicle-registration', { replace: true });
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchData();
    return () => {
      cancelled = true;
    };
  }, [recordId, paramCollectionId, navigate, toast]);

  const liveDistance = React.useMemo(() => {
    return calculateDistanceFromCoimbatore(form.latitude, form.longitude);
  }, [form.latitude, form.longitude]);

  const handleSelectShopFromMaster = (shopNumberValue) => {
    const masterShop = areaShops.find((s) => s.shopNumber === shopNumberValue);
    setForm((prev) => ({
      ...prev,
      shopNumber: shopNumberValue,
      areaDetails: masterShop?.areaDetails ? masterShop.areaDetails : prev.areaDetails || vehicle.area,
      supervisorName: masterShop?.supervisorName ? masterShop.supervisorName : prev.supervisorName,
      supervisorMobile: masterShop?.supervisorMobile ? masterShop.supervisorMobile : prev.supervisorMobile,
    }));
    setErrors((prev) => ({ ...prev, shopNumber: '' }));
  };

  const handleChange = (field, value) => {
    let processed = value;
    if (field === 'supervisorMobile') {
      processed = value.replace(/[^0-9]/g, '').slice(0, 10);
    }

    setForm((prev) => ({ ...prev, [field]: processed }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const handleConfirmChangeArea = async () => {
    if (!selectedNewArea.trim() || selectedNewArea === vehicle.area) {
      setChangingArea(false);
      return;
    }

    try {
      setUpdatingArea(true);
      const { data } = await vehicleAPI.changeArea(vehicle.recordId, selectedNewArea);
      const updatedVehicle = data.data;
      setVehicle(updatedVehicle);
      setChangingArea(false);
      setForm(emptyShopForm(updatedVehicle.area));
      await loadShopsForArea(updatedVehicle.area);
      toast.success(`Area changed & locked to "${updatedVehicle.area}". Showing shops under this area.`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to change trip area.');
    } finally {
      setUpdatingArea(false);
    }
  };

  const handleCaptureGPS = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported by your browser.');
      return;
    }

    setCapturingGps(true);
    setGpsStatus('Locating...');

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = Number(position.coords.latitude.toFixed(6));
        const lng = Number(position.coords.longitude.toFixed(6));

        setForm((prev) => ({
          ...prev,
          latitude: String(lat),
          longitude: String(lng),
        }));
        setErrors((prev) => ({ ...prev, latitude: '', longitude: '' }));
        setGpsStatus(`GPS: ${lat}, ${lng}`);
        toast.success(`Coordinates captured: ${lat}, ${lng}`);
        setCapturingGps(false);
      },
      () => {
        setGpsStatus('');
        toast.warning('Location was not acquired. Latitude & Longitude are optional.');
        setCapturingGps(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  };

  const validate = () => {
    const nextErrors = {};

    if (!form.shopNumber.trim()) nextErrors.shopNumber = 'Please select a shop from the area dropdown.';
    if (!form.areaDetails.trim()) nextErrors.areaDetails = 'Area details are required.';
    if (!form.supervisorName.trim()) nextErrors.supervisorName = 'Supervisor name is required.';
    if (!MOBILE_REGEX.test(form.supervisorMobile)) {
      nextErrors.supervisorMobile = 'Enter a valid 10-digit Indian mobile number (starting with 6-9).';
    }

    if (form.latitude !== '') {
      const lat = Number(form.latitude);
      if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
        nextErrors.latitude = 'Latitude must be between -90 and 90.';
      }
    }

    if (form.longitude !== '') {
      const lng = Number(form.longitude);
      if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
        nextErrors.longitude = 'Longitude must be between -180 and 180.';
      }
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const saveShopCore = async () => {
    const payload = {
      vehicleRecordId: vehicle.recordId,
      vehicleNumber: vehicle.registrationNumber,
      shopNumber: form.shopNumber.trim(),
      areaDetails: form.areaDetails.trim(),
      supervisorName: form.supervisorName.trim(),
      supervisorMobile: form.supervisorMobile.trim(),
      latitude: form.latitude === '' ? null : Number(form.latitude),
      longitude: form.longitude === '' ? null : Number(form.longitude),
      idempotencyKey: editingCollectionId ? undefined : idempotencyKeyRef.current,
    };

    const { data } = editingCollectionId
      ? await collectionAPI.updateShop(editingCollectionId, payload)
      : await collectionAPI.createShop(payload);

    return data.data;
  };

  const handleSaveAndAddShop = async (e) => {
    if (e) e.preventDefault();
    if (saving) return;

    if (!validate()) {
      toast.error('Please complete required shop fields.');
      return;
    }

    try {
      setSaving(true);
      const saved = await saveShopCore();
      setShopCount((prev) => prev + 1);
      setLatestCollectionId(saved.collectionId);

      idempotencyKeyRef.current = generateIdempotencyKey('col');
      setEditingCollectionId('');
      setForm(emptyShopForm(vehicle.area));
      setGpsStatus('');
      toast.success(`Shop #${saved.shopNumber} saved! You can now add the next shop.`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save shop collection.');
    } finally {
      setSaving(false);
    }
  };

  const handleNext = async (e) => {
    if (e) e.preventDefault();
    if (saving) return;

    if (form.shopNumber.trim() || form.supervisorName.trim()) {
      if (!validate()) {
        toast.error('Please complete required shop fields.');
        return;
      }

      try {
        setSaving(true);
        const saved = await saveShopCore();
        localStorage.setItem('vc_active_collection_id', saved.collectionId);
        toast.success(`Shop #${saved.shopNumber} saved. Proceeding to Material Calculation.`);
        navigate(
          `/material-collection/${encodeURIComponent(vehicle.recordId)}/${encodeURIComponent(
            saved.collectionId
          )}`
        );
      } catch (err) {
        toast.error(err.response?.data?.message || 'Failed to save shop.');
      } finally {
        setSaving(false);
      }
      return;
    }

    if (latestCollectionId) {
      localStorage.setItem('vc_active_collection_id', latestCollectionId);
      navigate(
        `/material-collection/${encodeURIComponent(vehicle.recordId)}/${encodeURIComponent(
          latestCollectionId
        )}`
      );
    } else {
      toast.info('Please select and save a shop stop first.');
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
      toast.success(data.message || 'Trip combo completed and lock released.');
      navigate('/vehicle-registration');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to release trip lock.');
    } finally {
      setReleasingLock(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="card-surface flex items-center gap-3 px-6 py-4">
          <Loader2 className="h-5 w-5 animate-spin text-brand-600" />
          <span className="text-sm font-semibold text-brand-900">Loading shop collection details...</span>
        </div>
      </div>
    );
  }

  if (!vehicle) {
    return (
      <div className="card-surface p-8 text-center max-w-lg mx-auto border border-brand-200">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
          <Store className="h-6 w-6" />
        </div>
        <h2 className="text-lg font-bold text-brand-950">Register Trip First</h2>
        <p className="mt-1 text-xs text-slate-500">
          Register your trip in Step 1 before adding shop collections.
        </p>
        <button
          type="button"
          onClick={() => navigate('/vehicle-registration')}
          className="btn-primary mt-6"
        >
          Go to Trip Registration
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Shop Collection Input Form (7 cols) */}
        <div className="lg:col-span-7">
          <div className="card-surface overflow-hidden border border-brand-200">
            <div className="border-b border-brand-100 bg-white px-6 py-4 flex items-center justify-between">
              <h1 className="text-lg font-black text-brand-950">
                {editingCollectionId ? `Edit Shop Stop (${form.shopNumber || '...'})` : 'Shop Collection'}
              </h1>

              {shopCount > 0 && (
                <Link
                  to={`/plan-of-the-day/${encodeURIComponent(vehicle.recordId)}`}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-700 hover:text-brand-900 bg-brand-50 border border-brand-200 px-3 py-1.5 rounded-lg transition-colors"
                >
                  <Route className="h-3.5 w-3.5" />
                  Plan of the Day ({shopCount})
                </Link>
              )}
            </div>

            <form className="p-6 space-y-4" noValidate onSubmit={(e) => e.preventDefault()}>
              {/* Locked Area Section with "Exit & Change Area" */}
              <div className="rounded-xl border border-brand-200 bg-brand-50/60 p-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1">
                      <Lock className="h-3 w-3 text-brand-600" />
                      Trip Area (Locked for Today)
                    </span>
                    <p className="text-sm font-black text-brand-950 mt-0.5">{vehicle.area}</p>
                  </div>

                  {!changingArea && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedNewArea(vehicle.area);
                        setChangingArea(true);
                      }}
                      className="btn-secondary py-1.5 px-3 text-xs border-brand-300 text-brand-800 hover:bg-white self-start sm:self-center"
                    >
                      <RefreshCw className="h-3.5 w-3.5 mr-1 text-brand-600" />
                      Exit &amp; Change Area
                    </button>
                  )}
                </div>

                {changingArea && (
                  <div className="pt-2 border-t border-brand-200 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                    <select
                      value={selectedNewArea}
                      onChange={(e) => setSelectedNewArea(e.target.value)}
                      className="form-input text-xs py-2 flex-1"
                    >
                      <option value="">Select new area</option>
                      {masterAreas.map((a) => (
                        <option key={a._id} value={a.name}>
                          {a.name}
                        </option>
                      ))}
                    </select>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleConfirmChangeArea}
                        disabled={updatingArea}
                        className="btn-primary py-2 px-3 text-xs"
                      >
                        {updatingArea ? 'Updating...' : 'Apply Area'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setChangingArea(false)}
                        className="btn-secondary py-2 px-3 text-xs"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Shop Number Dropdown (ONLY shows shops mapped under locked area) */}
              <div>
                <label htmlFor="col-shop-select" className="form-label">
                  Shop Number (in {vehicle.area}) <span className="text-red-500">*</span>
                </label>

                {areaShops.length === 0 ? (
                  <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-800 space-y-2">
                    <p className="font-bold flex items-center gap-1.5">
                      <AlertCircle className="h-4 w-4 text-red-600 shrink-0" />
                      No shop is found in this area ({vehicle.area}).
                    </p>
                    <div className="flex flex-wrap items-center gap-3 pt-1">
                      <Link
                        to="/masters"
                        className="font-bold text-brand-700 hover:underline"
                      >
                        + Add Shop under "{vehicle.area}" in Masters
                      </Link>
                      <button
                        type="button"
                        onClick={() => setChangingArea(true)}
                        className="font-bold text-slate-700 hover:underline"
                      >
                        or Exit &amp; Change Area
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <select
                      id="col-shop-select"
                      value={form.shopNumber}
                      onChange={(e) => handleSelectShopFromMaster(e.target.value)}
                      className={`form-input font-bold ${errors.shopNumber ? 'form-input-error' : ''}`}
                      required
                    >
                      <option value="">Select shop under {vehicle.area}</option>
                      {areaShops.map((s) => (
                        <option key={s._id} value={s.shopNumber}>
                          {s.shopNumber}
                          {s.areaDetails ? ` — ${s.areaDetails}` : ''}
                        </option>
                      ))}
                    </select>
                    <FieldError message={errors.shopNumber} />
                  </>
                )}
              </div>

              {/* Area Details */}
              <div>
                <label htmlFor="col-area" className="form-label">
                  Area Details <span className="text-red-500">*</span>
                </label>
                <input
                  id="col-area"
                  type="text"
                  value={form.areaDetails}
                  onChange={(e) => handleChange('areaDetails', e.target.value)}
                  placeholder="Shop street, area, or landmark"
                  className={`form-input ${errors.areaDetails ? 'form-input-error' : ''}`}
                  required
                />
                <FieldError message={errors.areaDetails} />
              </div>

              {/* Supervisor Name */}
              <div>
                <label htmlFor="col-sup-name" className="form-label">
                  Supervisor Name <span className="text-red-500">*</span>
                </label>
                <input
                  id="col-sup-name"
                  type="text"
                  value={form.supervisorName}
                  onChange={(e) => handleChange('supervisorName', e.target.value)}
                  placeholder="Enter shop supervisor name"
                  className={`form-input ${errors.supervisorName ? 'form-input-error' : ''}`}
                  required
                />
                <FieldError message={errors.supervisorName} />
              </div>

              {/* Supervisor Mobile */}
              <div>
                <label htmlFor="col-sup-mob" className="form-label">
                  Supervisor Mobile Number <span className="text-red-500">*</span>
                </label>
                <input
                  id="col-sup-mob"
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  value={form.supervisorMobile}
                  onChange={(e) => handleChange('supervisorMobile', e.target.value)}
                  placeholder="10-digit mobile number"
                  className={`form-input tabular-nums ${
                    errors.supervisorMobile ? 'form-input-error' : ''
                  }`}
                  required
                />
                <FieldError message={errors.supervisorMobile} />
              </div>

              {/* Optional Latitude & Longitude */}
              <div className="rounded-xl border border-brand-100 bg-brand-50/40 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-brand-900 block">
                    GPS Coordinates{' '}
                    <span className="text-[11px] font-normal text-slate-400 lowercase">
                      (optional)
                    </span>
                  </span>

                  <button
                    type="button"
                    onClick={handleCaptureGPS}
                    disabled={capturingGps}
                    className="btn-secondary py-1 px-2.5 text-xs border-brand-200"
                  >
                    {capturingGps ? (
                      <Loader2 className="h-3 w-3 animate-spin mr-1" />
                    ) : (
                      <Crosshair className="h-3 w-3 text-brand-600 mr-1" />
                    )}
                    {capturingGps ? 'Locating...' : 'Get GPS'}
                  </button>
                </div>

                {gpsStatus && (
                  <p className="text-[11px] font-semibold text-brand-700 bg-white border border-brand-200 px-2 py-1 rounded-md">
                    {gpsStatus}
                  </p>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="col-lat"
                      className="text-[11px] font-semibold text-slate-600 block mb-1"
                    >
                      Latitude
                    </label>
                    <input
                      id="col-lat"
                      type="number"
                      step="any"
                      value={form.latitude}
                      onChange={(e) => handleChange('latitude', e.target.value)}
                      placeholder="e.g. 11.0168"
                      className={`form-input text-xs tabular-nums ${
                        errors.latitude ? 'form-input-error' : ''
                      }`}
                    />
                    <FieldError message={errors.latitude} />
                  </div>

                  <div>
                    <label
                      htmlFor="col-lng"
                      className="text-[11px] font-semibold text-slate-600 block mb-1"
                    >
                      Longitude
                    </label>
                    <input
                      id="col-lng"
                      type="number"
                      step="any"
                      value={form.longitude}
                      onChange={(e) => handleChange('longitude', e.target.value)}
                      placeholder="e.g. 76.9558"
                      className={`form-input text-xs tabular-nums ${
                        errors.longitude ? 'form-input-error' : ''
                      }`}
                    />
                    <FieldError message={errors.longitude} />
                  </div>
                </div>

                {liveDistance !== null && (
                  <p className="text-xs text-brand-800 font-semibold flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-brand-600" />
                    Distance from Coimbatore: <strong>{liveDistance} km</strong>
                  </p>
                )}
              </div>

              {/* Bottom Actions */}
              <div className="pt-4 border-t border-brand-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <button
                  type="button"
                  onClick={handleSaveAndExit}
                  disabled={releasingLock}
                  className="btn-secondary text-xs py-2 px-3"
                >
                  {releasingLock ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <LogOut className="h-3.5 w-3.5 text-slate-600" />
                  )}
                  Save &amp; Exit Combo
                </button>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSaveAndAddShop}
                    disabled={saving || areaShops.length === 0}
                    className="btn-secondary py-2.5 px-4 text-xs font-bold border-brand-300 text-brand-800 hover:bg-brand-50"
                  >
                    {saving ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <PlusCircle className="h-4 w-4 text-brand-600" />
                    )}
                    Save &amp; Add Shop
                  </button>

                  <button
                    type="button"
                    onClick={handleNext}
                    disabled={saving}
                    className="btn-primary py-2.5 px-5 text-xs font-bold"
                  >
                    {saving ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <>
                        Next
                        <ArrowRight className="h-4 w-4 ml-1" />
                      </>
                    )}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>

        {/* Right Column: Trip Details (2-column format) */}
        <div className="lg:col-span-5 space-y-4">
          <TripDetailsRHS vehicle={vehicle} />

          <div className="card-surface p-4 border border-brand-200 bg-white">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xs font-bold uppercase text-brand-950">
                  Plan of the Day
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {shopCount} {shopCount === 1 ? 'shop' : 'shops'} registered for today's trip
                </p>
              </div>

              <Link
                to={`/plan-of-the-day/${encodeURIComponent(vehicle.recordId)}`}
                className="btn-secondary py-1 px-3 text-xs"
              >
                View Plan →
              </Link>
            </div>
          </div>
        </div>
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
