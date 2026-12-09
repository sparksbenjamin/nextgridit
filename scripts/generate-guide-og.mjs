import { mkdirSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import sharp from "sharp";

const root = process.cwd();
const guidesDirectory = path.join(root, "content", "guides");
const outputDirectory = path.join(root, "public", "og", "guides");
const lockup = readFileSync(path.join(root, "public", "brand", "lockup.svg"));

mkdirSync(outputDirectory, { recursive: true });

function escapeXml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function wrapTitle(title, maxChars = 24, maxLines = 4) {
  const words = title.split(/\s+/);
  const lines = [];
  let current = "";
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (next.length <= maxChars || !current) {
      current = next;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  if (lines.length > maxLines) {
    lines.length = maxLines;
    lines[maxLines - 1] = `${lines[maxLines - 1].replace(/[.,;:]$/, "")}…`;
  }
  return lines;
}

function buildBackground(title) {
  const lines = wrapTitle(title);
  const titleMarkup = lines
    .map(
      (line, index) =>
        `<text x="72" y="${274 + index * 68}" font-family="Arial, Helvetica, sans-serif" font-size="56" font-weight="600" fill="#112d24">${escapeXml(line)}</text>`,
    )
    .join("");

  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="#f8f8e8"/>
  <rect x="0" y="0" width="8" height="630" fill="#17633d"/>
  <text x="72" y="186" font-family="monospace" font-size="17" font-weight="700" letter-spacing="3" fill="#17633d">FIELD GUIDE</text>
  ${titleMarkup}
  <rect x="72" y="536" width="86" height="3" fill="#17633d"/>
  <text x="72" y="574" font-family="Arial, Helvetica, sans-serif" font-size="18" fill="#4c5b50">NextGridIT · Guides · nextgridit.com</text>
  ${[0, 1, 2]
    .flatMap((row) =>
      [0, 1, 2].map(
        (column) =>
          `<rect x="${928 + column * 82}" y="${356 + row * 82}" width="70" height="70" rx="10" fill="${row === 2 && column === 2 ? "#c9df9c" : "#e4efdf"}"/>`,
      ),
    )
    .join("")}
</svg>`);
}

const guides = readdirSync(guidesDirectory)
  .filter((file) => file.endsWith(".md") && !file.startsWith("_") && file !== "README.md")
  .sort();

const cards = [];
for (const file of guides) {
  const slug = file.replace(/\.md$/, "");
  const data = matter(readFileSync(path.join(guidesDirectory, file), "utf8")).data;
  const title = data.metaTitle ?? data.title;
  if (!title) throw new Error(`${file}: missing title`);

  const background = await sharp(buildBackground(title)).png().toBuffer();
  await sharp(background)
    .composite([
      {
        input: await sharp(lockup).resize({ width: 238 }).png().toBuffer(),
        top: 48,
        left: 72,
      },
    ])
    .png()
    .toFile(path.join(outputDirectory, `${slug}.png`));

  cards.push({ slug, title, file: `/og/guides/${slug}.png` });
}

console.log(`Wrote ${cards.length} guide cards to ${outputDirectory}`);
