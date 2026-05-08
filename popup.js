const copyButton = document.getElementById("copyButton");
const downloadButton = document.getElementById("downloadButton");
const statusElement = document.getElementById("status");

function setStatus(message) {
  statusElement.textContent = message;
}

function setBusy(isBusy) {
  copyButton.disabled = isBusy;
  downloadButton.disabled = isBusy;
}

async function getActiveTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

  if (!tab || typeof tab.id !== "number") {
    throw new Error("\u672a\u627e\u5230\u5f53\u524d\u6807\u7b7e\u9875\u3002");
  }

  return tab;
}

function extractRenderedHtml() {
  if (!document.documentElement) {
    return "";
  }

  const clonedRoot = document.documentElement.cloneNode(true);
  const baseUrl = document.baseURI || location.href;
  const urlAttributes = [
    "href",
    "src",
    "action",
    "poster",
    "cite",
    "data",
    "formaction",
    "ping"
  ];

  clonedRoot.querySelectorAll("script").forEach((node) => node.remove());

  function toAbsoluteUrl(value) {
    try {
      return new URL(value, baseUrl).href;
    } catch {
      return value;
    }
  }

  function normalizeSrcset(value) {
    return value
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean)
      .map((item) => {
        const parts = item.split(/\s+/);
        if (parts.length === 0) {
          return item;
        }

        const [url, ...descriptor] = parts;
        return [toAbsoluteUrl(url), ...descriptor].join(" ");
      })
      .join(", ");
  }

  clonedRoot.querySelectorAll("*").forEach((node) => {
    for (const attribute of [...node.attributes]) {
      const name = attribute.name.toLowerCase();
      const value = attribute.value.trim();

      if (name.startsWith("on")) {
        node.removeAttribute(attribute.name);
        continue;
      }

      if ((name === "src" || name === "href") && /^javascript:/i.test(value)) {
        node.removeAttribute(attribute.name);
        continue;
      }

      if (name === "srcset") {
        node.setAttribute(attribute.name, normalizeSrcset(value));
        continue;
      }

      if (urlAttributes.includes(name) && value) {
        node.setAttribute(attribute.name, toAbsoluteUrl(value));
      }
    }
  });

  return "<!DOCTYPE html>\n" + clonedRoot.outerHTML;
}

async function collectHtml() {
  const tab = await getActiveTab();
  const [{ result }] = await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    func: extractRenderedHtml
  });

  if (!result) {
    throw new Error("\u9875\u9762\u6ca1\u6709\u53ef\u5bfc\u51fa\u7684 HTML\uff0c\u6216\u5f53\u524d\u9875\u9762\u4e0d\u5141\u8bb8\u6ce8\u5165\u811a\u672c\u3002");
  }

  return {
    html: result,
    title: (tab.title || "page").replace(/[<>:"/\\|?*\u0000-\u001F]/g, "_")
  };
}

async function copyHtml() {
  setBusy(true);
  setStatus("\u6b63\u5728\u63d0\u53d6 HTML...");

  try {
    const { html } = await collectHtml();
    await navigator.clipboard.writeText(html);
    setStatus("HTML \u5df2\u590d\u5236\u5230\u526a\u8d34\u677f\u3002");
  } catch (error) {
    setStatus(error.message || "\u590d\u5236\u5931\u8d25\u3002");
  } finally {
    setBusy(false);
  }
}

async function downloadHtml() {
  setBusy(true);
  setStatus("\u6b63\u5728\u63d0\u53d6 HTML...");

  try {
    const { html, title } = await collectHtml();
    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);

    try {
      await chrome.downloads.download({
        url,
        filename: `${title || "page"}.html`,
        saveAs: true
      });
    } finally {
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    setStatus("HTML \u5df2\u5f00\u59cb\u4e0b\u8f7d\u3002");
  } catch (error) {
    setStatus(error.message || "\u4e0b\u8f7d\u5931\u8d25\u3002");
  } finally {
    setBusy(false);
  }
}

copyButton.addEventListener("click", copyHtml);
downloadButton.addEventListener("click", downloadHtml);
