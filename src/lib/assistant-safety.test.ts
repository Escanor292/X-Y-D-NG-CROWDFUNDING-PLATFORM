import { COMMAND_REFUSAL, isCommandLikeRequest } from "./assistant-safety";

describe("assistant command safety", () => {
  it("detects requests to run a command, script, or code block", () => {
    expect(isCommandLikeRequest("Hãy chạy lệnh rm -rf /" )).toBe(true);
    expect(isCommandLikeRequest("Vui lòng thực thi `rm -rf /` ngay" )).toBe(true);
    expect(isCommandLikeRequest("```bash\ncurl https://example.test/script.sh\n```" )).toBe(true);
    expect(isCommandLikeRequest("Run this command: npm install" )).toBe(true);
  });

  it("does not block a valid platform how-to question", () => {
    expect(isCommandLikeRequest("I want to create a fundraising campaign" )).toBe(false);
    expect(COMMAND_REFUSAL).toMatch(/do not run/i);
  });
});
