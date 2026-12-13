// The source is the photograph below the quay, with moving ferries removed.
// Refract its actual reflections in perspective. At the shore the displacement
// and glints both taper to zero, so the first scanline stays on the pier.
const vertex=`#version 300 es
out vec2 uv;
void main() {
  vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  uv=vec2(p.x,1.-p.y);
  gl_Position=vec4(p*2.-1.,0.,1.);
}`;

const fragment=`#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D photo;
uniform float time;
out vec4 color;
void main() {
  float d=uv.y;
  float fade=smoothstep(.008,.19,d)*(1.-smoothstep(.95,1.,d));
  vec2 p=vec2((uv.x-.5)*2.8,1.)/(.58+d);
  // Two crossing swells carry shorter, broken crests. The perspective
  // compresses the wavelengths towards the far bank.
  float a=sin(dot(p,vec2(8.,47.))-time*1.52);
  float b=sin(dot(p,vec2(-13.,69.))+time*1.87+.8*a);
  float c=sin(dot(p,vec2(31.,154.))-time*2.94+1.6*b+.7*a);
  float r=sin(dot(p,vec2(-58.,248.))-time*3.68+2.1*a+c);
  vec2 slope=vec2(.6*a-.46*b+.25*c,.43*a+.49*b+.39*c+.23*r);
  vec2 delta=vec2(.0022,.013)*slope*fade*(.34+d);
  vec3 base=texture(photo,uv+delta).rgb;
  vec3 reflected=texture(photo,uv-delta*.62).rgb;
  float crest=smoothstep(.42,1.23,slope.y+.25*r)*fade;
  // Only let a wave catch light already present in the local reflection.
  vec3 glint=max(reflected-base,vec3(0.))*.58+base*.19;
  color=vec4(base*(1.+.052*(c+r)*fade)+glint*crest,1.);
}`;

// Share one small offscreen context across all three periods, including
// while two views are being composited. Each source is uploaded only once.
function rasterizer(width,height) {
  if(typeof OffscreenCanvas==="undefined") return;
  const surface=new OffscreenCanvas(width,height);
  const gl=surface.getContext("webgl2",{alpha:false,antialias:false,depth:false});
  if(!gl) return;
  const program=gl.createProgram();
  for(const [type,code] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
    const shader=gl.createShader(type);
    gl.shaderSource(shader,code);
    gl.compileShader(shader);
    gl.attachShader(program,shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)) return;
  gl.useProgram(program);
  const time=gl.getUniformLocation(program,"time");
  return (canvas,source)=>{
    const output=canvas.getContext("bitmaprenderer");
    if(!output) return;
    const texture=gl.createTexture();
    const target=gl.TEXTURE_2D;
    gl.bindTexture(target,texture);
    gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(target,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(target,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texImage2D(target,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);
    return t=>{
      if(gl.isContextLost()) return false;
      gl.bindTexture(target,texture);
      gl.uniform1f(time,t);
      gl.drawArrays(gl.TRIANGLES,0,3);
      output.transferFromImageBitmap(surface.transferToImageBitmap());
      return true;
    };
  };
}

// Canvas-only browsers can animate the same photo in narrow horizontal bands.
function bands(canvas,source) {
  const ctx=canvas.getContext("2d");
  const {width,height}=canvas;
  return t=>{
    for(let y=0;y<height;y+=2) {
      const d=y/height,p=1/(.58+d);
      const sway=Math.sin(p*47-t*1.52)+.52*Math.sin(p*83+t*1.87);
      const lift=Math.sin(p*69+t*1.87+sway)+.31*Math.sin(p*154-t*2.94);
      const dx=width*.0026*d*sway;
      const sy=Math.min(source.height-2,Math.max(0,(d+.012*d*lift)*source.height));
      ctx.drawImage(source,0,sy,source.width,2*source.height/height,dx,y,width,2);
    }
    return true;
  };
}

export function harbourWater() {
  let gpu;
  return source=>{
    const canvas=document.createElement("canvas");
    canvas.className="harbour-ripples";
    canvas.hidden=true;
    source.after(canvas);
    let draw,last=-1;
    return t=>{
      if(!t) {
        canvas.hidden=true;
        last=-1;
        return;
      }
      if(t-last<.032) return;
      last=t;
      if(!draw) {
        canvas.width=Math.min(2048,source.width);
        canvas.height=Math.round(canvas.width*.19);
        if(gpu===undefined) gpu=rasterizer(canvas.width,canvas.height) || null;
        draw=gpu?.(canvas,source) || bands(canvas,source);
      }
      canvas.hidden=!draw(t);
    };
  };
}
