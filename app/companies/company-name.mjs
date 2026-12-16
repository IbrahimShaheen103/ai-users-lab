/** @param {string} name */
export function cleanCompanyName(name) {
  return name.trim().replace(/\s+/g, " ");
}

/** @param {string} name */
export function normalizeCompanyName(name) {
  // Fold one letter at a time to avoid word-final sigma. The uppercase
  // round trip expands variants such as ß, but would conflate ı with i.
  return Array.from(cleanCompanyName(name), letter =>
    letter === "ı" ? letter : letter.toLowerCase().toUpperCase().toLowerCase()
  ).join("");
}
