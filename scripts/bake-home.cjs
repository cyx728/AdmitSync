// Run with Node, Playwright, Chrome and sharp. No build tools run on GitHub Pages.
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require("playwright");
const sharp = require("sharp");

const root = path.resolve(__dirname, "..");
const output = path.join(root, "assets/images/home/baked");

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
