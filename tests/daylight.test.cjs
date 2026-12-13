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
    value, setAttribute(){}, parentElement:{}, nextElementSibling:{}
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
    get value(){ return dataset.time; }, get stored(){return saved;},
    select(value) { events.change({target:{value}}); },
    advance(hour,minute=0,days=0) {
      now=new Date(2026,11,13+days,hour,minute);
      timer();
      assert.deepEqual(inputs.filter(i=>i.checked).map(i=>i.value),[dataset.time]);
    },
    restore:events.pageshow
  };
}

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
    for(const line of [view.ridge,view.city]) {
      assert.equal(line[0],0);
      assert.equal(line.at(-2),960);
      for(let i=2;i<line.length;i+=2) assert.ok(line[i]>=line[i-2]);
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

test("all aircraft share the selected light, including the summer blue paper",async()=>{
  const {flightModel,lightAircraft}=await import("../scripts/dioramas.js");
  for(const mobile of [false,true]) {
    const plane=flightModel(mobile);
    for(const summer of [0,1]) {
      const colors=["day","sunset","night"].map(mode=>lightAircraft(plane,mode,summer).getHex());
      assert.equal(new Set(colors).size,3);
    }
  }
});
