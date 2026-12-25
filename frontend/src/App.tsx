import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LanguageProvider } from './context/LanguageContext';
import { ProtectedRoute } from './routes/ProtectedRoute';
import { LoginPage } from './pages/auth/LoginPage';
import { SignupPage } from './pages/auth/SignupPage';
import { VerifyEmailPage } from './pages/auth/VerifyEmailPage';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage';
import { ResetPasswordPage } from './pages/auth/ResetPasswordPage';
import { MembershipStatusPage } from './pages/profile/MembershipStatusPage';
import { AdminPanelPage } from './pages/admin/AdminPanelPage';
import { UserDashboardPage } from './pages/dashboard/UserDashboardPage';
import { CategoryContentListPage } from './pages/categories/CategoryContentListPage';
import { ContentDetailPage } from './pages/categories/ContentDetailPage';
import { YogaPage } from './pages/yoga/YogaPage';
import { MasteryCoursePage } from './pages/mastery/MasteryCoursePage';
import { MasterySessionPage } from './pages/mastery/MasterySessionPage';

function GuestOnly({ children }: { children: JSX.Element }) {
  const { user, isLoading, isAdmin } = useAuth();
  if (isLoading) return null;
  if (user) {
    const dest = isAdmin ? '/admin' : user.accountStatus === 'ACTIVE' ? '/dashboard' : '/membership';
    return <Navigate to={dest} replace />;
  }
  return children;
}

function HomeRedirect() {
  const { user, isLoading, isAdmin } = useAuth();
  if (isLoading) return null;
  if (!user) return <Navigate to="/login" replace />;
  const dest = isAdmin ? '/admin' : user.accountStatus === 'ACTIVE' ? '/dashboard' : '/membership';
  return <Navigate to={dest} replace />;
}

export function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<GuestOnly><LoginPage /></GuestOnly>} />
            <Route path="/signup" element={<GuestOnly><SignupPage /></GuestOnly>} />
            <Route path="/verify-email" element={<VerifyEmailPage />} />
            <Route path="/forgot-password" element={<GuestOnly><ForgotPasswordPage /></GuestOnly>} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />

            <Route element={<ProtectedRoute />}>
              <Route path="/dashboard" element={<UserDashboardPage />} />
              <Route path="/membership" element={<MembershipStatusPage />} />
              <Route path="/categories/:slug" element={<CategoryContentListPage />} />
              <Route path="/categories/:slug/:contentId" element={<ContentDetailPage />} />
              <Route path="/yoga" element={<YogaPage />} />
              <Route path="/mastery/:slug" element={<MasteryCoursePage />} />
              <Route path="/mastery/:slug/sessions/:sessionId" element={<MasterySessionPage />} />
            </Route>

            <Route element={<ProtectedRoute requireAdmin />}>
              <Route path="/admin" element={<AdminPanelPage />} />
            </Route>

            <Route path="*" element={<HomeRedirect />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </LanguageProvider>
  );
}

export default App;
