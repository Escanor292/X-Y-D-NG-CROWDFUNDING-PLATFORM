import { appendZeroMemTrace, clearZeroMemTraces, isZeroMemSensitive, loadZeroMemTraces, retrieveZeroMemEvidence, ZERO_MEM_TTL_MS } from "./zero-mem";

describe("Zero-Mem local reimplementation", () => {
  const sessionId = "test-session";

  beforeEach(() => {
    sessionStorage.clear();
  });

  it("keeps provenance traces and retrieves temporal evidence without an LLM", () => {
    appendZeroMemTrace(sessionId, "user", "I want to create a campaign", 1_000);
    appendZeroMemTrace(sessionId, "assistant", "You can start on the create-campaign page.", 1_001);
    const traces = loadZeroMemTraces(sessionId, 1_100);
    const evidence = retrieveZeroMemEvidence("Remind me what I just asked", traces, 1_200);
    expect(evidence.map(item => item.text)).toContain("I want to create a campaign");
    expect(evidence.every(item => item.source === "platform-help")).toBe(true);
  });

  it("refuses secrets, expires stale traces and supports explicit deletion", () => {
    expect(isZeroMemSensitive("My OTP is 123456")).toBe(true);
    expect(appendZeroMemTrace(sessionId, "user", "API key abcdefghijk", 1_000).accepted).toBe(false);
    appendZeroMemTrace(sessionId, "user", "I need to look up a campaign", 1_000);
    expect(loadZeroMemTraces(sessionId, 1_000 + ZERO_MEM_TTL_MS + 1)).toHaveLength(0);
    appendZeroMemTrace(sessionId, "user", "I want to see the blog", 10_000);
    clearZeroMemTraces(sessionId, 10_001);
    expect(loadZeroMemTraces(sessionId, 10_002)).toHaveLength(0);
  });
});
