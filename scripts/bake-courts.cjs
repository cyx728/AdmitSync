// Optional static export. Supply the six independent Commons JPEGs in
// README order. Retain the photographic colours and aspect of each shot.
const {execFileSync}=require("node:child_process");
const {mkdirSync,readFileSync}=require("node:fs");
const {createHash}=require("node:crypto");
const path=require("node:path");
const inputs=process.argv.slice(2);
const names=["mit-day","mit-sunset","mit-night","kings-day","kings-sunset","kings-night"];
if(inputs.length!==names.length) throw Error("Pass six original JPEGs in README order.");
const fingerprints=inputs.map(f=>createHash("sha256").update(readFileSync(f)).digest("hex"));
if(new Set(fingerprints).size!==names.length) throw Error("The six sources must be independent photos.");
const dest=path.resolve(__dirname,"../assets/images/home/courts");
mkdirSync(dest,{recursive:true});
names.forEach((name,i)=>{
  execFileSync("ffmpeg",["-loglevel","error","-y","-i",inputs[i],
    "-vf","scale='min(3840,iw)':-1:flags=lanczos","-frames:v","1",
    "-c:v","libwebp","-q:v","94",path.join(dest,name+".webp")]);
});
