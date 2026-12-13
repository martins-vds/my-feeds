import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { ThemeWrapper } from "./theme";
import { AuthProvider } from "./contexts/AuthContext";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { ReaderLayout } from "./components/ReaderLayout";
import { SignInPage } from "./pages/auth/SignInPage";
import { SignUpPage } from "./pages/auth/SignUpPage";
import { AuthCallback } from "./pages/auth/AuthCallback";
import { ReaderPage, PostDetailPage } from "./pages/posts";
import { SettingsPage } from "./pages/settings/SettingsPage";

/**
 * Main application component with routing
 */
function App() {
  return (
    <ThemeWrapper>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Public routes */}
            <Route path="/signin" element={<SignInPage />} />
            <Route path="/signup" element={<SignUpPage />} />
            <Route path="/auth/callback" element={<AuthCallback />} />

            {/* Protected routes */}
            <Route path="/" element={<Navigate to="/posts" replace />} />
            <Route
              path="/posts"
              element={
                <ProtectedRoute>
                  <ReaderLayout>
                    <ReaderPage />
                  </ReaderLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/posts/:id"
              element={
                <ProtectedRoute>
                  <ReaderLayout>
                    <PostDetailPage />
                  </ReaderLayout>
                </ProtectedRoute>
              }
            />
            {/* Feeds management is merged into the reader sidebar. Redirect
                any old /feeds links to the unified reader. */}
            <Route path="/feeds" element={<Navigate to="/posts" replace />} />
            <Route
              path="/settings"
              element={
                <ProtectedRoute>
                  <ReaderLayout>
                    <SettingsPage />
                  </ReaderLayout>
                </ProtectedRoute>
              }
            />

            {/* Catch-all redirect */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeWrapper>
  );
}

export default App;
