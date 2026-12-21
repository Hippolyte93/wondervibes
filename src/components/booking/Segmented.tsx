"use client";

/** Choix simple en « pilules » côte à côte (radio accessible). */
export function Segmented<T extends string>({
  name,
  label,
  options,
  value,
  onChange,
}: {
  name: string;
  label: string;
  options: { id: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex w-full rounded-full bg-ink/[0.06] p-1 sm:w-auto">
      {options.map((o) => (
        <label
          key={o.id}
          className={`flex-1 cursor-pointer whitespace-nowrap rounded-full px-5 py-2 text-center font-semibold transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-flame sm:flex-none ${
            value === o.id ? "bg-white text-ink shadow-sm" : "text-ink/60 hover:text-ink"
          }`}
        >
          <input type="radio" name={name} value={o.id} checked={value === o.id} onChange={() => onChange(o.id)} className="sr-only" />
          {o.label}
        </label>
      ))}
    </div>
  );
}
