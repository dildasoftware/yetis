import type {
  CheckStatus,
  Mode,
  PackageStatus,
  ProgressState,
  Verdict,
} from "../api/types";
import { strings } from "./strings";

export type BadgeVariant = "dashed" | "half" | "filled" | "thick" | "striped";
export type ExtendedProgressState = ProgressState | "guidance";

export interface StatusDescriptor {
  label: string;
  symbol: string;
  variant: BadgeVariant;
}

// Visual language pairs border/pattern shape + symbol + Turkish text so color never carries meaning alone.
export const progressStatusMap: Record<ExtendedProgressState, StatusDescriptor> = {
  not_started: {
    label: strings.status.progress.not_started,
    symbol: "○",
    variant: "dashed",
  },
  in_progress: {
    label: strings.status.progress.in_progress,
    symbol: "◐",
    variant: "half",
  },
  done: {
    label: strings.status.progress.done,
    symbol: "✓",
    variant: "filled",
  },
  stuck: {
    label: strings.status.progress.stuck,
    symbol: "!",
    variant: "thick",
  },
  guidance: {
    label: strings.status.progress.guidance,
    symbol: "≡",
    variant: "striped",
  },
};

export const verdictStatusMap: Record<Verdict, StatusDescriptor> = {
  PASS: {
    label: strings.status.verdict.PASS,
    symbol: "✓",
    variant: "filled",
  },
  REVIEW: {
    label: strings.status.verdict.REVIEW,
    symbol: "!",
    variant: "thick",
  },
  REJECT: {
    label: strings.status.verdict.REJECT,
    symbol: "×",
    variant: "striped",
  },
};

export const packageStatusMap: Record<PackageStatus, StatusDescriptor> = {
  draft: {
    label: strings.status.package.draft,
    symbol: "○",
    variant: "dashed",
  },
  review: {
    label: strings.status.package.review,
    symbol: "◐",
    variant: "half",
  },
  approved: {
    label: strings.status.package.approved,
    symbol: "✓",
    variant: "filled",
  },
  rejected: {
    label: strings.status.package.rejected,
    symbol: "×",
    variant: "striped",
  },
};

export const checkStatusMap: Record<CheckStatus, StatusDescriptor> = {
  PASS: {
    label: strings.status.check.PASS,
    symbol: "✓",
    variant: "filled",
  },
  FAIL: {
    label: strings.status.check.FAIL,
    symbol: "!",
    variant: "thick",
  },
  UNKNOWN: {
    label: strings.status.check.UNKNOWN,
    symbol: "?",
    variant: "dashed",
  },
};

export const modeStatusMap: Record<Mode, StatusDescriptor> = {
  LIVE: {
    label: strings.status.mode.LIVE,
    symbol: "●",
    variant: "filled",
  },
  DEMO: {
    label: strings.status.mode.DEMO,
    symbol: "◈",
    variant: "dashed",
  },
};

export function getPackageStatusDescriptor(status: PackageStatus): StatusDescriptor {
  return packageStatusMap[status];
}

export function getVerdictDescriptor(verdict: Verdict): StatusDescriptor {
  return verdictStatusMap[verdict];
}

export function getProgressDescriptor(state: ExtendedProgressState): StatusDescriptor {
  return progressStatusMap[state];
}

export function getModeDescriptor(mode: Mode): StatusDescriptor {
  return modeStatusMap[mode];
}
