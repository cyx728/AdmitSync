(() => {
  "use strict";
  const dialog = document.getElementById("support-dialog");
  const codes = dialog.querySelectorAll(".payment-codes button");

  document.getElementById("show-payment").addEventListener("click", () => {
    for (const code of codes) code.setAttribute("aria-pressed", "false");
    dialog.showModal();
  });
  dialog.querySelector(".close-payment").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", event => {
    if (event.target === dialog) dialog.close();
  });
  for (const code of codes) {
    code.addEventListener("click", () => {
      code.setAttribute("aria-pressed", String(code.getAttribute("aria-pressed") !== "true"));
    });
  }
})();
