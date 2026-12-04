import { pickAssistantText, type AssistantLocale } from "@/lib/assistant-locale";

export type PublicProductReview = {
  id: string;
  rating: number;
  comment?: string | null;
};

export function isProductReviewQuestion(question: string) {
  return /(đánh giá|review|bình luận|nhận xét|phản hồi|rating|feedback|comment).*(sản phẩm|hàng|món|product|item)|((sản phẩm|hàng|món|product|item).*(đánh giá|review|bình luận|nhận xét|phản hồi|rating|feedback|comment))/.test(question.toLocaleLowerCase("vi-VN"));
}

export function rewardIdFromProductPath(pathname: string) {
  const match = /^\/products\/([^/?#]+)/.exec(pathname);
  return match ? decodeURIComponent(match[1]) : null;
}

export function summarizePublicProductReviews(reviews: PublicProductReview[], locale: AssistantLocale = "en") {
  const text = (vi: string, en: string) => pickAssistantText(locale, vi, en);
  const valid = reviews.filter(review => Number.isInteger(review.rating) && review.rating >= 1 && review.rating <= 5);
  if (valid.length === 0) {
    return text(
      "Sản phẩm này chưa có đánh giá công khai nào được xác nhận. Bạn quay lại sau khi người mua nhận hàng và để lại phản hồi nhé.",
      "This product has no confirmed public reviews yet. Check back after buyers receive it and leave feedback.",
    );
  }

  const total = valid.length;
  const average = valid.reduce((sum, review) => sum + review.rating, 0) / total;
  const distribution = [5, 4, 3, 2, 1]
    .map(star => ({ star, count: valid.filter(review => review.rating === star).length }))
    .filter(item => item.count > 0)
    .map(item => text(`${item.star} sao: ${item.count}`, `${item.star} stars: ${item.count}`))
    .join(" · ");
  const commented = valid.filter(review => review.comment?.trim()).length;
  const positive = valid.filter(review => review.rating >= 4).length;
  const low = valid.filter(review => review.rating <= 2).length;
  const trend = low === 0
    ? text("Không có đánh giá 1–2 sao trong dữ liệu hiện tại.", "No 1–2 star reviews in the current data.")
    : positive > low
      ? text("Phản hồi tích cực vẫn nhiều hơn đánh giá thấp; bạn xem chi tiết để cân nhắc từng bình luận.", "Positive feedback still outweighs low ratings; see the details to weigh specific comments.")
      : text("Có phản hồi bạn nên cân nhắc; hãy đọc đánh giá chi tiết trước khi quyết định.", "There is feedback to consider; read the detailed review before you decide.");

  return text(
    `Mình đã xem ${total} đánh giá công khai của sản phẩm này: trung bình ${average.toFixed(1)}/5 sao (${distribution}). ${commented} đánh giá có bình luận bằng chữ. ${trend} Mình chỉ tóm tắt số liệu và xu hướng, không lặp lại nguyên văn bình luận của người đánh giá.`,
    `I reviewed ${total} public reviews of this product: average ${average.toFixed(1)}/5 stars (${distribution}). ${commented} include a written comment. ${trend} I only summarize the numbers and the trend, and I do not repeat reviewers' comments verbatim.`,
  );
}
