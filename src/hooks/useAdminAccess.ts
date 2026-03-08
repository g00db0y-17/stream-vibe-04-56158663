import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

interface UseAdminAccessResult {
  canAccessAdmin: boolean;
  loading: boolean;
}

export const useAdminAccess = (userId?: string): UseAdminAccessResult => {
  const [canAccessAdmin, setCanAccessAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId) {
      setCanAccessAdmin(false);
      setLoading(false);
      return;
    }

    let isMounted = true;

    const checkAccess = async () => {
      setLoading(true);

      const [adminRes, modRes, editorRes] = await Promise.all([
        supabase.rpc("has_role", { _user_id: userId, _role: "admin" }),
        supabase.rpc("has_role", { _user_id: userId, _role: "moderator" }),
        supabase.rpc("has_role", { _user_id: userId, _role: "editor" as any }),
      ]);

      if (!isMounted) return;

      const hasAccess = Boolean(adminRes.data || modRes.data || editorRes.data);
      setCanAccessAdmin(hasAccess);
      setLoading(false);
    };

    checkAccess();

    return () => {
      isMounted = false;
    };
  }, [userId]);

  return { canAccessAdmin, loading };
};
