import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { usePermission } from "../../context/PermissionContext";
import { UserRole, FeatureFlagKey } from "../../types";

interface ProtectedRouteProps {
  children: React.ReactElement;
  allowedRoles?: UserRole[];
  requireB2B?: boolean;
  requiredPermission?: string;
  requiredFeature?: FeatureFlagKey | string;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  allowedRoles,
  requireB2B = false,
  requiredPermission,
  requiredFeature,
}) => {
  const { user, loading } = useAuth();
  const { hasPermission, hasFeature, effectiveRole } = usePermission();
  const location = useLocation();

  // Only block render if loading AND we have zero cached user profile to evaluate against
  if (loading && !user) {
    return (
      <main
        className="min-h-[60vh] flex flex-col items-center justify-center p-4"
        role="status"
        aria-live="polite"
      >
        <div className="w-8 h-8 border-3 border-[#047857] border-t-transparent rounded-full animate-spin mb-3" />
        <span className="text-xs font-semibold text-slate-600 tracking-wide">Loading workspace...</span>
      </main>
    );
  }

  // Not logged in -> redirect to login
  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Suspended or disabled account
  if (user.status && user.status !== "ACTIVE") {
    return <Navigate to="/access-denied" state={{ reason: "ACCOUNT_SUSPENDED" }} replace />;
  }

  // B2B requirement check
  const role = effectiveRole || user.role;
  if (requireB2B && !["STAFF", "ADMIN"].includes(role)) {
    return <Navigate to="/access-denied" state={{ reason: "NOT_B2B" }} replace />;
  }

  // Specific role check
  if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(role)) {
    return <Navigate to="/unauthorized" state={{ requiredRoles: allowedRoles }} replace />;
  }

  // Specific permission check
  if (requiredPermission && !hasPermission(requiredPermission)) {
    return <Navigate to="/access-denied" state={{ reason: "PERMISSION_DENIED", permission: requiredPermission }} replace />;
  }

  // Business feature flag check
  if (requiredFeature && !hasFeature(requiredFeature)) {
    return <Navigate to="/access-denied" state={{ reason: "FEATURE_DISABLED", feature: requiredFeature }} replace />;
  }

  return children;
};
