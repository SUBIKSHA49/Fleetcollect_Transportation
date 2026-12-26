import React from 'react';
import { Truck, Calendar, User, MapPin, Gauge, Phone, Store, Navigation, Lock } from 'lucide-react';
import { formatDisplayDate } from '../utils/calculations';

export function VehicleSummaryBanner({ vehicle, showDriverMobile = false }) {
  if (!vehicle) return null;

  return (
    <div className="card-surface overflow-hidden mb-5 border border-brand-200">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-brand-100 bg-white px-5 py-3.5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
            <Truck className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-brand-950">
              Trip Vehicle Details
            </h2>
            <p className="text-[11px] text-slate-500">Auto-loaded from Page 1 registration</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {vehicle.isLocked && (
            <span className="inline-flex items-center gap-1 rounded-md bg-blue-50 border border-blue-200 px-2 py-0.5 text-[11px] font-bold text-brand-700">
              <Lock className="h-3 w-3" /> Locked Trip
            </span>
          )}
          <span className="rounded-lg bg-brand-700 px-3 py-1 text-xs font-black tracking-wider text-white font-mono shadow-sm">
            {vehicle.registrationNumber}
          </span>
          <span className="rounded-md border border-brand-200 bg-brand-50 px-2 py-0.5 text-xs font-semibold text-brand-800">
            {vehicle.type}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-3 lg:grid-cols-6 bg-brand-50/25 text-xs">
        <InfoTile icon={Calendar} label="Date" value={formatDisplayDate(vehicle.date)} />
        <InfoTile icon={Truck} label="Registration" value={vehicle.registrationNumber} highlight />
        <InfoTile icon={User} label="Owner Name" value={vehicle.ownerName} />
        <InfoTile icon={User} label="Driver" value={vehicle.driver} />
        {showDriverMobile ? (
          <InfoTile icon={Phone} label="Driver Mobile" value={vehicle.driverMobile} mono />
        ) : (
          <InfoTile
            icon={Gauge}
            label="Starting KM"
            value={`${Number(vehicle.startingKilometer).toLocaleString('en-IN')} km`}
            mono
          />
        )}
        <InfoTile icon={MapPin} label="Area" value={vehicle.area} />
      </div>
    </div>
  );
}

export function ShopSummaryBanner({ collection }) {
  if (!collection) return null;

  const latDisplay =
    collection.latitude !== null && collection.latitude !== undefined
      ? String(collection.latitude)
      : '—';
  const lngDisplay =
    collection.longitude !== null && collection.longitude !== undefined
      ? String(collection.longitude)
      : '—';

  return (
    <div className="card-surface overflow-hidden mb-6 border border-brand-200">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-brand-100 bg-white px-5 py-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
            <Store className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-brand-950">
              Shop Stop Details
            </h2>
            <p className="text-[11px] text-slate-500">Auto-loaded from Page 2 shop stop</p>
          </div>
        </div>
        <span className="rounded-md border border-brand-200 bg-brand-50 px-2.5 py-1 text-xs font-bold text-brand-800">
          Collection ID: {collection.collectionId}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-4 lg:grid-cols-7 bg-brand-50/25 text-xs">
        <InfoTile icon={Truck} label="Vehicle Number" value={collection.vehicleNumber} highlight />
        <InfoTile icon={Store} label="Shop Number" value={collection.shopNumber} />
        <InfoTile icon={MapPin} label="Area Details" value={collection.areaDetails} />
        <InfoTile icon={User} label="Supervisor" value={collection.supervisorName} />
        <InfoTile icon={Phone} label="Supervisor Mobile" value={collection.supervisorMobile} mono />
        <InfoTile icon={Navigation} label="Latitude" value={latDisplay} mono />
        <InfoTile icon={Navigation} label="Longitude" value={lngDisplay} mono />
      </div>
    </div>
  );
}

function InfoTile({ icon: Icon, label, value, highlight = false, mono = false }) {
  return (
    <div className="rounded-xl border border-brand-100 bg-white px-3 py-2">
      <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
        <Icon className="h-3 w-3 text-brand-600 shrink-0" />
        <span className="truncate">{label}</span>
      </div>
      <p
        className={`mt-0.5 truncate text-xs ${
          highlight ? 'font-black text-brand-900' : 'font-semibold text-slate-900'
        } ${mono ? 'tabular-nums' : ''}`}
        title={String(value || '')}
      >
        {value || '—'}
      </p>
    </div>
  );
}
