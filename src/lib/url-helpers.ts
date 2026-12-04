/**
 * URL construction utilities for campaign card interactive elements
 * 
 * This module provides pure functions for constructing navigation URLs
 * used in the CampaignCard component.
 */

/**
 * Constructs creator profile URL from user ID
 * 
 * @param userId - Creator's user ID
 * @returns Profile URL path in format `/profile/{userId}`
 * 
 * @example
 * ```typescript
 * getCreatorProfileUrl("user-123") // Returns: "/profile/user-123"
 * getCreatorProfileUrl("") // Returns: "/profile/"
 * ```
 */
export function getCreatorProfileUrl(userId: string): string {
    return `/profile/${userId}`;
}

/**
 * Constructs tag filter URL for discovery page
 * 
 * Handles special characters in tagId by encoding them for URL safety.
 * The resulting URL can be used to filter campaigns by tag on the discovery page.
 * 
 * @param tagId - Tag identifier (e.g., "GIAO_DUC", "NHAN_QUA")
 * @returns Discovery page URL with tag filter in format `/projects?tags={encodedTagId}`
 * 
 * @example
 * ```typescript
 * getTagFilterUrl("GIAO_DUC") // Returns: "/projects?tags=GIAO_DUC"
 * getTagFilterUrl("TAG WITH SPACES") // Returns: "/projects?tags=TAG%20WITH%20SPACES"
 * getTagFilterUrl("") // Returns: "/projects?tags="
 * ```
 */
export function getTagFilterUrl(tagId: string): string {
    return `/projects?tags=${encodeURIComponent(tagId)}`;
}

/**
 * Constructs category filter URL for discovery page
 * 
 * @param category - Category identifier (e.g., "Education", "Technology")
 * @returns Discovery page URL with category filter in format `/projects?category={encodedCategory}`
 */
export function getCategoryFilterUrl(category: string): string {
    return `/projects?category=${encodeURIComponent(category)}`;
}

/**
 * Constructs campaign type filter URL for discovery page
 * 
 * @param campaignType - Campaign type (e.g., "REWARD", "DONATION")
 * @returns Discovery page URL with type filter in format `/projects?campaignType={encodedType}`
 */
export function getCampaignTypeFilterUrl(campaignType: string): string {
    return `/projects?campaignType=${encodeURIComponent(campaignType)}`;
}

/**
 * Constructs funding model filter URL for discovery page
 * 
 * @param fundingModel - Funding model (e.g., "ALL_OR_NOTHING", "KEEP_IT_ALL")
 * @returns Discovery page URL with funding model filter in format `/projects?fundingModel={encodedModel}`
 */
export function getFundingModelFilterUrl(fundingModel: string): string {
    return `/projects?fundingModel=${encodeURIComponent(fundingModel)}`;
}

