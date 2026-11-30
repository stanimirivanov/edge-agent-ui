import assert from "node:assert/strict";
import { test } from "node:test";
import { renderGuide } from "./render.mjs";

test("the published guide escapes narration and embeds its captured image", () => {
  const content = renderGuide([
    {
      title: "Open <Research>",
      body: "Status & next steps",
      image: "iVBORw0KGgo=",
    },
  ]);
  assert.match(content, /<h2>Open &lt;Research&gt;<\/h2>/);
  assert.match(content, /Status &amp; next steps/);
  assert.match(content, /src="data:image\/png;base64,iVBORw0KGgo="/);
  assert.doesNotMatch(content, /<Research>/);
});

test("a missing capture or empty walkthrough cannot produce a guide", () => {
  assert.throws(() => renderGuide([]), /no verified steps/i);
  assert.throws(
    () =>
      renderGuide([
        { title: "Overview", body: "Read the status", image: "remote.png" },
      ]),
    /invalid guide step/i,
  );
});
