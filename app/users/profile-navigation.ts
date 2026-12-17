export function profilePath(id: number | string) {
  return `/users/${id}`;
}

export function profileUrl(base: string, id: number) {
  return new URL(profilePath(id), base).href;
}

export type ChartView = { zoom: number; left: number; top: number };
export type Visit = {
  url: string;
  id: number;
  top: number;
  expanded?: number[];
  chart?: { collapsed: (string | null)[]; view: ChartView };
};

export function returnVisit(saved: Visit | null, url: string, users?: { id: number }[]) {
  if (!saved || saved.url !== url) return;
  if (!users) return saved;
  const ids = new Set(users.map(user => user.id));
  if (!ids.has(saved.id)) return;
  return { ...saved, expanded: saved.expanded?.filter(id => ids.has(id)) };
}
