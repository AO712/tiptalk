import { useQuery } from "@tanstack/react-query";

import { fetchTipDetail } from "./api";

export const tipKeys = {
  all: ["tips"] as const,
  detail: (id: string) => [...tipKeys.all, "detail", id] as const,
};

export function useTip(id: string | undefined) {
  return useQuery({
    queryKey: tipKeys.detail(id ?? ""),
    queryFn: () => {
      if (!id) throw new Error("A tip id is required.");
      return fetchTipDetail(id);
    },
    enabled: Boolean(id),
  });
}
