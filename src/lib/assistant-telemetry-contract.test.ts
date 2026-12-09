import { parseAssistantTelemetryPayload } from "@/lib/assistant-telemetry-contract";

describe("assistant telemetry contract", () => {
  it("accepts only aggregated metadata inside the fixed limits", () => {
    expect(parseAssistantTelemetryPayload({ event: "answer_rendered", contextTraceCount: 2, hasAction: true })).toEqual({ event: "answer_rendered", contextTraceCount: 2, hasAction: true });
    expect(parseAssistantTelemetryPayload({ event: "command_rejected", contextTraceCount: 0 })).toEqual({ event: "command_rejected", contextTraceCount: 0 });
  });

  it("rejects unknown events, content data, and trace counts outside the limit", () => {
    expect(parseAssistantTelemetryPayload({ event: "question", content: "my password" })).toBeNull();
    expect(parseAssistantTelemetryPayload({ event: "opened", contextTraceCount: 25 })).toEqual({ event: "opened" });
  });
});
