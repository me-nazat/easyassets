import en from "@/locales/en.json";
import type { BlockMeta } from "@/blocks/types";
import type { InputOtpBlockProps } from "./input-otp";

export const inputOtpMeta: BlockMeta<InputOtpBlockProps> = {
  id: "input-otp",
  name: "Input Otp",
  category: "form",
  summary: "Segmented TOTP & paste-friendly numeric passcode input with error shake feedback.",
  status: "live",
  frame: "flow",
  since: "1.0.0",
  keywords: ["otp", "totp", "2fa", "security", "passcode", "input"],
  props: [
    { kind: "string", name: "label", default: en.blocks.otpLabel, label: "Label" },
    { kind: "number", name: "length", default: 6, label: "Digits", min: 4, max: 8, step: 1 },
    { kind: "string", name: "defaultValue", default: "482910", label: "Demo Digits" },
    { kind: "string", name: "error", default: "", label: "Error message" },
    { kind: "boolean", name: "disabled", default: false, label: "Disabled" },
  ],
  defaultProps: {
    label: en.blocks.otpLabel,
    length: 6,
    defaultValue: "482910",
    error: "",
    disabled: false,
  },
  example: {
    label: "Authenticator 6-digit token",
    length: 6,
    defaultValue: "719304",
    error: "",
    disabled: false,
  },
};
