import { useId, useState } from "react";
import type { FocusEvent, ReactNode } from "react";
import { Alert, Card, Spinner } from "react-bootstrap";
import type { User } from "../types/models";

export type Page =
  | "overview"
  | "properties"
  | "tickets"
  | "requests"
  | "people"
  | "support"
  | "face";

export type SearchOption = {
  value: number;
  label: string;
  detail?: string;
};

export function SearchableSelect({
  options,
  value,
  onChange,
  placeholder,
  ariaLabel,
  disabled = false,
}: {
  options: SearchOption[];
  value: number | null;
  onChange: (value: number | null) => void;
  placeholder: string;
  ariaLabel: string;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const optionsId = useId();
  const selected = options.find((option) => option.value === value);
  const filtered = options
    .filter((option) =>
      `${option.label} ${option.detail ?? ""}`
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
    )
    .slice(0, 50);

  function closeOnOutsideBlur(event: FocusEvent<HTMLDivElement>) {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      setOpen(false);
      setSearch("");
    }
  }

  return (
    <div className="search-select" onBlur={closeOnOutsideBlur}>
      <span className="search-select-icon" aria-hidden="true">
        ⌕
      </span>
      <input
        className="form-control"
        type="search"
        role="combobox"
        aria-label={ariaLabel}
        aria-expanded={open}
        aria-autocomplete="list"
        aria-controls={optionsId}
        placeholder={placeholder}
        disabled={disabled}
        value={open ? search : (selected?.label ?? "")}
        onFocus={() => {
          setSearch("");
          setOpen(true);
        }}
        onChange={(event) => {
          setSearch(event.target.value);
          setOpen(true);
          onChange(null);
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            setOpen(false);
            setSearch("");
          }
        }}
      />
      {open && !disabled && (
        <div className="search-select-menu" id={optionsId} role="listbox">
          {filtered.length ? (
            filtered.map((option) => (
              <button
                className="search-select-option"
                id={`search-option-${option.value}`}
                key={option.value}
                type="button"
                role="option"
                aria-selected={option.value === value}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  onChange(option.value);
                  setSearch("");
                  setOpen(false);
                }}
              >
                <strong>{option.label}</strong>
                {option.detail && <small>{option.detail}</small>}
              </button>
            ))
          ) : (
            <div className="search-select-empty">No matches found.</div>
          )}
          {options.length > filtered.length && (
            <div className="search-select-hint">Type to narrow the list.</div>
          )}
        </div>
      )}
    </div>
  );
}

export const roleLabel = (type: User["type"]) =>
  type === "manager"
    ? "Landlord"
    : type === "admin"
      ? "Administrator"
      : "Resident";
export const label = (value: string) =>
  value.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
export const messageFrom = (error: unknown) => {
  if (error && typeof error === "object" && "message" in error)
    return String(error.message);
  if (error && typeof error === "object" && "data" in error) {
    const data = error.data;
    if (data && typeof data === "object" && "message" in data)
      return String(data.message);
  }
  return "Something went wrong. Please try again.";
};

export function PageTitle({
  kicker,
  title,
  description,
  action,
}: {
  kicker: string;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="page-title">
      <div>
        <span className="eyebrow">{kicker}</span>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {action}
    </div>
  );
}

export function ErrorNotice({ error }: { error?: unknown }) {
  if (!error) return null;
  return (
    <Alert variant="danger" className="error-notice">
      {messageFrom(error)}
    </Alert>
  );
}

export function Metric({
  title,
  value,
  note,
  color,
}: {
  title: string;
  value: number;
  note: string;
  color: string;
}) {
  return (
    <Card className="metric-card">
      <Card.Body>
        <div className="metric-top">
          <span>{title}</span>
          <i className={"metric-mark " + color} />
        </div>
        <strong>{value}</strong>
        <small>{note}</small>
      </Card.Body>
    </Card>
  );
}

export function QuickLink({
  icon,
  title,
  detail,
  onClick,
}: {
  icon: string;
  title: string;
  detail: string;
  onClick: () => void;
}) {
  return (
    <button className="quick-link" onClick={onClick}>
      <span>{icon}</span>
      <span>
        <strong>{title}</strong>
        <small>{detail}</small>
      </span>
      <b>→</b>
    </button>
  );
}

export function EmptyState({ text }: { text: string }) {
  return (
    <div className="empty-state">
      <span>✳</span>
      <strong>All clear for now</strong>
      <p>{text}</p>
    </div>
  );
}

export function LoadingInline() {
  return (
    <div className="inline-loading">
      <Spinner size="sm" /> Loading…
    </div>
  );
}
