const alphabet = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const timeLength = 10;
const randomLength = 16;

/** An id that is unique without asking the server, and sorts by time (FR-OF-04). */
export function createUlid(now = Date.now()) {
  const time = Array.from({ length: timeLength }, (_, index) => {
    const place = 32 ** (timeLength - 1 - index);
    return alphabet.charAt(Math.floor(now / place) % 32);
  });
  const random = Array.from(crypto.getRandomValues(new Uint8Array(randomLength)), (byte) =>
    alphabet.charAt(byte % 32),
  );
  return [...time, ...random].join('');
}
