"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { FIELDS, type Field } from "@/lib/fields";
import { renderList, renderPlace } from "@/lib/render";
import { fromCode, toCode, type Kind, type Place } from "@/lib/types";
import { fmtRating } from "@/lib/format";

// leaflet touches window on import, so it must not be server-rendered
const MapPanel = dynamic(() => import("./MapPanel"), { ssr: false });

export type Tone = "user" | "out" | "dim" | "err";
export type Line = { id: number; text: string; tone: Tone };

const TONE_CLASS: Record<Tone, string> = {
  user: "text-neutral-900",
  out: "text-neutral-900",
  dim: "text-neutral-400",
  err: "text-neutral-900 underline decoration-neutral-300 underline-offset-4",
};

const BANNER = [
  "WHSBTAIND v1",
  "where has sami been to already in north dallas",
  "type /help",
];

const HELP = [
  "",
  "  /add coffee        log a coffee shop, one question at a time",
  "  /add food          log a restaurant",
  "  /view              everything, newest first",
  "  /view coffee       coffee only",
  "  /view food         food only",
  "  /remove <id>       delete an entry, e.g. /remove 3",
  "  /map               every pin on one map",
  "  /locate <id>       retry the pin for one entry",
  "  /stats             counts and averages",
  "  /login <pass>      unlock /add and /remove on this device",
  "  /logout            lock it back up",
  "  /clear             wipe the screen",
  "  /help              this",
  "",
  "  during /add: enter skips an optional question, /cancel bails",
  "",
];

type Flow = {
  kind: Kind;
  fields: Field[];
  index: number;
  answers: Record<string, string>;
};

let nextId = 0;

