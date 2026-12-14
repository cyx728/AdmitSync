// Run with Node, Playwright, Chrome and sharp. No build tools run on GitHub Pages.
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require("playwright");
const sharp = require("sharp");

const root = path.resolve(__dirname, "..");
const output = path.join(root, "assets/images/home/baked");

// Run inside the same browser as the source artwork. Each depth layer
// reuses unchanged pixels from the previous one, including the original
// WebP. Saving the entire decoded photograph again would cost megabytes.
async function bakeCampuses() {
  const { rotunda, oxford } = await import("/scripts/architecture.js");
  for (const [name, build] of [["america", rotunda], ["britain", oxford]]) {
    const image = new Image();
    image.src = "/assets/images/home/" + name + ".webp";
    await image.decode();
    const w = image.naturalWidth;
    if (w !== 1254 || image.naturalHeight !== w) throw Error("Unexpected campus size");
    const gallery = build === rotunda;
    const y = gallery ? 576 : 0, h = gallery ? 536 : w;
    function surface(height) {
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = height;
      return canvas.getContext("2d");
    }
    const source = surface(w);
    source.drawImage(image, 0, 0);
    const atlas = surface(h * (gallery ? 2 : 3));
    const pixels = ctx => new Uint32Array(ctx.getImageData(0, y, w, h).data.buffer);
    let previous = pixels(source), row = 0;
    function capture(ctx) {
      const next = pixels(ctx);
      const patch = atlas.createImageData(w, h);
      const rgba = new Uint32Array(patch.data.buffer);
      for (let i = 0; i < next.length; i++) {
        if (next[i] !== previous[i]) rgba[i] = next[i];
        previous[i] = next[i] === previous[i] ? 0xffffffff : 0;
      }
      if (gallery) {
        const mask = atlas.createImageData(w, h);
        new Uint32Array(mask.data.buffer).set(previous);
        atlas.putImageData(mask, 0, row);
        row += h;
      }
      atlas.putImageData(patch, 0, row);
      row += h;
      previous = next;
    }
    // Oxford captures the three restored backgrounds between its vector
    // cuts. Only the US gallery needs to execute its paint callback.
    build((layer, depth, x, top, width, height, draw) => {
      if (layer === "gallery") draw(surface(w));
    }, image, null, capture);
    if (row !== atlas.canvas.height) throw Error("Incomplete campus atlas");
    await window.saveLayer(name + "-depth", atlas.canvas.toDataURL());
  }
}

// The fallback sheet has an opaque paper background. Reveal the same
// circular faces as the four animated layers without duplicating the artwork.
function bakeCrestMask() {
  const layout = JSON.parse(fs.readFileSync(path.join(output, "../crest-layout.json"), "utf8"));
  const circles = Object.values(layout).map(([x, y, r]) =>
    `  <circle cx="${x}" cy="${y}" r="${r}"/>`);
  fs.writeFileSync(path.join(output, "crest-mask.svg"), [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 3840 2160" fill="white">',
    ...circles, "</svg>", "",
  ].join("\n"));
}

async function bake() {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const page = await browser.newPage();
    // Use repository modules and textures only. No development server needed.
    await page.route("**/*", route => {
      const url = new URL(route.request().url());
      if (url.origin !== "http://localhost") return route.abort();
      if (url.pathname === "/") return route.fulfill({ contentType: "text/html", body: "<!doctype html>" });
      const file = path.resolve(root, url.pathname.slice(1));
      if (!file.startsWith(root + path.sep)) return route.abort();
      return route.fulfill({ path: file });
    });
    await page.goto("http://localhost/");
    fs.mkdirSync(output, { recursive: true });
    bakeCrestMask();
    await page.exposeFunction("saveLayer", async (name, png) => {
      const file = path.join(output, name + ".webp");
      const data = Buffer.from(png.split(",")[1], "base64");
      const { size } = await sharp(data).webp({ lossless: true, effort: 6 }).toFile(file);
      const pixels = async input => {
        const rgba = await sharp(input).ensureAlpha().raw().toBuffer();
        // WebP can discard RGB only where the source is completely transparent.
        for (let i = 0; i < rgba.length; i += 4) {
          if (rgba[i + 3] === 0) rgba.fill(0, i, i + 3);
        }
        return rgba;
      };
      if (!(await pixels(data)).equals(await pixels(file))) throw Error("Pixel mismatch: " + name);
      console.log(name, size);
    });
    await page.evaluate(bakeCampuses);
    if (process.argv.includes("--campuses")) return;
    await page.evaluate(async () => {
      const T = await import("/assets/vendor/three/three.module.min.js");
      const { buildDiorama, disposeScene } = await import("/scripts/dioramas.js");
      const { medallions, pin } = await import("/scripts/models.js");
      const renderer = new T.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "low-power" });
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = T.PCFSoftShadowMap;
      async function capture(name, scene, camera, width, height) {
        renderer.setSize(width, height, false);
        renderer.render(scene, camera);
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        canvas.getContext("2d").drawImage(renderer.domElement, 0, 0);
        if (renderer.getContext().isContextLost()) throw Error("Lost context");
        await window.saveLayer(name, canvas.toDataURL());
      }

      const summer = await buildDiorama("summer", { includePlane: false });
      await capture("summer", summer.scene, summer.camera, summer.pixelsX, summer.pixelsY);
      disposeScene(summer.scene);

      for (const id of ["flags", "map"]) {
        const scene = new T.Scene();
        const camera = new T.OrthographicCamera(-2.6, 2.6, 2.6, -2.6, 1, 30);
        camera.position.z = 10;
        const marker = new T.Group();
        pin(marker, id === "flags");
        marker.rotation.set(.19, -.3, -.1);
        const key = new T.DirectionalLight(0xfff8ed, 2.23);
        key.position.set(-4, 7, 4);
        scene.add(marker, key, new T.HemisphereLight(0xf9fcff, 0x95afea, 1.57));
        await capture(id, scene, camera, 512, 512);
        disposeScene(scene);
      }

      const image = new Image();
      image.src = "/assets/images/home/crests-231.webp";
      await image.decode();
      const scene = new T.Scene();
      const camera = new T.OrthographicCamera(-1920, 1920, 1080, -1080, 1, 1000);
      camera.position.z = 500;
      await medallions(scene, image, () => {});
      scene.add(new T.AmbientLight(0xffffff, 2));
      const rings = scene.children.filter(o => o.isGroup);
      if (rings.length !== 4) throw Error("Unexpected crest layout");
      for (const [index, ring] of rings.entries()) {
        for (const layer of rings) layer.visible = layer === ring;
        await capture("crests-" + (index + 1), scene, camera, 1920, 1080);
      }
      disposeScene(scene);
      renderer.dispose();
    });
  } finally {
    await browser.close();
  }
}
bake().catch(error => { console.error(error); process.exitCode = 1; });
