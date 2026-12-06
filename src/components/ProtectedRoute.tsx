import { Navigate, useLocation } from "react-router-dom";
import { useAppSelector } from "@/lib/hooks";
import { PageLoader } from "@/pages/components/shared/Spinner";

const PRIVILEGED_ROLES = ["ADMIN", "SUPERADMIN", "MANAGER", "OWNER"];

export default function ProtectedRoute({
  children,
  permission,
  fullScreen = false,
}: {
  children: React.ReactNode;
  permission?: string;
  fullScreen?: boolean;
}) {
  const { currentUser, loading } = useAppSelector((state) => state.authSlice);
  const location = useLocation();

  if (loading) {
    return <PageLoader fullScreen={fullScreen} tip="Authenticating..." />;
  }

  if (!currentUser) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (permission) {
    const normalizedRole = currentUser.role?.toUpperCase() ?? "";
    const isPrivileged = PRIVILEGED_ROLES.includes(normalizedRole);

    if (!isPrivileged && !currentUser.permissions?.includes(permission)) {
      return <Navigate to="/unauthorized" replace />;
    }
  }

  return <>{children}</>;
}
