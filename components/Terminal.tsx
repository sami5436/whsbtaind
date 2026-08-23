"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type Tone = "user" | "out" | "dim" | "ok" | "err";
export type Line = { id: number; text: string; tone: Tone };

const TONE_CLASS: Record<Tone, string> = {
  user: "text-neutral-900",
  out: "text-neutral-900",
  dim: "text-neutral-400",
  ok: "text-neutral-900",
  err: "text-neutral-900 underline decoration-neutral-300 underline-offset-4",
};

const BANNER = [
  "WHSBTAIND v1",
  "where has sami been to already in north dallas",
  "type /help",
];

let nextId = 0;

export default function Terminal() {
  const [lines, setLines] = useState<Line[]>(() =>
    BANNER.map((text) => ({ id: nextId++, text, tone: "dim" as Tone })),
  );
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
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
  }, [lines, busy]);

  const runCommand = useCallback(
    async (raw: string) => {
      const input = raw.trim();
      if (!input) return;

      const [head, ...rest] = input.split(/\s+/);
      const command = head.replace(/^\//, "").toLowerCase();
      const args = rest;

      switch (command) {
        case "help":
        case "?":
          printAll(HELP);
          return;

        case "clear":
        case "cls":
          setLines([]);
          return;

        default:
          print(`unknown command: ${head}`, "err");
          print("type /help to see what works", "dim");
          return;
      }
      // args stay referenced for the commands added on the next branches
      void args;
    },
    [print, printAll],
  );

  const submit = useCallback(async () => {
    if (busy) return;
    const raw = value;
    setValue("");

    print(`> ${raw}`, "user");
    if (raw.trim()) {
      setHistory((prev) => [...prev, raw.trim()]);
    }
    setHistoryAt(null);

    setBusy(true);
    try {
      await runCommand(raw);
    } catch (error) {
      print(error instanceof Error ? error.message : "something broke", "err");
    } finally {
      setBusy(false);
      inputRef.current?.focus();
    }
  }, [busy, print, runCommand, value]);

  // up/down walks the command history, like a real shell
  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      void submit();
      return;
    }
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

  return (
    <main
      className="flex h-full flex-col px-4 pt-5 sm:px-6"
      onClick={() => inputRef.current?.focus()}
    >
      <header className="shrink-0 pb-4">
        <h1 className="text-base font-semibold tracking-[0.18em]">WHSBTAIND</h1>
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
            {line.text}
          </p>
        ))}
        <div ref={bottomRef} />
      </div>

      <div className="flex shrink-0 items-center gap-2 border-t border-neutral-200 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <span aria-hidden className="select-none text-neutral-400">
          {busy ? "…" : ">"}
        </span>
        <input
          ref={inputRef}
          autoFocus
          value={value}
          disabled={busy}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={onKeyDown}
          className="w-full disabled:opacity-40"
          aria-label="command"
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

const HELP = [
  "",
  "  /help              this",
  "  /clear             wipe the screen",
  "",
];
