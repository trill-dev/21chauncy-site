// Shows the admins' number only when someone taps "Show number", so it never sits in the page text for search engines.
for (const b of document.querySelectorAll("button.num")) {
  b.addEventListener("click", () => {
    const d = b.dataset.n.split(".").map(c => String.fromCharCode(c ^ 7)).join("");
    const a = document.createElement("a");
    a.href = "sms:+1" + d;
    a.textContent = "(" + d.slice(0, 3) + ") " + d.slice(3, 6) + "-" + d.slice(6);
    b.replaceWith(a);
    a.focus();
  });
}
