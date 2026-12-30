import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, useParams } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import ToastContainer from './components/ToastContainer';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import MastersPage from './pages/MastersPage';
import VehicleRegistrationPage from './pages/VehicleRegistrationPage';
import CollectionDetailsPage from './pages/CollectionDetailsPage';
import PlanOfTheDayPage from './pages/PlanOfTheDayPage';
import MaterialCollectionPage from './pages/MaterialCollectionPage';
import TripExpensesPage from './pages/TripExpensesPage';
import DashboardPage from './pages/DashboardPage';
import { ROUTE_PATHS } from './utils/routes';

function ProtectedPage({ children, requireTrip = false }) {
  const { recordId } = useParams();
  const hasActiveTrip = Boolean(localStorage.getItem('vc_active_vehicle_id') || recordId);

  if (requireTrip && !hasActiveTrip) {
    return (
      <ProtectedRoute>
        <Navigate to={ROUTE_PATHS.STEP_ONE} replace />
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute>
      <Layout>{children}</Layout>
    </ProtectedRoute>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <ToastContainer />
          <Routes>
            <Route path={ROUTE_PATHS.AUTH} element={<LoginPage />} />

            {/* Accessible right after login: Masters & Trip Registration */}
            <Route
              path={ROUTE_PATHS.MASTERS}
              element={
                <ProtectedPage>
                  <MastersPage />
                </ProtectedPage>
              }
            />

            {/* Step 1: Trip Registration */}
            <Route
              path={ROUTE_PATHS.STEP_ONE}
              element={
                <ProtectedPage>
                  <VehicleRegistrationPage />
                </ProtectedPage>
              }
            />
            <Route
              path={`${ROUTE_PATHS.STEP_ONE}/:recordId`}
              element={
                <ProtectedPage>
                  <VehicleRegistrationPage />
                </ProtectedPage>
              }
            />

            {/* Unlocked only after Trip Registration */}
            {/* Step 2: Shop Collection */}
            <Route
              path={ROUTE_PATHS.STEP_TWO}
              element={
                <ProtectedPage requireTrip>
                  <CollectionDetailsPage />
                </ProtectedPage>
              }
            />
            <Route
              path={`${ROUTE_PATHS.STEP_TWO}/:recordId`}
              element={
                <ProtectedPage requireTrip>
                  <CollectionDetailsPage />
                </ProtectedPage>
              }
            />
            <Route
              path={`${ROUTE_PATHS.STEP_TWO}/:recordId/:collectionId`}
              element={
                <ProtectedPage requireTrip>
                  <CollectionDetailsPage />
                </ProtectedPage>
              }
            />

            {/* Plan of the Day */}
            <Route
              path={ROUTE_PATHS.ROUTE_PLAN}
              element={
                <ProtectedPage requireTrip>
                  <PlanOfTheDayPage />
                </ProtectedPage>
              }
            />
            <Route
              path={`${ROUTE_PATHS.ROUTE_PLAN}/:recordId`}
              element={
                <ProtectedPage requireTrip>
                  <PlanOfTheDayPage />
                </ProtectedPage>
              }
            />

            {/* Step 3: Material Calculation */}
            <Route
              path={`${ROUTE_PATHS.STEP_THREE}/:recordId/:collectionId`}
              element={
                <ProtectedPage requireTrip>
                  <MaterialCollectionPage />
                </ProtectedPage>
              }
            />

            {/* Step 4: Trip Expenses */}
            <Route
              path={ROUTE_PATHS.STEP_FOUR}
              element={
                <ProtectedPage requireTrip>
                  <TripExpensesPage />
                </ProtectedPage>
              }
            />
            <Route
              path={`${ROUTE_PATHS.STEP_FOUR}/:recordId`}
              element={
                <ProtectedPage requireTrip>
                  <TripExpensesPage />
                </ProtectedPage>
              }
            />

            {/* Dashboard */}
            <Route
              path={ROUTE_PATHS.OVERVIEW}
              element={
                <ProtectedPage requireTrip>
                  <DashboardPage />
                </ProtectedPage>
              }
            />

            <Route path="/" element={<Navigate to={ROUTE_PATHS.STEP_ONE} replace />} />
            <Route path="*" element={<Navigate to={ROUTE_PATHS.STEP_ONE} replace />} />
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
