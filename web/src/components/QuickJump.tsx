import { useEffect, useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { chains, engineering, numberOf, partners } from "../data/types";
import { readoutNumber } from "../logic/numbering";
import { siteLabel } from "../logic/engineering";
import {
  cdrName,
  searchAction,
  searchResidues,
  type SearchHit,
} from "../logic/search";
import { useWalk } from "../WalkProvider";
import "./QuickJump.css";

const groups = {
  engineering: "engineering",
  partner: "partners",
  site: "sites",
  domain: "regions",
  cdr: "regions",
  bond: "bonds",
  residue: "residues",
} as const;
type Group = (typeof groups)[keyof typeof groups] | "suggested";

export function QuickJump() {
  const { t } = useTranslation();
  const {
    state: { sub },
    dispatch,
  } = useWalk();
  const input = useRef<HTMLInputElement>(null);
  const listId = useId();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const hits = open ? searchResidues(query) : [];
  const optionId = (index: number) => listId + "-" + index;
  const rows = new Map<Group, [number, SearchHit][]>();
  hits.forEach((hit, index) => {
    const group = query.trim() ? groups[hit.kind] : "suggested";
    const items = rows.get(group) ?? [];
    items.push([index, hit]);
    rows.set(group, items);
  });

  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if (event.defaultPrevented || event.isComposing || event.altKey) return;
      const editing =
        event.target instanceof HTMLElement &&
        (event.target.isContentEditable ||
          event.target.matches("input, textarea, select"));
      const slash =
        event.key === "/" && !event.metaKey && !event.ctrlKey && !editing;
      const command =
        event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey);
      if (!slash && !command) return;
      event.preventDefault();
      input.current?.focus();
      setOpen(true);
    }
    document.addEventListener("keydown", shortcut);
    return () => document.removeEventListener("keydown", shortcut);
  }, []);

  function close() {
    setOpen(false);
    setActive(-1);
  }

  function choose(hit: SearchHit | undefined) {
    if (!hit) return;
    dispatch(searchAction(hit, sub));
    setQuery("");
    close();
    window.scrollTo({ top: 0 });
  }

  function label(hit: SearchHit) {
    if (hit.kind === "engineering")
      return t(`engineering.presets.${hit.id}.label`);
    if (hit.kind === "partner") return t(`partners.${hit.id}.name`);
    const residue = chains[hit.chain][hit.index];
    switch (hit.kind) {
      case "site":
        return t(`search.site.${hit.site}`);
      case "domain":
        return t(`cards.${hit.domain}.name`);
      case "cdr":
        return cdrName(hit.chain, hit.cdr);
      case "bond":
        return t("search.bondName", {
          from: numberOf(residue),
          to: residue.bond?.label,
        });
      case "residue":
        return readoutNumber(residue);
    }
  }

  function context(hit: SearchHit) {
    if (hit.kind === "engineering")
      return t("search.context", {
        chain: engineering[hit.id].sub,
        position: engineering[hit.id].sites.map(siteLabel).join(" / "),
      });
    if (hit.kind === "partner")
      return t("search.context", {
        chain: partners[hit.id].pdb,
        position: t("search.partnerContext"),
      });
    const residue = chains[hit.chain][hit.index];
    return t("search.context", {
      chain: hit.chain,
      position:
        hit.kind === "residue"
          ? t(`cards.${residue.d}.name`)
          : hit.kind === "bond"
            ? residue.bond?.chain
            : numberOf(residue),
    });
  }

  return (
    <div className="quick-jump" role="search" aria-label={t("search.label")}>
      <div className="jump-field">
        <svg
          width="16"
          height="16"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
          aria-hidden="true"
        >
          <circle cx="7" cy="7" r="4.5" />
          <path d="m10.5 10.5 3 3" />
        </svg>
        <input
          ref={input}
          type="text"
          role="combobox"
          aria-label={t("search.label")}
          aria-controls={listId}
          aria-expanded={open}
          aria-autocomplete="list"
          aria-activedescendant={hits[active] ? optionId(active) : undefined}
          aria-keyshortcuts="/ Meta+K Control+K"
          autoComplete="off"
          spellCheck={false}
          placeholder={t("search.placeholder")}
          value={query}
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
          onBlur={close}
          onChange={(event) => {
            setQuery(event.currentTarget.value);
            setOpen(true);
            setActive(-1);
          }}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing) return;
            const { key } = event;
            if (key === "Escape" && open) {
              event.preventDefault();
              event.stopPropagation();
              close();
            } else if (key === "Enter" && open && hits.length) {
              event.preventDefault();
              choose(hits[active < 0 ? 0 : active]);
            } else if (key === "ArrowDown" || key === "ArrowUp") {
              event.preventDefault();
              setOpen(true);
              const length =
                hits.length || (!open ? searchResidues(query).length : 0);
              if (!length) return;
              const next =
                active < 0
                  ? key === "ArrowDown"
                    ? 0
                    : length - 1
                  : (active + length + (key === "ArrowDown" ? 1 : -1)) % length;
              setActive(next);
              document
                .getElementById(optionId(next))
                ?.scrollIntoView({ block: "nearest" });
            }
          }}
        />
        <kbd className="jump-key" aria-hidden="true">
          /
        </kbd>
      </div>
      <div className="panel jump-panel" hidden={!open}>
        <div id={listId} role="listbox" aria-label={t("search.label")}>
          {[...rows].map(([group, items]) => (
            <div
              className="jump-group"
              key={group}
              role="group"
              aria-labelledby={listId + group}
            >
              <div className="jump-label" id={listId + group}>
                {t(`search.groups.${group}`)}
              </div>
              {items.map(([index, hit]) => {
                return (
                  <div
                    className="jump-option"
                    key={index}
                    id={optionId(index)}
                    role="option"
                    aria-selected={index === active}
                    onPointerDown={(event) => event.preventDefault()}
                    onPointerMove={() => setActive(index)}
                    onClick={() => choose(hit)}
                  >
                    {label(hit)}
                    <small>{context(hit)}</small>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
        {open && !hits.length && (
          <p className="jump-empty">{t("search.empty")}</p>
        )}
      </div>
      <span className="visually-hidden" role="status">
        {open &&
          (hits.length
            ? t("search.count", { count: hits.length })
            : t("search.empty"))}
      </span>
    </div>
  );
}
