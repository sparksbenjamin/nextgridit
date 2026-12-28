import { getLatestFixListEdition } from "@/lib/fix-list";

// Machine-readable copy of the current edition's facts (Content's §4
// template): the same data file that renders the pages, served verbatim.
export const dynamic = "force-static";

export function GET(): Response {
  const edition = getLatestFixListEdition();
  if (!edition) {
    return new Response("{}", {
      headers: { "Content-Type": "application/json" },
    });
  }
  return new Response(JSON.stringify(edition, null, 2) + "\n", {
    headers: { "Content-Type": "application/json" },
  });
}
