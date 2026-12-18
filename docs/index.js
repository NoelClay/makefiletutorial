function get_header_order() {
  const headers = document.querySelectorAll(".content h1, .content h2");
  const ret = {};
  let count = 0;
  for (const el of headers) {
    ret[el.id] = count;
    count += 1;
  }
  return ret;
}

function get_lowest_header(header_order, in_view_headers) {
  let ret = "";
  let min = 99999;
  for (header of in_view_headers) {
    if (header_order[header] < min) {
      min = header_order[header];
      ret = header;
    }
  }
  return ret;
}

function fallback_copy(text, onSuccess, onFailure) {
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.top = "-9999px";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();
  let copied = false;
  try {
    copied = document.execCommand("copy");
  } catch (err) {
    copied = false;
  }
  document.body.removeChild(textarea);
  if (copied) {
    onSuccess();
  } else {
    onFailure();
  }
}

function add_copy_buttons() {
  const lang = (document.documentElement.lang || "en").toLowerCase();
  const isKo = lang.indexOf("ko") === 0;
  const copyLabel = isKo ? "복사" : "Copy";
  const copiedLabel = isKo ? "복사됨" : "Copied";
  const copyAria = isKo ? "코드 복사" : "Copy code";
  const copiedAria = isKo ? "복사됨" : "Copied";

  document.querySelectorAll(".content pre").forEach((pre) => {
    if (pre.querySelector(".copy-button")) return;
    const code = pre.querySelector("code");
    if (!code) return;

    const button = document.createElement("button");
    button.type = "button";
    button.className = "copy-button";
    button.textContent = copyLabel;
    button.setAttribute("aria-label", copyAria);
    let resetTimer = null;

    const markCopied = () => {
      button.textContent = copiedLabel;
      button.setAttribute("aria-label", copiedAria);
      if (resetTimer) clearTimeout(resetTimer);
      resetTimer = setTimeout(() => {
        button.textContent = copyLabel;
        button.setAttribute("aria-label", copyAria);
      }, 1500);
    };

    const markFailed = () => {
      button.textContent = copyLabel;
      button.setAttribute("aria-label", copyAria);
    };

    button.addEventListener("click", () => {
      const text = code.textContent || "";
      if (
        navigator.clipboard &&
        typeof navigator.clipboard.writeText === "function"
      ) {
        navigator.clipboard.writeText(text).then(
          markCopied,
          () => fallback_copy(text, markCopied, markFailed)
        );
      } else {
        fallback_copy(text, markCopied, markFailed);
      }
    });

    pre.appendChild(button);
  });
}

function update_nav_language() {
  const link = document.getElementById("nav-42-link");
  if (!link) return;
  let preference = null;
  const isDefensePage =
    document.body && document.body.getAttribute("data-page") === "defense";
  if (isDefensePage) {
    preference = document.documentElement.lang === "ko" ? "ko" : "en";
  } else {
    try {
      preference = window.localStorage.getItem("defense-lang");
    } catch (err) {
      preference = null;
    }
  }
  link.setAttribute(
    "href",
    preference === "ko" ? "/42-defense.ko.html" : "/42-defense.html"
  );
}

window.addEventListener("DOMContentLoaded", () => {
  add_copy_buttons();
  update_nav_language();

  //   console.log("loaded");
  const in_view = {};
  const header_order = get_header_order();
  let current_header_id = "";

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        const id = entry.target.getAttribute("id");
        if (entry.intersectionRatio > 0) {
          in_view[id] = true;
        } else {
          delete in_view[id];
        }
        const lowest_header_id = get_lowest_header(
          header_order,
          Object.keys(in_view)
        );
        if (current_header_id != lowest_header_id) {
          const current_header = document.querySelector(
            `#left li a[href="#${current_header_id}"]`
          );
          if (current_header) {
            current_header.parentElement.classList.remove("active");
          }

          const new_header = document.querySelector(
            `#left li a[href="#${lowest_header_id}"]`
          );
          if (new_header) {
            new_header.parentElement.classList.add("active");
          }
          current_header_id = lowest_header_id;
        }
      });
    },
    { rootMargin: `0px 0px 0px 0px` }
  );

  // Track all sections that have an `id` applied
  document.querySelectorAll(".content h1, .content h2").forEach((section) => {
    observer.observe(section);
  });
});
