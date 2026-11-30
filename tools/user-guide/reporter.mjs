import { randomUUID } from "node:crypto";
import { rename, rm, writeFile } from "node:fs/promises";
import { renderGuide } from "./render.mjs";

export default class UserGuideReporter {
  #journeys = new Map();

  onTestEnd(test, result) {
    if (test.tags.includes("@user-guide") && result.status === "passed") {
      const captures = result.attachments.filter(
        ({ name }) => name === "guide-step",
      );
      this.#journeys.set(test.titlePath().join(" / "), captures);
    }
  }

  async onEnd(result) {
    if (result.status !== "passed") return;
    const output = new URL("../../guide-output.html", import.meta.url);
    const temporary = new URL(
      `../../guide-output.${randomUUID()}.tmp`,
      import.meta.url,
    );

    try {
      const steps = [...this.#journeys.keys()].sort().flatMap((journey) => {
        const captures = this.#journeys.get(journey);
        if (captures.length === 0)
          throw new Error(`No verified steps for ${journey}`);
        return captures.map(({ body }) => JSON.parse(body.toString("utf8")));
      });
      await writeFile(temporary, renderGuide(steps), { flag: "wx" });
      await rename(temporary, output);
      console.log("User guide generated in guide-output.html");
    } catch (error) {
      await rm(temporary, { force: true });
      console.error("User guide generation failed:", error.message);
      return { status: "failed" };
    }
  }
}
