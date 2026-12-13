// This small module can decode the first cloud texture while Three.js loads.
// Only the first view is speculative. Rotations request their own texture.
async function decode(url) {
  if(typeof createImageBitmap!=="function") return null;
  try {
    const response=await fetch(url);
    if(response.ok) {
      // WebGL ignores UNPACK_FLIP_Y_WEBGL for ImageBitmap.
      return await createImageBitmap(await response.blob(),{imageOrientation:"flipY"});
    }
  } catch {
    // The caller can still use an HTML image on older browsers.
  }
  return null;
}

let initial;
if(typeof document!=="undefined") {
  const link=Array.from(document.querySelectorAll("link[data-sky]")).find(el=>matchMedia(el.media).matches);
  if(link) {
    initial={url:link.href,bitmap:decode(link.href)};
    // A browser without WebGL may never request the decoded bitmap.
    setTimeout(discard,30000);
  }
}

function discard() {
  initial?.bitmap.then(bitmap=>bitmap?.close());
  initial=null;
}

export function takeSkyBitmap(url) {
  if(initial?.url===url) {
    const {bitmap}=initial;
    initial=null;
    return bitmap;
  }
  discard();
  return decode(url);
}
