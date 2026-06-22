import { Navigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Loader2 } from "lucide-react";

export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F7F5F0]">
        <Loader2 className="animate-spin text-stone-500" />
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  return children;
}
