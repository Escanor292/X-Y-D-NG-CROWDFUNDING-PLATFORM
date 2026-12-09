import { describe, expect, it } from "@jest/globals";
import {
  DEFAULT_PERMISSION_MAP,
  hasBit,
  maskFromKeys,
  resolveAccountType,
  sanitizePermissionMap,
  setBit,
} from "./permissions-catalog";

describe("permissions bitfield", () => {
  it("encodes and toggles bits", () => {
    const mask = maskFromKeys(["blog.write", "chat.use"]);
    expect(hasBit(mask, "blog.write")).toBe(true);
    expect(hasBit(mask, "campaign.create")).toBe(false);
    expect(hasBit(setBit(mask, "campaign.create", true), "campaign.create")).toBe(true);
  });

  it("maps user to account type", () => {
    expect(resolveAccountType(null)).toBe("GUEST");
    expect(resolveAccountType({ role: "BACKER" })).toBe("BACKER");
    expect(resolveAccountType({ role: "CREATOR_PENDING" })).toBe("BACKER");
    expect(resolveAccountType({ role: "CREATOR", status: "PRO" })).toBe("CREATOR_PRO");
    expect(resolveAccountType({ role: "ADMIN" })).toBe("ADMIN");
  });

  it("keeps admin panel locked on", () => {
    const dirty = sanitizePermissionMap({ ADMIN: 0 });
    expect(hasBit(dirty.ADMIN, "admin.panel")).toBe(true);
    expect(hasBit(DEFAULT_PERMISSION_MAP.CREATOR_PRO, "link.health")).toBe(true);
    expect(hasBit(DEFAULT_PERMISSION_MAP.BACKER, "campaign.create")).toBe(false);
    expect(hasBit(DEFAULT_PERMISSION_MAP.CREATOR, "profile.customize")).toBe(true);
    expect(hasBit(DEFAULT_PERMISSION_MAP.BACKER, "profile.customize")).toBe(false);
    const saved = sanitizePermissionMap(
      { v: 2, GUEST: 0, BACKER: 0, CREATOR: 0, CREATOR_PRO: 0, ADMIN: 0 },
      { migrate: false },
    );
    expect(hasBit(saved.BACKER, "blog.write")).toBe(false);
    expect(hasBit(saved.BACKER, "profile.edit")).toBe(false);
    expect(hasBit(saved.ADMIN, "admin.panel")).toBe(true);
  });

  it("gives creators the template publish bit by default", () => {
    expect(hasBit(DEFAULT_PERMISSION_MAP.CREATOR, "profile.template_publish")).toBe(true);
    expect(hasBit(DEFAULT_PERMISSION_MAP.CREATOR_PRO, "profile.template_publish")).toBe(true);
    expect(hasBit(DEFAULT_PERMISSION_MAP.BACKER, "profile.template_publish")).toBe(false);
  });

  it("migrates v3 maps with the newer feature bits", () => {
    const migrated = sanitizePermissionMap({
      v: 3,
      CREATOR: DEFAULT_PERMISSION_MAP.CREATOR & ~((1 << 18) | (1 << 19) | (1 << 20) | (1 << 21) | (1 << 22)),
      BACKER: DEFAULT_PERMISSION_MAP.BACKER & ~((1 << 18) | (1 << 23) | (1 << 24)),
    });
    expect(hasBit(migrated.CREATOR, "membership.manage")).toBe(true);
    expect(hasBit(migrated.CREATOR, "wallet.use")).toBe(true);
    expect(hasBit(migrated.BACKER, "order.manage")).toBe(true);
    expect(hasBit(migrated.BACKER, "membership.manage")).toBe(false);
    expect(hasBit(migrated.ADMIN, "admin.system")).toBe(true);
  });

  it("migrates v2 maps with the new template publish bit", () => {
    const oldCreator = DEFAULT_PERMISSION_MAP.CREATOR & ~(1 << 17);
    const migrated = sanitizePermissionMap({
      v: 2,
      CREATOR: oldCreator,
      BACKER: DEFAULT_PERMISSION_MAP.BACKER,
    });
    expect(hasBit(oldCreator, "profile.template_publish")).toBe(false);
    expect(hasBit(migrated.CREATOR, "profile.template_publish")).toBe(true);
    expect(hasBit(migrated.BACKER, "profile.template_publish")).toBe(false);
  });

  it("keeps bits above 31 and migrates chatbot flags onto v4 maps", () => {
    const onlyChatbot = maskFromKeys(["admin.chatbot"]);
    expect(hasBit(onlyChatbot, "admin.chatbot")).toBe(true);
    expect(hasBit(onlyChatbot, "assistant.use")).toBe(false);
    expect(hasBit(setBit(onlyChatbot, "admin.chatbot", false), "admin.chatbot")).toBe(false);
    expect(hasBit(DEFAULT_PERMISSION_MAP.ADMIN, "admin.chatbot")).toBe(true);
    expect(hasBit(DEFAULT_PERMISSION_MAP.BACKER, "assistant.quick")).toBe(true);
    expect(hasBit(DEFAULT_PERMISSION_MAP.GUEST, "assistant.use")).toBe(true);
    expect(hasBit(DEFAULT_PERMISSION_MAP.CREATOR, "admin.chatbot")).toBe(false);

    const migrated = sanitizePermissionMap({ v: 4, ADMIN: 2147483647, GUEST: 64 });
    expect(hasBit(migrated.ADMIN, "admin.panel")).toBe(true);
    expect(hasBit(migrated.ADMIN, "admin.chatbot")).toBe(true);
    expect(hasBit(migrated.GUEST, "pledge.create")).toBe(true);
    expect(hasBit(migrated.GUEST, "assistant.quick")).toBe(true);
    expect(hasBit(migrated.GUEST, "campaign.create")).toBe(false);
  });
});
