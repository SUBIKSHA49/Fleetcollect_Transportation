import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, Truck, Store, Calculator, Coins } from 'lucide-react';

const STEPS = [
  {
    number: 1,
    title: 'Vehicle Registration',
    subtitle: 'Daily Crew Combo',
    Icon: Truck,
    path: (recordId) => (recordId ? `/vehicle-registration/${recordId}` : '/vehicle-registration'),
  },
  {
    number: 2,
    title: 'Collection Details',
    subtitle: 'Day Route Plan',
    Icon: Store,
    path: (recordId) => (recordId ? `/collection-details/${recordId}` : '/collection-details'),
  },
  {
    number: 3,
    title: 'Material Calculation',
    subtitle: 'Quantities in KG',
    Icon: Calculator,
    path: (recordId, collectionId) =>
      recordId
        ? collectionId
          ? `/material-collection/${recordId}/${collectionId}`
          : `/collection-details/${recordId}`
        : '/vehicle-registration',
  },
  {
    number: 4,
    title: 'Trip Expenses & KM',
    subtitle: 'Rent & KM Cost',
    Icon: Coins,
    path: (recordId) => (recordId ? `/trip-expenses/${recordId}` : '/trip-expenses'),
  },
];

export default function StepIndicator({ currentStep, recordId, collectionId }) {
  const navigate = useNavigate();

  const effectiveRecordId = recordId || localStorage.getItem('vc_active_vehicle_id') || '';
  const effectiveCollectionId = collectionId || localStorage.getItem('vc_active_collection_id') || '';

  const handleStepClick = (step) => {
    const targetUrl = step.path(effectiveRecordId, effectiveCollectionId);
    navigate(targetUrl);
  };

  return (
    <div className="card-surface mb-6 p-4 sm:p-5 border border-brand-200">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {STEPS.map((step) => {
          const isCompleted = currentStep > step.number;
          const isActive = currentStep === step.number;
          const Icon = step.Icon;

          return (
            <button
              key={step.number}
              type="button"
              onClick={() => handleStepClick(step)}
              title={`Step ${step.number}: ${step.title}`}
              className={`group flex items-center gap-3 p-3 rounded-xl border transition-all text-left focus:outline-none focus:ring-2 focus:ring-brand-500 ${
                isActive
                  ? 'border-brand-600 bg-brand-50/80 shadow-sm'
                  : isCompleted
                    ? 'border-brand-200 bg-white hover:bg-brand-50/40'
                    : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 transition-transform group-hover:scale-105 ${
                  isCompleted
                    ? 'border-brand-600 bg-brand-600 text-white'
                    : isActive
                      ? 'border-brand-600 bg-brand-600 text-white'
                      : 'border-slate-300 bg-slate-50 text-slate-400'
                }`}
              >
                {isCompleted ? (
                  <Check className="h-5 w-5 stroke-[2.5]" />
                ) : (
                  <Icon className="h-5 w-5" />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span
                    className={`text-[10px] font-bold uppercase tracking-wider ${
                      isActive || isCompleted ? 'text-brand-700' : 'text-slate-400'
                    }`}
                  >
                    Step {step.number}
                  </span>
                  {isCompleted && (
                    <span className="rounded bg-brand-100 px-1 py-0.2 text-[8px] font-bold text-brand-800 uppercase">
                      Done
                    </span>
                  )}
                  {isActive && (
                    <span className="rounded bg-brand-600 px-1 py-0.2 text-[8px] font-bold text-white uppercase">
                      Current
                    </span>
                  )}
                </div>

                <p
                  className={`text-xs sm:text-sm font-bold truncate ${
                    isActive ? 'text-brand-950' : isCompleted ? 'text-slate-800' : 'text-slate-500'
                  }`}
                >
                  {step.title}
                </p>
                <p className="text-[10px] text-slate-400 truncate">{step.subtitle}</p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
