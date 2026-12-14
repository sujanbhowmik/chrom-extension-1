function setNativeValue(el, value) {
  if (!el || value === undefined || value === null || value === "") return false;
  const proto = Object.getPrototypeOf(el);
  const descriptor = Object.getOwnPropertyDescriptor(proto, "value");
  if (descriptor && descriptor.set) {
    descriptor.set.call(el, value);
  } else {
    el.value = value;
  }
  el.dispatchEvent(new Event("input", { bubbles: true }));
  el.dispatchEvent(new Event("change", { bubbles: true }));
  return true;
}

function autofillFormFields(profile, options = {}) {
  if (!profile) return 0;

  if (options.blockPopups) {
    window.open = () => null;
    document.querySelectorAll(".modal-backdrop, .popup-overlay, [id*='popup']").forEach((el) => {
      if (el.style) el.style.display = "none";
    });
  }

  const rules = [
    { keys: ["passport", "ppt_no", "passport_no", "passportnumber", "travel_doc", "document_number"], val: profile.passportNo },
    { keys: ["given_name", "applicant_name", "full_name", "fullname", "first_name", "firstname", "name", "surname", "last_name"], val: profile.fullName },
    { keys: ["dob", "birth", "date_of_birth", "dateofbirth", "birthdate"], val: profile.dob },
    { keys: ["email", "mail", "e-mail"], val: profile.email },
    { keys: ["phone", "mobile", "contact", "tel", "telephone"], val: profile.phone },
    { keys: ["address", "present_address", "street", "city", "residence"], val: profile.address },
    { keys: ["hospital", "medical", "doctor", "hotel", "destination", "host"], val: profile.hospitalRef },
    { keys: ["application_id", "file_no", "bgd", "webfile", "reference", "arn"], val: profile.bgdId }
  ];

  let count = 0;
  const inputs = document.querySelectorAll("input:not([type='hidden']):not([type='file']):not([type='submit']):not([type='button']), textarea, select");

  inputs.forEach((input) => {
    const marker = `${input.name || ""} ${input.id || ""} ${input.placeholder || ""} ${input.getAttribute("aria-label") || ""}`.toLowerCase();
    for (const rule of rules) {
      if (!rule.val) continue;
      if (rule.keys.some((k) => marker.includes(k))) {
        if (setNativeValue(input, rule.val)) {
          input.style.outline = "2px solid #16a34a";
          count++;
        }
        break;
      }
    }
  });

  if (options.autoCaptcha) {
    const captchaInput = document.querySelector("input[name*='captcha' i], input[id*='captcha' i]");
    if (captchaInput) {
      captchaInput.focus();
      captchaInput.style.outline = "2px solid #2563eb";
    }
  }

  return count;
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg?.type === "RUN_AUTOFILL") {
    const filledCount = autofillFormFields(msg.profile, msg.options);
    sendResponse({ ok: true, filledCount, url: window.location.href });
  }
});
