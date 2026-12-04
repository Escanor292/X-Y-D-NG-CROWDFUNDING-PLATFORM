import { commandRefusal, isCommandLikeRequest } from "@/lib/assistant-safety";
import { pickAssistantText, type AssistantLocale } from "@/lib/assistant-locale";

export type PlatformHelpAnswer = {
  content: string;
  action?: { label: string; href: string };
};

type EvidenceSnippet = { role: "user" | "assistant"; text: string };

export function isGreeting(question: string) {
  return /^(?:hello|hi|hey|alo|chào(?: bạn| ad| bot)?|xin chào|chào buổi (?:sáng|trưa|chiều|tối)|good morning|good afternoon|good evening)[!.,?\s]*$/iu.test(question.trim());
}

export function getPlatformHelpAnswer(question: string, evidence: EvidenceSnippet[] = [], locale: AssistantLocale = "en"): PlatformHelpAnswer {
  const input = question.toLocaleLowerCase("vi-VN").trim();
  const text = (vi: string, en: string) => pickAssistantText(locale, vi, en);
  const action = (vi: string, en: string, href: string) => ({ label: text(vi, en), href });
  if (isGreeting(question)) return { content: text("Chào bạn! Hôm nay bạn muốn tìm hiểu điều gì trên nền tảng?", "Hi! What would you like to learn about on the platform today?") };
  if (/^(?:cảm ơn|cam on|thanks|thank you|cám ơn)[!.,?\s]*$/iu.test(input)) return { content: text("Không có gì! Khi nào cần bạn cứ hỏi mình nhé.", "You're welcome! Ask me anytime you need something.") };
  if (/^(?:xin lỗi|xin loi|sorry)[!.,?\s]*$/iu.test(input)) return { content: text("Không sao đâu. Bạn cứ nói mình muốn tìm hiểu gì nhé.", "No worries. Just tell me what you'd like to look into.") };
  if (/^(?:tạm biệt|tam biet|bye|goodbye|hẹn gặp lại)[!.,?\s]*$/iu.test(input)) return { content: text("Tạm biệt! Chúc bạn một ngày thuận lợi.", "Goodbye! Have a smooth day.") };
  if (/(?:chúc|chuc).*(?:ngày|ngay|buổi|buoi).*(?:tốt|tot|vui|thuận lợi|thuan loi)/iu.test(input)) return { content: text("Cảm ơn bạn! Chúc bạn cũng có một ngày vui vẻ và thuận lợi.", "Thank you! Wishing you a joyful and smooth day too.") };
  if (isCommandLikeRequest(question)) return { content: commandRefusal(locale) };
  if (/(nhắc lại|trước đó|vừa hỏi|tiếp tục|lần trước)/.test(input)) {
    const previousQuestion = evidence.find(item => item.role === "user");
    return previousQuestion
      ? { content: text(`Trong phiên này, mình thấy bạn vừa hỏi: “${previousQuestion.text}”. Nếu muốn, mình tiếp tục từ câu hỏi đó nhé.`, `In this session, I see you just asked: “${previousQuestion.text}”. If you want, pick up from that question.`) }
      : { content: text("Mình chưa thấy câu hỏi nào trước đó khớp. Bạn nói lại giúp mình nhé.", "I couldn't find a matching earlier question. Tell me again what you'd like to know.") };
  }
  if (/(đánh giá|review|bình luận|nhận xét|phản hồi)/.test(input)) return { content: text("Mình có thể đọc đánh giá công khai trên trang sản phẩm và tóm tắt điểm sao, số bình luận cùng cảm nhận chung. Bạn mở sản phẩm rồi hỏi mình nhé.", "I can read the public reviews on a product page and summarize the star rating, number of comments, and overall feedback. Open the product, then ask me."), action: action("Khám phá sản phẩm", "Explore products", "/products") };
  if (/(tạo.*chiến dịch|gây quỹ|khởi tạo.*quỹ|bắt đầu.*quỹ)/.test(input)) return { content: text("Bạn có thể bắt đầu gây quỹ từ trang tạo chiến dịch. Hãy chuẩn bị mục tiêu, câu chuyện, hình ảnh và thông tin minh bạch trước khi gửi.", "You can start fundraising from the create-campaign page. Prepare your goal, story, images, and transparency details before you submit."), action: action("Tạo chiến dịch", "Create campaign", "/campaigns/create") };
  if (/(tìm.*chiến dịch|khám phá.*chiến dịch|ủng hộ.*chiến dịch)/.test(input)) return { content: text("Trang Chiến dịch là nơi bạn xem các lời kêu gọi công khai và thông tin chi tiết trước khi ủng hộ.", "Campaigns is where you explore public appeals and review the details before you support one."), action: action("Khám phá chiến dịch", "Explore campaigns", "/campaigns") };
  if (/(dự án|project)/.test(input)) return { content: text("Dự án tập hợp các hoạt động và nội dung liên quan. Mở một dự án để xem chiến dịch, bài viết và sản phẩm công khai của dự án đó.", "Projects gather related activities and content. Open a project to see its public campaigns, posts, and products."), action: action("Xem dự án", "View project", "/projects") };
  if (/(bài viết|blog|tin tức)/.test(input)) return { content: text("Blog là nơi bạn theo dõi câu chuyện, cập nhật và bài viết công khai từ cộng đồng trên nền tảng.", "The Blog is where you follow stories, updates, and public posts from the community on the platform."), action: action("Đọc Blog", "Read Blog", "/blog") };
  if (/(tra cứu|kiểm tra|mã chiến dịch)/.test(input)) return { content: text("Bạn có thể dùng Tra cứu để tìm thông tin công khai theo mã hoặc nội dung liên quan.", "You can use Lookup to find public information by code or related content."), action: action("Mở Tra cứu", "Open Lookup", "/lookup") };
  if (/(đăng nhập|tài khoản|đăng ký)/.test(input)) return { content: text("Đăng nhập giúp bạn quản lý hoạt động của mình trên nền tảng. Chỉ nhập thông tin tài khoản ở trang đăng nhập chính thức.", "Logging in lets you manage your activity on the platform. Only enter your account details on the official log-in screen."), action: action("Đăng nhập", "Log in", "/auth/login") };
  if (/(bảo mật|riêng tư|dữ liệu cá nhân|privacy)/.test(input)) return { content: text("Chính sách riêng tư nằm trong mục Hỗ trợ ở cuối trang. Trợ lý này không hỏi mật khẩu, mã xác thực hay thông tin thanh toán của bạn.", "The privacy policy is in Support at the bottom of the page. This assistant does not ask for your password, verification code, or payment details."), action: action("Xem Hỗ trợ", "View Support", "#ho-tro") };
  if (/(điều khoản|quy định|chính sách|terms)/.test(input)) return { content: text("Điều khoản sử dụng và chính sách công khai nằm trong mục Hỗ trợ ở cuối trang. Bạn nên đọc kỹ trước khi tạo hoặc ủng hộ một chiến dịch.", "Terms of use and public policies are in the Support section at the bottom of the page. Please read them carefully before creating or supporting a campaign."), action: action("Xem Hỗ trợ", "View Support", "#ho-tro") };
  if (/(liên hệ|hỗ trợ|giúp tôi)/.test(input)) return { content: text("Bạn có thể tìm Trung tâm trợ giúp, Điều khoản sử dụng và Chính sách riêng tư trong mục Hỗ trợ ở cuối trang. Nếu cần hỗ trợ, hãy dùng các kênh liên hệ chính thức hiển thị ở đó.", "You can find the Help Center, Terms of Use, and Privacy Policy in Support at the bottom of the page. If you need help, use the official contact channels shown there."), action: action("Đến Hỗ trợ", "Go to Support", "#ho-tro") };
  return { content: text("Bạn muốn biết gì trên nền tảng? Cứ hỏi tự nhiên — tên sản phẩm, chiến dịch, dự án hoặc chính sách bạn quan tâm.", "What would you like to know on the platform? Ask naturally — a product name, campaign, project, or policy you care about.") };
}
