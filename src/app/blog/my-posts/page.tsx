'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { PlusCircle, Edit, Trash2, Eye } from 'lucide-react';
import { BlogPostResponse } from '@/types/blog.types';
import { BlogCard } from '@/components/blog/BlogCard';
import { toast } from 'sonner';

export default function MyPostsPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [posts, setPosts] = useState<BlogPostResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('all');

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth/signin');
    } else if (status === 'authenticated') {
      fetchMyPosts();
    }
  }, [status, filter]);

  const fetchMyPosts = async () => {
    try {
      const params = new URLSearchParams({
        ...(filter !== 'all' && { status: filter }),
      });
      const res = await fetch(`/api/blog/my-posts?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setPosts(data.posts);
      }
    } catch (error) {
      console.error('Failed to fetch posts:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (slug: string) => {
    if (!confirm('Delete this post?')) return;
    try {
      const res = await fetch(`/api/blog/posts/${slug}`, { method: 'DELETE' });
      if (res.ok) fetchMyPosts();
      else alert('Could not delete the post');
    } catch (error) {
      alert('Something went wrong');
    }
  };

  const withdraw = async (slug: string) => {
    try {
      const res = await fetch(`/api/blog/posts/${slug}/withdraw`, { method: 'PATCH' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not unpublish the post');
      toast.success('Post moved back to draft');
      fetchMyPosts();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Something went wrong');
    }
  };

  const resubmit = async (slug: string) => {
    try {
      const res = await fetch(`/api/blog/posts/${slug}/publish`, { method: 'PATCH' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not submit for review');
      toast.success(data.status === 'PENDING_REVIEW' ? 'Resubmitted for review' : 'Published');
      fetchMyPosts();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Something went wrong');
    }
  };

  if (status === 'loading' || loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-b-2 border-pgreen" />
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      <div className="mx-auto max-w-7xl px-6 py-8">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="font-display mb-2 text-3xl font-bold text-dblue">My posts</h1>
            <p className="text-gray-600">Manage posts you created</p>
          </div>
          <Link href="/blog/editor" className="flex items-center gap-2 rounded-2xl gradient-green px-6 py-3 font-bold text-white transition-all hover:shadow-lg hover:shadow-green-200">
            <PlusCircle className="h-5 w-5" />
            Create new post
          </Link>
        </div>
        <div className="mb-6 flex flex-wrap gap-2">
          <FilterButton active={filter === 'all'} onClick={() => setFilter('all')} label="All" />
          <FilterButton active={filter === 'DRAFT'} onClick={() => setFilter('DRAFT')} label="Draft" />
          <FilterButton active={filter === 'PENDING_REVIEW'} onClick={() => setFilter('PENDING_REVIEW')} label="Pending review" />
          <FilterButton active={filter === 'PUBLISHED'} onClick={() => setFilter('PUBLISHED')} label="Published" />
          <FilterButton active={filter === 'REJECTED'} onClick={() => setFilter('REJECTED')} label="Rejected" />
          <FilterButton active={filter === 'ARCHIVED'} onClick={() => setFilter('ARCHIVED')} label="Archive" />
        </div>
        {posts.length === 0 ? (
          <div className="py-12 text-center">
            <p className="mb-4 text-gray-500">You don't have any posts yet</p>
            <Link href="/blog/editor" className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700">
              <PlusCircle className="h-5 w-5" />
              Create your first post
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {posts.map((post) => (
              <div key={post.id} className="relative">
                <BlogCard post={post} />
                <div className="absolute right-2 top-2 flex gap-2">
                  <Link href={`/blog/${post.slug}`} className="rounded-full bg-white p-2 shadow-md hover:bg-gray-100" title="View">
                    <Eye className="h-4 w-4 text-gray-600" />
                  </Link>
                  <Link href={`/blog/editor?slug=${post.slug}`} className="rounded-full bg-white p-2 shadow-md hover:bg-gray-100" title="Edit">
                    <Edit className="h-4 w-4 text-blue-600" />
                  </Link>
                  <button onClick={() => handleDelete(post.slug)} className="rounded-full bg-white p-2 shadow-md hover:bg-gray-100" title="Delete">
                    <Trash2 className="h-4 w-4 text-red-600" />
                  </button>
                </div>
                <div className="absolute left-2 top-2">
                  <StatusBadge status={post.status} />
                </div>
                {post.status === 'REJECTED' && post.rejectionReason && (
                  <div className="mt-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                    Rejection reason: {post.rejectionReason}
                    <button className="ml-2 font-semibold underline" onClick={() => resubmit(post.slug)}>
                      Resubmit for review
                    </button>
                  </div>
                )}
                {post.status === 'PENDING_REVIEW' && (
                  <div className="mt-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                    Waiting for admin review.
                    <button className="ml-2 font-semibold underline" onClick={() => withdraw(post.slug)}>
                      Withdraw to draft
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function FilterButton({ active, onClick, label }: { active: boolean; onClick: () => void; label: string }) {
  return (
    <button onClick={onClick} className={`rounded-full px-4 py-2 text-sm font-medium transition-colors ${active ? 'bg-pgreen text-white' : 'border border-gray-300 bg-white text-gray-700 hover:bg-gray-100'}`}>
      {label}
    </button>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    DRAFT: 'bg-gray-500 text-white',
    PENDING_REVIEW: 'bg-ebrown text-white',
    PUBLISHED: 'bg-pgreen text-white',
    ARCHIVED: 'bg-gray-400 text-white',
    REJECTED: 'bg-red-600 text-white',
  };
  const labels: Record<string, string> = {
    DRAFT: 'Draft',
    PENDING_REVIEW: 'Pending review',
    PUBLISHED: 'Published',
    ARCHIVED: 'Archive',
    REJECTED: 'Rejected',
  };
  return (
    <span className={`rounded-full px-2 py-1 text-xs font-semibold ${styles[status] || 'bg-gray-500 text-white'}`}>
      {labels[status] || status}
    </span>
  );
}
