'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { toast } from 'sonner';
import { ProductionEditor } from '@/components/editor/ProductionEditor';
import { ImageUpload } from '@/components/shared/ImageUpload';
import { SharePreview } from '@/components/shared/SharePreview';
import { isEditorialBlogType } from '@/lib/blog/blog-policy';
import QuickAiWriter from '@/components/ai/QuickAiWriter';
import { parseCampaignHeadline } from '@/lib/ai/quick-assist';

export default function BlogEditorPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: session, status } = useSession();

  const campaignId = searchParams.get('campaignId');
  const slugParam = searchParams.get('slug');
  const isAdmin = !!(session?.user as any)?.isAdmin || (session?.user as any)?.role === 'ADMIN';

  const [formData, setFormData] = useState({
    title: '',
    excerpt: '',
    content: '',
    coverImage: '',
    type: campaignId ? 'CAMPAIGN_UPDATE' : 'STORY',
    visibility: 'PUBLIC',
    categoryIds: [] as string[],
    tags: [] as string[],
    status: 'DRAFT',
    projectId: null as string | null,
    campaignId: undefined as string | undefined,
    scheduledAt: '',
    rejectionReason: '' as string | null,
  });
  const [currentSlug, setCurrentSlug] = useState<string | null>(slugParam);
  const [loading, setLoading] = useState(false);
  const [loadingPost, setLoadingPost] = useState(!!slugParam);
  const [categories, setCategories] = useState<any[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [campaigns, setCampaigns] = useState<any[]>([]);

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth/signin');
    }
  }, [status, router]);

  useEffect(() => {
    fetchCategories();
    fetchProjectsAndCampaigns();
  }, []);

  useEffect(() => {
    if (!slugParam) return;
    const load = async () => {
      try {
        const res = await fetch(`/api/blog/posts/${slugParam}`);
        if (!res.ok) throw new Error('Could not load post');
        const post = await res.json();
        setCurrentSlug(post.slug);
        setFormData({
          title: post.title || '',
          excerpt: post.excerpt || '',
          content: post.content || '',
          coverImage: post.coverImage || '',
          type: post.type || 'STORY',
          visibility: post.visibility || 'PUBLIC',
          categoryIds: (post.categories || []).map((category: any) => category.id),
          tags: (post.tags || []).map((tag: any) => tag.name),
          status: post.status || 'DRAFT',
          projectId: post.projectId || null,
          campaignId: post.campaignId || undefined,
          scheduledAt: post.scheduledAt ? new Date(post.scheduledAt).toISOString().slice(0, 16) : '',
          rejectionReason: post.rejectionReason || '',
        });
      } catch (error: any) {
        toast.error(error.message || 'Could not load post');
      } finally {
        setLoadingPost(false);
      }
    };
    load();
  }, [slugParam]);

  const fetchProjectsAndCampaigns = async () => {
    try {
      const [projectsRes, rewardsRes] = await Promise.all([
        fetch('/api/projects?limit=100'),
        fetch('/api/rewards/my'),
      ]);
      if (projectsRes.ok) {
        const data = await projectsRes.json();
        setProjects(data.data || []);
      }
      if (rewardsRes.ok) {
        const data = await rewardsRes.json();
        const seen = new Set<string>();
        const items: any[] = [];
        const addCampaigns = (list: any[]) =>
          (list || []).forEach((p: any) =>
            (p.campaigns || []).forEach((c: any) => {
              if (!seen.has(c.id)) {
                seen.add(c.id);
                items.push({ ...c, projectTitle: p.title || p.name });
              }
            })
          );
        addCampaigns(data.campaigns || []);
        addCampaigns(data.projectsWithCampaigns || []);
        setCampaigns(items);
      }
    } catch (error) {
      console.error('Failed to fetch projects/campaigns:', error);
    }
  };

  const fetchCategories = async () => {
    try {
      const res = await fetch('/api/blog/categories');
      if (res.ok) {
        const data = await res.json();
        setCategories(data);
      }
    } catch (error) {
      console.error('Failed to fetch categories:', error);
    }
  };

  const payload = () => ({
    ...formData,
    campaignId: campaignId || formData.campaignId || undefined,
    projectId: formData.projectId || undefined,
    scheduledAt: formData.scheduledAt ? new Date(formData.scheduledAt).toISOString() : null,
  });

  const saveDraft = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    try {
      if (currentSlug) {
        const res = await fetch(`/api/blog/posts/${currentSlug}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload()),
        });
        if (!res.ok) {
          const error = await res.json();
          throw new Error(error.error || 'Could not save the draft');
        }
        const post = await res.json();
        setCurrentSlug(post.slug);
        toast.success('Draft saved');
      } else {
        const res = await fetch('/api/blog/posts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...payload(), status: 'DRAFT' }),
        });
        if (!res.ok) {
          const error = await res.json();
          throw new Error(error.error || 'Could not save the draft');
        }
        const post = await res.json();
        setCurrentSlug(post.slug);
        setFormData((current) => ({ ...current, status: post.status }));
        toast.success('Draft saved');
        router.replace(`/blog/editor?slug=${post.slug}`);
      }
    } catch (error: any) {
      toast.error(error.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  const submitForReview = async () => {
    setLoading(true);
    try {
      let slug = currentSlug;
      if (!slug) {
        const res = await fetch('/api/blog/posts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...payload(), status: 'PUBLISHED' }),
        });
        if (!res.ok) {
          const error = await res.json();
          throw new Error(error.error || 'Could not submit the post');
        }
        const post = await res.json();
        slug = post.slug;
        if (post.status === 'PENDING_REVIEW') {
          toast.success('Post sent to the review queue');
        } else {
          toast.success('Post published');
        }
        router.push(post.status === 'PUBLISHED' ? `/blog/${post.slug}` : '/blog/my-posts');
        return;
      }

      const updateRes = await fetch(`/api/blog/posts/${slug}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload()),
      });
      if (!updateRes.ok) {
        const error = await updateRes.json();
        throw new Error(error.error || 'Could not save the post');
      }
      const publishRes = await fetch(`/api/blog/posts/${slug}/publish`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scheduledAt: payload().scheduledAt }),
      });
      const publishData = await publishRes.json().catch(() => ({}));
      if (!publishRes.ok) throw new Error(publishData.error || 'Could not publish');
      if (publishData.status === 'PENDING_REVIEW') {
        toast.success(formData.status === 'REJECTED' ? 'Resubmitted for review' : 'Post sent to the review queue');
        router.push('/blog/my-posts');
      } else {
        toast.success('Post published');
        router.push(`/blog/${slug}`);
      }
    } catch (error: any) {
      toast.error(error.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  const withdraw = async () => {
    if (!currentSlug) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/blog/posts/${currentSlug}/withdraw`, { method: 'PATCH' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not unpublish the post');
      setFormData((current) => ({ ...current, status: 'DRAFT' }));
      toast.success('Post moved back to draft');
    } catch (error: any) {
      toast.error(error.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  const needsReview = !isAdmin && isEditorialBlogType(formData.type);
  const publishLabel = needsReview
    ? formData.status === 'REJECTED'
      ? 'Edit and resubmit for review'
      : 'Submit for review'
    : 'Publishing';

  if (status === 'loading' || loadingPost) {
    return <div className="flex min-h-screen items-center justify-center">Loading...</div>;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
        <h1 className="mb-8 text-3xl font-bold text-gray-900">
          {currentSlug ? 'Edit post' : campaignId ? 'Write a campaign update' : 'Create new post'}
        </h1>

        {formData.status === 'REJECTED' && formData.rejectionReason && (
          <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            This post was rejected. Reason: {formData.rejectionReason}. Edit the content and submit it for review again.
          </div>
        )}
        {formData.status === 'PENDING_REVIEW' && (
          <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            This post is waiting for an admin review. You can edit it or withdraw it to a draft.
          </div>
        )}

        <form onSubmit={saveDraft} className="space-y-6">
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Title <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-transparent focus:ring-2 focus:ring-blue-500"
              placeholder="Enter a post title..."
            />
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">Project (optional)</label>
              <select
                value={formData.projectId || ''}
                onChange={(e) => setFormData({ ...formData, projectId: e.target.value || null })}
                className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 focus:border-transparent focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Not linked to a project</option>
                {projects.map((p: any) => (
                  <option key={p.id} value={p.id}>{p.title}</option>
                ))}
              </select>
              <p className="mt-1 text-xs text-gray-500">A post can stand on its own and belong to no project.</p>
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">Related campaign (optional)</label>
              <select
                value={formData.campaignId || campaignId || ''}
                onChange={(e) => setFormData({ ...formData, campaignId: e.target.value || undefined })}
                className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 focus:border-transparent focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Not linked to a campaign</option>
                {campaigns.map((c: any) => (
                  <option key={c.id} value={c.id}>
                    {c.title}{c.projectTitle ? ` • ${c.projectTitle}` : (c.project?.title ? ` • ${c.project.title}` : '')}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-xs text-gray-500">A blog post can be linked to a campaign so they appear together.</p>
            </div>
          </div>

          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <label className="block text-sm font-medium text-gray-700">Summary</label>
              <QuickAiWriter
                task="blog-headline"
                defaultTitle={formData.title}
                defaultBrief={formData.excerpt || formData.content}
                label="AI gợi ý tiêu đề + tóm tắt"
                onApply={(text) => {
                  const parsed = parseCampaignHeadline(text);
                  setFormData((current) => ({
                    ...current,
                    title: parsed.title || current.title,
                    excerpt: parsed.tagline || current.excerpt,
                  }));
                }}
              />
            </div>
            <textarea
              value={formData.excerpt}
              onChange={(e) => setFormData({ ...formData, excerpt: e.target.value })}
              rows={3}
              className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-transparent focus:ring-2 focus:ring-blue-500"
              placeholder="A short summary of the post..."
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Content <span className="text-red-500">*</span>
            </label>
            <ProductionEditor
              content={formData.content}
              onChange={(content) => setFormData({ ...formData, content })}
              config={{
                placeholder: 'Write your post...',
                maxLength: 10000,
              }}
            />
            <div className="mt-2 flex justify-end">
              <QuickAiWriter
                task="blog"
                defaultTitle={formData.title}
                onApply={(content) => setFormData((current) => ({ ...current, content }))}
                label="AI viết bài"
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">Cover image</label>
            <ImageUpload
              value={formData.coverImage}
              onChange={(url) => setFormData({ ...formData, coverImage: url })}
            />
            <p className="mt-1 text-xs text-gray-500">Choose a striking photo to draw readers in.</p>
          </div>

          <SharePreview
            title={formData.title}
            description={formData.excerpt || formData.content}
            image={formData.coverImage}
            path={`/blog/${currentSlug || 'bai-viet'}`}
          />

          {!campaignId && (
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">Post type</label>
              <select
                value={formData.type}
                onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-transparent focus:ring-2 focus:ring-blue-500"
              >
                {isAdmin && (
                  <>
                    <option value="PLATFORM">Platform news</option>
                    <option value="ANNOUNCEMENT">Notifications</option>
                  </>
                )}
                <option value="STORY">Personal story</option>
                <option value="IMPACT_REPORT">Impact report</option>
              </select>
            </div>
          )}

          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">Visibility</label>
            <select
              value={formData.visibility}
              onChange={(e) => setFormData({ ...formData, visibility: e.target.value })}
              className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-transparent focus:ring-2 focus:ring-blue-500"
            >
              <option value="PUBLIC">Public</option>
              <option value="BACKERS_ONLY">Supporters only</option>
              <option value="MEMBERS:BLOG">Members · new posts</option>
              <option value="MEMBERS:EARLY">Members · preview</option>
              <option value="MEMBERS:BEHIND">Members · behind the scenes</option>
              <option value="MEMBERS:ARCHIVE">Members · post archive</option>
              <option value="MEMBERS:CAMPAIGN">Members · campaign updates</option>
              <option value="PRIVATE">Private</option>
            </select>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">Publish schedule (optional)</label>
            <input
              type="datetime-local"
              value={formData.scheduledAt}
              onChange={(e) => setFormData({ ...formData, scheduledAt: e.target.value })}
              className="w-full rounded-lg border border-gray-300 px-4 py-2"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">Tags (comma-separated)</label>
            <input
              type="text"
              value={formData.tags.join(', ')}
              onChange={(e) => setFormData({
                ...formData,
                tags: e.target.value.split(',').map((t) => t.trim()).filter((t) => t),
              })}
              className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-transparent focus:ring-2 focus:ring-blue-500"
              placeholder="tag1, tag2, tag3"
            />
          </div>

          <div className="flex flex-wrap gap-4">
            <button
              type="submit"
              disabled={loading}
              className="rounded-lg bg-gray-600 px-6 py-3 text-white hover:bg-gray-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? 'Saving...' : 'Save as draft'}
            </button>
            <button
              type="button"
              onClick={submitForReview}
              disabled={loading}
              className="rounded-lg bg-blue-600 px-6 py-3 text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? 'Sending...' : publishLabel}
            </button>
            {formData.status === 'PENDING_REVIEW' && currentSlug && (
              <button
                type="button"
                onClick={withdraw}
                disabled={loading}
                className="rounded-lg border border-amber-300 bg-white px-6 py-3 text-amber-800 hover:bg-amber-50 disabled:opacity-50"
              >
                Withdraw from the queue
              </button>
            )}
            <button
              type="button"
              onClick={() => router.back()}
              className="rounded-lg border border-gray-300 bg-white px-6 py-3 text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
