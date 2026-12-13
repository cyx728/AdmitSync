"use strict";

// Data is fetched once per visitor and reused when switching campuses or languages.
const neighborhood = (() => {
  const { node, local, externalLink } = campusData;
  const text = (zh,en) => document.documentElement.lang === "zh-CN" ? zh : en;
  const categories = {
    hospital: ["医院与诊所","Care"], pharmacy: ["药店","Pharmacies"],
    mall: ["商场与超市","Shopping"], sport: ["运动场馆","Sports"],
    stage: ["剧场与影院","Arts"], store: ["便利店","Convenience"],
    transit: ["公共交通","Transit"], food: ["餐饮","Food"], office: ["公司与机构","Offices"],
  };
  const roles = {
    it: ["COM02","DAT01"], telecommunication: ["ENG03","COM02"],
    financial: ["ACC01","ECO01"], insurance: ["STA01","ACC01"], accountant: ["ACC01"],
    lawyer: ["LAW01"], architect: ["ARC02"], engineering: ["ENG02","ENG05","F-ENG"],
    consulting: ["BUS01","ECO01"], advertising_agency: ["MAR01","COM01"],
    research: ["F-NAT","F-LIF","PHY01","BIO01","CHE01"],
  };
  const oecd="https://www.oecdregionalwellbeing.org/assets/downloads/OECD-Regional-Well-Being-Data-File.xlsx";
  const report = {
    US: ["州级暴力犯罪记录／每十万人","State violent crimes per 100,000","https://en.wikipedia.org/wiki/List_of_U.S._states_and_territories_by_violent_crime_rate"],
    ONS: ["警区人身暴力记录／每千人","Police area violence against the person per 1,000","https://www.ons.gov.uk/peoplepopulationandcommunity/crimeandjustice/datasets/policeforceareadatatables"],
    HK: ["香港暴力犯罪记录／每十万人","Hong Kong violent crimes per 100,000","https://www.police.gov.hk/info/review/2025/html/en/hkpf_04.html"],
    WB: ["国家级故意杀人受害人数／每十万人","National intentional homicides per 100,000","https://data.worldbank.org/indicator/VC.IHR.PSRC.P5"],
  };
  const label = p => (document.documentElement.lang === "zh-CN" ? p.zh : p.en) || p.name;
  function mapsLink(point, name, caption = text("Google 地图", "Google Maps")) {
    const [lat, lon] = point.coordinates ?? [point.lat, point.lon];
    const params = new URLSearchParams({ api: "1", query: lat + "," + lon });
    const link = externalLink("https://www.google.com/maps/search/?" + params, caption + " ↗");
    link.className = "google-maps-link";
    link.title = text("在 Google 地图中查看" + name, "View " + name + " on Google Maps");
    link.setAttribute("aria-label", link.title);
    return link;
  }

  function distanceLink(point, name, distance) {
    const link = mapsLink(point, name);
    link.classList.add("map-distance");
    link.prepend(node("span", null, distance));
    link.setAttribute("aria-label", distance + " · " + link.title);
    return link;
  }
  let request;
  let school;
  let tab="travel", category="food";
  function load() {
    request ??= Promise.all(["campus-places","campus-regions","university-outcomes"].map(async file=>{
      const r = await fetch("../data/"+file+".json");
      if (!r.ok) throw new Error(file);
      return r.json();
    })).catch(error => { request=undefined; throw error; });
    return request;
  }

  function places(container,rows,showPoint) {
    const list=node("ol","poi-list");
    if (!rows.length) container.append(node("p","poi-muted",text("此范围暂无已收录的地点。","No listed places in this category.")));
    for (const p of rows) {
      const item=node("li");
      const button=node("button","poi-locate",label(p));
      if (p.allDay) button.append(node("small","poi-hours","24 h"));
      button.addEventListener("click",()=>showPoint(p,label(p)));
      item.append(button,distanceLink(p,label(p),p.m+" m"));
      list.append(item);
    }
    container.append(list);
  }

  function services(container,data,showPoint,showGroup) {
    const options=node("div","poi-options");
    const list=node("div");
    const rows=data.schools[school] || {};
    const allDay=node("input");
    allDay.type="checkbox";
    function filter() {
      for(const b of options.children) b.setAttribute("aria-pressed",String(b.value===category));
      list.replaceChildren();
      if(category==="store") {
        const toggle=node("label","poi-check");
        toggle.append(allDay,text("仅看明确标注 24 小时的便利店","Only stores marked 24/7"));
        list.append(toggle);
      }
      const result=(rows[category] || []).filter(p=>category!=="store" || !allDay.checked || p.allDay);
      places(list,result,showPoint);
      showGroup(result,label,data.radius);
    }
    allDay.addEventListener("change",filter);
    for(const [key,names] of Object.entries(categories)) {
      const b=node("button",null,text(...names));
      b.value=key;
      b.addEventListener("click",()=>{ category=key; filter(); });
      options.append(b);
    }
    filter();
    container.append(options,list,node("p","poi-muted",text("校区周边 2.5 公里内的部分地点，按直线距离排序。点名称在本站定位，点右侧链接在 Google 地图中查看。出发前请确认营业时间。","Selected places within 2.5 km, by straight-line distance. Select a name to locate it here or use the link on the right to open Google Maps. Check hours before visiting.")));
  }

  function region(container,record) {
    const {region,iso,hdi,safety,national}=record;
    const safetyBlock=node("section","poi-card");
    safetyBlock.append(node("h3",null,text("治安参考","Safety context")));
    if (record.score) {
      const [score, year, area]=record.score;
      safetyBlock.append(node("p",null,area+" · "+year),node("strong",null,score.toFixed(1)+" / 10"),
        externalLink(oecd,text("OECD 地区安全得分 ↗","OECD regional safety score ↗")),
        node("p",null,text("分数越高代表该地区在此指标上表现越好。","Higher scores represent better regional performance on this indicator.")));
      if (year<2020) safetyBlock.append(node("p",null,text("历史数据，不能代表当前状况。","Historical figure. Current conditions may differ.")));
    }
    if(safety) {
      const [key,year,value,area,ref]=safety;
      const [zh,en,url]=report[key];
      safetyBlock.append(node("p",null,area+" · "+year),node("strong",null,String(value)),externalLink(url,text(zh,en)+" ↗"));
      if(ref) {
        const compare=key==="US"?text("全美","U.S."):key==="HK"?"2024":text("英格兰及威尔士","England and Wales");
        safetyBlock.append(node("p",null,text("对照值","Reference")+" · "+compare+" "+ref));
      }
      if(key==="WB") safetyBlock.append(node("p",null,text("仅作全国背景，不能用于判断校区附近的治安。","National context only. This does not describe campus safety.")));
    } else if (!record.score) safetyBlock.append(node("p",null,text("暂无可核验的治安统计。","No verified safety figures available.")));
    const dev=node("section","poi-card");
    const source=iso==="HKG"?"https://hdr.undp.org/data-center/country-insights#/ranks":
      "https://globaldatalab.org/shdi/table/shdi/?levels=1%2B4&years=2023&countries="+iso;
    dev.append(node("h3",null,text("地区发展","Regional development")),node("p",null,region+" · 2023"),
      node("strong",null,hdi.toFixed(3)),externalLink(source,(national?text("全国","National "):text("地区","Regional "))+text("人类发展指数 ↗","HDI ↗")),
      node("p",null,text("综合健康、教育与生活水平，取值 0 至 1，越高代表整体发展水平越高。","Health, education and living standards, from 0 to 1. Higher indicates greater human development.")));
    container.append(safetyBlock,dev,node("p","poi-muted",text("各地统计口径、年份不同，请勿跨国直接排名。地区记录不能预测个人或校园风险。","Definitions and years vary. Avoid international comparisons. Area statistics cannot predict individual or campus risk.")));
  }

  function careers(container,offices,db,area,showPoint) {
    const profile=db.institutions[school] || {};
    const subjects=new Set([...Object.keys(profile.subjectRanks || {}),...(profile.featuredSubjects || [])]);
    const matches=offices.map(p=>({p,id:roles[p.type]?.find(id=>subjects.has(id))})).filter(row=>row.id);
    const block=node("section","poi-card");
    block.append(node("h3",null,text("就业与实习方向","Career and internship leads")));
    const paths=new Set();
    for (const {p,id} of matches) {
      if (paths.has(id) || paths.size>=3) continue;
      paths.add(id);
      const subject=db.subjects[id];
      const row=node("p");
      row.append(local(subject.name)+" · ",mapsLink(p,label(p),label(p)),node("br"),local(subject.careers));
      block.append(row);
    }
    if(!paths.size) block.append(node("p",null,text("暂未找到行业标签与本校学科直接匹配的机构。","No local industry tag matches a listed subject yet.")));
    if (area?.employment) {
      const [rate,year,name]=area.employment;
      const stat=node("p",null,name+" · "+year+" · ");
      stat.append(externalLink(oecd,text("地区就业率 ","Regional employment rate ")+rate+"% ↗"),
        node("br"),text("反映地区劳动力市场，不等于本校毕业生就业率。","Local labour market context, separate from graduate outcomes."));
      block.append(stat);
    }
    const jobs=profile.employment;
    if (jobs?.text) {
      const p=node("p",null,local(jobs.text));
      if(db.sources[jobs.source]?.url) p.append(" ",externalLink(db.sources[jobs.source].url,text("来源 ↗","Source ↗")));
      block.append(p);
    } else block.append(node("p",null,text("暂无可比的院校就业统计。","No comparable school employment statistics.")));
    container.append(block,node("p","poi-muted",text("依据已收录学科与 2.5 公里内的机构类型匹配。仅供探索方向，未核实在招岗位或校招关系。","Based on listed subjects and office types within 2.5 km. No vacancies or recruitment partnerships are implied.")),
      node("h3",null,text("附近公司与机构","Nearby companies and organisations")));
    places(container,offices,showPoint);
  }

  function render(container,point,travel,showPoint,showGroup,initial) {
    if (school!==point.id || initial) {
      school=point.id;
      tab=initial || "travel";
      category="food";
    }
    const tabs=node("div","poi-tabs");
    const body=node("div","poi-body");
    const params=new URLSearchParams({school,lang:document.documentElement.lang});
    const link=externalLink("university-timeline.html?"+params,text("申请时间线 ↗","Admissions timeline ↗"));
    link.className="poi-timeline";
    const content=node("div","poi-content");
    container.replaceChildren(tabs,content);
    function update() {
      for(const b of tabs.children) b.setAttribute("aria-pressed",String(b.value===tab));
      content.replaceChildren(body,link);
      content.scrollTop=0;
      body.replaceChildren();
      if (tab==="travel") {
        body.append(...travel);
        showGroup(null);
        return;
      }
      showGroup([]);
      const pending=node("p","poi-muted",text("正在读取周边信息…","Loading nearby information…"));
      body.append(pending);
      load().then(([data,areas,db])=>{
        if (!pending.isConnected) return;

        if(tab==="places") services(body,data,showPoint,showGroup);
        if(tab==="region") region(body,areas[school]);
        if(tab==="jobs") {
          const offices=data.schools[school]?.office || [];
          careers(body,offices,db,areas[school],showPoint);
          showGroup(offices,label,data.radius);
        }
        pending.remove();
        if(tab!=="region") {
          const credit=node("p","poi-muted");
          credit.append(externalLink("https://www.openstreetmap.org/copyright","© OpenStreetMap contributors"),
            " · ",externalLink("../data/campus-places.json","ODbL 1.0")," · OpenFreeMap / OpenMapTiles · "+data.date);
          body.append(credit);
        }
      }).catch(()=>{
        if(!pending.isConnected) return;
        pending.textContent=text("周边数据暂时无法读取。","Nearby data unavailable. ");
        const retry=node("button",null,text("重试","Retry"));
        retry.onclick=update;
        pending.append(retry);
      });
    }
    for(const [key,zh,en] of [["travel","交通","Travel"],["places","生活","Places"],["region","治安与发展","Region"],["jobs","就业","Jobs"]]) {
      const b=node("button",null,text(zh,en));
      b.value=key;
      b.addEventListener("click",()=>{tab=key; update();});
      tabs.append(b);
    }
    update();
  }
  return { render, mapsLink, distanceLink };
})();
