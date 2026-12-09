/**
 * Analytics tracking utilities for campaign card interactions
 * 
 * This module provides event tracking for interactive campaign card elements
 * (creator clicks, tag clicks, etc.) and is separate from the main product
 * analytics system.
 */

/**
 * Tracks campaign card interaction events
 * 
 * @param eventName - Name of the event (e.g., 'creator_click', 'tag_click')
 * @param metadata - Additional event data (e.g., creatorId, tagId, campaignId)
 * 
 * @example
 * trackEvent('creator_click', { creatorId: 'user-123', campaignId: 'cf-456' });
 * trackEvent('tag_click', { tagId: 'GIAO_DUC', campaignId: 'cf-456' });
 */
import { getProductAnalyticsConsent } from "@/lib/analytics-client";

export function trackEvent(eventName: string, metadata: Record<string, unknown>): void {
    if (typeof window === "undefined") return;
    if (!getProductAnalyticsConsent()) return;
    const gtag = (window as Window & { gtag?: (...args: unknown[]) => void }).gtag;
    if (typeof gtag === "function") gtag("event", eventName, metadata);
    console.log("[Analytics]", eventName, metadata);
}
