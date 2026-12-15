(() => {
  "use strict";
  const dialog = document.getElementById("support-dialog");
  const codes = dialog.querySelectorAll(".payment-codes button");

  const trigger = document.getElementById("show-payment");
  if (!("commandForElement" in trigger)) {
    trigger.addEventListener("click", () => dialog.showModal());
    dialog.querySelector(".close-payment").addEventListener("click", () => dialog.close());
  }
  dialog.addEventListener("close", () => {
    for (const code of codes) code.setAttribute("aria-pressed", "false");
  });
  dialog.addEventListener("click", event => {
    if (event.target === dialog) dialog.close();
  });
  for (const code of codes) {
    code.addEventListener("click", () => {
      code.setAttribute("aria-pressed", String(code.getAttribute("aria-pressed") !== "true"));
    });
  }
})();
