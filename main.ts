import { mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// One short DIY perfume recipe inspired by Libre's public notes.
// Original inspired-by blend, not the proprietary formula.
// The gate: /output/entry.txt must be UTF-8 text of 1 to 800 characters.

const RECIPE = `Libre, inspired-by (original blend, not the proprietary formula) - one 30 g bottle.
You need: 0.1 g kitchen scale, small glass spray bottle, perfumer's alcohol.
Top: lavender oil 0.6 g, mandarin oil 0.5 g, blackcurrant accord 0.3 g, petitgrain oil 0.4 g.
Heart: orange blossom accord 0.8 g, jasmine accord 0.6 g, lavender oil 0.4 g.
Base: musk accord 0.7 g, vanilla accord 0.5 g, cedarwood oil 0.4 g, ambergris accord 0.2 g.
Carrier: perfumer's alcohol 24.6 g. Total 30.0 g, 18% fragrance.
1) Weigh base, heart, then top into the bottle; swirl 30 seconds.
2) Add alcohol, cap, shake gently 10 seconds.
3) Macerate 14 days in a dark cupboard, shaking daily; rest 2 days, then spray.
Patch test first: dab some on your inner elbow, wait 24 hours; skip it if skin reddens or itches.`;

// Every public note the brief names must appear in the recipe.
const REQUIRED_NOTES = [
  "lavender",
  "mandarin",
  "blackcurrant",
  "petitgrain",
  "orange blossom",
  "jasmine",
  "musk",
  "vanilla",
  "cedar",
  "ambergris",
];

function validateRecipe(text: string): void {
  const characters = [...text].length;
  if (characters < 1 || characters > 800) {
    throw new Error(`entry must be 1-800 characters, got ${characters}`);
  }
  const lower = text.toLowerCase();
  for (const note of REQUIRED_NOTES) {
    if (!lower.includes(note)) throw new Error(`missing note: ${note}`);
  }
  // Every ingredient amount is in grams; the amounts must sum to the
  // stated 30.0 g bottle so a beginner can trust the formula. Only the
  // ingredient lines count: the scale's 0.1 g resolution and the stated
  // total are not ingredients.
  const ingredientLines = text
    .split("\n")
    .filter((line) => /^(Top|Heart|Base|Carrier):/.test(line));
  if (ingredientLines.length !== 4) {
    throw new Error(`expected 4 ingredient lines, got ${ingredientLines.length}`);
  }
  const grams = ingredientLines.flatMap((line) =>
    [...line.replace(/Total [\d.]+ g/, "").matchAll(/(\d+\.\d+) g/g)].map((m) =>
      Number(m[1]),
    ),
  );
  const total = grams.reduce((sum, g) => sum + g, 0);
  if (Math.abs(total - 30.0) > 0.001) {
    throw new Error(`ingredient grams sum to ${total.toFixed(2)}, not 30.0`);
  }
  // Nothing below 0.2 g: a 0.1 g kitchen scale must measure every line.
  if (grams.some((g) => g < 0.2)) {
    throw new Error("an ingredient is below what a kitchen scale can weigh");
  }
  if (!lower.includes("patch test")) throw new Error("missing patch-test note");
}

validateRecipe(RECIPE);

const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
mkdirSync(outDir, { recursive: true });

// Clear the contents entry by entry; the output directory itself may be a
// mount point, so it must never be removed.
for (const name of readdirSync(outDir)) {
  rmSync(join(outDir, name), { recursive: true, force: true });
}

writeFileSync(join(outDir, "entry.txt"), RECIPE + "\n", "utf8");