export default function Terminal() {
  const [lines, setLines] = useState<Line[]>(() =>
    BANNER.map((text) => ({ id: nextId++, text, tone: "dim" as Tone })),
  );
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [flow, setFlow] = useState<Flow | null>(null);
  const [unlocked, setUnlocked] = useState(false);
  const [mapPlaces, setMapPlaces] = useState<Place[] | null>(null);
  const [history, setHistory] = useState<string[]>([]);
  const [historyAt, setHistoryAt] = useState<number | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const print = useCallback((text: string, tone: Tone = "out") => {
    setLines((prev) => [...prev, { id: nextId++, text, tone }]);
  }, []);

  const printAll = useCallback((texts: string[], tone: Tone = "out") => {
    setLines((prev) => [
      ...prev,
      ...texts.map((text) => ({ id: nextId++, text, tone })),
    ]);
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [lines, busy, mapPlaces]);

  // the cookie is httpOnly, so only the server can say whether we are unlocked
  useEffect(() => {
    fetch("/api/auth")
      .then((response) => response.json())
      .then((data) => setUnlocked(Boolean(data.unlocked)))
      .catch(() => setUnlocked(false));
  }, []);

  const fetchPlaces = useCallback(async (kind?: Kind): Promise<Place[]> => {
    const query = kind ? `?kind=${kind}` : "";
    const response = await fetch(`/api/places${query}`);
    const data = await response.json();
    if (!response.ok) throw new Error(data.error ?? "could not read the log");
    return data.places as Place[];
  }, []);

  const saveFlow = useCallback(
    async (kind: Kind, answers: Record<string, string>) => {
      const response = await fetch("/api/places", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ kind, ...answers }),
      });
      const data = await response.json();
      if (!response.ok) {
        print(`  ${data.error ?? "could not save that"}`, "err");
        return;
      }

      const place = data.place as Place;
      printAll(["", `  ✓ logged #${toCode(place.id)}`, ...renderPlace(place).map((l) => `  ${l}`), ""]);
    },
    [print, printAll],
  );

  // one question at a time; the answer is echoed by the submit handler
  const advance = useCallback(
    async (current: Flow, raw: string) => {
      const field = current.fields[current.index];
      const answer = raw.trim();

      if (answer === "/cancel") {
        setFlow(null);
        print("  cancelled", "dim");
        return;
      }

      if (!answer && field.required) {
        print(`  ${field.key} is required (or /cancel)`, "err");
        return;
      }

      if (answer && field.validate) {
        const problem = field.validate(answer);
        if (problem) {
          print(`  ${problem}`, "err");
          return;
        }
      }

      const answers = {
        ...current.answers,
        [field.key]: field.clean ? field.clean(answer) : answer,
      };
      const index = current.index + 1;

      if (index < current.fields.length) {
        setFlow({ ...current, index, answers });
        return;
      }

      setFlow(null);
      await saveFlow(current.kind, answers);
    },
    [print, saveFlow],
  );

  const runCommand = useCallback(
    async (raw: string) => {
      const input = raw.trim();
      if (!input) return;

      const [head, ...args] = input.split(/\s+/);
      const command = head.replace(/^\//, "").toLowerCase();

      switch (command) {
        case "help":
        case "?": {
          printAll(HELP);
          return;
        }

        case "clear":
        case "cls": {
          setLines([]);
          return;
        }

        case "add": {
          if (!unlocked) {
            print("  read-only. run /login <passphrase> first", "err");
            return;
          }

          const kind = args[0]?.toLowerCase();
          const resolved: Kind | null =
            kind === "coffee" ? "coffee" : kind === "food" || kind === "restaurant" ? "food" : null;

          if (!resolved) {
            print("  /add coffee   or   /add food", "err");
            return;
          }
          setFlow({ kind: resolved, fields: FIELDS[resolved], index: 0, answers: {} });
          return;
        }

        case "view":
        case "list": {
          const arg = args[0]?.toLowerCase();
          const kind: Kind | undefined =
            arg === "coffee" ? "coffee" : arg === "food" || arg === "restaurant" ? "food" : undefined;

          if (arg && !kind && arg !== "all") {
            print(`  /view takes coffee, food, or nothing at all`, "err");
            return;
          }

          const places = await fetchPlaces(kind);
          printAll(renderList(places, kind ?? "everything"));
          return;
        }

        case "remove":
        case "rm": {
          if (!unlocked) {
            print("  read-only. run /login <passphrase> first", "err");
            return;
          }

          const id = args[0] ? fromCode(args[0]) : null;
          if (!id) {
            print("  /remove <id>, the little #number next to an entry", "err");
            return;
          }

          const response = await fetch(`/api/places/${id}`, { method: "DELETE" });
          const data = await response.json();
          if (!response.ok) {
            print(`  ${data.error ?? "could not remove that"}`, "err");
            return;
          }
          print(`  ✓ removed ${data.removed.name.toLowerCase()}`, "dim");
          return;
        }

        case "map": {
          const places = await fetchPlaces();
          if (places.length === 0) {
            print("  nothing to map yet", "dim");
            return;
          }
          setMapPlaces(places);
          return;
        }

        case "locate": {
          if (!unlocked) {
            print("  read-only. run /login <passphrase> first", "err");
            return;
          }

          const id = args[0] ? fromCode(args[0]) : null;
          if (!id) {
            print("  /locate <id>", "err");
            return;
          }

          const response = await fetch(`/api/places/${id}/geocode`, { method: "POST" });
          const data = await response.json();
          if (!response.ok) {
            print(`  ${data.error ?? "could not locate that"}`, "err");
            return;
          }
          print(`  ✓ pinned ${data.located.name.toLowerCase()}`, "dim");
          print(`    ${data.located.label}`, "dim");
          return;
        }

        case "login": {
          const passphrase = input.slice(head.length).trim();
          if (!passphrase) {
            print("  /login <passphrase>", "err");
            return;
          }

          const response = await fetch("/api/auth", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ passphrase }),
          });

          if (!response.ok) {
            print("  wrong passphrase", "err");
            return;
          }
          setUnlocked(true);
          print("  ✓ unlocked, and remembered on this device", "dim");
          return;
        }

        case "logout": {
          await fetch("/api/auth", { method: "DELETE" });
          setUnlocked(false);
          print("  ✓ locked", "dim");
          return;
        }

        case "stats": {
          const places = await fetchPlaces();
          if (places.length === 0) {
            print("  nothing logged yet", "dim");
            return;
          }

          const coffee = places.filter((p) => p.kind === "coffee");
          const food = places.filter((p) => p.kind === "food");
          const cities = new Set(places.map((p) => p.city).filter(Boolean));
          const best = [...places].sort((a, b) => b.rating - a.rating)[0];

          printAll([
            "",
            `  ${places.length} places · ${cities.size} cities`,
            `  coffee  ${coffee.length}${coffee.length ? ` · avg ${avg(coffee)}` : ""}`,
            `  food    ${food.length}${food.length ? ` · avg ${avg(food)}` : ""}`,
            `  best    ${best.name.toLowerCase()} · ${fmtRating(best.rating)}`,
            "",
          ]);
          return;
        }

        default: {
          print(`  unknown command: ${head}`, "err");
          print("  type /help to see what works", "dim");
        }
      }
    },
    [fetchPlaces, print, printAll, unlocked],
  );

  const submit = useCallback(async () => {
    if (busy) return;
    const raw = value;
    setValue("");

    const prefix = flow ? flow.fields[flow.index].question : ">";
    // the transcript stays on screen, so the passphrase must not
    const echo = /^\/?login\s+\S/i.test(raw.trim())
      ? raw.trim().split(/\s+/)[0] + " ••••••"
      : raw;
    print(`${prefix} ${echo}`, "user");

    if (!flow && raw.trim() && !/^\/?login\s/i.test(raw.trim())) {
      setHistory((prev) => [...prev, raw.trim()]);
    }
    setHistoryAt(null);

    setBusy(true);
    try {
      if (flow) {
        await advance(flow, raw);
      } else {
        await runCommand(raw);
      }
    } catch (error) {
      print(`  ${error instanceof Error ? error.message : "something broke"}`, "err");
    } finally {
      setBusy(false);
      inputRef.current?.focus();
    }
  }, [advance, busy, flow, print, runCommand, value]);

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      void submit();
      return;
    }

    if (event.key === "Escape" && mapPlaces) {
      event.preventDefault();
      setMapPlaces(null);
      return;
    }

    if (event.key === "Escape" && flow) {
      event.preventDefault();
      setFlow(null);
      setValue("");
      print("  cancelled", "dim");
      return;
    }

    // history is for commands; inside a flow the arrows stay out of the way
    if (flow) return;
    if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
    if (history.length === 0) return;

    event.preventDefault();
    const at = historyAt ?? history.length;
    const next =
      event.key === "ArrowUp"
        ? Math.max(0, at - 1)
        : Math.min(history.length, at + 1);

    setHistoryAt(next === history.length ? null : next);
    setValue(next === history.length ? "" : history[next]);
  };

  const prompt = busy ? "…" : flow ? flow.fields[flow.index].question : ">";

  return (
    <main
      className="flex h-full flex-col px-4 pt-5 sm:px-6"
      onClick={(event) => {
        if ((event.target as HTMLElement).closest("[data-map]")) return;
        inputRef.current?.focus();
      }}
    >
      <header className="shrink-0 pb-4">
        <div className="flex items-baseline justify-between gap-3">
          <h1 className="text-base font-semibold tracking-[0.18em]">WHSBTAIND</h1>
          <span className="shrink-0 text-neutral-400">
            {unlocked ? "unlocked" : "read-only"}
          </span>
        </div>
        <p className="text-neutral-400">
          where has sami been to already in north dallas
        </p>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        {lines.map((line) => (
          <p
            key={line.id}
            className={`whitespace-pre-wrap break-words ${TONE_CLASS[line.tone]}`}
          >
            {/* a blank string collapses to zero height, which eats the spacing */}
            {line.text || "\u00A0"}
          </p>
        ))}
        <div ref={bottomRef} />
      </div>

      {mapPlaces ? (
        <MapPanel places={mapPlaces} onClose={() => setMapPlaces(null)} />
      ) : null}

      <div className="flex shrink-0 items-baseline gap-2 border-t border-neutral-200 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <span aria-hidden className="shrink-0 select-none text-neutral-400">
          {prompt}
        </span>
        <input
          ref={inputRef}
          autoFocus
          value={value}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={onKeyDown}
          className="w-full min-w-0"
          aria-label={flow ? flow.fields[flow.index].question : "command"}
          enterKeyHint="go"
          autoCapitalize="off"
          autoCorrect="off"
          autoComplete="off"
          spellCheck={false}
        />
      </div>
    </main>
  );
}

function avg(places: Place[]): string {
  return (places.reduce((sum, p) => sum + p.rating, 0) / places.length).toFixed(1);
}
