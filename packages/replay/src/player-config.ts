/**
 * Security defaults for replaying recorded DOM snapshots.
 * Scripts are never allowed to execute inside the replay iframe sandbox.
 */
export const REPLAY_SANDBOX_ATTRIBUTES = "allow-same-origin";

export const REPLAY_LIMITATIONS = [
  "DOM-based replay reconstructs HTML/CSS mutations and is not a pixel-perfect video recording.",
  "Cross-origin iframes, WebGL/canvas buffers, and certain shadow DOM internals may not be captured.",
  "Password fields, masked elements, and elements marked with data-reprobug-block are intentionally excluded.",
];

export interface ReplayMarker {
  id: string;
  timestampMs: number;
  kind: "error" | "network";
  label: string;
}
