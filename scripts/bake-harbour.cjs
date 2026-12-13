// Bake the non-animated artwork as independent, resolution-free depth planes.
const fs = require("node:fs");
const path = require("node:path");

async function bake() {
  const { harbour, harbourArtwork } = await import("./harbour.js");
  const out = path.resolve(__dirname, "../assets/images/home/baked");
  fs.mkdirSync(out, { recursive: true });
  harbour((name, depth, x, y, width, height, art) => {
    if (typeof art !== "function") return;
    const svg = harbourArtwork(name, x, y, width, height, art());
    fs.writeFileSync(path.join(out, "vh-" + name + ".svg"), svg);
    console.log(name, svg.length);
  }, { defer: true });
}
bake().catch(error => { console.error(error); process.exitCode = 1; });
