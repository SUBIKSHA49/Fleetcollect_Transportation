import React, { useEffect, useState, useCallback } from 'react';
import {
  Database,
  Store,
  Users,
  UserCheck,
  Truck,
  MapPin,
  Plus,
  Trash2,
  Edit2,
  Loader2,
  X,
  Check,
} from 'lucide-react';
import { masterAPI } from '../services/api';
import { useToast } from '../context/ToastContext';

const VEHICLE_TYPES = [
  'Truck',
  'Mini Truck',
  'Tempo',
  'Pickup Van',
  'Container',
  'LCV',
  'Tractor',
  'Auto',
  'Other',
];

const MOBILE_REGEX = /^[6-9][0-9]{9}$/;

const TABS = [
  { id: 'shops', label: 'Shops', Icon: Store },
  { id: 'loaders', label: 'Loaders', Icon: Users },
  { id: 'drivers', label: 'Drivers', Icon: UserCheck },
  { id: 'vehicles', label: 'Vehicles', Icon: Truck },
  { id: 'areas', label: 'Areas / Zones', Icon: MapPin },
];

export default function MastersPage() {
  const { toast } = useToast();

  const [activeTab, setActiveTab] = useState('shops');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [masters, setMasters] = useState({
    areas: [],
    shops: [],
    loaders: [],
    drivers: [],
    vehicles: [],
  });

  // Form states per category
  const [shopForm, setShopForm] = useState({
    id: '',
    shopNumber: '',
    area: '',
    areaDetails: '',
    supervisorName: '',
    supervisorMobile: '',
  });
  const [shopAreaFilter, setShopAreaFilter] = useState('');

  const [loaderForm, setLoaderForm] = useState({ id: '', name: '', mobile: '' });
  const [driverForm, setDriverForm] = useState({ id: '', name: '', mobile: '' });
  const [vehicleForm, setVehicleForm] = useState({
    id: '',
    vehicleType: '',
    vehicleNumber: '',
    ownerName: '',
  });
  const [areaName, setAreaName] = useState('');

  const loadMasters = useCallback(async () => {
    try {
      setLoading(true);
      const { data } = await masterAPI.getAll();
      setMasters(
        data.data || { areas: [], shops: [], loaders: [], drivers: [], vehicles: [] }
      );
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load master records.');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadMasters();
  }, [loadMasters]);

  // --- SHOP HANDLERS ---
  const handleSaveShop = async (e) => {
    e.preventDefault();
    if (!shopForm.shopNumber.trim() || !shopForm.area.trim()) {
      toast.error('Shop Number and Area are required.');
      return;
    }
    if (shopForm.supervisorMobile && !MOBILE_REGEX.test(shopForm.supervisorMobile)) {
      toast.error('Supervisor mobile must be a valid 10-digit Indian number (starting with 6, 7, 8, or 9).');
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        shopNumber: shopForm.shopNumber.trim(),
        area: shopForm.area.trim(),
        areaDetails: shopForm.areaDetails.trim(),
        supervisorName: shopForm.supervisorName.trim(),
        supervisorMobile: shopForm.supervisorMobile.trim(),
      };
      if (shopForm.id) {
        await masterAPI.updateShop(shopForm.id, payload);
        toast.success('Shop updated in Masters.');
      } else {
        await masterAPI.createShop(payload);
        toast.success(`Shop ${payload.shopNumber} added under ${payload.area}.`);
      }
      setShopForm({
        id: '',
        shopNumber: '',
        area: '',
        areaDetails: '',
        supervisorName: '',
        supervisorMobile: '',
      });
      await loadMasters();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not save shop.');
    } finally {
      setSubmitting(false);
    }
  };

  // --- LOADER HANDLERS ---
  const handleSaveLoader = async (e) => {
    e.preventDefault();
    if (!loaderForm.name.trim() || !MOBILE_REGEX.test(loaderForm.mobile)) {
      toast.error('Loader Name and valid 10-digit Indian mobile number (starting with 6-9) are required.');
      return;
    }

    try {
      setSubmitting(true);
      const payload = { name: loaderForm.name.trim(), mobile: loaderForm.mobile.trim() };
      if (loaderForm.id) {
        await masterAPI.updateLoader(loaderForm.id, payload);
        toast.success('Loader updated.');
      } else {
        await masterAPI.createLoader(payload);
        toast.success('Loader added to Masters.');
      }
      setLoaderForm({ id: '', name: '', mobile: '' });
      await loadMasters();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not save loader.');
    } finally {
      setSubmitting(false);
    }
  };

  // --- DRIVER HANDLERS ---
  const handleSaveDriver = async (e) => {
    e.preventDefault();
    if (!driverForm.name.trim() || !MOBILE_REGEX.test(driverForm.mobile)) {
      toast.error('Driver Name and valid 10-digit Indian mobile number (starting with 6-9) are required.');
      return;
    }

    try {
      setSubmitting(true);
      const payload = { name: driverForm.name.trim(), mobile: driverForm.mobile.trim() };
      if (driverForm.id) {
        await masterAPI.updateDriver(driverForm.id, payload);
        toast.success('Driver updated.');
      } else {
        await masterAPI.createDriver(payload);
        toast.success('Driver added to Masters.');
      }
      setDriverForm({ id: '', name: '', mobile: '' });
      await loadMasters();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not save driver.');
    } finally {
      setSubmitting(false);
    }
  };

  // --- VEHICLE HANDLERS ---
  const handleSaveVehicle = async (e) => {
    e.preventDefault();
    if (!vehicleForm.vehicleType.trim() || !vehicleForm.vehicleNumber.trim() || !vehicleForm.ownerName.trim()) {
      toast.error('Vehicle Type, Vehicle Number, and Owner Name are required.');
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        vehicleType: vehicleForm.vehicleType.trim(),
        vehicleNumber: vehicleForm.vehicleNumber.trim().toUpperCase(),
        ownerName: vehicleForm.ownerName.trim(),
      };
      if (vehicleForm.id) {
        await masterAPI.updateVehicle(vehicleForm.id, payload);
        toast.success('Vehicle updated.');
      } else {
        await masterAPI.createVehicle(payload);
        toast.success(`Vehicle ${payload.vehicleNumber} added to Masters.`);
      }
      setVehicleForm({ id: '', vehicleType: '', vehicleNumber: '', ownerName: '' });
      await loadMasters();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not save vehicle.');
    } finally {
      setSubmitting(false);
    }
  };

  // --- AREA HANDLERS ---
  const handleSaveArea = async (e) => {
    e.preventDefault();
    if (!areaName.trim()) {
      toast.error('Area name is required.');
      return;
    }

    try {
      setSubmitting(true);
      await masterAPI.createArea({ name: areaName.trim() });
      toast.success(`Area "${areaName.trim()}" added.`);
      setAreaName('');
      await loadMasters();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not add area.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (type, id, label) => {
    if (!window.confirm(`Delete "${label}" from Masters?`)) return;
    try {
      if (type === 'shop') await masterAPI.deleteShop(id);
      if (type === 'loader') await masterAPI.deleteLoader(id);
      if (type === 'driver') await masterAPI.deleteDriver(id);
      if (type === 'vehicle') await masterAPI.deleteVehicle(id);
      if (type === 'area') await masterAPI.deleteArea(id);
      toast.success('Removed from Masters.');
      await loadMasters();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete record.');
    }
  };

  const filteredShops = shopAreaFilter
    ? masters.shops.filter(
        (s) => s.area.toLowerCase() === shopAreaFilter.toLowerCase()
      )
    : masters.shops;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm">
            <Database className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-brand-950">Masters</h1>
            <p className="text-xs text-slate-500">
              Manage Shops, Loaders, Drivers, Vehicles, and Areas for Trip Registration
            </p>
          </div>
        </div>
      </div>

      {/* Category Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {TABS.map((tab) => {
          const Icon = tab.Icon;
          const active = activeTab === tab.id;
          const count = masters[tab.id]?.length ?? 0;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-all ${
                active
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-black ${
                  active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="h-6 w-6 animate-spin text-brand-600 mr-2" />
          <span className="text-sm font-semibold text-brand-900">Loading Masters...</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* SHOPS TAB */}
          {activeTab === 'shops' && (
            <>
              <div className="lg:col-span-5 card-surface p-6 border border-brand-200">
                <h2 className="text-sm font-black uppercase tracking-wide text-brand-950 mb-4">
                  {shopForm.id ? 'Edit Shop Master' : 'Add Shop'}
                </h2>
                <form onSubmit={handleSaveShop} className="space-y-4">
                  <div>
                    <label className="form-label">
                      Shop Number <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={shopForm.shopNumber}
                      onChange={(e) =>
                        setShopForm((p) => ({ ...p, shopNumber: e.target.value }))
                      }
                      placeholder="e.g. shp-23"
                      className="form-input"
                      required
                    />
                  </div>

                  <div>
                    <label className="form-label">
                      Area / Zone <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      list="master-area-list"
                      value={shopForm.area}
                      onChange={(e) =>
                        setShopForm((p) => ({ ...p, area: e.target.value }))
                      }
                      placeholder="e.g. cbe east"
                      className="form-input"
                      required
                    />
                    <datalist id="master-area-list">
                      {masters.areas.map((a) => (
                        <option key={a._id} value={a.name} />
                      ))}
                    </datalist>
                  </div>

                  <div>
                    <label className="form-label">
                      Area / Street Details{' '}
                      <span className="text-xs font-normal text-slate-400">(Optional)</span>
                    </label>
                    <input
                      type="text"
                      value={shopForm.areaDetails}
                      onChange={(e) =>
                        setShopForm((p) => ({ ...p, areaDetails: e.target.value }))
                      }
                      placeholder="Landmark or street"
                      className="form-input"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="form-label">
                        Supervisor Name{' '}
                        <span className="text-xs font-normal text-slate-400">(Opt)</span>
                      </label>
                      <input
                        type="text"
                        value={shopForm.supervisorName}
                        onChange={(e) =>
                          setShopForm((p) => ({ ...p, supervisorName: e.target.value }))
                        }
                        placeholder="Supervisor"
                        className="form-input"
                      />
                    </div>
                    <div>
                      <label className="form-label">
                        Supervisor Mobile{' '}
                        <span className="text-xs font-normal text-slate-400">(Opt)</span>
                      </label>
                      <input
                        type="tel"
                        maxLength={10}
                        value={shopForm.supervisorMobile}
                        onChange={(e) =>
                          setShopForm((p) => ({
                            ...p,
                            supervisorMobile: e.target.value.replace(/[^0-9]/g, '').slice(0, 10),
                          }))
                        }
                        placeholder="10-digit"
                        className="form-input tabular-nums"
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-2">
                    <button type="submit" disabled={submitting} className="btn-primary flex-1 text-xs">
                      {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                      {shopForm.id ? 'Update Shop' : 'Add Shop'}
                    </button>
                    {shopForm.id && (
                      <button
                        type="button"
                        onClick={() =>
                          setShopForm({
                            id: '',
                            shopNumber: '',
                            area: '',
                            areaDetails: '',
                            supervisorName: '',
                            supervisorMobile: '',
                          })
                        }
                        className="btn-secondary text-xs px-3"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </form>
              </div>

              <div className="lg:col-span-7 card-surface overflow-hidden border border-slate-200">
                <div className="border-b border-slate-100 bg-white px-5 py-3.5 flex items-center justify-between gap-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Saved Shops ({filteredShops.length})
                  </h3>
                  <select
                    value={shopAreaFilter}
                    onChange={(e) => setShopAreaFilter(e.target.value)}
                    className="form-input w-44 text-xs py-1.5"
                  >
                    <option value="">All Areas</option>
                    {masters.areas.map((a) => (
                      <option key={a._id} value={a.name}>
                        {a.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="divide-y divide-slate-100 max-h-[540px] overflow-y-auto p-4">
                  {filteredShops.length === 0 ? (
                    <p className="py-10 text-center text-xs text-slate-400">
                      No shops added yet.
                    </p>
                  ) : (
                    filteredShops.map((shop) => (
                      <div
                        key={shop._id}
                        className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-black text-sm text-brand-950">
                              {shop.shopNumber}
                            </span>
                            <span className="rounded bg-brand-50 border border-brand-200 px-2 py-0.5 text-[11px] font-bold text-brand-800">
                              {shop.area}
                            </span>
                          </div>
                          {(shop.areaDetails || shop.supervisorName) && (
                            <p className="text-xs text-slate-500 mt-0.5">
                              {[shop.areaDetails, shop.supervisorName, shop.supervisorMobile]
                                .filter(Boolean)
                                .join(' • ')}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              setShopForm({
                                id: shop._id,
                                shopNumber: shop.shopNumber,
                                area: shop.area,
                                areaDetails: shop.areaDetails || '',
                                supervisorName: shop.supervisorName || '',
                                supervisorMobile: shop.supervisorMobile || '',
                              })
                            }
                            className="p-1.5 text-slate-500 hover:text-brand-700 rounded hover:bg-slate-100"
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete('shop', shop._id, shop.shopNumber)}
                            className="p-1.5 text-red-500 hover:text-red-700 rounded hover:bg-red-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </>
          )}

          {/* LOADERS TAB */}
          {activeTab === 'loaders' && (
            <>
              <div className="lg:col-span-5 card-surface p-6 border border-brand-200">
                <h2 className="text-sm font-black uppercase tracking-wide text-brand-950 mb-4">
                  {loaderForm.id ? 'Edit Loader' : 'Add Loader'}
                </h2>
                <form onSubmit={handleSaveLoader} className="space-y-4">
                  <div>
                    <label className="form-label">
                      Loader Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={loaderForm.name}
                      onChange={(e) =>
                        setLoaderForm((p) => ({ ...p, name: e.target.value }))
                      }
                      placeholder="Enter loader name"
                      className="form-input"
                      required
                    />
                  </div>
                  <div>
                    <label className="form-label">
                      Loader Mobile Number <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="tel"
                      maxLength={10}
                      value={loaderForm.mobile}
                      onChange={(e) =>
                        setLoaderForm((p) => ({
                          ...p,
                          mobile: e.target.value.replace(/[^0-9]/g, '').slice(0, 10),
                        }))
                      }
                      placeholder="10-digit mobile number"
                      className="form-input tabular-nums"
                      required
                    />
                  </div>
                  <div className="flex items-center gap-2 pt-2">
                    <button type="submit" disabled={submitting} className="btn-primary flex-1 text-xs">
                      {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                      {loaderForm.id ? 'Update Loader' : 'Add Loader'}
                    </button>
                    {loaderForm.id && (
                      <button
                        type="button"
                        onClick={() => setLoaderForm({ id: '', name: '', mobile: '' })}
                        className="btn-secondary text-xs px-3"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </form>
              </div>

              <div className="lg:col-span-7 card-surface overflow-hidden border border-slate-200">
                <div className="border-b border-slate-100 bg-white px-5 py-3.5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Saved Loaders ({masters.loaders.length})
                  </h3>
                </div>
                <div className="divide-y divide-slate-100 max-h-[540px] overflow-y-auto p-4">
                  {masters.loaders.length === 0 ? (
                    <p className="py-10 text-center text-xs text-slate-400">No loaders added yet.</p>
                  ) : (
                    masters.loaders.map((l) => (
                      <div key={l._id} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between">
                        <div>
                          <p className="font-bold text-sm text-brand-950">{l.name}</p>
                          <p className="text-xs text-slate-500 font-mono">{l.mobile}</p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setLoaderForm({ id: l._id, name: l.name, mobile: l.mobile })}
                            className="p-1.5 text-slate-500 hover:text-brand-700 rounded hover:bg-slate-100"
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete('loader', l._id, l.name)}
                            className="p-1.5 text-red-500 hover:text-red-700 rounded hover:bg-red-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </>
          )}

          {/* DRIVERS TAB */}
          {activeTab === 'drivers' && (
            <>
              <div className="lg:col-span-5 card-surface p-6 border border-brand-200">
                <h2 className="text-sm font-black uppercase tracking-wide text-brand-950 mb-4">
                  {driverForm.id ? 'Edit Driver' : 'Add Driver'}
                </h2>
                <form onSubmit={handleSaveDriver} className="space-y-4">
                  <div>
                    <label className="form-label">
                      Driver Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={driverForm.name}
                      onChange={(e) =>
                        setDriverForm((p) => ({ ...p, name: e.target.value }))
                      }
                      placeholder="Enter driver name"
                      className="form-input"
                      required
                    />
                  </div>
                  <div>
                    <label className="form-label">
                      Driver Mobile Number <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="tel"
                      maxLength={10}
                      value={driverForm.mobile}
                      onChange={(e) =>
                        setDriverForm((p) => ({
                          ...p,
                          mobile: e.target.value.replace(/[^0-9]/g, '').slice(0, 10),
                        }))
                      }
                      placeholder="10-digit mobile number"
                      className="form-input tabular-nums"
                      required
                    />
                  </div>
                  <div className="flex items-center gap-2 pt-2">
                    <button type="submit" disabled={submitting} className="btn-primary flex-1 text-xs">
                      {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                      {driverForm.id ? 'Update Driver' : 'Add Driver'}
                    </button>
                    {driverForm.id && (
                      <button
                        type="button"
                        onClick={() => setDriverForm({ id: '', name: '', mobile: '' })}
                        className="btn-secondary text-xs px-3"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </form>
              </div>

              <div className="lg:col-span-7 card-surface overflow-hidden border border-slate-200">
                <div className="border-b border-slate-100 bg-white px-5 py-3.5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Saved Drivers ({masters.drivers.length})
                  </h3>
                </div>
                <div className="divide-y divide-slate-100 max-h-[540px] overflow-y-auto p-4">
                  {masters.drivers.length === 0 ? (
                    <p className="py-10 text-center text-xs text-slate-400">No drivers added yet.</p>
                  ) : (
                    masters.drivers.map((d) => (
                      <div key={d._id} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between">
                        <div>
                          <p className="font-bold text-sm text-brand-950">{d.name}</p>
                          <p className="text-xs text-slate-500 font-mono">{d.mobile}</p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setDriverForm({ id: d._id, name: d.name, mobile: d.mobile })}
                            className="p-1.5 text-slate-500 hover:text-brand-700 rounded hover:bg-slate-100"
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete('driver', d._id, d.name)}
                            className="p-1.5 text-red-500 hover:text-red-700 rounded hover:bg-red-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </>
          )}

          {/* VEHICLES TAB */}
          {activeTab === 'vehicles' && (
            <>
              <div className="lg:col-span-5 card-surface p-6 border border-brand-200">
                <h2 className="text-sm font-black uppercase tracking-wide text-brand-950 mb-4">
                  {vehicleForm.id ? 'Edit Vehicle' : 'Add Vehicle'}
                </h2>
                <form onSubmit={handleSaveVehicle} className="space-y-4">
                  <div>
                    <label className="form-label">
                      Vehicle Type <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={vehicleForm.vehicleType}
                      onChange={(e) =>
                        setVehicleForm((p) => ({ ...p, vehicleType: e.target.value }))
                      }
                      className="form-input"
                      required
                    >
                      <option value="">Select type</option>
                      {VEHICLE_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="form-label">
                      Vehicle Number <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={vehicleForm.vehicleNumber}
                      onChange={(e) =>
                        setVehicleForm((p) => ({
                          ...p,
                          vehicleNumber: e.target.value.toUpperCase(),
                        }))
                      }
                      placeholder="e.g. TN3445887"
                      className="form-input font-mono uppercase font-bold"
                      required
                    />
                  </div>
                  <div>
                    <label className="form-label">
                      Owner Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={vehicleForm.ownerName}
                      onChange={(e) =>
                        setVehicleForm((p) => ({ ...p, ownerName: e.target.value }))
                      }
                      placeholder="Vehicle owner name"
                      className="form-input"
                      required
                    />
                  </div>
                  <div className="flex items-center gap-2 pt-2">
                    <button type="submit" disabled={submitting} className="btn-primary flex-1 text-xs">
                      {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                      {vehicleForm.id ? 'Update Vehicle' : 'Add Vehicle'}
                    </button>
                    {vehicleForm.id && (
                      <button
                        type="button"
                        onClick={() =>
                          setVehicleForm({
                            id: '',
                            vehicleType: '',
                            vehicleNumber: '',
                            ownerName: '',
                          })
                        }
                        className="btn-secondary text-xs px-3"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </form>
              </div>

              <div className="lg:col-span-7 card-surface overflow-hidden border border-slate-200">
                <div className="border-b border-slate-100 bg-white px-5 py-3.5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Saved Vehicles ({masters.vehicles.length})
                  </h3>
                </div>
                <div className="divide-y divide-slate-100 max-h-[540px] overflow-y-auto p-4">
                  {masters.vehicles.length === 0 ? (
                    <p className="py-10 text-center text-xs text-slate-400">No vehicles added yet.</p>
                  ) : (
                    masters.vehicles.map((v) => (
                      <div key={v._id} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-black text-sm font-mono text-brand-950">
                              {v.vehicleNumber}
                            </span>
                            <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700">
                              {v.vehicleType}
                            </span>
                          </div>
                          {v.ownerName && (
                            <p className="text-xs text-slate-500 mt-0.5">Owner: {v.ownerName}</p>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              setVehicleForm({
                                id: v._id,
                                vehicleType: v.vehicleType,
                                vehicleNumber: v.vehicleNumber,
                                ownerName: v.ownerName || '',
                              })
                            }
                            className="p-1.5 text-slate-500 hover:text-brand-700 rounded hover:bg-slate-100"
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete('vehicle', v._id, v.vehicleNumber)}
                            className="p-1.5 text-red-500 hover:text-red-700 rounded hover:bg-red-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </>
          )}

          {/* AREAS TAB */}
          {activeTab === 'areas' && (
            <>
              <div className="lg:col-span-5 card-surface p-6 border border-brand-200">
                <h2 className="text-sm font-black uppercase tracking-wide text-brand-950 mb-4">
                  Add Area / Zone
                </h2>
                <form onSubmit={handleSaveArea} className="space-y-4">
                  <div>
                    <label className="form-label">
                      Area Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={areaName}
                      onChange={(e) => setAreaName(e.target.value)}
                      placeholder="e.g. cbe east"
                      className="form-input"
                      required
                    />
                  </div>
                  <button type="submit" disabled={submitting} className="btn-primary w-full text-xs">
                    {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                    Add Area
                  </button>
                </form>
              </div>

              <div className="lg:col-span-7 card-surface overflow-hidden border border-slate-200">
                <div className="border-b border-slate-100 bg-white px-5 py-3.5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Registered Areas ({masters.areas.length})
                  </h3>
                </div>
                <div className="divide-y divide-slate-100 max-h-[540px] overflow-y-auto p-4">
                  {masters.areas.length === 0 ? (
                    <p className="py-10 text-center text-xs text-slate-400">No areas added yet.</p>
                  ) : (
                    masters.areas.map((a) => (
                      <div key={a._id} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between">
                        <span className="font-bold text-sm text-brand-950">{a.name}</span>
                        {!String(a._id).startsWith('derived-') && (
                          <button
                            type="button"
                            onClick={() => handleDelete('area', a._id, a.name)}
                            className="p-1.5 text-red-500 hover:text-red-700 rounded hover:bg-red-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
