const fieldPatterns = [
  ["email", /(?:e[-_ ]?mail|邮箱|电子邮件)/i],
  ["phone", /(?:phone|mobile|telephone|tel|电话|手机|手机号)/i],
  ["firstName", /(?:first[-_ ]?name|given[-_ ]?name|名|名字)/i],
  ["lastName", /(?:last[-_ ]?name|family[-_ ]?name|surname|姓)/i],
  ["fullName", /(?:full[-_ ]?name|candidate[-_ ]?name|applicant[-_ ]?name|姓名|名字|(?:^|[\s:=_-])name(?:$|[\s:=_-]))/i],
  ["linkedin", /linkedin/i],
  ["github", /github/i],
  ["website", /(?:website|portfolio|personal[-_ ]?site|作品集|个人网站|网址)/i],
  ["address", /(?:street[-_ ]?address|地址|address)/i],
  ["location", /(?:city|location|所在地|城市|居住地)/i],
  ["summary", /(?:summary|about[-_ ]?me|introduction|简介|个人介绍|自我介绍)/i],
];

function getFieldText(input) {
  const labels = [...(input.labels || [])].map((label) => label.textContent);
  const ariaLabelledBy = input.getAttribute("aria-labelledby")
    ?.split(/\s+/)
    .map((id) => document.getElementById(id)?.textContent || "");
  return [
    input.autocomplete,
    input.name,
    input.id,
    input.placeholder,
    input.getAttribute("aria-label"),
    ...labels,
    ...(ariaLabelledBy || []),
  ].filter(Boolean).join(" ");
}

function getProfileField(input) {
  const text = getFieldText(input);
  if (/organization|company|employer|公司|企业/i.test(text)) return null;
  if (/(?:姓名|名字)/.test(text)) return "fullName";

  for (const [field, pattern] of fieldPatterns) {
    if (pattern.test(text)) return field;
  }
  return null;
}

function setValue(input, value) {
  const prototype = input instanceof HTMLTextAreaElement
    ? HTMLTextAreaElement.prototype
    : HTMLInputElement.prototype;
  const setter = Object.getOwnPropertyDescriptor(prototype, "value")?.set;
  setter?.call(input, value);
  input.dispatchEvent(new Event("input", { bubbles: true }));
  input.dispatchEvent(new Event("change", { bubbles: true }));
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type !== "fill-profile") return;

  let filled = 0;
  const fields = document.querySelectorAll("input, textarea");
  for (const input of fields) {
    if (input.disabled || input.readOnly || input.value.trim()) continue;
    if (input instanceof HTMLInputElement
      && !["text", "email", "tel", "url", "search"].includes(input.type)) continue;

    const field = getProfileField(input);
    if (!field) continue;
    const value = message.profile[field]?.trim();
    if (!value) continue;

    setValue(input, value);
    filled += 1;
  }

  sendResponse({ filled });
});
