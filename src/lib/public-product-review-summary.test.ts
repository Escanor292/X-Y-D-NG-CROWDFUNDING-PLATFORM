import { isProductReviewQuestion, rewardIdFromProductPath, summarizePublicProductReviews } from "./public-product-review-summary";

describe("public product review summary", () => {
  it("only recognizes product-review questions and reads the reward ID from the public route", () => {
    expect(isProductReviewQuestion("Sản phẩm có các đánh giá hay bình luận như thế nào?")).toBe(true);
    expect(isProductReviewQuestion("Chính sách bảo mật là gì?")).toBe(false);
    expect(rewardIdFromProductPath("/products/reward-public?ref=assistant")).toBe("reward-public");
    expect(rewardIdFromProductPath("/campaigns/example")).toBeNull();
  });

  it("answers honestly when there are no public reviews yet", () => {
    expect(summarizePublicProductReviews([])).toMatch(/no confirmed public reviews/i);
  });
});
