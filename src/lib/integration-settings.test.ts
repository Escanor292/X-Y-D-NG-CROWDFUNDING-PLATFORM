import { afterEach, describe, expect, it } from "@jest/globals";
import { normalizeIntegrationSettings } from "./integration-settings";

describe("integration-settings securityAlertEmail", () => {
  const originalSecurityAlertEmail = process.env.SECURITY_ALERT_EMAIL;

  afterEach(() => {
    if (originalSecurityAlertEmail === undefined) {
      delete process.env.SECURITY_ALERT_EMAIL;
    } else {
      process.env.SECURITY_ALERT_EMAIL = originalSecurityAlertEmail;
    }
  });

  it("prefers admin-configured securityAlertEmail over env", () => {
    process.env.SECURITY_ALERT_EMAIL = "env-dpo@fund.fitlhu.com";
    const result = normalizeIntegrationSettings({
      securityAlertEmail: "  admin-dpo@fund.fitlhu.com  ",
    });
    expect(result.securityAlertEmail).toBe("admin-dpo@fund.fitlhu.com");
  });

  it("falls back to SECURITY_ALERT_EMAIL env when DB value is blank", () => {
    process.env.SECURITY_ALERT_EMAIL = "  env-dpo@fund.fitlhu.com  ";
    const result = normalizeIntegrationSettings({ securityAlertEmail: "   " });
    expect(result.securityAlertEmail).toBe("env-dpo@fund.fitlhu.com");
  });

  it("defaults to empty string when both DB and env are unset", () => {
    delete process.env.SECURITY_ALERT_EMAIL;
    const result = normalizeIntegrationSettings(null);
    expect(result.securityAlertEmail).toBe("");
  });
});
