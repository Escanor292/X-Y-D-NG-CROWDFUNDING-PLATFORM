import type { AssistantLocale } from "@/lib/assistant-locale";

/**
 * Short writing jobs the platform asks the assistant to do for a creator or an admin.
 * The prompt is built here so the API route stays a thin transport layer.
 */
export const QUICK_AI_TASKS = [
  "campaign",
  "campaign-headline",
  "campaign-progress",
  "blog",
  "blog-headline",
  "product",
  "product-from-image",
  "refine",
  "project",
  "project-brief",
  "reply",
  "custom",
] as const;

export type QuickAiTask = (typeof QUICK_AI_TASKS)[number];

export type QuickAiTone = "friendly" | "professional" | "inspiring" | "concise";

export const QUICK_AI_TONES: QuickAiTone[] = ["friendly", "professional", "inspiring", "concise"];

export function isQuickAiTask(value: unknown): value is QuickAiTask {
  return typeof value === "string" && (QUICK_AI_TASKS as readonly string[]).includes(value);
}

export function isQuickAiTone(value: unknown): value is QuickAiTone {
  return typeof value === "string" && (QUICK_AI_TONES as readonly string[]).includes(value);
}

export const QUICK_AI_TASK_META: Record<
  QuickAiTask,
  { label: string; hint: string; placeholder: string; html: boolean }
> = {
  campaign: {
    label: "Mô tả chi tiết chiến dịch",
    hint: "Nêu vấn đề, giải pháp, người hưởng lợi, ngân sách và tiến độ dự kiến.",
    placeholder:
      "Ví dụ: chiến dịch gây quỹ 50 triệu để mua máy lọc nước cho trường tiểu học ở Đồng Nai, nhà trường góp 20% kinh phí, dự kiến lắp đặt trong tháng 3.",
    html: true,
  },
  "campaign-progress": {
    label: "Cập nhật tiến độ chiến dịch",
    hint: "Nêu việc đã làm, con số, khó khăn và bước tiếp theo.",
    placeholder:
      "Ví dụ: đã đóng gói 120/200 phần quà, xưởng giao chậm 3 ngày vì thiếu hộp, tuần sau bắt đầu gửi hàng.",
    html: true,
  },
  "campaign-headline": {
    label: "Gợi ý tiêu đề + tagline",
    hint: "Trả về đúng 2 dòng: tiêu đề và tagline.",
    placeholder:
      "Ví dụ: chiến dịch gây quỹ 50 triệu mua máy lọc nước cho trường tiểu học ở Đồng Nai, nhà trường góp 20% kinh phí.",
    html: false,
  },
  blog: {
    label: "Viết bài blog",
    hint: "Bài kể chuyện có mở bài, các mục nhỏ và kết bài.",
    placeholder:
      "Ví dụ: câu chuyện một bạn sinh viên làm nến thơm từ sáp ong để gây quỹ cho lớp học vùng cao.",
    html: true,
  },
  "blog-headline": {
    label: "Gợi ý tiêu đề + tóm tắt blog",
    hint: "Trả về đúng 2 dòng: tiêu đề và tóm tắt.",
    placeholder:
      "Ví dụ: câu chuyện sinh viên làm nến sáp ong gây quỹ lớp học vùng cao, bán được 300 hũ trong 2 tuần.",
    html: false,
  },
  product: {
    label: "Mô tả sản phẩm / quà tặng",
    hint: "Sản phẩm là gì, chất liệu hoặc định dạng, người nhận được gì.",
    placeholder:
      "Ví dụ: túi vải canvas 35x40cm in hình chú mèo của dự án, có quai đeo dài, số lượng giới hạn 200 chiếc, giao trong tháng 4.",
    html: false,
  },
  "product-from-image": {
    label: "Điền nội dung từ ảnh sản phẩm",
    hint: "Tải ảnh sản phẩm, AI đọc ảnh rồi viết tên và mô tả.",
    placeholder: "Thêm ghi chú nếu muốn: giá, số lượng, chất liệu thật, ngày giao…",
    html: false,
  },
  refine: {
    label: "Sửa bản nháp theo yêu cầu",
    hint: "Nêu rõ cần sửa gì; các phần khác được giữ nguyên.",
    placeholder: "Ví dụ: ngắn hơn một nửa, bỏ đoạn về thành phần, thêm câu kêu gọi ủng hộ.",
    html: false,
  },
  project: {
    label: "Mô tả chi tiết dự án",
    hint: "Mục tiêu, cách làm, kết quả mong đợi và ai hưởng lợi.",
    placeholder:
      "Ví dụ: dự án trồng rau thuỷ canh cho sinh viên nội trú, tận dụng sân thượng ký túc xá, cung cấp 40kg rau sạch mỗi tháng.",
    html: true,
  },
  "project-brief": {
    label: "Mô tả ngắn dự án",
    hint: "Một đoạn 35–60 từ dùng cho danh sách dự án.",
    placeholder:
      "Ví dụ: dự án trồng rau thuỷ canh trên sân thượng ký túc xá, cung cấp rau sạch giá rẻ cho sinh viên.",
    html: false,
  },
  reply: {
    label: "Trả lời bình luận",
    hint: "Câu trả lời ngắn, lịch sự, đúng trọng tâm.",
    placeholder: "Dán bình luận của người ủng hộ và ý bạn muốn trả lời.",
    html: false,
  },
  custom: {
    label: "Yêu cầu khác",
    hint: "Mô tả tự do, AI làm đúng yêu cầu.",
    placeholder: "Ví dụ: viết 5 dòng giới thiệu ngắn để đăng Facebook về chiến dịch này.",
    html: false,
  },
};

