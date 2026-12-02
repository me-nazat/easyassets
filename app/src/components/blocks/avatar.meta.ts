import type { BlockMeta } from "@/blocks/types";
import type { AvatarBlockProps } from "./avatar";

const DEFAULT_GROUP = [
  { name: "Tariq Rahman", role: "Lead Ledger", status: "online" as const },
  { name: "Nadia Chowdhury", role: "Household Partner", status: "online" as const },
  { name: "Tanvir Hasan", role: "Tour Co-Lead", status: "away" as const },
  { name: "Farhana Karim", role: "Auditor", status: "offline" as const },
];

export const avatarMeta: BlockMeta<AvatarBlockProps> = {
  id: "avatar",
  name: "Avatar",
  category: "layout",
  summary: "Identity monogram / photo avatar with live status ring and household group stack.",
  status: "live",
  frame: "flow",
  since: "1.0.0",
  keywords: ["avatar", "profile", "user", "household", "group", "initials"],
  props: [
    { kind: "string", name: "name", default: "Tariq Rahman", label: "Display Name" },
    { kind: "string", name: "subtitle", default: "Dhaka Household Vault · Verified", label: "Subtitle" },
    {
      kind: "select",
      name: "status",
      default: "online",
      label: "Presence",
      options: [
        { value: "online", label: "Online" },
        { value: "away", label: "Away" },
        { value: "offline", label: "Offline" },
      ],
    },
    {
      kind: "select",
      name: "size",
      default: "md",
      label: "Size",
      options: [
        { value: "sm", label: "Small" },
        { value: "md", label: "Medium" },
        { value: "lg", label: "Large" },
      ],
    },
    { kind: "boolean", name: "showGroup", default: true, label: "Show household stack" },
  ],
  defaultProps: {
    name: "Tariq Rahman",
    subtitle: "Dhaka Household Vault · Verified",
    status: "online",
    size: "md",
    group: DEFAULT_GROUP,
    showGroup: true,
  },
  example: {
    name: "Nadia Chowdhury",
    subtitle: "Shared Dhanmondi Flat Budget",
    status: "online",
    size: "md",
    group: DEFAULT_GROUP,
    showGroup: true,
  },
};
