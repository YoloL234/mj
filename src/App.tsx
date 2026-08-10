import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Analytics } from '@vercel/analytics/react';
import { useAppStore } from '@/store';
import Home from '@/pages/Home';
import Login from '@/pages/Login';
import RoomDetail from '@/pages/RoomDetail';
import Stats from '@/pages/Stats';
import Profile from '@/pages/Profile';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const user = useAppStore((state) => state.user);
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
}

function App() {
  const user = useAppStore((state) => state.user);

  return (
    <>
      <Router>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route 
            path="/" 
            element={
              <ProtectedRoute>
                <Home />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/room/:id" 
            element={
              <ProtectedRoute>
                <RoomDetail />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/stats/:id" 
            element={
              <ProtectedRoute>
                <Stats />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/profile" 
            element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="*" 
            element={user ? <Navigate to="/" replace /> : <Navigate to="/login" replace />} 
          />
        </Routes>
      </Router>
      <Analytics />
    </>
  );
}

export default App;
