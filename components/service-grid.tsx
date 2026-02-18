"use client";

import { useState, useCallback, useEffect } from "react";
import useSWR from "swr";
import { FilterBar } from "@/components/filter-bar";
import { ServiceCard } from "@/components/service-card";
import { Loader2 } from "lucide-react";

const fetcher = (url: string) => fetch(url).then((r) => r.json());

function buildUrl(filter: string, query: string, page: number) {
  const params = new URLSearchParams();
  if (filter !== "all") params.set("type", filter);
  if (query) params.set("q", query);
  params.set("page", String(page));
  params.set("limit", "12");
  return `/api/services?${params}`;
}

export function ServiceGrid({ searchQuery }: { searchQuery?: string }) {
  const [filter, setFilter] = useState("all");
  const [page, setPage] = useState(1);

  const url = buildUrl(filter, searchQuery || "", page);
  const { data, isLoading } = useSWR(url, fetcher, { keepPreviousData: true });

  const services = data?.services || [];
  const totalPages = data?.pagination?.totalPages || 1;

  // Reset page when filter or search changes
  const handleFilterChange = useCallback((f: string) => {
    setFilter(f);
    setPage(1);
  }, []);

  useEffect(() => {
    setPage(1);
  }, [searchQuery]);

  return (
    <section className="pb-24 pt-8">
      <div className="mx-auto max-w-7xl px-6">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <h2 className="text-lg font-semibold text-foreground">
            {searchQuery ? `Results for "${searchQuery}"` : "Browse Services"}
          </h2>
          <FilterBar activeFilter={filter} onFilterChange={handleFilterChange} />
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-24">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : services.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <p className="text-lg font-medium text-foreground">No services found</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Try a different filter or search term.
            </p>
          </div>
        ) : (
          <>
            <p className="mt-4 text-sm text-muted-foreground">
              {data?.pagination?.total ?? services.length} services available
            </p>

            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {services.map((service: Record<string, unknown>) => (
                <ServiceCard key={service.id as number} service={service as import("@/lib/db").DbService} />
              ))}
            </div>

            {totalPages > 1 && (
              <div className="mt-10 flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page <= 1}
                  className="rounded-lg border border-border bg-card px-4 py-2 text-sm text-foreground transition-colors hover:bg-muted disabled:opacity-40"
                >
                  Previous
                </button>
                <span className="px-3 text-sm text-muted-foreground">
                  {page} / {totalPages}
                </span>
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page >= totalPages}
                  className="rounded-lg border border-border bg-card px-4 py-2 text-sm text-foreground transition-colors hover:bg-muted disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
