"use client";

import { useState } from "react";
import { Loader2, Search, ArrowRight } from "lucide-react";
import Link from "next/link";

interface SearchResult {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
  image: string | null;
}

function roleLabel(role?: string | null) {
  switch ((role || "").toUpperCase()) {
    case "ADMIN":
      return "Admin";
    case "CREATOR":
      return "Creator";
    case "BACKER":
      return "Backer";
    default:
      return role;
  }
}

function roleBadgeClass(role?: string | null) {
  switch ((role || "").toUpperCase()) {
    case "ADMIN":
      return "bg-tblue/10 text-tblue";
    case "CREATOR":
      return "bg-pgreen/10 text-pgreen";
    default:
      return "bg-cream text-dblue";
  }
}

export default function UserSearchForm() {
  const [searchQuery, setSearchQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const query = searchQuery.trim();
    if (query.length < 2) {
      setError("Enter at least 2 characters.");
      setResults([]);
      setSearched(true);
      return;
    }

    setIsLoading(true);
    setSearched(true);
    setError(null);

    try {
      const response = await fetch(`/api/users/search?query=${encodeURIComponent(query)}`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error("Could not search users right now");
      }

      setResults(data.users || []);
    } catch (error) {
      console.error("Search error:", error);
      setError("Could not search users right now. Please try again later.");
      setResults([]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-3xl text-left">
      <form onSubmit={handleSearch} className="glass rounded-3xl p-4 shadow-soft sm:p-5">
        <label htmlFor="user-search" className="sr-only">
          Search by name or user code
        </label>
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
            <input
              id="user-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Display name or user code..."
              autoComplete="off"
              className="h-12 w-full rounded-2xl border border-white/70 bg-white/80 pl-12 pr-4 text-base text-dblue outline-none transition placeholder:text-gray-400 focus:border-pgreen/40 focus:ring-2 focus:ring-pgreen/20"
            />
          </div>
          <button
            type="submit"
            disabled={isLoading || !searchQuery.trim()}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-pgreen to-fgreen px-7 font-bold text-white transition hover:shadow-lg hover:shadow-green-200 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isLoading ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                Searching
              </>
            ) : (
              "Search"
            )}
          </button>
        </div>
      </form>

      {searched && (
        <div className="mt-6 rounded-3xl bg-white/80 p-5 shadow-soft backdrop-blur sm:p-6">
          <div className="mb-5 flex items-end justify-between gap-3">
            <div>
              <h2 className="font-display font-bold text-xl text-dblue">Results</h2>
              <p className="text-sm text-gray-500">
                {results.length > 0
                  ? `${results.length} matching users`
                  : "No matching results"}
              </p>
            </div>
          </div>

          {error ? (
            <div className="rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          ) : results.length > 0 ? (
            <div className="space-y-3">
              {results.map((user) => (
                <Link
                  key={user.id}
                  href={`/profile/${user.id}`}
                  className="group flex items-center gap-4 rounded-2xl border border-pgreen/10 bg-cream/60 p-4 transition hover:-translate-y-0.5 hover:border-pgreen/25 hover:bg-white hover:shadow-soft"
                >
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-pgreen to-fgreen font-display text-lg font-bold text-white shadow-sm">
                    {user.image ? (
                      <img src={user.image} alt={user.name || "User"} className="h-full w-full object-cover" />
                    ) : (
                      user.name?.[0]?.toUpperCase() || "?"
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-semibold text-dblue transition group-hover:text-pgreen">
                      {user.name || "Anonymous user"}
                    </div>
                    {user.email ? <div className="truncate text-sm text-gray-500">{user.email}</div> : null}
                  </div>
                  <span className={`hidden rounded-full px-3 py-1 text-xs font-bold sm:inline ${roleBadgeClass(user.role)}`}>
                    {roleLabel(user.role)}
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-gray-300 transition group-hover:translate-x-0.5 group-hover:text-pgreen" />
                </Link>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-pgreen/20 bg-cream/50 px-6 py-12 text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-white shadow-sm">
                <Search className="h-6 w-6 text-pgreen" />
              </div>
              <h3 className="font-display font-bold text-dblue">No matching people</h3>
              <p className="mx-auto mt-2 max-w-md text-sm text-gray-500">
                Try another display name or user code.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
