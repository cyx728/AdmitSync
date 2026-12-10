"use strict";

const { readFile, writeFile } = require("node:fs/promises");
const path = require("node:path");
const { setTimeout: wait } = require("node:timers/promises");

const snapshotPath = path.join(__dirname, "../data/contributors.json");

function githubRequest(route) {
  return fetch(`https://api.github.com${route}`, {
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${process.env.GH_TOKEN}`,
    },
    signal: AbortSignal.timeout(10_000),
  });
}

async function readActivity(repository) {
  for (const delay of [0, 2_000, 4_000, 8_000, 16_000, 30_000]) {
    if (delay) await wait(delay);
    const response = await githubRequest(`/repos/${repository}/stats/contributors`);
    if (response.status === 202) continue;
    if (response.status !== 200) throw new Error(`GitHub contributor statistics returned ${response.status}`);
    const rows = await response.json();
    if (!Array.isArray(rows)) throw new Error("GitHub contributor statistics must be an array");
    return rows.filter((row) => row?.author && row.total > 0);
  }
  throw new Error("GitHub contributor statistics are still being computed");
}

async function readDisplayName(login) {
  try {
    const response = await githubRequest(`/users/${encodeURIComponent(login)}`);
    if (!response.ok) return "";
    const { name } = await response.json();
    return typeof name === "string" ? name.trim() : "";
  } catch {
    return "";
  }
}

async function sync() {
  const { GH_TOKEN, GITHUB_REPOSITORY } = process.env;
  if (!GH_TOKEN || !GITHUB_REPOSITORY) throw new Error("GH_TOKEN and GITHUB_REPOSITORY are required");
  const previous = JSON.parse(await readFile(snapshotPath, "utf8"));
  const knownNames = new Map(previous.map(({ login, name }) => [login.toLowerCase(), name]));
  const activity = await readActivity(GITHUB_REPOSITORY);
  if (activity.length === 0) throw new Error("GitHub returned no contributor accounts");

  for (const { author: { login, avatar_url, html_url } } of activity) {
    if (typeof login !== "string" || !login ||
      !/^https:\/\/(?:avatars\.githubusercontent\.com|github\.com)\//.test(avatar_url) ||
      !/^https:\/\/github\.com\//.test(html_url)) {
      throw new Error("GitHub contributor account is missing profile fields");
    }
  }
  activity.sort((a, b) => b.total - a.total || a.author.login.localeCompare(b.author.login, "en"));

  const profiles = [];
  for (const { author: { login, avatar_url, html_url } } of activity) {
    const name = knownNames.get(login.toLowerCase()) || await readDisplayName(login);
    profiles.push({ login, ...(name ? { name } : {}), avatar_url, html_url });
  }
  await writeFile(snapshotPath, `${JSON.stringify(profiles, null, 2)}\n`);
  console.log(`Synced ${profiles.length} GitHub contributor accounts`);
}

sync().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
