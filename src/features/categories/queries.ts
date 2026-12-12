import { useQuery } from "@tanstack/react-query";

import { fetchCategories } from "./api";

export const categoryKeys = {
  all: ["categories"] as const,
};

/** Fixed reference data: never stale within a session. */
export function useCategories() {
  return useQuery({
    queryKey: categoryKeys.all,
    queryFn: () => fetchCategories(),
    staleTime: Infinity,
  });
}
