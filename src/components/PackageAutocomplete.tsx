"use client";

import { useEffect, useRef, useState } from "react";

export function PackageAutocomplete({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (name: string) => void;
  placeholder?: string;
}) {
  const [input, setInput] = useState(value);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => setInput(value), [value]);

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (!input) {
      setSuggestions([]);
      return;
    }
    debounceRef.current = setTimeout(async () => {
      const res = await fetch(`/api/packages?q=${encodeURIComponent(input)}`);
      if (!res.ok) return;
      const body = await res.json();
      setSuggestions(body.slice(0, 8).map((p: { name: string }) => p.name));
    }, 200);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [input]);

  return (
    <div ref={containerRef} className="relative flex-1">
      <label className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-[var(--color-text-faint)]">
        {label}
      </label>
      <input
        value={input}
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          setInput(e.target.value);
          onChange(e.target.value);
          setOpen(true);
        }}
        placeholder={placeholder}
        className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-card)] px-3.5 py-2.5 font-mono text-sm text-[var(--color-text)] placeholder:text-[var(--color-text-faint)] focus:border-teal-400/50 focus:outline-none focus:ring-2 focus:ring-teal-400/20"
      />
      {open && suggestions.length > 0 && (
        <ul className="absolute z-30 mt-1 w-full overflow-hidden rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-elevated)] shadow-lg">
          {suggestions.map((name) => (
            <li key={name}>
              <button
                type="button"
                onClick={() => {
                  onChange(name);
                  setInput(name);
                  setOpen(false);
                }}
                className="block w-full px-3.5 py-2 text-left font-mono text-sm text-[var(--color-text-muted)] hover:bg-slate-900/5 hover:text-[var(--color-text)]"
              >
                {name}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
