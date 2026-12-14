// Send compressed photos to the worker. Creating a bitmap from a decoded
// <img> on the page can still synchronously copy an entire 4K photograph.
export async function loadPhoto(url, priority = "low") {
  if (location.protocol === "file:") return asImage(url);
  const response = await fetch(url, {priority});
  if (!response.ok) throw new Error("Missing photo: " + url);
  return response.blob();
}

export async function asImage(source) {
  if (!source || source instanceof HTMLImageElement) return source;
  const image = new Image();
  const blob = source instanceof Blob;
  image.src = blob ? URL.createObjectURL(source) : source;
  try {
    await image.decode();
    return image;
  } finally {
    if (blob) URL.revokeObjectURL(image.src);
  }
}

// Each photo module registers its own cutter. Keep the DOM and animation on
// the page, but transfer the finished layers instead of reading pixels there.
export function photoCutter(url, cut) {
  if (typeof DedicatedWorkerGlobalScope !== "undefined" && self instanceof DedicatedWorkerGlobalScope) {
    self.onmessage = async ({data: {image, atlas, options}}) => {
      try {
        const [photo, fills] = await Promise.all([createImageBitmap(image), atlas && createImageBitmap(atlas)]);
        const result = cut(photo, fills, options);
        const bitmaps = result.layers.map(layer => layer.canvas = layer.canvas.transferToImageBitmap());
        self.postMessage(result, bitmaps);
      } catch (error) {
        self.postMessage({error: error.message});
      }
    };
  }
  return async (image, atlas, options) => {
    if (image instanceof Blob && typeof Worker !== "undefined" && typeof OffscreenCanvas !== "undefined" && typeof createImageBitmap === "function") {
      let worker;
      try {
        worker = new Worker(url, {type: "module", name: "Flyn photo layers"});
        const result = await new Promise((resolve, reject) => {
          worker.onmessage = ({data}) => data.error ? reject(new Error(data.error)) : resolve(data);
          worker.onerror = worker.onmessageerror = reject;
          worker.postMessage({image, atlas, options});
        });
        for (const layer of result.layers) {
          const bitmap = layer.canvas;
          const canvas = document.createElement("canvas");
          canvas.width = bitmap.width;
          canvas.height = bitmap.height;
          const target = canvas.getContext("bitmaprenderer");
          if (target) target.transferFromImageBitmap(bitmap);
          else {
            canvas.getContext("2d").drawImage(bitmap, 0, 0);
            bitmap.close();
          }
          layer.canvas = canvas;
        }
        return result;
      } catch (error) {
        console.warn("Using local photo layers",error);
        // The original images are still available if module workers are blocked.
      } finally {
        worker?.terminate();
      }
    }
    const [photo, fills] = await Promise.all([asImage(image), asImage(atlas)]);
    if (document.documentElement.hasAttribute("data-chapter-turn")) {
      await new Promise(resolve => window.addEventListener("admitsync:chapter-settled", resolve, {once:true}));
    }
    return cut(photo, fills, options);
  };
}

export function attach(parent, {canvas, name, style}) {
  canvas.className = name;
  Object.assign(canvas.style, style);
  parent.append(canvas);
  return canvas;
}
