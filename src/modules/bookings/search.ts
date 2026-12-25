import { searchSchema } from "./schemas";

export type StaySearchInput = { from: string; to: string; people: number };

type Params = Record<string, string | string[] | undefined>;

/** Даты из адреса; если они не подходят — запасные и объяснение. */
export function readSearch(params: Params, fallback: StaySearchInput) {
  const { from, to, people } = params;
  const input = searchSchema.safeParse({
    from: from ?? fallback.from,
    to: to ?? fallback.to,
    people: people ?? fallback.people,
  });
  return input.success
    ? { stay: input.data }
    : { stay: fallback, error: input.error.issues[0].message };
}
