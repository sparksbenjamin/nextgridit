import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";

// IndexNow key file: the filename must equal the trimmed content so the
// published key file proves control of the host.
test("IndexNow key file is self-consistent", () => {
  const key = "8348f9f0ce8b2b55e177861a87b9dff9";
  const keyPath = "public/8348f9f0ce8b2b55e177861a87b9dff9.txt";

  assert.equal(existsSync(keyPath), true, "key file missing from public/");
  const content = readFileSync(keyPath, "utf8");
  assert.equal(
    content.trim(),
    key,
    "key file content does not match the published key",
  );
  assert.match(key, /^[0-9a-f]{32}$/, "key is not a 32-character hex string");
});
