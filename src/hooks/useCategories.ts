import { useQuery } from "@tanstack/react-query";
import { CATEGORIES, fetchCategories } from "@/lib/gym";

export function useCategories() {
  const q = useQuery({ queryKey: ["categories"], queryFn: fetchCategories, staleTime: 60_000 });
  const names = q.data ? q.data.map((c) => c.name) : q.isError ? [...CATEGORIES] : [];
  return { categories: q.data ?? [], names, isError: q.isError };
}
