import * as T from "../assets/vendor/three/three.module.min.js";

// Decode before the first WebGL upload. Bitmap textures require the Y flip
// during decode, since WebGL ignores UNPACK_FLIP_Y_WEBGL for ImageBitmap.
export async function photoTexture(url) {
  if(typeof createImageBitmap==="function" && location.protocol!=="file:") {
    try {
      const loader=new T.ImageBitmapLoader().setOptions({imageOrientation:"flipY"});
      const bitmap=await loader.loadAsync(url);
      const texture=new T.Texture(bitmap);
      texture.flipY=false;
      texture.needsUpdate=true;
      texture.addEventListener("dispose",()=>bitmap.close());
      return texture;
    } catch {
      // Fall through to the browser image decoder on older devices.
    }
  }
  const texture=await new T.TextureLoader().loadAsync(url);
  await texture.image.decode();
  return texture;
}
