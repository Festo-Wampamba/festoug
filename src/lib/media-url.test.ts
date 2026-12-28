import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { resolveMediaUrl, isRemoteMediaUrl } from "./media-url";

describe("resolveMediaUrl", () => {
  it("preserves full Backblaze B2 https URLs without adding a leading slash", () => {
    const url = "https://media.festoug.com/migrated/media/5bf7489a74a6786a.webp";
    assert.equal(resolveMediaUrl(url), url);
    assert.equal(isRemoteMediaUrl(url), true);
  });

  it("normalizes bare relative paths and keeps root-relative paths", () => {
    assert.equal(resolveMediaUrl("images/project-1.jpg"), "/images/project-1.jpg");
    assert.equal(resolveMediaUrl("/images/avatar-1.png"), "/images/avatar-1.png");
    assert.equal(isRemoteMediaUrl("/images/avatar-1.png"), false);
  });

  it("returns fallback for empty or unsafe values", () => {
    assert.equal(resolveMediaUrl(null, "/fallback.png"), "/fallback.png");
    assert.equal(resolveMediaUrl("", "/fallback.png"), "/fallback.png");
    assert.equal(resolveMediaUrl("//evil.com/x.png", "/fallback.png"), "/fallback.png");
    assert.equal(resolveMediaUrl("javascript:alert(1)", "/fallback.png"), "/fallback.png");
  });
});
