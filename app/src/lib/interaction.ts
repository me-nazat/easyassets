export type InteractionOutcome =
  | "navigate"
  | "mutate"
  | "toggle"
  | "reveal"
  | "download"
  | "copy"
  | "dismiss";

export const INTERACTION_OUTCOMES: ReadonlyArray<InteractionOutcome> = [
  "navigate",
  "mutate",
  "toggle",
  "reveal",
  "download",
  "copy",
  "dismiss",
] as const;

export const OUTCOME_KEYWORDS: Record<InteractionOutcome, ReadonlyArray<string>> = {
  navigate: ["navigate", "router.push", "router.replace", "router.back", "href", "scrollinto", "window.location"],
  mutate: [
    "apifetch",
    "fetch(",
    "mutate(",
    "handle",
    "submit",
    "save",
    "create",
    "delete",
    "remove",
    "update",
    "apply",
    "reset",
    "clear",
    "retry",
    "confirm",
    "send",
    "pay",
    "mark",
    "click(",
    "add",
    "step",
    "move",
  ],
  toggle: ["set", "toggle", "select", "switch", "filter", "sort", "expand", "collapse"],
  reveal: ["setopen", "open", "preview", "inspect", "focus", "zoom", "show", "load"],
  download: ["download", "export", "blob", "pdf", "xlsx", "csv", "print"],
  copy: ["clipboard", "copy"],
  dismiss: ["close", "cancel", "dismiss", "hide", "back"],
};

export const PLACEHOLDER_COPY_RE =
  /\b(?:TODO|FIXME|Coming soon|Not implemented|Under construction|Lorem ipsum|TBD)\b/i;

export function hasRecognisableOutcome(codeSnippet: string): boolean {
  const normalized = codeSnippet.toLowerCase();
  for (const outcome of INTERACTION_OUTCOMES) {
    if (OUTCOME_KEYWORDS[outcome].some((kw) => normalized.includes(kw))) {
      return true;
    }
  }
  return false;
}

export function isPlaceholderCopy(text: string): boolean {
  return PLACEHOLDER_COPY_RE.test(text);
}

export function isValidHref(href: string): boolean {
  const trimmed = href.trim();
  if (!trimmed || trimmed === "#" || /^javascript:/i.test(trimmed)) return false;
  return true;
}
