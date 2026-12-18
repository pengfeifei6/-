const form = document.querySelector("#profile-form");
const status = document.querySelector("#status");
const storageKey = "jobApplicationProfile";

chrome.storage.local.get(storageKey, ({ [storageKey]: profile = {} }) => {
  for (const [field, value] of Object.entries(profile)) {
    const input = form.elements.namedItem(field);
    if (input) input.value = value;
  }
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const profile = Object.fromEntries(new FormData(form));
  chrome.storage.local.set({ [storageKey]: profile }, () => {
    status.textContent = "资料已保存在此浏览器中。";
  });
});

document.querySelector("#fill-button").addEventListener("click", async () => {
  const { [storageKey]: profile = {} } = await chrome.storage.local.get(storageKey);
  if (!Object.values(profile).some((value) => value.trim())) {
    status.textContent = "请先填写并保存个人资料。";
    return;
  }

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id || !/^https?:/.test(tab.url || "")) {
    status.textContent = "请在普通网页的招聘申请页面使用。";
    return;
  }

  chrome.tabs.sendMessage(tab.id, { type: "fill-profile", profile }, (response) => {
    if (chrome.runtime.lastError) {
      status.textContent = "此页面暂不支持填写，请刷新页面后重试。";
      return;
    }
    status.textContent = response?.filled
      ? `已填写 ${response.filled} 个空白字段，请检查后再提交。`
      : "没有找到可填写的空白字段。";
  });
});
