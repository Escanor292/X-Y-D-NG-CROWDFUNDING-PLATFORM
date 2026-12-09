import { isPublicPageSummaryQuestion, publicPageContextFromPath, summarizePublicPage } from "./public-page-summary";

describe("public page summary", () => {
  it("recognizes summary requests and current public routes", () => {
    expect(isPublicPageSummaryQuestion("tóm tắt trang này giúp tôi")).toBe(true);
    expect(publicPageContextFromPath("/projects/green-project")).toEqual({ type: "project", id: "green-project" });
    expect(publicPageContextFromPath("/products/reward-123")).toEqual({ type: "product", id: "reward-123" });
    expect(publicPageContextFromPath("/campaigns/help-school")).toEqual({ type: "campaign", id: "help-school" });
    expect(publicPageContextFromPath("/blog/posts/story")).toEqual({ type: "blog", id: "story" });
    expect(publicPageContextFromPath("/profile/user-1")).toEqual({ type: "profile", id: "user-1" });
  });

  it("summarizes public project facts without inventing missing data", () => {
    const answer = summarizePublicPage("project", {
      title: "Green project",
      description: "Plant trees for the community.",
      _count: { campaigns: 2, blog_posts: 1, rewards: 3 },
    });
    expect(answer).toContain("Green project");
    expect(answer).toContain("2 campaigns");
    expect(answer).toContain("1 posts");
  });

  it("summarizes product, blog and profile public facts", () => {
    expect(summarizePublicPage("product", { title: "Green shirt", description: "A community product.", minAmount: 120000, averageRating: 4.5, reviewCount: 3, soldCount: 7 })).toMatch(/4\.5\/5.*3 reviews.*7 successful/);
    expect(summarizePublicPage("blog", { title: "Green story", excerpt: "A community update.", viewCount: 20, likeCount: 4, commentCount: 2 })).toMatch(/Green story.*20 views.*2 comments/);
    expect(summarizePublicPage("profile", { name: "Creator", bio: "A public introduction.", publicStats: { campaignCount: 1, totalRaised: 500000, totalBackers: 6 } })).toMatch(/Creator.*1 campaigns.*6 contributions/);
  });

  it("combines public campaign metrics and supplemental updates/reviews", () => {
    const answer = summarizePublicPage("campaign", {
      title: "Green sprout",
      status: "ACTIVE",
      goalAmount: 1000000,
      currentAmount: 500000,
      description: "A community campaign.",
      _count: { pledges: 8, campaign_followers: 4 },
      rewards: [{ id: "reward-1" }],
    }, { updates: [{ id: "update-1" }], reviews: [{ id: "review-1" }] });
    expect(answer).toContain("50% of the goal");
    expect(answer).toContain("8 contributions");
    expect(answer).toContain("1 updates");
    expect(answer).toContain("1 public responses");
  });
});
