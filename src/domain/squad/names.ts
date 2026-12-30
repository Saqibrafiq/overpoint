const maxInitials = 6;

/** "Anna-Lena van Dyk" becomes "AVD". Shown instead of a name that may not be public. */
export function toInitials(name: string) {
  const firstLetters = Array.from(name.matchAll(/(?<!\S)\S/gu), String);
  return firstLetters.slice(0, maxInitials).join('').toUpperCase();
}

interface NamedPlayer {
  /** Empty when the database has already left it out. */
  name: string | null;
  initials: string | null;
  shirtNumber: number | null;
  publicNameConsent: boolean;
  /** "Player 7" in the viewer's language, for players nobody named. */
  placeholder: string;
}

interface Viewer {
  isMember: boolean;
}

/** The name this viewer may see. Without consent, only club members see the real one (FR-CL-04). */
export function displayName(player: NamedPlayer, viewer: Viewer) {
  if (player.name && (viewer.isMember || player.publicNameConsent)) return player.name;
  if (!player.initials) return player.placeholder;
  return player.shirtNumber === null
    ? player.initials
    : `${player.initials} ${player.shirtNumber.toString()}`;
}
