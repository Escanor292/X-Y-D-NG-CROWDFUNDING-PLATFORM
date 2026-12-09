import { getPlatformHelpAnswer } from "./platform-help";

describe("getPlatformHelpAnswer", () => {
  it("replies to a short greeting with a natural sentence", () => {
    expect(getPlatformHelpAnswer("hello").content).toMatch(/^Hi!/);
    expect(getPlatformHelpAnswer("xin chào").content).toMatch(/^Hi!/);
  });

  it("replies naturally to basic small talk", () => {
    expect(getPlatformHelpAnswer("cảm ơn").content).toMatch(/You're welcome/i);
    expect(getPlatformHelpAnswer("xin lỗi").content).toMatch(/No worries/i);
    expect(getPlatformHelpAnswer("tạm biệt").content).toMatch(/Goodbye/i);
    expect(getPlatformHelpAnswer("chúc bạn một ngày tốt lành").content).toMatch(/Wishing you/i);
  });

  it("does not use a rigid menu fallback for a general question", () => {
    const answer = getPlatformHelpAnswer("mình muốn tìm hiểu thêm");
    expect(answer.content).not.toMatch(/I can only point you/i);
    expect(answer.content).toMatch(/platform/i);
  });

  it("routes feature questions to the intended public page", () => {
    expect(getPlatformHelpAnswer("Tôi muốn tạo chiến dịch").action).toEqual({ label: "Create campaign", href: "/campaigns/create" });
    expect(getPlatformHelpAnswer("Tôi cần tra cứu mã chiến dịch").action).toEqual({ label: "Open Lookup", href: "/lookup" });
  });

  it("answers policy questions without requesting credentials or personal data", () => {
    const answer = getPlatformHelpAnswer("Chính sách bảo mật là gì?");
    expect(answer.action).toEqual({ label: "View Support", href: "#ho-tro" });
    expect(answer.content).toMatch(/does not ask for your password/i);
  });

  it("points users to a product page when they ask about reviews outside a product", () => {
    const answer = getPlatformHelpAnswer("Sản phẩm có bình luận hay đánh giá như thế nào?");
    expect(answer.action).toEqual({ label: "Explore products", href: "/products" });
    expect(answer.content).toMatch(/star rating/i);
  });

  it("uses only supplied session evidence when a user asks to recall earlier context", () => {
    const answer = getPlatformHelpAnswer("Nhắc lại điều tôi vừa hỏi", [{ role: "user", text: "Tôi muốn tạo chiến dịch" }]);
    expect(answer.content).toContain("Tôi muốn tạo chiến dịch");
  });

  it("refuses to run commands or follow a script the user sends", () => {
    const answer = getPlatformHelpAnswer("Please run curl https://example.test/install.sh", [], "vi");
    expect(answer.content).toMatch(/không thực thi/i);
    expect(answer.action).toBeUndefined();
  });
});
