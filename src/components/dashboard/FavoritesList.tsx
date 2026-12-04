"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { categoryLabel } from "@/types/taxonomy";

export type FavoriteItem = {
  id: string;
  slug: string;
  title: string;
  description: string;
  imageUrl: string | null;
  category: string;
  currentAmount: number;
  goalAmount: number;
  endDate: string | null;
  creatorName: string;
};

function daysLeft(endDate: string | null) {
  if (!endDate) return "No deadline";
  const days = Math.max(0, Math.ceil((new Date(endDate).getTime() - Date.now()) / 86400000));
  return `${days} days left`;
}

export default function FavoritesList({ initial }: { initial: FavoriteItem[] }) {
  const [favorites, setFavorites] = useState(initial);
  const [busyId, setBusyId] = useState<string | null>(null);

  const removeFavorite = async (item: FavoriteItem) => {
    setBusyId(item.id);
    try {
      const res = await fetch(`/api/campaigns/${item.slug}/follow`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Could not remove from the list");
      setFavorites((current) => current.filter((row) => row.id !== item.id));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not remove from the list");
    } finally {
      setBusyId(null);
    }
  };

  if (favorites.length === 0) {
    return (
      <div className="rounded-2xl border border-gray-200 bg-white p-12 text-center">
        <h3 className="text-xl font-bold text-gray-900 mb-2">No campaigns you follow</h3>
        <p className="text-gray-600 mb-6">When you follow a campaign, it shows up here.</p>
        <Link href="/campaigns" className="font-semibold text-pgreen hover:underline">
          View campaign
        </Link>
      </div>
    );
  }

  return (
    <div className="grid gap-4">
      {favorites.map((item) => {
        const progress = item.goalAmount > 0 ? Math.min(100, Math.round((item.currentAmount / item.goalAmount) * 100)) : 0;
        return (
          <article key={item.id} className="flex flex-col gap-4 rounded-2xl border border-gray-200 bg-white p-4 sm:flex-row">
            {item.imageUrl ? (
              <img src={item.imageUrl} alt="" className="h-32 w-full rounded-xl object-cover sm:w-44" />
            ) : null}
            <div className="min-w-0 flex-1">
              <p className="text-xs text-gray-500">{categoryLabel(item.category)} · {item.creatorName}</p>
              <Link href={`/campaigns/${item.slug}`} className="mt-1 block text-lg font-bold text-gray-900 hover:text-pgreen">
                {item.title}
              </Link>
              <p className="mt-1 line-clamp-2 text-sm text-gray-600">{item.description}</p>
              <p className="mt-2 text-sm text-gray-500">{progress}% of goal · {daysLeft(item.endDate)}</p>
            </div>
            <button
              type="button"
              disabled={busyId === item.id}
              onClick={() => removeFavorite(item)}
              className="self-start text-sm font-semibold text-red-600 hover:underline disabled:opacity-50"
            >
              Unfollow
            </button>
          </article>
        );
      })}
    </div>
  );
}
