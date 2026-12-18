const STORAGE_KEY = "daily-blood-pressure-records";
const MEDICATION_OPTIONS = ["無", "已服藥", "未服藥"];
const form = document.querySelector("#record-form");
const recordList = document.querySelector("#record-list");
const recordCount = document.querySelector("#record-count");
const formMessage = document.querySelector("#form-message");
const measurementFields = ["systolic", "diastolic", "pulse"];

function isRecord(value) {
  return value !== null
    && typeof value === "object"
    && measurementFields.every((field) => typeof value[field] === "string" && /^[1-9]\d*$/.test(value[field]))
    && MEDICATION_OPTIONS.includes(value.medication)
    && typeof value.notes === "string"
    && typeof value.recordedAt === "string";
}

function loadRecords() {
  try {
    const savedRecords = localStorage.getItem(STORAGE_KEY);
    if (savedRecords === null) return [];

    const parsedRecords = JSON.parse(savedRecords);
    if (!Array.isArray(parsedRecords) || !parsedRecords.every(isRecord)) {
      throw new Error("紀錄資料格式不正確。");
    }

    return parsedRecords;
  } catch (error) {
    formMessage.textContent = `無法讀取已儲存的紀錄：${error.message}`;
    return [];
  }
}

let records = loadRecords();

function createTextElement(tagName, className, text) {
  const element = document.createElement(tagName);
  element.className = className;
  element.textContent = text;
  return element;
}

function renderRecords() {
  recordList.replaceChildren();
  recordCount.textContent = `${records.length} 筆紀錄`;

  if (records.length === 0) {
    recordList.append(createTextElement("p", "empty-state", "目前還沒有紀錄，儲存第一次測量結果吧。"));
    return;
  }

  records.forEach((record) => {
    const card = document.createElement("article");
    card.className = "record-card";

    const top = document.createElement("div");
    top.className = "record-top";
    top.append(
      createTextElement("p", "record-date", record.recordedAt),
      createTextElement("span", "medication-tag", record.medication)
    );

    const vitals = document.createElement("div");
    vitals.className = "record-vitals";
    const values = [
      ["收縮壓", record.systolic, "mmHg"],
      ["舒張壓", record.diastolic, "mmHg"],
      ["脈搏", record.pulse, "次／分"]
    ];

    values.forEach(([label, value, unit]) => {
      const vital = document.createElement("div");
      vital.className = "vital";
      vital.append(createTextElement("span", "vital-label", label));
      const valueElement = createTextElement("span", "vital-value", String(value));
      valueElement.append(createTextElement("small", "", unit));
      vital.append(valueElement);
      vitals.append(vital);
    });

    card.append(top, vitals);

    if (record.notes.trim()) {
      const meta = document.createElement("div");
      meta.className = "record-meta";
      meta.append(createTextElement("strong", "", "備註"));
      meta.append(createTextElement("span", "", record.notes));
      card.append(meta);
    }

    recordList.append(card);
  });
}

function showValidationError(message, field) {
  formMessage.textContent = message;
  field.setAttribute("aria-invalid", "true");
  field.focus();
}

form.addEventListener("input", (event) => {
  if (measurementFields.includes(event.target.name)) {
    event.target.removeAttribute("aria-invalid");
    formMessage.textContent = "";
  }
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  formMessage.textContent = "";

  const values = {};
  for (const fieldName of measurementFields) {
    const field = form.elements[fieldName];
    const rawValue = field.value.trim();
    if (!/^[1-9]\d*$/.test(rawValue)) {
      showValidationError("請輸入收縮壓、舒張壓與脈搏，且皆須為正整數。", field);
      return;
    }
    field.removeAttribute("aria-invalid");
    values[fieldName] = rawValue;
  }

  const record = {
    ...values,
    medication: form.elements.medication.value,
    notes: form.elements.notes.value.trim(),
    recordedAt: new Date().toLocaleString("zh-TW", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false
    })
  };
  const updatedRecords = [record, ...records];

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedRecords));
  } catch (error) {
    formMessage.textContent = `無法儲存紀錄：${error.message}`;
    return;
  }

  records = updatedRecords;
  renderRecords();
  form.reset();
  formMessage.textContent = "紀錄已儲存。";
});

renderRecords();
