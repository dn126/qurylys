import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import Layout from "./components/Layout";
import { Loading } from "./components/ui";
import { useAuth } from "./lib/auth";
import { FormulaDetail, Formulas } from "./pages/Formulas";
import { History, HistoryDetail } from "./pages/History";
import Login from "./pages/Login";
import Profile from "./pages/Profile";
import { Materials, Theory } from "./pages/Reference";
import Solve from "./pages/Solve";

function Private({ children }) {
  const { user, ready } = useAuth();
  const loc = useLocation();
  if (!ready) return <div className="main"><Loading /></div>;
  if (!user) return <Navigate to="/login" replace state={{ from: loc.pathname }} />;
  return children;
}

export default function App() {
  const { user, ready } = useAuth();
  return (
    <Routes>
      <Route path="/login" element={ready && user ? <Navigate to="/" replace /> : <Login />} />
      <Route element={<Private><Layout /></Private>}>
        <Route index element={<Solve />} />
        <Route path="formulas" element={<Formulas />} />
        <Route path="formulas/:id" element={<FormulaDetail />} />
        <Route path="materials" element={<Materials />} />
        <Route path="theory" element={<Theory />} />
        <Route path="history" element={<History />} />
        <Route path="history/:id" element={<HistoryDetail />} />
        <Route path="profile" element={<Profile />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
