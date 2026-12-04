'use client';

import { useEffect, useMemo, useState } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Archive, Eye, Search, Star } from 'lucide-react';
import { toast } from 'sonner';
import BlogReviewActions from '@/components/admin/BlogReviewActions';

type Counts = {
  PENDING_REVIEW: number;
  PUBLISHED: number;
  REJECTED: number;
  DRAFT: number;
  SLA_OVERDUE: number;
};

const TYPE_LABELS: Record<string, string> = {
  PLATFORM: 'Platform',
  ANNOUNCEMENT: 'Notifications',
  STORY: 'Story',
  IMPACT_REPORT: 'Impact',
  CAMPAIGN_UPDATE: 'Update campaign',
};

export default function AdminBlogPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [posts, setPosts] = useState<any[]>([]);
  const [counts, setCounts] = useState<Counts>({
    PENDING_REVIEW: 0,
    PUBLISHED: 0,
    REJECTED: 0,
    DRAFT: 0,
    SLA_OVERDUE: 0,
  });
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('PENDING_REVIEW');
  const [type, setType] = useState('all');
  const [q, setQ] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [selected, setSelected] = useState<string[]>([]);
  const [rejecting, setRejecting] = useState<{ ids: string[]; title: string } | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const limit = 20;

  useEffect(() => {
    if (status === 'unauthenticated') router.push('/auth/login');
    else if (status === 'authenticated') {
      if ((session?.user as any)?.role !== 'ADMIN' && !(session?.user as any)?.isAdmin) {
        router.push('/');
        return;
      }
      fetchPosts();
    }
  }, [status, filter, type, query, page, session]);

  const fetchPosts = async () => {
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(limit),
        ...(filter !== 'all' && { status: filter }),
        ...(type !== 'all' && { type }),
        ...(query && { q: query }),
        sort: filter === 'PENDING_REVIEW' ? 'oldest' : 'newest',
      });
      const res = await fetch(`/api/admin/blog/posts?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setPosts(data.posts);
        setTotal(data.total || 0);
        if (data.counts) setCounts(data.counts);
        setSelected([]);
      }
    } catch (error) {
      console.error('Failed to fetch posts:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleBulk = async (nextStatus: string, reason?: string, ids = selected) => {
    if (ids.length === 0) return;
    try {
      setSubmitting(true);
      const res = await fetch('/api/admin/blog/posts/bulk', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids, status: nextStatus, reason }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not update');
      toast.success(`Processed ${data.updated || ids.length} post`);
      setRejecting(null);
      setRejectReason('');
      fetchPosts();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Something went wrong');
    } finally {
      setSubmitting(false);
    }
  };

  const handleArchive = async (id: string) => {
    try {
      setSubmitting(true);
      const res = await fetch(`/api/admin/blog/posts/${id}/review`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'ARCHIVED', reason: 'Remove post from the public page' }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Could not archive');
      }
      toast.success('Post removed / archived');
      fetchPosts();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Something went wrong');
    } finally {
      setSubmitting(false);
    }
  };

  const allSelected = posts.length > 0 && selected.length === posts.length;
  const pages = Math.max(1, Math.ceil(total / limit));
  const filters = useMemo(
    () => [
      ['PENDING_REVIEW', `Awaiting review (${counts.PENDING_REVIEW})`],
      ['PUBLISHED', 'Published'],
      ['REJECTED', 'Rejected'],
      ['DRAFT', 'Draft'],
      ['all', 'All'],
    ],
    [counts]
  );

  if (status === 'loading' || loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-b-2 border-pgreen" />
          <p className="text-gray-600">Loading editorial queue...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50/50 px-6 py-12">
      <div className="mx-auto max-w-7xl">
        <h1 className="mb-2 text-4xl font-black text-gray-900">Editorial queue</h1>
        <p className="mb-8 font-medium text-gray-400">
          Draft → Awaiting review → Publish / Reject. Posts older than 24 hours are flagged for SLA.
        </p>
        <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-5">
          <div className="rounded-2xl bg-amber-50 px-4 py-3 text-amber-800">
            <div className="text-xs font-medium uppercase">Pending review</div>
            <div className="text-2xl font-black">{counts.PENDING_REVIEW}</div>
          </div>
          <div className="rounded-2xl bg-red-50 px-4 py-3 text-red-800">
            <div className="text-xs font-medium uppercase">Over 24 hours</div>
            <div className="text-2xl font-black">{counts.SLA_OVERDUE}</div>
          </div>
          <div className="rounded-2xl bg-emerald-50 px-4 py-3 text-emerald-800">
            <div className="text-xs font-medium uppercase">Publishing</div>
            <div className="text-2xl font-black">{counts.PUBLISHED}</div>
          </div>
          <div className="rounded-2xl bg-rose-50 px-4 py-3 text-rose-800">
            <div className="text-xs font-medium uppercase">Reject</div>
            <div className="text-2xl font-black">{counts.REJECTED}</div>
          </div>
          <div className="rounded-2xl bg-slate-100 px-4 py-3 text-slate-700">
            <div className="text-xs font-medium uppercase">Draft</div>
            <div className="text-2xl font-black">{counts.DRAFT}</div>
          </div>
        </div>
        <form
          className="mb-4 flex flex-wrap gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            setPage(1);
            setQuery(q.trim());
          }}
        >
          <div className="relative min-w-[240px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              value={q}
              onChange={(event) => setQ(event.target.value)}
              placeholder="Search title, slug, or author"
              className="w-full rounded-full border border-gray-300 bg-white py-2 pl-9 pr-4 text-sm"
            />
          </div>
          <select
            value={type}
            onChange={(event) => {
              setType(event.target.value);
              setPage(1);
            }}
            className="rounded-full border border-gray-300 bg-white px-4 py-2 text-sm"
          >
            <option value="all">All types</option>
            {Object.entries(TYPE_LABELS).map(([key, label]) => (
              <option key={key} value={key}>{label}</option>
            ))}
          </select>
          <button type="submit" className="rounded-full bg-gray-900 px-4 py-2 text-sm font-semibold text-white">
            Search
          </button>
        </form>
        <div className="mb-4 flex flex-wrap gap-2">
          {filters.map(([key, label]) => (
            <button
              key={key}
              onClick={() => {
                setFilter(key);
                setPage(1);
              }}
              className={`rounded-full px-4 py-2 text-sm font-medium ${
                filter === key ? 'bg-pgreen text-white' : 'border border-gray-300 bg-white text-gray-700'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        {selected.length > 0 && (
          <div className="mb-4 flex flex-wrap items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm">
            <span className="font-semibold text-amber-900">{selected.length} posts selected</span>
            <button
              className="rounded-full bg-emerald-600 px-3 py-1 text-xs font-bold text-white disabled:opacity-50"
              disabled={submitting}
              onClick={() => handleBulk('PUBLISHED')}
            >
              Bulk approve
            </button>
            <button
              className="rounded-full bg-red-600 px-3 py-1 text-xs font-bold text-white disabled:opacity-50"
              disabled={submitting}
              onClick={() => setRejecting({ ids: selected, title: `${selected.length} posts selected` })}
            >
              Reject in bulk
            </button>
            <button className="text-xs text-gray-500" onClick={() => setSelected([])}>Deselect</button>
          </div>
        )}
        <div className="overflow-hidden rounded-lg bg-white shadow">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={(event) => setSelected(event.target.checked ? posts.map((post) => post.id) : [])}
                  />
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Post</th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Author</th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Type</th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Status</th>
                <th className="px-6 py-3 text-right text-xs font-medium uppercase text-gray-500">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 bg-white">
              {posts.map((post) => (
                <tr key={post.id} className={post.slaOverdue ? 'bg-red-50/60' : ''}>
                  <td className="px-4 py-4">
                    <input
                      type="checkbox"
                      checked={selected.includes(post.id)}
                      onChange={(event) =>
                        setSelected((current) =>
                          event.target.checked ? [...current, post.id] : current.filter((id) => id !== post.id)
                        )
                      }
                    />
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2 text-sm font-medium text-gray-900">
                      {post.isFeatured && <Star className="h-4 w-4 fill-amber-400 text-amber-400" />}
                      {post.title}
                    </div>
                    <div className="text-sm text-gray-500">{post.slug}</div>
                    {post.slaOverdue && (
                      <div className="mt-1 text-xs font-semibold text-red-600">Overdue by {Math.round(post.slaHours)} hours</div>
                    )}
                    {post.scheduledAt && new Date(post.scheduledAt).getTime() > Date.now() && (
                      <div className="mt-1 text-xs text-blue-600">
                        Scheduled: {new Date(post.scheduledAt).toLocaleString('vi-VN')}
                      </div>
                    )}
                    {post.rejectionReason && <div className="mt-1 text-xs text-red-600">Reason: {post.rejectionReason}</div>}
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-sm text-gray-900">{post.author?.name || 'Anonymous'}</div>
                    <div className="text-sm text-gray-500">{post.author?.email}</div>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500">{TYPE_LABELS[post.type] || post.type}</td>
                  <td className="px-6 py-4">
                    <span className="rounded-full bg-gray-100 px-2 py-1 text-xs font-semibold">{post.status}</span>
                  </td>
                  <td className="px-6 py-4 text-right text-sm font-medium">
                    <div className="flex justify-end gap-2">
                      <Link
                        href={`/dashboard/admin/blog/${post.id}`}
                        className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-600"
                      >
                        <Eye className="h-3.5 w-3.5" /> View
                      </Link>
                      {post.status === 'PENDING_REVIEW' && (
                        <BlogReviewActions
                          postId={post.id}
                          featured={post.isFeatured}
                          onDone={fetchPosts}
                          onReject={() => setRejecting({ ids: [post.id], title: post.title })}
                        />
                      )}
                      {post.status === 'PUBLISHED' && (
                        <button
                          onClick={() => handleArchive(post.id)}
                          className="text-gray-500"
                          title="Remove post"
                          disabled={submitting}
                        >
                          <Archive className="h-5 w-5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {posts.length === 0 && <div className="py-12 text-center text-gray-500">No posts</div>}
        </div>
        {pages > 1 && (
          <div className="mt-4 flex justify-end gap-2 text-sm">
            <button disabled={page <= 1} onClick={() => setPage((value) => value - 1)} className="rounded-full border px-3 py-1 disabled:opacity-40">
              Previous
            </button>
            <span className="px-2 py-1 text-gray-500">Page {page}/{pages}</span>
            <button disabled={page >= pages} onClick={() => setPage((value) => value + 1)} className="rounded-full border px-3 py-1 disabled:opacity-40">
              Next
            </button>
          </div>
        )}
      </div>
      {rejecting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-bold text-gray-900">Reject post</h2>
            <p className="mt-1 text-sm text-gray-500">{rejecting.title}</p>
            <textarea
              value={rejectReason}
              onChange={(event) => setRejectReason(event.target.value)}
              rows={4}
              className="mt-4 w-full rounded-xl border border-gray-300 px-3 py-2 text-sm"
              placeholder="Enter a reason so the author can revise and resubmit for review"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" className="rounded-full border px-4 py-2 text-sm" onClick={() => setRejecting(null)} disabled={submitting}>
                Cancel
              </button>
              <button
                type="button"
                className="rounded-full bg-red-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                disabled={submitting || !rejectReason.trim()}
                onClick={() => handleBulk('REJECTED', rejectReason.trim(), rejecting.ids)}
              >
                Reject
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
