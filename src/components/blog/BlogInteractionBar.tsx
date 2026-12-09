'use client';

import { useState } from 'react';
import { Bookmark, Eye } from 'lucide-react';
import StylizedHeart from '@/components/shared/StylizedHeart';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { ShareButton } from '@/components/seo/ShareButton';
import ReportButton from '@/components/report/ReportButton';

interface BlogInteractionBarProps {
  slug: string;
  postId: string;
  postTitle: string;
  postExcerpt?: string | null;
  initialLikeCount: number;
  initialIsLiked: boolean;
  initialIsBookmarked: boolean;
  viewCount: number;
}

export function BlogInteractionBar({
  slug,
  postId,
  postTitle,
  postExcerpt,
  initialLikeCount,
  initialIsLiked,
  initialIsBookmarked,
  viewCount,
}: BlogInteractionBarProps) {
  const { data: session } = useSession();
  const router = useRouter();

  const [likeCount, setLikeCount] = useState(initialLikeCount);
  const [isLiked, setIsLiked] = useState(initialIsLiked);
  const [isBookmarked, setIsBookmarked] = useState(initialIsBookmarked);
  const [likeLoading, setLikeLoading] = useState(false);
  const [bookmarkLoading, setBookmarkLoading] = useState(false);

  const handleLike = async () => {
    if (!session?.user) {
      toast.error('Log in to like this post');
      router.push('/auth/login');
      return;
    }
    if (likeLoading) return;
    setLikeLoading(true);
    setIsLiked((prev) => !prev);
    setLikeCount((prev) => prev + (isLiked ? -1 : 1));
    try {
      const res = await fetch(`/api/blog/posts/${slug}/like`, { method: 'POST' });
      if (!res.ok) {
        setIsLiked((prev) => !prev);
        setLikeCount((prev) => prev + (isLiked ? 1 : -1));
        const data = await res.json().catch(() => ({}));
        toast.error(data.error || 'Could not like the post');
      } else {
        const data = await res.json();
        setIsLiked(data.liked);
      }
    } catch {
      setIsLiked((prev) => !prev);
      setLikeCount((prev) => prev + (isLiked ? 1 : -1));
      toast.error('Something went wrong');
    } finally {
      setLikeLoading(false);
    }
  };

  const handleBookmark = async () => {
    if (!session?.user) {
      toast.error('Log in to save this post');
      router.push('/auth/login');
      return;
    }
    if (bookmarkLoading) return;
    setBookmarkLoading(true);
    setIsBookmarked((prev) => !prev);
    try {
      const res = await fetch(`/api/blog/posts/${slug}/bookmark`, { method: 'POST' });
      if (!res.ok) {
        setIsBookmarked((prev) => !prev);
        const data = await res.json().catch(() => ({}));
        toast.error(data.error || 'Could not save the post');
      } else {
        const data = await res.json();
        setIsBookmarked(data.bookmarked);
        toast.success(data.bookmarked ? 'Post saved' : 'Removed from saved');
      }
    } catch {
      setIsBookmarked((prev) => !prev);
      toast.error('Something went wrong');
    } finally {
      setBookmarkLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-between border-y border-gray-200 py-4">
      <div className="flex items-center gap-6 text-sm text-gray-600">
        <div className="flex items-center gap-1.5">
          <Eye className="w-4 h-4 text-tblue" />
          <span>{viewCount} views</span>
        </div>
        <div className="flex items-center gap-1.5">
          <StylizedHeart filled className="w-4 h-4" />
          <span>{likeCount} likes</span>
        </div>
      </div>

      <div className="flex items-center gap-1">
        <button
          onClick={handleLike}
          disabled={likeLoading}
          title={isLiked ? 'Unlike' : 'Like'}
          className={`rounded-full p-2 transition-colors ${
            isLiked
              ? 'bg-pgreen/10 text-pgreen hover:bg-pgreen/20'
              : 'hover:bg-gray-100 text-gray-600'
          } disabled:opacity-50`}
        >
          <StylizedHeart filled={isLiked} className="w-5 h-5" />
        </button>

        <button
          onClick={handleBookmark}
          disabled={bookmarkLoading}
          title={isBookmarked ? 'Unsave' : 'Save post'}
          className={`rounded-full p-2 transition-colors ${
            isBookmarked
              ? 'bg-blue-50 text-blue-600 hover:bg-blue-100'
              : 'hover:bg-gray-100 text-gray-600'
          } disabled:opacity-50`}
        >
          <Bookmark
            className="w-5 h-5"
            fill={isBookmarked ? 'currentColor' : 'none'}
            strokeWidth={isBookmarked ? 0 : 2}
          />
        </button>

        <ShareButton
          title={postTitle}
          text={postExcerpt || postTitle}
          path={`/blog/${slug}`}
          className="rounded-full p-2 transition-colors hover:bg-gray-100 text-gray-600"
        />

        <ReportButton
          targetType="BLOG"
          targetId={postId}
          targetTitle={postTitle}
          className="rounded-full p-2 text-gray-600 transition-colors hover:bg-red-50 hover:text-red-600"
          label=""
        />
      </div>
    </div>
  );
}
