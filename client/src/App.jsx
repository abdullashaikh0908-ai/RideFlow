import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Protected from './components/Protected';
import Layout from './components/Layout';
import Login from './pages/Login';
import Register from './pages/Register';
import CustomerHome from './pages/CustomerHome';
import MyRides from './pages/MyRides';
import Driver from './pages/Driver';
import Admin from './pages/Admin';

function HomeRedirect() {
  const { user, loading } = useAuth();
  if (loading) return <div className="loading">Loading…</div>;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={user.role === 'admin' ? '/admin' : user.role === 'driver' ? '/driver' : '/'} replace />;
}
function AppRoutes() {
  return <Routes>
    <Route path="/login" element={<Login />} />
    <Route path="/register" element={<Register />} />
    <Route element={<Protected />}>
      <Route element={<Layout />}>
        <Route index element={<Protected roles={['customer']}><CustomerHome /></Protected>} />
        <Route path="/my-rides" element={<Protected roles={['customer']}><MyRides /></Protected>} />
        <Route path="/driver" element={<Protected roles={['driver']}><Driver /></Protected>} />
        <Route path="/admin" element={<Protected roles={['admin']}><Admin /></Protected>} />
        <Route path="/admin/rides" element={<Protected roles={['admin']}><Admin onlyRides /></Protected>} />
      </Route>
    </Route>
    <Route path="*" element={<HomeRedirect />} />
  </Routes>;
}
export default function App() {
  return <BrowserRouter><AuthProvider><AppRoutes /></AuthProvider></BrowserRouter>;
}
