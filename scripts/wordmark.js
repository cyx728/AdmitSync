"use strict";

(() => {
  const heading = document.getElementById("home-title");
  const styles = [
    "apple-chancery", "urw-chancery-l", "monotype-corsiva", "kaiti-sc",
    "snell-roundhand-black", "edwardian-script-itc", "miama", "lucida-calligraphy",
    "signpainter-housescript", "brush-script", "mistral", "bradley-hand",
    "segoe-script", "lucida-handwriting", "nunito", "alfa-slab-one",
    "playfair-display", "hoefler-text", "eb-garamond", "cochin",
  ];
  const key = "admitsync:wordmarks";
  let seen = [];
  try {
    seen = (localStorage.getItem(key) || "").split(",").filter(id => styles.includes(id));
  } catch { /* Private browsing can disable storage. */ }

  let choices = styles.filter(id => !seen.includes(id));
  if (!choices.length) {
    // Start a fresh round without repeating the last design.
    choices = styles.filter(id => id !== seen.at(-1));
    seen = [];
  }
  const style = choices[Math.floor(Math.random() * choices.length)];
  const image = new Image();
  image.alt = "Flyn";
  image.onload = () => {
    heading.replaceChildren(image);
    try {
      localStorage.setItem(key, [...seen, style].join(","));
    } catch { /* The wordmark still works without a saved history. */ }
  };
  // Keep the original heading readable until this one asset has loaded.
  image.src = "assets/images/wordmarks/" + style + ".svg";
})();
