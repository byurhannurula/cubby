import { type CategoryId, partKind } from './categories';
import type { FullItem, Part } from './types';
import { capacitanceOf, parseCapacitance, parseResistance } from './values';

const fold = (s: string) => s.toLowerCase().replace(/[µμ]/g, 'u');

/**
 * Matches by electrical value first: "10k" finds 10 kΩ but not 510 kΩ, and
 * "104" or "0.1uF" finds 100 nF.
 */
export function partMatches(
  part: Pick<Part, 'label'>,
  kind: CategoryId,
  query: string,
): boolean {
  const q = query.trim();
  if (!q) return false;
  if (kind === 'resistor') {
    const wanted = parseResistance(q);
    if (wanted !== null) return parseResistance(part.label) === wanted;
  }
  if (kind === 'capacitor') {
    const wanted = parseCapacitance(q);
    if (wanted !== null) return capacitanceOf(part.label) === wanted;
  }
  return fold(part.label).includes(fold(q));
}

function itemMatches(item: FullItem, query: string): boolean {
  const haystack = fold(
    [
      item.name,
      item.categoryLabel,
      item.placeName,
      item.slot,
      item.notes,
      item.serial,
      ...item.details.flatMap((d) => [d.name, d.value]),
      ...item.purchases.flatMap((p) => [p.title, p.orderNo, p.store]),
    ].join('\n'),
  );
  return fold(query)
    .trim()
    .split(/\s+/)
    .every((word) => haystack.includes(word));
}

export type PartHit = { item: FullItem; part: Part };

export function searchItems(items: FullItem[], query: string) {
  if (!query.trim()) return { items, parts: [] as PartHit[] };
  return {
    items: items.filter((i) => itemMatches(i, query)),
    parts: items.flatMap((item) =>
      item.parts
        .filter((part) =>
          partMatches(part, partKind(item.kind, part.label), query),
        )
        .map((part) => ({ item, part })),
    ),
  };
}
