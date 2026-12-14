const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

function clock(hour, minute, saved, blocked = false) {
  const events = {};
  const dataset = {};
  let now = new Date(2026, 11, 13, hour, minute);
  const storage = {
    getItem() { if (blocked) throw Error("private"); return saved; },
    setItem(key, value) { if (blocked) throw Error("private"); saved=value; },
    removeItem() { saved=null; }
  };
  let timer;
  const inputs = ["day","sunset","night"].map(value=>({
    value, setAttribute(name,text){ this[name]=text; },
    focus(options){ assert.equal(options.preventScroll,true); },
    click(){ events.change({target:this}); }
  }));
  const on = (name, fn) => { events[name]=fn; };
  const element = { addEventListener:on, querySelectorAll:()=>inputs, setAttribute(){}, append(){}, before(){} };
  vm.runInNewContext(fs.readFileSync(require.resolve("../scripts/daylight.js"),"utf8"),{
    Date: class extends Date { constructor(...args) { super(...(args.length ? args : [+now])); } },
    document: {documentElement:{dataset,lang:"en-US"},addEventListener:on,createElement:()=>element,querySelector:()=>element},
    window: {addEventListener:on, dispatchEvent(){}},
    CustomEvent: class {}, localStorage:storage,
    clearTimeout(){}, setTimeout(fn){ timer=fn; }
  });
  events.DOMContentLoaded();
  return {
    inputs, html:element.innerHTML,
    get value(){ return dataset.time; }, get stored(){return saved;},
    select(value) { events.change({target:{value}}); },
    arrow(key) {
      let prevented=false;
      events.keydown({key,target:inputs.find(i=>i.checked),preventDefault(){prevented=true;}});
      assert.equal(prevented,true);
    },
    advance(hour,minute=0,days=0) {
      now=new Date(2026,11,13+days,hour,minute);
      timer();
      assert.deepEqual(inputs.filter(i=>i.checked).map(i=>i.value),[dataset.time]);
    },
    restore:events.pageshow
  };
}

test("the three daylight icons retain accessible radio names without visible labels",()=>{
  const {inputs,html}=clock(15,0);
  assert.deepEqual(inputs.map(input=>input["aria-label"]),["Day","Sunset","Night"]);
  assert.equal(html.match(/<svg /g).length,3);
  assert.equal(html.match(/type="radio"/g).length,3);
  assert.equal(html.replace(/<[^>]*>/g,"").trim(),"");
});

test("arrow keys wrap through the icon group without scrolling the current chapter",()=>{
  const tab=clock(11,0);
  for(const [key,value] of [["ArrowLeft","night"],["ArrowRight","day"],["ArrowDown","sunset"],["ArrowUp","day"]]) {
    tab.arrow(key);
    assert.equal(tab.value,value);
    assert.deepEqual(tab.inputs.filter(i=>i.checked).map(i=>i.value),[value]);
  }
});

test("local day boundaries include the minute of the switch",()=>{
  const tab=clock(5,59);
  assert.equal(tab.value,"night");
  for (const [h,m,expected] of [[6,0,"day"],[16,59,"day"],[17,0,"sunset"],[18,59,"sunset"],[19,0,"night"]]) {
    tab.advance(h,m);
    assert.equal(tab.value,expected);
  }
});

test("manual preference survives reload but expires at the next automatic boundary",()=>{
  const tab=clock(14,30);
  tab.select("night");
  const next=clock(16,50,tab.stored);
  assert.equal(next.value,"night");
  next.advance(17);
  assert.equal(next.value,"sunset");
  assert.equal(next.stored,null);
  assert.equal(clock(18,30,tab.stored).value,"sunset");
  tab.advance(20);
  tab.select("sunset");
  tab.advance(0,0,1);
  assert.equal(tab.value,"sunset");
  tab.advance(6,0,1);
  assert.equal(tab.value,"day");
});

test("invalid or unavailable storage does not break local switching",()=>{
  assert.equal(clock(11,0,"invalid").value,"day");
  const tab=clock(17,52,null,true);
  tab.select("day");
  tab.restore();
  assert.equal(tab.value,"day");
  tab.advance(19);
  assert.equal(tab.value,"night");
});

