const entities = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
const escapeHtml = (text) => text.replace(/[&<>"]/g, (char) => entities[char]);
const pngData = /^iVBORw0KGgo[A-Za-z0-9+/]*={0,2}$/;

export function renderGuide(steps) {
  if (steps.length === 0)
    throw new Error("No verified steps for the user guide");
  const sections = steps.map(({ title, body, image }) => {
    if (
      typeof title !== "string" ||
      !title.trim() ||
      typeof body !== "string" ||
      !body.trim() ||
      typeof image !== "string" ||
      !pngData.test(image)
    ) {
      throw new Error(
        "Invalid guide step: expected narration and an inline PNG capture",
      );
    }
    return `<section>
      <h2>${escapeHtml(title)}</h2>
      <p>${escapeHtml(body)}</p>
      <img src="data:image/png;base64,${image}" alt="Screenshot: ${escapeHtml(title)}">
    </section>`;
  });

  return `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'">
<title>EdgeAgent user guide</title>
<style>
  body { margin: 0 auto; max-width: 70rem; padding: 1.5rem; font: 1rem/1.6 system-ui, sans-serif; color: #102623; }
  section { margin-block: 2rem; }
  img { display: block; max-width: 100%; height: auto; border: 1px solid #c1ceca; }
</style>
<main>
  <h1>EdgeAgent user guide</h1>
  <p>Captured on a local preview of the standalone workspace.</p>
  ${sections.join("\n  ")}
</main>
</html>
`;
}