const TASK_INSTRUCTION: Record<QuickAiTask, string> = {
  campaign:
    "Soạn phần mô tả chi tiết cho một chiến dịch gọi vốn, 400–600 từ, theo thứ tự: vấn đề, giải pháp, ai hưởng lợi, ngân sách và tiến độ dự kiến, lời kêu gọi ủng hộ. Chỉ trả về đúng phần mô tả chi tiết; không trả về tiêu đề, không trả về tagline, không thêm lời dẫn. Không bịa số liệu không có trong ghi chú; chỗ nào thiếu số liệu thì viết chung và giữ chỗ để người viết điền.",
  "campaign-progress":
    "Viết một bài cập nhật tiến độ cho chiến dịch gọi vốn, 180–260 từ. Mở bằng một câu ngắn về mốc vừa đạt, sau đó nêu việc đã hoàn thành, con số hoặc mốc cụ thể, khó khăn đang xử lý, bước tiếp theo và lời cảm ơn người ủng hộ. Không bịa số liệu không có trong ghi chú; chỗ nào thiếu số liệu thì viết chung và giữ chỗ để người viết điền.",
  "campaign-headline":
    "Trả về đúng hai dòng văn bản thuần: dòng 1 là tiêu đề chiến dịch dưới 12 từ, dòng 2 là tagline dưới 20 từ. Không đánh số, không ghi nhãn, không dùng dấu ngoặc kép, không giải thích, không thêm dòng trống.",
  blog:
    "Viết một bài blog 500–700 từ. Có mở bài gợi vấn đề, 2–3 mục nhỏ có tiêu đề, ví dụ hoặc chi tiết cụ thể, và kết bài mở. Giọng kể chuyện, câu ngắn, tránh sáo ngữ và tránh lặp ý.",
  "blog-headline":
    "Trả về đúng hai dòng văn bản thuần: dòng 1 là tiêu đề blog dưới 14 từ, dòng 2 là tóm tắt 25–40 từ. Không đánh số, không ghi nhãn, không dùng dấu ngoặc kép, không giải thích, không thêm dòng trống.",
  product:
    "Viết phần mô tả cho một sản phẩm hoặc quà tặng (reward) của chiến dịch gọi vốn, 100–180 từ, chia thành 1–3 đoạn ngắn: sản phẩm là gì, chất liệu hoặc định dạng, người ủng hộ nhận được gì, số lượng hoặc điều kiện nhận hàng. Không bịa thông số, chất liệu hay ngày giao không có trong ghi chú.",
  "product-from-image":
    "Bạn nhận được ảnh sản phẩm. Trả về đúng hai phần: dòng đầu tiên là tên sản phẩm ngắn gọn dưới 10 từ (không ngoặc kép, không nhãn), sau đó một dòng trống, rồi phần mô tả 100–180 từ chia 1–3 đoạn ngắn. Mô tả dựa trên những gì nhìn thấy trong ảnh: loại sản phẩm, bao bì, màu sắc, chất liệu, chữ in trên nhãn; sau đó nêu lợi ích và cách dùng phù hợp. Không bịa thành phần, thương hiệu, dung tích, giá hay ngày giao nếu ảnh và ghi chú không có.",
  refine:
    "Sửa lại bản nháp dưới đây đúng theo yêu cầu chỉnh sửa. Giữ nguyên mọi phần không bị yêu cầu sửa, giữ định dạng và độ dài tương đương, chỉ trả về bản đã sửa, không giải thích, không thêm lời dẫn.",
  project:
    "Viết phần mô tả chi tiết cho một dự án, 400–600 từ, có mở bài, 2–3 mục nhỏ có tiêu đề và kết bài. Nêu mục tiêu, cách làm, kết quả mong đợi và ai hưởng lợi. Không bịa số liệu không có trong ghi chú.",
  "project-brief":
    "Viết một đoạn mô tả ngắn 35–60 từ cho danh sách dự án: dự án làm gì, cho ai và điểm khác biệt. Chỉ một đoạn duy nhất, không tiêu đề, không xuống dòng, không gạch đầu dòng.",
  reply:
    "Viết một câu trả lời 60–120 từ cho bình luận của người ủng hộ. Lịch sự, đúng trọng tâm, xưng hô tự nhiên, không hứa điều chưa chắc và không dùng giọng máy móc.",
  custom: "Thực hiện đúng yêu cầu của người dùng dưới đây, giữ văn phong tự nhiên và cụ thể.",
};

