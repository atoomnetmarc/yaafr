// Keeps the game in the browser, so that a reload continues it. Nothing goes to a server.

const KEY = "yaafr-demo";
const VERSION = 1; // Increase this when an old game does not work with the new page

export const toBase64 = (bytes) => btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(""));
export const fromBase64 = (text) => Uint8Array.from(atob(text), (character) => character.charCodeAt(0));

/** Returns { game, finished }, or an empty object. */
export function load() {
  try {
    const data = JSON.parse(localStorage.getItem(KEY));
    return data?.version === VERSION ? data : {};
  } catch {
    return {}; // The browser does not allow storage, or the text is damaged
  }
}

/** `game` is the current game, and `finished` the result of the last game with all chips rescued. */
export function save({ game, finished }) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ version: VERSION, game, finished }));
  } catch {
    // Without storage, the demo works but a reload starts a new game
  }
}
