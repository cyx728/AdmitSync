const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { createHash } = require("node:crypto");

const root = path.resolve(__dirname, "..");
const read = file => fs.readFileSync(path.join(root, file), "utf8");
const community = read("pages/community.html");

test("every main menu links to the community page exactly once", () => {
  const pages = fs.readdirSync(path.join(root, "pages")).filter(f => f.endsWith(".html"));
  for (const file of ["index.html", ...pages.map(f => "pages/" + f)]) {
    const nav = read(file).match(/<nav id="main-nav"[^>]*>([\s\S]*?)<\/nav>/)[1];
    const links = nav.match(/<a [^>]*data-i18n="community"[^>]*>/g);
    assert.equal(links?.length, 1, file);
    assert.ok(links[0].includes(file === "index.html" ? 'href="pages/community.html"' : 'href="community.html"'), file);
    assert.equal(links[0].includes('aria-current="page"'), file === "pages/community.html", file);
  }
});

test("verified payment images stay paired with the right founder and avatar", () => {
  // Fingerprints of the PNGs whose decoded bytes matched the two original WeChat codes.
  const recipients = [
    ["cyx728", "**翔", "12986424b3aeccc41e5ee73759119724fec2ad7c134a19d348ace45318ab0556"],
    ["slepttt", "**萱", "ee794b6ce43d71ada31eaceed512c06e39e67b462440dd50034ac00cffb754db"],
  ];
  const buttons = community.match(/<button [^>]*aria-describedby="payment-zoom"[\s\S]*?<\/button>/g);
  assert.equal(buttons.length, recipients.length);
  for (const [name, label, hash] of recipients) {
    const file = "assets/images/community/" + name + "-pay.png";
    const button = buttons.find(html => html.includes(file));
    assert.ok(button?.includes("community/" + name + ".png"));
    assert.ok(button.includes("<strong>" + name + "</strong>") && button.includes(label));
    assert.equal(createHash("sha256").update(fs.readFileSync(path.join(root, file))).digest("hex"), hash);
  }
});
