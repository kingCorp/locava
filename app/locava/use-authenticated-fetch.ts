import { useCallback } from "react";
import { useRouter } from "next/navigation";

export function useAuthenticatedFetch() {
  const router = useRouter();
  return useCallback(async (input: RequestInfo | URL, init?: RequestInit) => {
    const response = await fetch(input, init);
    if (response.status === 401) {
      router.replace("/login");
      router.refresh();
      throw new Error("Your session has expired.");
    }
    return response;
  }, [router]);
}
