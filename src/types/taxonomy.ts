// Campaign Taxonomy Types

export const MAIN_CATEGORIES = [
  "Giáo dục",
  "Y tế",
  "Cộng đồng",
  "Công nghệ",
  "Nghệ thuật",
  "Môi trường",
  "Nông nghiệp",
  "Giải trí",
  "Kinh doanh",
  "Khẩn cấp & Từ thiện",
] as const;

export type MainCategory = (typeof MAIN_CATEGORIES)[number];

export const CATEGORY_LABELS: Record<string, string> = {
  "Giáo dục": "Education",
  "Y tế": "Health",
  "Cộng đồng": "Community",
  "Công nghệ": "Technology",
  "Nghệ thuật": "Arts",
  "Môi trường": "Environment",
  "Nông nghiệp": "Agriculture",
  "Giải trí": "Entertainment",
  "Kinh doanh": "Business",
  "Khẩn cấp & Từ thiện": "Emergency & charity",
  "Sức khỏe": "Health",
  "Động vật": "Animals",
};

export function categoryLabel(value?: string | null): string {
  if (!value) return "";
  return CATEGORY_LABELS[value] ?? value;
}

export const TAG_GROUPS = [
  "Content type",
  "Release format",
  "Purpose / style",
  "Product type",
  "Technology",
  "Development stage",
  "Model / operations",
  "Who it helps",
  "Scope",
  "Timeline",
] as const;

export type TagGroup = (typeof TAG_GROUPS)[number];

export interface StarterTag {
  id: string;
  label: string;
  group: TagGroup;
  description?: string;
}

export interface CategoryTaxonomy {
  allowedTagGroups: TagGroup[];
  recommendedStarterTags: string[]; // Top 8-10 tags to show first
  disallowedStarterTags: string[]; // Tags that should never appear
  tagGroups: Record<TagGroup, StarterTag[]>;
}

export interface TaxonomyData {
  mainCategories: readonly MainCategory[];
  starterTagsByCategory: Record<MainCategory, CategoryTaxonomy>;
  allStarterTags: StarterTag[];
}

export interface CampaignTaxonomySelection {
  mainCategory: MainCategory | null;
  starterTags: string[]; // Array of tag IDs — no limit
}

export interface ValidationResult {
  isValid: boolean;
  errors: string[];
}

// No limit on the number of tags
export const MAX_STARTER_TAGS = null; // null = unlimited
export const RECOMMENDED_TAGS_PER_GROUP = 3;
