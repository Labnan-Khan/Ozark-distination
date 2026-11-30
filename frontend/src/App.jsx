import { Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout/Layout.jsx';
import { AdminLayout } from './components/AdminLayout/AdminLayout.jsx';
import { ProtectedRoute } from './components/ProtectedRoute/ProtectedRoute.jsx';
import { Home } from './pages/Home/Home.jsx';
import { Login, Register } from './pages/Auth/Auth.jsx';
import { PropertyDetail } from './pages/PropertyDetail/PropertyDetail.jsx';
import { Bookings } from './pages/Bookings/Bookings.jsx';
import { Favorites } from './pages/Favorites/Favorites.jsx';
import { Notifications } from './pages/Notifications/Notifications.jsx';
import { OwnerProperties } from './pages/OwnerProperties/OwnerProperties.jsx';
import { AdminDashboard } from './pages/AdminDashboard/AdminDashboard.jsx';
import { AdminProperties } from './pages/AdminProperties/AdminProperties.jsx';
import { AdminUsers } from './pages/AdminUsers/AdminUsers.jsx';
import { AdminBookings } from './pages/AdminBookings/AdminBookings.jsx';
import { AdminAnalytics } from './pages/AdminAnalytics/AdminAnalytics.jsx';
import { AdminChangeRequests } from './pages/AdminChangeRequests/AdminChangeRequests.jsx';
import { AdminActivity } from './pages/AdminActivity/AdminActivity.jsx';
import { AdminSettings } from './pages/AdminSettings/AdminSettings.jsx';
import { Profile } from './pages/Profile/Profile.jsx';
import { Forbidden, NotFound } from './pages/Simple/Simple.jsx';

export function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />
        <Route path="forbidden" element={<Forbidden />} />
        <Route path="properties/:id" element={<PropertyDetail />} />
        <Route path="bookings" element={<ProtectedRoute roles={['customer']}><Bookings mode="customer" /></ProtectedRoute>} />
        <Route path="favorites" element={<ProtectedRoute roles={['customer']}><Favorites /></ProtectedRoute>} />
        <Route path="notifications" element={<ProtectedRoute><Notifications /></ProtectedRoute>} />
        <Route path="profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
        <Route path="owner/properties" element={<ProtectedRoute roles={['owner']}><OwnerProperties /></ProtectedRoute>} />
        <Route path="owner/bookings" element={<ProtectedRoute roles={['owner']}><Bookings mode="owner" /></ProtectedRoute>} />
        <Route path="*" element={<NotFound />} />
      </Route>

      <Route
        path="admin"
        element={<ProtectedRoute roles={['admin']}><AdminLayout /></ProtectedRoute>}
      >
        <Route index element={<AdminDashboard />} />
        <Route path="properties" element={<AdminProperties />} />
        <Route path="users" element={<AdminUsers />} />
        <Route path="bookings" element={<AdminBookings />} />
        <Route path="analytics" element={<AdminAnalytics />} />
        <Route path="change-requests" element={<AdminChangeRequests />} />
        <Route path="activity" element={<AdminActivity />} />
        <Route path="settings" element={<AdminSettings />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
