import React from 'react';
import { Truck, Calendar, User, MapPin, Gauge, Lock, Store, Users } from 'lucide-react';
import { formatDisplayDate, formatCurrency } from '../utils/calculations';

export default function TripDetailsRHS({
  vehicle,
  shopDetails = null,
  showLoaders = false,
  crewSalaryTotal = null,
  tripExpenseTotal = null,
  grandTotal = null,
}) {
  if (!vehicle) return null;

  const loaderNames = [
    vehicle.loaderTLName ? `TL: ${vehicle.loaderTLName}` : null,
    vehicle.loaderName || null,
    vehicle.loader2Name || null,
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <div className="card-surface overflow-hidden border border-brand-200 shadow-sm sticky top-6">
      {/* Header with Trip ID & Lock */}
      <div className="border-b border-brand-100 bg-gradient-to-r from-brand-900 via-brand-800 to-brand-700 px-5 py-3.5 text-white flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Truck className="h-4 w-4 text-blue-200" />
          <h2 className="text-xs font-bold uppercase tracking-wider text-white">
            Trip Details
          </h2>
        </div>
        <div className="flex items-center gap-2">
          {vehicle.isLocked && (
            <span className="inline-flex items-center gap-1 rounded bg-white/20 px-2 py-0.5 text-[10px] font-bold text-white">
              <Lock className="h-3 w-3" /> Locked
            </span>
          )}
          <span className="rounded-md bg-white text-brand-900 font-mono px-2 py-0.5 text-xs font-black">
            {vehicle.recordId || 'ACTIVE TRIP'}
          </span>
        </div>
      </div>

      {/* 2-Column Grid:
          Row 1: Date | Vehicle Number (vehicle)
          Row 2: Owner Name | Driver Name
          Row 3: Starting KM | Area
          Optional Row (ONLY on Material Calculation page): Shop No | Supervisor Name
          Optional Row (ONLY on Trip Expenses page): Loader Name(s)
      */}
      <div className="p-4 bg-white divide-y divide-slate-100 text-xs">
        {/* Row 1 */}
        <div className="grid grid-cols-2 gap-3 pb-3">
          <div>
            <span className="text-[10px] font-bold uppercase text-slate-400 block mb-0.5">
              Date
            </span>
            <span className="font-bold text-slate-900 flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5 text-brand-600 shrink-0" />
              {formatDisplayDate(vehicle.date)}
            </span>
          </div>

          <div>
            <span className="text-[10px] font-bold uppercase text-slate-400 block mb-0.5">
              Vehicle Number
            </span>
            <span className="font-extrabold text-brand-900 font-mono text-sm block">
              {vehicle.registrationNumber}{' '}
              <span className="text-[11px] font-semibold text-slate-500 font-sans">
                ({vehicle.type})
              </span>
            </span>
          </div>
        </div>

        {/* Row 2 */}
        <div className="grid grid-cols-2 gap-3 py-3">
          <div>
            <span className="text-[10px] font-bold uppercase text-slate-400 block mb-0.5">
              Owner Name
            </span>
            <span className="font-semibold text-slate-800 flex items-center gap-1">
              <User className="h-3.5 w-3.5 text-slate-400 shrink-0" />
              {vehicle.ownerName || '—'}
            </span>
          </div>

          <div>
            <span className="text-[10px] font-bold uppercase text-slate-400 block mb-0.5">
              Driver Name
            </span>
            <span className="font-semibold text-slate-800 flex items-center gap-1">
              <User className="h-3.5 w-3.5 text-brand-600 shrink-0" />
              {vehicle.driver || '—'}
            </span>
          </div>
        </div>

        {/* Row 3 */}
        <div className="grid grid-cols-2 gap-3 py-3 last:pb-0">
          <div>
            <span className="text-[10px] font-bold uppercase text-slate-400 block mb-0.5">
              Starting KM
            </span>
            <span className="font-bold text-slate-900 font-mono flex items-center gap-1">
              <Gauge className="h-3.5 w-3.5 text-brand-600 shrink-0" />
              {vehicle.startingKilometer !== undefined && vehicle.startingKilometer !== null
                ? `${Number(vehicle.startingKilometer).toLocaleString('en-IN')} KM`
                : '—'}
            </span>
          </div>

          <div>
            <span className="text-[10px] font-bold uppercase text-slate-400 block mb-0.5">
              Area
            </span>
            <span className="font-semibold text-slate-800 flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
              {vehicle.area || '—'}
            </span>
          </div>
        </div>

        {/* ONLY on Material Calculation Page: Shop No & Supervisor Name */}
        {shopDetails && (
          <div className="grid grid-cols-2 gap-3 pt-3">
            <div>
              <span className="text-[10px] font-bold uppercase text-slate-400 block mb-0.5">
                Shop No
              </span>
              <span className="font-bold text-brand-950 flex items-center gap-1">
                <Store className="h-3.5 w-3.5 text-brand-600 shrink-0" />
                {shopDetails.shopNumber || '—'}
              </span>
            </div>

            <div>
              <span className="text-[10px] font-bold uppercase text-slate-400 block mb-0.5">
                Supervisor Name
              </span>
              <span className="font-semibold text-slate-800 flex items-center gap-1">
                <User className="h-3.5 w-3.5 text-brand-600 shrink-0" />
                {shopDetails.supervisorName || '—'}
              </span>
            </div>
          </div>
        )}

        {/* ONLY on Trip Expenses Page: Loader Name(s) */}
        {showLoaders && (
          <div className="pt-3">
            <span className="text-[10px] font-bold uppercase text-slate-400 block mb-0.5">
              Loader Name
            </span>
            <span className="font-semibold text-slate-800 flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5 text-brand-600 shrink-0" />
              {loaderNames || '—'}
            </span>
          </div>
        )}
      </div>

      {/* Optional Highlighted Totals Boxes (Trip Expenses page) */}
      {(crewSalaryTotal !== null || tripExpenseTotal !== null || grandTotal !== null) && (
        <div className="p-4 bg-brand-50/60 border-t border-brand-100 space-y-2.5">
          {crewSalaryTotal !== null && (
            <div className="rounded-xl border border-brand-200 bg-white p-2.5 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700">Crew Salary Total:</span>
              <span className="text-sm font-extrabold text-brand-900 font-mono">
                {formatCurrency(crewSalaryTotal)}
              </span>
            </div>
          )}

          {tripExpenseTotal !== null && (
            <div className="rounded-xl border border-brand-200 bg-white p-2.5 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700">Trip Expense Total:</span>
              <span className="text-sm font-extrabold text-brand-900 font-mono">
                {formatCurrency(tripExpenseTotal)}
              </span>
            </div>
          )}

          {grandTotal !== null && (
            <div className="rounded-xl border-2 border-brand-600 bg-brand-900 text-white p-3 flex items-center justify-between shadow-sm">
              <span className="text-xs font-black uppercase tracking-wider text-blue-100">
                Grand Total:
              </span>
              <span className="text-base font-black font-mono text-white">
                {formatCurrency(grandTotal)}
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
