import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAppSelector } from "../app/hooks";

export default function ProtectedRoute() {
  const { user, status } = useAppSelector((state) => state.auth);
  const location = useLocation();

  if (status !== "ready") {
    return <p className="py-10 text-center text-gray-500">Loading...</p>;
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return <Outlet />;
}