import { Navigate } from 'react-router-dom';
import { useUser } from '../../hooks/useUser.js';

export function AdminLayout() {
  const { userInfo } = useUser();

  if (!userInfo?.token) {
    return <Navigate to="/login" replace />;
  }

  // There is no API endpoint available to verify current admin permissions.
  // Fail closed until the backend exposes an authoritative permission check.
  return <Navigate to="/home" replace />;
}
