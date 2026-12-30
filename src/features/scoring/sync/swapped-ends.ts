/**
 * Remembers that the batters stand the other way round after this event, until the next ball
 * says so itself. Without it, a reload would show the wrong batter as facing.
 */
const keyOf = (matchId: string) => `overpoint-ends-${matchId}`;

export function readSwappedEnds(matchId: string) {
  try {
    return localStorage.getItem(keyOf(matchId));
  } catch {
    return null;
  }
}

export function saveSwappedEnds(matchId: string, eventId: string | null) {
  try {
    if (eventId) localStorage.setItem(keyOf(matchId), eventId);
    else localStorage.removeItem(keyOf(matchId));
  } catch {
    // Only the reminder is lost. The ends can be swapped again.
  }
}
