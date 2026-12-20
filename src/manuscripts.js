// Untouched authored manuscript catalogue. No sandbox world is constructed or executed.
export {
  catalogV4 as MANUSCRIPTS,
  contentStats as MANUSCRIPT_STATS,
} from "./people/frozen-v4/v4.mjs";
import { catalogV4 } from "./people/frozen-v4/v4.mjs";
export const manuscriptById = new Map(catalogV4.map((e) => [e.id, e]));
export const followIds = new Set(
  catalogV4.flatMap((e) =>
    e.choices.map((ch) => ch.next || ch.then?.id).filter(Boolean),
  ),
);