test("three CC0 photos have full-size and narrow-screen versions with matching profiles",async()=>{
  const {harbourViews,harbourFrame}=await import("../scripts/central-parallax.js");
  const sizes={day:[5472,3648],sunset:[5187,3458],night:[3940,2330]};
  for(const [name,[width,height]] of Object.entries(sizes)) {
    for(const suffix of ["","-1920"]) {
      const file=fs.readFileSync(require.resolve("../assets/images/home/central-"+name+suffix+".webp"));
      assert.equal(file.toString("ascii",8,12),"WEBP");
      const start=file.indexOf("VP8 ")+14;
      assert.deepEqual([file.readUInt16LE(start),file.readUInt16LE(start+2)],
        suffix?[1920,Math.round(1920*height/width)]:[width,height]);
    }
    const view=harbourViews[name];
    for(const line of [view.ridge,view.city,view.quay]) {
      assert.equal(line[0],0);
      assert.equal(line.at(-2),960);
      for(let i=2;i<line.length;i+=2) assert.ok(line[i]>=line[i-2]);
    }
    const waterfront=view.quay.filter((_,i)=>i%2);
    assert.ok(Math.max(...waterfront)<view.shore);
    let end=0;
    for(const [left,right,foot,travel] of view.towers) {
      assert.ok(left>=end && right>left && right<=960);
      const roof=view.city.filter((y,i)=>i%2 && view.city[i-1]>=left && view.city[i-1]<right);
      assert.ok(foot-Math.min(...roof)>travel*10);
      end=right;
    }
    for(const [w,h,copy] of [[320,516,270],[390,792,333],[768,972,260],[1440,844,395],[1920,900,320],[2560,980,320]]) {
      const portrait=w/(h+52)<=1.15;
      const frame=harbourFrame(view,w,h,copy,portrait);
      const x=frame.left+view.tower*frame.scale;
      assert.ok(x>0 && x<w);
      assert.ok(frame.top+view.crown*frame.scale>(portrait?copy:0));
      assert.ok(frame.top+view.shore*frame.scale<h);
      assert.ok(frame.left<w*.25 && frame.left+frame.width>w);
      assert.ok(frame.top+frame.height>h);
    }
  }
});

test("all waterlines follow the original sunset crop, including at full tilt",async()=>{
  const {harbourViews,harbourFrame}=await import("../scripts/central-parallax.js");
  for(const [w,h,copy] of [[320,516,270],[390,792,333],[768,972,260],[844,335,180],[1200,694,333],[1440,844,395],[1920,900,320],[2560,980,320]]) {
    const portrait=w/(h+52)<=1.15;
    const {shore,crown,height}=harbourViews.sunset;
    const scale=portrait ? Math.max(w/912,(h-copy-40)/(height-crown-18)) :
      Math.min(.82*h/(shore-crown),Math.max(w/912,h/(height-34)));
    const lower=h/scale-height+16;
    const top=portrait ? lower : Math.max(lower,h*.05/scale-crown,Math.min(-15,h*.13/scale-crown,h*.82/scale-shore));
    for(const view of Object.values(harbourViews)) {
      const frame=harbourFrame(view,w,h,copy,portrait);
      for(const tilt of [-1.1,0,1.1]) {
        const anchor=frame.top+view.shore*frame.scale-tilt*.42*8*frame.camera;
        assert.ok(Math.abs(anchor-(top+shore-tilt*.42*8)*scale)<1e-6);
        assert.ok(anchor+(frame.height-view.shore*frame.scale)*(1-tilt*.034)>h);
      }
    }
  }
});

test("retargeting a harbour fade keeps the composite opaque and preserves the current mix",async()=>{
  const {harbourBlend}=await import("../scripts/central-parallax.js");
  const weights=blend=>blend.map(layer=>layer.weight);
  for(const target of [0,1,2]) {
    const start=[0,1,2].map(i=>Number(i===(target+1)%3));
    const halfway=harbourBlend(start,target,.5);
    assert.equal(halfway[target].weight,.5);
    const next=(target+2)%3;
    assert.deepEqual(harbourBlend(weights(halfway),next,0),halfway);
    for(const progress of [.01,.35,.7,.99,1]) {
      const blend=harbourBlend(weights(halfway),next,progress);
      let remaining=1;
      for(const {weight,opacity} of blend.reverse()) {
        assert.ok(Math.abs(weight-opacity*remaining)<1e-9);
        remaining*=1-opacity;
      }
      assert.equal(remaining,0);
    }
    assert.equal(harbourBlend(weights(halfway),next,1)[next].weight,1);
  }
});

test("all aircraft share the selected light, including tinted paper on light backgrounds",async()=>{
  const {flightModel,lightAircraft}=await import("../scripts/dioramas.js");
  for(const mobile of [false,true]) {
    const plane=flightModel(mobile);
    for(const tint of [0,.67]) {
      const colors=["day","sunset","night"].map(mode=>lightAircraft(plane,mode,tint).getHex());
      assert.equal(new Set(colors).size,3);
    }
  }
});