const TONE_LABEL: Record<QuickAiTone, string> = {
  friendly: "gần gũi, thân thiện",
  professional: "chuyên nghiệp, rõ ràng",
  inspiring: "truyền cảm hứng, ấm áp",
  concise: "ngắn gọn, đi thẳng vào ý",
};

function clean(value: unknown, max: number) {
  return String(value ?? "").replace(/\r\n/g, "\n").trim().slice(0, max);
}

/** Tách hai dòng tiêu đề/tagline do AI trả về. */
export function parseCampaignHeadline(text: string) {
  const lines = String(text ?? "")
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((line) => line.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, "").trim())
    .map((line) => line.replace(/^["“”']+|["“”']+$/g, "").trim())
    .filter(Boolean);

  return { title: lines[0] || "", tagline: lines[1] || "" };
}

/** Tách tên sản phẩm và mô tả do AI trả về khi đọc ảnh. */
export function parseProductDraft(text: string) {
  const normalized = String(text ?? "").replace(/\r\n/g, "\n").trim();
  if (!normalized) return { title: "", description: "" };
  const [first, ...rest] = normalized.split("\n");
  const title = first
    .replace(/^\s*(?:[-*•#]|\d+[.)])\s*/, "")
    .replace(/^["“”'*]+|["“”'*]+$/g, "")
    .trim();
  return { title, description: rest.join("\n").trim() };
}

export type QuickAiPromptInput = {
  task: QuickAiTask;
  brief: string;
  title?: string;
  current?: string;
  tone?: QuickAiTone;
  language?: AssistantLocale;
  hasImage?: boolean;
};

export function buildQuickAiPrompt(input: QuickAiPromptInput) {
  const task = input.task;
  const hasImage = input.hasImage === true;
  const brief = clean(input.brief, 2400);
  const current = clean(input.current, 6000);
  const title = clean(input.title, 160);
  const tone = isQuickAiTone(input.tone) ? input.tone : "friendly";
  const language: AssistantLocale = input.language === "en" ? "en" : "vi";
  const format = QUICK_AI_TASK_META[task].html
    ? "Trả về HTML sạch dùng <h2>, <p>, <ul>, <li>. Không dùng Markdown, không bọc trong dấu ```, không thêm lời dẫn ngoài nội dung."
    : "Trả về văn bản thuần, không HTML, không Markdown, không thêm lời dẫn ngoài nội dung.";

  const languageRule = language === "en" ? "Viết toàn bộ bằng tiếng Anh." : "Viết toàn bộ bằng tiếng Việt.";

  const prompt = [
    TASK_INSTRUCTION[task],
    `Giọng văn: ${TONE_LABEL[tone]}.`,
    title ? `Tiêu đề hoặc chủ đề đang có: ${title}` : "",
    task === "refine" && current ? `Bản nháp hiện tại:\n${current}` : "",
    task === "refine"
      ? `Yêu cầu chỉnh sửa:\n${brief || "Viết lại tự nhiên và dễ đọc hơn, giữ nguyên ý."}`
      : `Ghi chú từ người viết:\n${brief || "(chưa có ghi chú, hãy chọn một hướng hợp lý và ghi rõ chỗ cần điền)"}`,
    input.hasImage
      ? "Ảnh được đính kèm trong tin nhắn này. Chỉ mô tả những gì nhìn thấy trong ảnh; không suy đoán thành phần, thương hiệu, dung tích hay giá."
      : "",
    "Không nhắc tới AI, không chèn quảng cáo, không thêm hashtag nếu người viết không yêu cầu.",
    format,
    languageRule,
  ]
    .filter(Boolean)
    .join("\n");

  return { prompt, locale: language };
}
