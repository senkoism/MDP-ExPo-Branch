import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { PageShell } from '../components/PageShell';
import { Explore } from '../pages/Explore';
import { Home } from '../pages/Home';
import { Login } from '../pages/Login';
import { Notifications } from '../pages/Notifications';
import { PostDetail } from '../pages/PostDetail';
import { Profile } from '../pages/Profile';
import { Register } from '../pages/Register';
import { Settings } from '../pages/Settings';
import { VerifyOtp } from '../pages/VerifyOtp';

export function AppRouter() {
  return (
    <BrowserRouter>
        <PageShell>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/verify-otp" element={<VerifyOtp />} />
            <Route path="/" element={<Home />} />
            <Route path="/search" element={<Explore />} />
            <Route path="/post/:id" element={<PostDetail />} />
            <Route path="/notifications" element={<Notifications />} />
            <Route path="/profile/:id" element={<Profile />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
    </PageShell>
    </BrowserRouter >
  );
}
