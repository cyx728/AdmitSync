// Bake the non-animated artwork as independent, resolution-free depth planes.
const fs = require("node:fs");
const path = require("node:path");

async function bake() {
  const { harbour } = await import("./harbour.js");
  const out = path.resolve(__dirname, "../assets/images/home/baked");
  fs.mkdirSync(out, { recursive: true });
  const plates = {};
  harbour((name, depth, x, y, width, height, art) => {
    if (typeof art === "function") plates[name] = art();
  }, { defer: true });
  const source = "export default " + JSON.stringify(plates, null, 2) + ";\n";
  fs.writeFileSync(path.join(out, "vh-plates.js"), source);
  console.log(Object.keys(plates), source.length);
}
bake().catch(error => { console.error(error); process.exitCode = 1; });
