import { Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout/Layout.jsx';
import { ProtectedRoute } from './components/ProtectedRoute/ProtectedRoute.jsx';
import { Home } from './pages/Home/Home.jsx';
import { Login, Register } from './pages/Auth/Auth.jsx';
import { PropertyDetail } from './pages/PropertyDetail/PropertyDetail.jsx';
import { Bookings } from './pages/Bookings/Bookings.jsx';
import { Favorites } from './pages/Favorites/Favorites.jsx';
import { Notifications } from './pages/Notifications/Notifications.jsx';
import { OwnerProperties } from './pages/OwnerProperties/OwnerProperties.jsx';
import { AdminProperties } from './pages/AdminProperties/AdminProperties.jsx';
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
        <Route path="admin/properties" element={<ProtectedRoute roles={['admin']}><AdminProperties /></ProtectedRoute>} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
