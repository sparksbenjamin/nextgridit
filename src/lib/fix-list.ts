import { cache } from "react";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";

// This Week's Fix List: one JSON data file per edition under
// content/fix-list/<publish-date>.json drives the hub, the edition page,
// RSS and /fix-list/latest.json. A normal week is a new data file and no
// new code (fleet-ops/handoffs/weekly-fix-list-2026-12-28.md, Content's
// data-file template §4).
const fixListDirectory = path.join(process.cwd(), "content", "fix-list");

export type FixListItem = {
  id: number;
  product: string;
  who: string;
  what: string;
  tell: string;
  do: string;
  minutes: number;
  vendorUrl: string;
  cisaDateAdded: string;
  cisaDueDate?: string;
  cveIds: string[];
};

export type FixListIgnore = {
  product: string;
  note: string;
  cisaDateAdded: string;
};

export type FixListEdition = {
  editionDate: string;
  dataWindow: { from: string; to: string };
  quietWeek: boolean;
  header: { title: string; intro: string };
  topThree?: number[];
  items?: FixListItem[];
  ignore?: FixListIgnore[];
  insuranceCheck?: {
    question: string;
    check: string;
    offerText: string;
    offerHref: string;
  };
};

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function isEditionFile(name: string): boolean {
  return name.endsWith(".json") && DATE_PATTERN.test(name.slice(0, -5));
}

function validate(edition: FixListEdition, file: string): void {
  if (!DATE_PATTERN.test(edition.editionDate)) {
    throw new Error(`fix-list: ${file} editionDate must be YYYY-MM-DD.`);
  }
  if (edition.editionDate !== file.slice(0, -5)) {
    throw new Error(
      `fix-list: ${file} editionDate ${edition.editionDate} must match the file name.`,
    );
  }
  if (edition.quietWeek) return;
  if (!edition.items?.length) {
    throw new Error(`fix-list: ${file} has no items and is not a quiet week.`);
  }
  for (const id of edition.topThree ?? []) {
    if (!edition.items.some((item) => item.id === id)) {
      throw new Error(`fix-list: ${file} topThree id ${id} has no matching item.`);
    }
  }
  for (const item of edition.items) {
    if (!item.vendorUrl || !/^https:\/\//.test(item.vendorUrl)) {
      throw new Error(`fix-list: ${file} item ${item.id} needs an https vendor advisory.`);
    }
    if (!DATE_PATTERN.test(item.cisaDateAdded)) {
      throw new Error(`fix-list: ${file} item ${item.id} cisaDateAdded must be YYYY-MM-DD.`);
    }
  }
}

export const getFixListEditions = cache((): FixListEdition[] => {
  const files = readdirSync(fixListDirectory)
    .filter(isEditionFile)
    .sort()
    .reverse();
  return files.map((file) => {
    const edition = JSON.parse(
      readFileSync(path.join(fixListDirectory, file), "utf8"),
    ) as FixListEdition;
    validate(edition, file);
    return edition;
  });
});

export function getFixListEdition(date: string): FixListEdition | undefined {
  return getFixListEditions().find((edition) => edition.editionDate === date);
}

export function getLatestFixListEdition(): FixListEdition | undefined {
  return getFixListEditions()[0];
}

export function fixListEditionPath(edition: FixListEdition): string {
  return `/fix-list/${edition.editionDate}/`;
}

export function formatFixListDate(date: string): string {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString("en-US", {
    timeZone: "UTC",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}
