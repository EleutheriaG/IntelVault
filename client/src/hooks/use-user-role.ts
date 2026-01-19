import { useQuery } from "@tanstack/react-query";
import type { UserRole, RoleType } from "@shared/schema";

export function useUserRole() {
  const { data, isLoading, error } = useQuery<{ role: RoleType; userRole: UserRole | null }>({
    queryKey: ["/api/user/role"],
    retry: false,
    staleTime: 1000 * 60 * 5,
  });

  return {
    role: data?.role || null,
    userRole: data?.userRole || null,
    isLoading,
    error,
  };
}
