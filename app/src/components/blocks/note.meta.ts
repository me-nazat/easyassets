import en from "@/locales/en.json";
import type { BlockMeta } from "@/blocks/types";
import type { NoteBlockProps } from "./note";

export const noteMeta: BlockMeta<NoteBlockProps> = {
  id: "note",
  name: "Note",
  category: "content",
  summary: "Structured callout banner for pacing alerts, tax reminders, and household guidance.",
  status: "live",
  frame: "panel",
  since: "1.0.0",
  keywords: ["note", "callout", "admonition", "banner", "warning", "tip"],
  props: [
    { kind: "string", name: "title", default: en.blocks.noteTitle, label: "Title" },
    { kind: "string", name: "body", default: en.blocks.noteBody, label: "Body copy" },
    {
      kind: "select",
      name: "tone",
      default: "warning",
      label: "Tone",
      options: [
        { value: "info", label: "Info" },
        { value: "tip", label: "Tip" },
        { value: "warning", label: "Warning" },
        { value: "emerald", label: "Emerald" },
        { value: "rose", label: "Rose" },
      ],
    },
    { kind: "string", name: "actionLabel", default: "Adjust monthly cap", label: "Action Label" },
    { kind: "string", name: "actionHref", default: "/budget", label: "Action Href" },
  ],
  defaultProps: {
    title: en.blocks.noteTitle,
    body: en.blocks.noteBody,
    tone: "warning",
    actionLabel: "Adjust monthly cap",
    actionHref: "/budget",
  },
  example: {
    title: "Utility surcharge notice",
    body: "DESCO prepaid meter auto-top-up runs on the 28th — keep at least ৳4,000 in City Bank Checking.",
    tone: "info",
    actionLabel: "Inspect recurring rules",
    actionHref: "/automation-rules",
  },
};
