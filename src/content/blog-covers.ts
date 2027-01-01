// The archive illustration includes a year in the artwork. Keep this context
// tied to that asset so replacing the cover in the CMS removes the caption.
export function coverCaption(image: string) {
  return image.split(/[?#]/)[0].endsWith("/5097c1e42a8d20ba.webp")
    ? "From the archive · UI design trends in 2024"
    : null;
}
