'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';

export default function AdminBlogReviewPanel({
  postId,
  slug,
  status,
  featured,
  rejectionReason,
  reviewerNote,
  scheduledAt,
}: {
  postId: string;
  slug: string;
  status: string;
  featured: boolean;
  rejectionReason: string;
  reviewerNote: string;
  scheduledAt: string;
}) {
  const router = useRouter();
  const [reason, setReason] = useState('');
  const [note, setNote] = useState(reviewerNote);
  const [schedule, setSchedule] = useState(scheduledAt ? scheduledAt.slice(0, 16) : '');
  const [loading, setLoading] = useState(false);

  const toIso = () => (schedule ? new Date(schedule).toISOString() : null);

  const patch = async (body: Record<string, unknown>, success: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/blog/posts/${postId}/review`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not update');
      toast.success(success);
      router.refresh();
      router.push('/dashboard/admin/blog');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not update');
    } finally {
      setLoading(false);
    }
  };

  return (
    <aside className="h-fit space-y-4 rounded-2xl bg-white p-5 shadow-sm">
      <div>
        <div className="text-xs font-bold uppercase text-gray-400">Status</div>
        <div className="mt-1 text-lg font-black text-gray-900">{status}</div>
      </div>
      {rejectionReason && (
        <div className="rounded-xl bg-red-50 p-3 text-sm text-red-700">Rejection reason: {rejectionReason}</div>
      )}
      <label className="block text-sm font-medium text-gray-700">
        Internal notes
        <textarea
          value={note}
          onChange={(event) => setNote(event.target.value)}
          rows={3}
          className="mt-1 w-full rounded-xl border px-3 py-2 text-sm"
          placeholder="Not shown to the author"
        />
      </label>
      <label className="block text-sm font-medium text-gray-700">
        Publish schedule
        <input
          type="datetime-local"
          value={schedule}
          onChange={(event) => setSchedule(event.target.value)}
          className="mt-1 w-full rounded-xl border px-3 py-2 text-sm"
        />
      </label>
      {status === 'PENDING_REVIEW' && (
        <>
          <button
            disabled={loading}
            onClick={() => patch({ status: 'PUBLISHED', reviewerNote: note, scheduledAt: toIso() }, 'Post approved')}
            className="w-full rounded-full bg-emerald-600 py-2 text-sm font-bold text-white disabled:opacity-50"
          >
            Approve and publish
          </button>
          <textarea
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            rows={3}
            className="w-full rounded-xl border px-3 py-2 text-sm"
            placeholder="Decline reason (required if you decline)"
          />
          <button
            disabled={loading || !reason.trim()}
            onClick={() => patch({ status: 'REJECTED', reason, reviewerNote: note }, 'Post rejected')}
            className="w-full rounded-full bg-red-600 py-2 text-sm font-bold text-white disabled:opacity-50"
          >
            Reject
          </button>
        </>
      )}
      <button
        disabled={loading}
        onClick={() => patch({ isFeatured: !featured, reviewerNote: note }, featured ? 'Unpinned' : 'Pinned as featured')}
        className="w-full rounded-full border py-2 text-sm font-semibold"
      >
        {featured ? 'Unpin from featured' : 'Pin as featured'}
      </button>
      {status === 'PUBLISHED' && (
        <button
          disabled={loading}
          onClick={() => patch({ status: 'ARCHIVED', reason: 'Remove post from the public page', reviewerNote: note }, 'Post removed')}
          className="w-full rounded-full bg-gray-800 py-2 text-sm font-bold text-white disabled:opacity-50"
        >
          Remove from the public site
        </button>
      )}
      <button
        disabled={loading}
        onClick={() => patch({ reviewerNote: note }, 'Note saved')}
        className="w-full rounded-full border py-2 text-sm"
      >
        Save note
      </button>
      <Link href={`/blog/${slug}`} className="block text-center text-sm font-semibold text-pgreen">
        View preview
      </Link>
    </aside>
  );
}
