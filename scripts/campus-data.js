"use strict";

const campusData = (() => {
  const catalogs = {
    us: { file: "us-undergraduate", label: "undergraduate" },
    hk: { file: "hk-undergraduate", label: "hkUndergraduate" },
    uk: { file: "uk-undergraduate", label: "ukUndergraduate" },
    overseas: { file: "overseas-undergraduate", label: "overseasUndergraduate" },
  };
  let mapRequest;
  const catalogRequests = new Map();

  async function load(file) {
    const response = await fetch(`../data/${file}.json`, { cache: "no-cache" });
    if (!response.ok) throw new Error(`${file} returned ${response.status}`);
    return response.json();
  }

  function getMap() {
    mapRequest ??= load("university-map").catch((error) => {
      mapRequest = undefined;
      throw error;
    });
    return mapRequest;
  }

  function getCatalog(region) {
    if (!catalogRequests.has(region)) {
      catalogRequests.set(region, load(catalogs[region].file).catch((error) => {
        catalogRequests.delete(region);
        throw error;
      }));
    }
    return catalogRequests.get(region);
  }

  function local(value) {
    return typeof value === "string" ? value : value?.[document.documentElement.lang] ?? value?.["en-US"] ?? "";
  }

  function node(tag, className, content) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (content) el.textContent = content;
    return el;
  }

  function externalLink(url, label) {
    const link = node("a", null, label);
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    return link;
  }

  return { catalogs, getMap, getCatalog, local, node, externalLink };
})();
