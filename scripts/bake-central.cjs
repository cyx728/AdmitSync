// Optional asset build, never run by Pages. Pass the three original JPEGs
// linked in README.md in day / sunset / night order.
const { execFileSync } = require("node:child_process");
const path = require("node:path");
const inputs = process.argv.slice(2);
if (inputs.length !== 3) throw Error("Usage: node scripts/bake-central.cjs day.jpg sunset.jpg night.jpg");
const views = [
  ["day", "null"],
  ["sunset", "null"],
  // The Central quay rises about 5 px across the retained view. Level the
  // exposure first, then frame Central and trim the empty foreground.
  ["night", "rotate=0.08*PI/180,crop=3940:2330:1410:32"],
];
views.forEach(([name, filter], i) => {
  for (const compact of [false, true]) {
    const suffix = compact ? "-1920" : "";
    const file = path.resolve(__dirname, "../assets/images/home/central-" + name + suffix + ".webp");
    const resize = compact ? ",scale=1920:-1:flags=lanczos" : "";
    execFileSync("ffmpeg", ["-loglevel","error","-y","-i",inputs[i],"-filter:v",filter + resize,
      "-frames:v","1","-c:v","libwebp","-q:v","91",file]);
  }
});
