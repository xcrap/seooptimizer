export function getLengthRangeError({ titleMin, titleMax, descMin, descMax }) {
  if (
    [titleMin, titleMax, descMin, descMax].some((value) => !Number.isInteger(value) || value <= 0)
  ) {
    return "Length limits must be whole numbers greater than 0.";
  }
  if (titleMin > titleMax) return "The minimum title length exceeds the maximum.";
  if (descMin > descMax) return "The minimum description length exceeds the maximum.";
  return "";
}

export function sameSettings(a, b) {
  return (
    a.id === b.id &&
    a.systemPrompt === b.systemPrompt &&
    a.titleMin === b.titleMin &&
    a.titleMax === b.titleMax &&
    a.descMin === b.descMin &&
    a.descMax === b.descMax
  );
}
