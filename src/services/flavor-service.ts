import type { FlavorNote } from "../models/types";

export interface GroupedFlavorNotes {
  roaster: FlavorNote[];
  user: FlavorNote[];
}

/**
 * Roaster labels and the user's own evaluation never share a list
 * (docs/requirements.md FR-5, DR-11).
 */
export function groupFlavorNotes(notes: FlavorNote[]): GroupedFlavorNotes {
  const sorted = [...notes].sort((a, b) => a.position - b.position);
  return {
    roaster: sorted.filter((note) => note.source === "roaster"),
    user: sorted.filter((note) => note.source === "user"),
  };
}

/** Returns a reason when the note breaks the ownership/source rules. */
export function validateFlavorNote(note: FlavorNote): string | null {
  const hasBean = note.beanId !== null;
  const hasTasting = note.tastingId !== null;
  if (hasBean === hasTasting) {
    return "exactly one of beanId or tastingId is required";
  }
  if (hasTasting && note.source !== "user") {
    return "tasting flavor notes are always the user's evaluation";
  }
  return null;
}
