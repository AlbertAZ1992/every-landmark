import type { Landmark } from "@/types";
function clean(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^\p{L}\p{N}]/gu, "");
}
export function filter(items: Landmark[], text: string, city: string) {
  const words = text.trim().split(/\s+/).map(clean);
  return items.filter((item) => {
    if (city && item.city !== city && place(item) !== city) return false;
    const query = clean(
      [item.name, item.city, item.country, item.id, ...(item.keys ?? [])].join(" "),
    );
    return words.every((term) => query.includes(term));
  });
}
export function link(item: Landmark, present = false) {
  return (
    "#" + (present ? "present" : "view") + "/" + (item.sample ? "sample/" : "model/") + item.id
  );
}
export function place(item: Landmark) {
  return item.city === item.country ? item.city : [item.city, item.country].join(", ");
}

type ReviewSubject = Pick<Landmark, "id" | "name" | "city" | "revision">;

export function correctionText(text: string, subjects: ReviewSubject[], id: string | null) {
  const match = subjects.find((subject) => subject.id === id);
  if (!match) return text;
  const title = [match.name, match.city, match.id, "r" + match.revision].join(" · ");
  return text.replace("Give the model ID, city and revision. ", () => title + "\n\n");
}

const collection = "EveryLandmark contributors";

export function byline(item: Landmark) {
  return item.authors
    ?.map((name) => (name === collection ? "EveryLandmark collection" : name))
    .join(", ");
}

export function modelAuthors(items: Landmark[]) {
  const authors = new Map<string, Landmark[]>();
  for (const item of items) {
    for (const name of new Set(item.authors)) {
      if (!name.trim() || name === collection) continue;
      const group = authors.get(name) ?? [];
      group.push(item);
      authors.set(name, group);
    }
  }
  return authors;
}

export function cities(items: Landmark[], term: string) {
  const grouped = new Map<
    string,
    { label: string; city: string; country: string; count: number }
  >();
  for (const item of items) {
    const label = place(item);
    if (!clean(label).includes(clean(term))) continue;
    const row = grouped.get(label) ?? { label, city: item.city, country: item.country, count: 0 };
    row.count++;
    grouped.set(label, row);
  }
  return [...grouped.values()].sort((a, b) => a.label.localeCompare(b.label, "en"));
}

export type Access = Landmark["rights"]["access"] | "all";
export function byAccess(items: Landmark[], access: Access) {
  return access === "all" ? items : items.filter((item) => item.rights.access === access);
}

export const pageSize = 20;

export function pageWindow(total: number, target: number, all = false) {
  const count = Math.max(1, Math.ceil(total / pageSize));
  const current = Math.max(1, Math.min(count, target));
  const start = all ? 0 : (current - 1) * pageSize;
  return {
    total,
    current,
    count,
    start,
    end: all ? total : Math.min(total, start + pageSize),
    all,
  };
}
