import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import matter from "gray-matter";

const guidesDirectory = path.join(process.cwd(), "content", "guides");

function isoDate(value: unknown): string {
  assert.ok(value instanceof Date || typeof value === "string", "missing date");
  return new Date(value).toISOString().slice(0, 10);
}

test("guide frontmatter dates agree with the rendered updatedAt", () => {
  const files = readdirSync(guidesDirectory).filter(
    (file) => file.endsWith(".md") && file !== "README.md",
  );
  assert.ok(files.length > 0, "no guide files found");

  for (const file of files) {
    const { data } = matter(
      readFileSync(path.join(guidesDirectory, file), "utf8"),
    );
    assert.ok(data.updatedAt, `${file}: missing updatedAt`);
    if (data.last_updated !== undefined) {
      assert.equal(
        isoDate(data.last_updated),
        isoDate(data.updatedAt),
        `${file}: last_updated must equal updatedAt or be removed`,
      );
    }
  }
});
