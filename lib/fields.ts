import type { Kind } from "./types";
import { parseDate } from "./format";

export type Field = {
  key: string;
  /** shown as the prompt prefix, e.g. `rating (1-10)? ` */
  question: string;
  /** blank answers are rejected when true */
  required?: boolean;
  /** returns an error message, or null when the answer is good */
  validate?: (value: string) => string | null;
  /** normalises the answer before it is sent to the server */
  clean?: (value: string) => string;
};

const rating: Field = {
  key: "rating",
  question: "rating (1-10)?",
  required: true,
  validate: (v) => {
    const n = Number(v);
    if (!Number.isFinite(n)) return "that's not a number";
    if (n < 1 || n > 10) return "ratings run 1 to 10";
    return null;
  },
};

const visitedOn: Field = {
  key: "visited_on",
  question: "when? (enter for today)",
  validate: (v) => (parseDate(v) ? null : "try 2026-08-23, 8/23, or yesterday"),
  clean: (v) => parseDate(v) ?? "",
};

const city: Field = { key: "city", question: "city? (enter to skip)" };
const note: Field = { key: "note", question: "note? (enter to skip)" };

const price: Field = {
  key: "price",
  question: "price? ($ / $$ / $$$, enter to skip)",
  validate: (v) => (/^\${1,4}$/.test(v) ? null : "use $, $$, or $$$"),
};

export const FIELDS: Record<Kind, Field[]> = {
  coffee: [
    { key: "name", question: "shop name?", required: true },
    rating,
    city,
    { key: "got", question: "what'd you get? (enter to skip)" },
    { key: "vibe", question: "vibe? (enter to skip)" },
    note,
    visitedOn,
  ],
  food: [
    { key: "name", question: "restaurant name?", required: true },
    rating,
    city,
    { key: "got", question: "what'd you order? (enter to skip)" },
    { key: "cuisine", question: "cuisine? (enter to skip)" },
    price,
    note,
    visitedOn,
  ],
};
