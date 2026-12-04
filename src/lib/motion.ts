// CSS transitions use the browser's display scheduling. No perpetual frame loop is needed.
export function listingImageTransitionName(id: string) {
  return `listing-${Array.from(id, (letter) => letter.codePointAt(0)?.toString(16)).join('-')}`;
}
