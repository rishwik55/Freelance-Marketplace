import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Link } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import ProtectedRoute from './components/ProtectedRoute';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import ClientDashboard from './pages/Dashboard/ClientDashboard';
import FreelancerDashboard from './pages/Dashboard/FreelancerDashboard';
import AdminDashboard from './pages/Dashboard/AdminDashboard';
import CreateProject from './pages/Projects/CreateProject';
import ProjectList from './pages/Projects/ProjectList';
import ProjectDetails from './pages/Projects/ProjectDetails';
import EditProject from './pages/Projects/EditProject';
import CreateGig from './pages/Gigs/CreateGig';
import MyGigs from './pages/Gigs/MyGigs';
import EditGig from './pages/Gigs/EditGig';
import GigDetails from './pages/Gigs/GigDetails';
import BrowseGigs from './pages/Gigs/BrowseGigs';
import BrowseProjects from './pages/Projects/BrowseProjects';
import SubmitOffer from './pages/Offers/SubmitOffer';
import ClientOffers from './pages/Offers/ClientOffers';
import MyOffers from './pages/Offers/MyOffers';
import AgreementDetails from './pages/Agreements/AgreementDetails';
import MyAgreements from './pages/Agreements/MyAgreements';
import MyOrders from './pages/Orders/MyOrders';
import OrderDetails from './pages/Orders/OrderDetails';
import ChatPage from './pages/Messages/ChatPage';

function App() {
  return (
    <AuthProvider>
      <SocketProvider>
        <Router>
          <div className="app-container">
          <Navbar />
          <main className="main-content">
            <Routes>
              {/* Public Routes */}
              <Route path="/" element={<Home />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              
              {/* Role-Protected Routes */}
              <Route 
                path="/client/dashboard" 
                element={
                  <ProtectedRoute allowedRoles={['client']}>
                    <ClientDashboard />
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="/freelancer/dashboard" 
                element={
                  <ProtectedRoute allowedRoles={['freelancer']}>
                    <FreelancerDashboard />
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="/admin/dashboard" 
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <AdminDashboard />
                  </ProtectedRoute>
                } 
              />

              {/* Client Projects Routes */}
              <Route 
                path="/client/projects/new" 
                element={
                  <ProtectedRoute allowedRoles={['client']}>
                    <CreateProject />
                  </ProtectedRoute>
                } 
              />
              <Route path="/projects/create" element={<Navigate to="/client/projects/new" replace />} />
              <Route 
                path="/client/projects" 
                element={
                  <ProtectedRoute allowedRoles={['client']}>
                    <ProjectList />
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="/client/projects/:id/edit" 
                element={
                  <ProtectedRoute allowedRoles={['client']}>
                    <EditProject />
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="/projects/:id" 
                element={
                  <ProtectedRoute allowedRoles={['client', 'freelancer', 'admin']}>
                    <ProjectDetails />
                  </ProtectedRoute>
                } 
              />

              {/* Freelancer Gigs Routes */}
              <Route 
                path="/freelancer/gigs/new" 
                element={
                  <ProtectedRoute allowedRoles={['freelancer']}>
                    <CreateGig />
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="/freelancer/gigs" 
                element={
                  <ProtectedRoute allowedRoles={['freelancer']}>
                    <MyGigs />
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="/freelancer/gigs/:id/edit" 
                element={
                  <ProtectedRoute allowedRoles={['freelancer']}>
                    <EditGig />
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="/gigs/:id" 
                element={
                  <ProtectedRoute allowedRoles={['client', 'freelancer', 'admin']}>
                    <GigDetails />
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="/client/gigs" 
                element={
                  <ProtectedRoute allowedRoles={['client']}>
                    <BrowseGigs />
                  </ProtectedRoute>
                } 
              />
              <Route path="/gigs" element={<Navigate to="/client/gigs" replace />} />

              {/* Proposals and Offers Routes */}
              <Route 
                path="/freelancer/projects" 
                element={
                  <ProtectedRoute allowedRoles={['freelancer']}>
                    <BrowseProjects />
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="/projects/:projectId/offer" 
                element={
                  <ProtectedRoute allowedRoles={['freelancer']}>
                    <SubmitOffer />
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="/client/projects/:projectId/offers" 
                element={
                  <ProtectedRoute allowedRoles={['client']}>
                    <ClientOffers />
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="/freelancer/offers" 
                element={
                  <ProtectedRoute allowedRoles={['freelancer']}>
                    <MyOffers />
                  </ProtectedRoute>
                } 
              />

              {/* Agreements Routes */}
              <Route 
                path="/client/agreements" 
                element={
                  <ProtectedRoute allowedRoles={['client']}>
                    <MyAgreements />
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="/freelancer/agreements" 
                element={
                  <ProtectedRoute allowedRoles={['freelancer']}>
                    <MyAgreements />
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="/agreements/:id" 
                element={
                  <ProtectedRoute allowedRoles={['client', 'freelancer', 'admin']}>
                    <AgreementDetails />
                  </ProtectedRoute>
                } 
              />

              {/* Orders Routes */}
              <Route 
                path="/client/orders" 
                element={
                  <ProtectedRoute allowedRoles={['client']}>
                    <MyOrders />
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="/freelancer/orders" 
                element={
                  <ProtectedRoute allowedRoles={['freelancer']}>
                    <MyOrders />
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="/orders/:id" 
                element={
                  <ProtectedRoute allowedRoles={['client', 'freelancer', 'admin']}>
                    <OrderDetails />
                  </ProtectedRoute>
                } 
              />

              {/* Messages & Chat Route */}
              <Route 
                path="/messages" 
                element={
                  <ProtectedRoute allowedRoles={['client', 'freelancer']}>
                    <ChatPage />
                  </ProtectedRoute>
                } 
              />

              {/* 404 Not Found Catch-All Route */}
              <Route path="*" element={
                <div className="container" style={{ textAlign: 'center', padding: '5rem 1.5rem', maxWidth: '600px', margin: '0 auto' }}>
                  <h1 style={{ fontSize: '4rem', fontWeight: 800, color: 'var(--primary-color)', marginBottom: '0.5rem' }}>404</h1>
                  <h2 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '0.75rem', color: 'var(--text-primary)' }}>Page Not Found</h2>
                  <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem', fontSize: '1rem', lineHeight: '1.6' }}>
                    The page you are looking for does not exist or may have been moved.
                  </p>
                  <Link to="/" className="btn btn-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
                    Return to Homepage
                  </Link>
                </div>
              } />
            </Routes>
          </main>
          <Footer />
        </div>
      </Router>
    </SocketProvider>
  </AuthProvider>
);
}

export default App;
