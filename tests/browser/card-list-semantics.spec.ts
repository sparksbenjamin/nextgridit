import { expect, test, type Page } from "@playwright/test";

// R-798: the four card grids were div soup — no `list`/`listitem` in the
// accessibility tree, so a screen reader read twenty, eight, eleven and twenty-two
// unrelated links instead of "list, 18 items". Each grid now renders `ul`/`li` with
// explicit `role="list"`/`role="listitem"` (the roles also survive the
// `display: contents` that keeps the grid layout byte-identical).
//
// The site groups its cards: /services/ has four labelled groups, /products/ three
// sections, /guides/ a featured card plus the grid, /technologies/ one grid. So the
// count that has to match the rendered cards is the page total — 18 / 8 / 11 / 22 —
// and each grid element is its own list. That structure is pinned below, so a future
// grid that forgets its list fails here rather than silently flattening.

const PAGES = [
  { path: "/services/", cards: 21, lists: 7, card: "a.service-card", heading: "h3" },
  // Labs-vs-products (2026-12-30): Exploit Detections card moved to Labs.
  // Products redesign (2026-12-30): /products/ no longer renders a card
  // grid — its five tool cards are covered by products-redesign.spec.ts
  // ("the five tool cards and their links").
  { path: "/guides/", cards: 11, lists: 2, card: "article.resource-card, article.featured-guide", heading: "h2" },
  // Batch 3b: the technologies grid is grouped by category (five
  // labelled lists, 5+4+4+6+3 cards); every card is still a listitem
  // and nothing sits outside a list.
  { path: "/technologies/", cards: 22, lists: 5, card: "article.resource-card", heading: "h2" },
] as const;

type GridFacts = {
  lists: number;
  items: number;
  cards: number;
  cardsOutsideLists: number;
  emptyLists: number;
  itemProblems: string[];
};

async function gridFacts(page: Page, cardSelector: string, headingSelector: string): Promise<GridFacts> {
  return page.evaluate(
    ([cardSel, headingSel]) => {
      const main = document.querySelector("main");
      if (!main) throw new Error("no main");
      const lists = [...main.querySelectorAll('ul[role="list"], [role="list"]')];
      const items = [...main.querySelectorAll('li[role="listitem"], [role="listitem"]')];
      const cards = [...main.querySelectorAll(cardSel)];
      const cardsOutsideLists = cards.filter((card) => !card.closest('li[role="listitem"], [role="listitem"]')).length;
      const emptyLists = lists.filter(
        (list) => list.querySelectorAll('li[role="listitem"], [role="listitem"]').length === 0,
      ).length;

      const itemProblems: string[] = [];
      for (const item of items) {
        const card = item.querySelector(cardSel);
        if (!card) {
          itemProblems.push(`item with no card: ${(item.textContent || "").trim().slice(0, 40)}`);
          continue;
        }
        const heading = item.querySelector(headingSel);
        const headingText = (heading?.textContent || "").trim();
        const links = [...item.querySelectorAll("a[href]")].filter(
          (link) => !link.closest("nav") && (link.textContent || "").trim(),
        );
        if (links.length === 0) {
          itemProblems.push(`item with no link: ${headingText.slice(0, 40)}`);
          continue;
        }
        // The card's own link is the one whose name is the heading when the heading is
        // itself a link, otherwise the first in-body link of the card.
        const headingLink = heading?.querySelector("a[href]") ?? null;
        const named = headingLink ?? links[0];
        const name = (named.textContent || "").replace(/\s+/g, " ").trim();
        if (!name) itemProblems.push(`unnamed card link: ${headingText.slice(0, 40)}`);
        if (headingLink && headingText && name !== headingText.replace(/\s+/g, " ").trim()) {
          itemProblems.push(`link name "${name}" != heading "${headingText}"`);
        }
        if (headingText && !(card.textContent || "").includes(headingText)) {
          itemProblems.push(`heading "${headingText}" not inside its card`);
        }
      }
      return { lists: lists.length, items: items.length, cards: cards.length, cardsOutsideLists, emptyLists, itemProblems };
    },
    [cardSelector, headingSelector] as const,
  );
}

test.describe("R-798 card grids expose list semantics", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  for (const spec of PAGES) {
    test(`${spec.path} is a real list of ${spec.cards} cards`, async ({ page }) => {
      test.setTimeout(120_000);
      await page.goto(`${spec.path}?cb=r798`, { waitUntil: "load" });
      await page.evaluate(() => document.fonts.ready);
      const facts = await gridFacts(page, spec.card, spec.heading);

      expect(facts.cards, `${spec.path} renders its cards`).toBe(spec.cards);
      expect(facts.items, `${spec.path}: every card is a listitem`).toBe(spec.cards);
      expect(facts.lists, `${spec.path}: one list per grid element`).toBe(spec.lists);
      expect(facts.cardsOutsideLists, `${spec.path}: no card outside a list`).toBe(0);
      expect(facts.emptyLists, `${spec.path}: no empty list`).toBe(0);
      expect(facts.itemProblems, `${spec.path}: every item carries its named card link`).toEqual([]);

      // The list is in the accessibility tree, not just the DOM: the container exposes
      // a `list` role and the items expose `listitem`.
      const snapshot = await page.locator("main").ariaSnapshot();
      expect(snapshot, `${spec.path}: the tree carries a list`).toContain("- list");
      const treeLines = snapshot.split("\n");
      const listLines = treeLines.filter((line) => /^\s*-\s*list\b/.test(line)).length;
      const listItemLines = treeLines.filter((line) => /\blistitem\b/.test(line)).length;
      expect(listLines, `${spec.path}: the tree exposes ${spec.lists} list(s)`).toBe(spec.lists);
      expect(listItemLines, `${spec.path}: the tree exposes ${spec.cards} items`).toBe(spec.cards);
    });
  }
});
