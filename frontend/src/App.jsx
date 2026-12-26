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

function ProtectedPage({ children, requireTrip = false }) {
  const { recordId } = useParams();
  const hasActiveTrip = Boolean(localStorage.getItem('vc_active_vehicle_id') || recordId);

  if (requireTrip && !hasActiveTrip) {
    return (
      <ProtectedRoute>
        <Navigate to="/vehicle-registration" replace />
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
            <Route path="/login" element={<LoginPage />} />

            {/* Accessible right after login: Masters & Trip Registration */}
            <Route
              path="/masters"
              element={
                <ProtectedPage>
                  <MastersPage />
                </ProtectedPage>
              }
            />

            {/* Step 1: Trip Registration */}
            <Route
              path="/vehicle-registration"
              element={
                <ProtectedPage>
                  <VehicleRegistrationPage />
                </ProtectedPage>
              }
            />
            <Route
              path="/vehicle-registration/:recordId"
              element={
                <ProtectedPage>
                  <VehicleRegistrationPage />
                </ProtectedPage>
              }
            />

            {/* Unlocked only after Trip Registration */}
            {/* Step 2: Shop Collection */}
            <Route
              path="/collection-details"
              element={
                <ProtectedPage requireTrip>
                  <CollectionDetailsPage />
                </ProtectedPage>
              }
            />
            <Route
              path="/collection-details/:recordId"
              element={
                <ProtectedPage requireTrip>
                  <CollectionDetailsPage />
                </ProtectedPage>
              }
            />
            <Route
              path="/collection-details/:recordId/:collectionId"
              element={
                <ProtectedPage requireTrip>
                  <CollectionDetailsPage />
                </ProtectedPage>
              }
            />

            {/* Plan of the Day */}
            <Route
              path="/plan-of-the-day"
              element={
                <ProtectedPage requireTrip>
                  <PlanOfTheDayPage />
                </ProtectedPage>
              }
            />
            <Route
              path="/plan-of-the-day/:recordId"
              element={
                <ProtectedPage requireTrip>
                  <PlanOfTheDayPage />
                </ProtectedPage>
              }
            />

            {/* Step 3: Material Calculation */}
            <Route
              path="/material-collection/:recordId/:collectionId"
              element={
                <ProtectedPage requireTrip>
                  <MaterialCollectionPage />
                </ProtectedPage>
              }
            />

            {/* Step 4: Trip Expenses */}
            <Route
              path="/trip-expenses"
              element={
                <ProtectedPage requireTrip>
                  <TripExpensesPage />
                </ProtectedPage>
              }
            />
            <Route
              path="/trip-expenses/:recordId"
              element={
                <ProtectedPage requireTrip>
                  <TripExpensesPage />
                </ProtectedPage>
              }
            />

            {/* Dashboard */}
            <Route
              path="/dashboard"
              element={
                <ProtectedPage requireTrip>
                  <DashboardPage />
                </ProtectedPage>
              }
            />

            <Route path="/" element={<Navigate to="/vehicle-registration" replace />} />
            <Route path="*" element={<Navigate to="/vehicle-registration" replace />} />
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
