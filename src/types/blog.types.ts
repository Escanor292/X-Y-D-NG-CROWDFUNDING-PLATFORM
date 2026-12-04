// ============================================================
// BLOG TYPES - TypeScript Definitions
// ============================================================

export interface BlogContentBlock {
  id: string;
  type: 'paragraph' | 'heading' | 'image' | 'video' | 'code' | 'quote' | 'list' | 'embed';
  data: Record<string, any>;
}

export interface BlogMedia {
  type: 'image' | 'video' | 'file';
  url: string;
  alt?: string;
  caption?: string;
  width?: number;
  height?: number;
}

export interface BlogTableOfContents {
  id: string;
  text: string;
  level: number;
}

export interface BlogContent {
  _id?: string;
  postId: string;
  format: 'markdown' | 'html' | 'rich_json';
  content?: string;
  richContent?: {
    blocks: BlogContentBlock[];
  };
  tableOfContents?: BlogTableOfContents[];
  media?: BlogMedia[];
  wordCount: number;
  readingTimeMinutes: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface BlogDraft {
  _id?: string;
  postId: string;
  authorId: string;
  titleSnapshot?: string;
  excerptSnapshot?: string;
  contentSnapshot?: string;
  richContentSnapshot?: {
    blocks: BlogContentBlock[];
  };
  autosavedAt: Date;
}

export interface BlogVersion {
  _id?: string;
  postId: string;
  versionNumber: number;
  authorId: string;
  titleSnapshot?: string;
  excerptSnapshot?: string;
  contentSnapshot?: string;
  richContentSnapshot?: {
    blocks: BlogContentBlock[];
  };
  changeNote?: string;
  createdAt: Date;
}

export interface BlogViewLog {
  _id?: string;
  postId: string;
  userId?: string;
  ip?: string;
  userAgent?: string;
  viewedAt: Date;
}

export interface CreateBlogPostRequest {
  title: string;
  excerpt?: string;
  content?: string;
  richContent?: {
    blocks: BlogContentBlock[];
  };
  coverImage?: string;
  type: 'PLATFORM' | 'CAMPAIGN_UPDATE' | 'ANNOUNCEMENT' | 'STORY' | 'IMPACT_REPORT';
  campaignId?: string;
  projectId?: string | null;
  visibility: 'PUBLIC' | 'BACKERS_ONLY' | 'OWNER_ONLY' | 'PRIVATE' | 'MEMBERS' | `MEMBERS:${string}`;
  categoryIds?: string[];
  tags?: string[];
  status?: 'DRAFT' | 'PENDING_REVIEW' | 'PUBLISHED';
  scheduledAt?: string | Date | null;
}

export interface UpdateBlogPostRequest {
  title?: string;
  excerpt?: string;
  content?: string;
  richContent?: {
    blocks: BlogContentBlock[];
  };
  coverImage?: string;
  type?: 'PLATFORM' | 'CAMPAIGN_UPDATE' | 'ANNOUNCEMENT' | 'STORY' | 'IMPACT_REPORT';
  projectId?: string | null;
  visibility?: 'PUBLIC' | 'BACKERS_ONLY' | 'OWNER_ONLY' | 'PRIVATE' | 'MEMBERS' | `MEMBERS:${string}`;
  categoryIds?: string[];
  tags?: string[];
  scheduledAt?: string | Date | null;
}

export interface BlogPostListQuery {
  page?: number;
  limit?: number;
  search?: string;
  category?: string;
  tag?: string;
  type?: string;
  campaignId?: string;
  projectId?: string;
  featured?: boolean;
  sort?: 'latest' | 'popular' | 'most_viewed';
  authorId?: string;
  status?: string;
}

export interface BlogPostResponse {
  id: string;
  authorId: string;
  /** true khi bài là MEMBERS mà tier của người xem không có quyền tương ứng. */
  lockedForViewer?: boolean;
  campaignId?: string;
  projectId?: string;
  title: string;
  slug: string;
  excerpt?: string;
  coverImage?: string;
  status: string;
  type: string;
  visibility: string;
  publishedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
  viewCount: number;
  likeCount: number;
  commentCount: number;
  bookmarkCount: number;
  isFeatured: boolean;
  wordCount: number;
  readingTimeMinutes: number;
  rejectionReason?: string | null;
  reviewedAt?: Date | string | null;
  scheduledAt?: Date | string | null;
  author?: {
    id: string;
    name: string;
    avatar?: string;
  };
  campaign?: {
    id: string;
    title: string;
    slug: string;
    project?: {
      id: string;
      title: string;
      slug?: string | null;
    } | null;
  };
  project?: {
    id: string;
    title: string;
    slug?: string | null;
  };
  categories?: Array<{
    id: string;
    name: string;
    slug: string;
  }>;
  tags?: Array<{
    id: string;
    name: string;
    slug: string;
  }>;
  content?: string;
  richContent?: {
    blocks: BlogContentBlock[];
  };
  tableOfContents?: BlogTableOfContents[];
  isLiked?: boolean;
  isBookmarked?: boolean;
}

export interface CreateCommentRequest {
  content: string;
  parentId?: string;
}

export interface BlogCommentResponse {
  id: string;
  postId: string;
  userId: string;
  parentId?: string;
  content: string;
  status: string;
  createdAt: Date;
  updatedAt: Date;
  user: {
    id: string;
    name: string;
    avatar?: string;
  };
  replies?: BlogCommentResponse[];
}

export interface ReportBlogRequest {
  reason: 'SPAM' | 'ABUSE' | 'MISINFORMATION' | 'SCAM' | 'INAPPROPRIATE' | 'OTHER';
  description?: string;
}
