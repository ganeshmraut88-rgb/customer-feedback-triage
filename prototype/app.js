const moduleDetails = {
  "google-sheets:filterRows": {
    name: "Google Sheets · Search Rows",
    detail: "Read synthetic review rows"
  },
  "http:MakeRequest": {
    name: "HTTP · Make a request",
    detail: "Simulate the Gemini classification step"
  },
  "json:ParseJSON": {
    name: "JSON · Parse JSON",
    detail: "Shape the illustrative result fields"
  },
  "google-sheets:updateRow": {
    name: "Google Sheets · Update a Row",
    detail: "Preview the output; no sheet is changed"
  }
};

const expectedModules = [
  "google-sheets:filterRows",
  "http:MakeRequest",
  "json:ParseJSON",
  "google-sheets:updateRow"
];

const assetRoot = window.location.pathname.includes("/prototype/") ? "../" : "./";
const elements = {
  runButton: document.querySelector("#run-once"),
  downloadButton: document.querySelector("#download-xlsx"),
  assetStatus: document.querySelector("#asset-status"),
  runStatus: document.querySelector("#run-status"),
  runStatusNote: document.querySelector("#run-status-note"),
  reviewCount: document.querySelector("#review-count"),
  stageList: document.querySelector("#workflow-stages"),
  progress: document.querySelector("#progress-bar"),
  liveMessage: document.querySelector("#live-message"),
  resultBody: document.querySelector("#results-body"),
  resultCount: document.querySelector("#result-count"),
  search: document.querySelector("#search-reviews"),
  sentimentFilter: document.querySelector("#sentiment-filter"),
  metricReviews: document.querySelector("#metric-reviews"),
  metricNegative: document.querySelector("#metric-negative"),
  metricRequests: document.querySelector("#metric-requests")
};

let demoAssets = null;
let results = [];
let isRunning = false;

async function fetchText(path) {
  const response = await fetch(path);
  if (!response.ok) {
    throw new Error(`Could not load ${path} (HTTP ${response.status}).`);
  }
  return response.text();
}

async function loadDemoAssets() {
  const [blueprintText, csvText] = await Promise.all([
    fetchText(`${assetRoot}make-workflow/Feedback%20Triage%20Agent.sanitized.blueprint.json`),
    fetchText(`${assetRoot}sample-data/sample-reviews.csv`)
  ]);
  const blueprint = JSON.parse(blueprintText.replace(/^\uFEFF/, ""));
  if (!Array.isArray(blueprint.flow)) {
    throw new Error("The sanitized blueprint does not contain a workflow flow.");
  }
  const modules = blueprint.flow.map((step) => step.module);
  if (modules.length !== expectedModules.length || modules.some((module, index) => module !== expectedModules[index])) {
    throw new Error("The blueprint module sequence differs from the demo sequence.");
  }

  const reviews = parseCsv(csvText);
  if (reviews.length !== 20 || reviews.some((review) => !review.review_id || !review.review_text)) {
    throw new Error("The demo expects 20 synthetic review rows with IDs and text.");
  }

  return { modules, reviews };
}

function parseCsv(input) {
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;

  for (let index = 0; index < input.length; index += 1) {
    const character = input[index];
    if (quoted) {
      if (character === '"' && input[index + 1] === '"') {
        field += '"';
        index += 1;
      } else if (character === '"') {
        quoted = false;
      } else {
        field += character;
      }
    } else if (character === '"' && field.length === 0) {
      quoted = true;
    } else if (character === ",") {
      row.push(field);
      field = "";
    } else if (character === "\n" || character === "\r") {
      if (character === "\r" && input[index + 1] === "\n") {
        index += 1;
      }
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += character;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  const headers = rows.shift();
  if (!headers || headers[0] !== "review_id" || headers[1] !== "review_text") {
    throw new Error("The sample CSV must have review_id and review_text columns.");
  }
  return rows
    .filter((values) => values.some((value) => value.length > 0))
    .map((values) => ({
      review_id: values[0] || "",
      review_text: values[1] || ""
    }));
}

function buildWorkflowStages(modules) {
  elements.stageList.replaceChildren();
  modules.forEach((module, index) => {
    const detail = moduleDetails[module];
    const item = document.createElement("li");
    item.className = "workflow-step";
    item.dataset.index = String(index);

    const icon = document.createElement("span");
    icon.className = "step-icon";
    icon.textContent = String(index + 1).padStart(2, "0");

    const copy = document.createElement("span");
    const name = document.createElement("span");
    name.className = "step-name";
    name.textContent = detail.name;
    const description = document.createElement("span");
    description.className = "step-detail";
    description.textContent = detail.detail;
    copy.append(name, description);

    const state = document.createElement("span");
    state.className = "step-state";
    state.textContent = "Waiting";
    item.append(icon, copy, state);
    elements.stageList.append(item);
  });
}

function setStageState(index, stateName, label) {
  const step = elements.stageList.querySelector(`[data-index="${index}"]`);
  step.classList.remove("is-running", "is-complete", "is-error");
  if (stateName) {
    step.classList.add(`is-${stateName}`);
  }
  step.querySelector(".step-state").textContent = label;
}

function classifyReview(review) {
  const text = review.review_text;
  const normalized = text.toLowerCase();
  const isFeatureRequest = /\b(could you|please (?:add|let|allow)|it would help|wish (?:there were|i could)|would help to|add a way to)\b/i.test(text);

  let theme = "Other";
  if (/\b(delivery|shipping|arriv(?:ed|al))\b/.test(normalized)) {
    theme = "Delivery";
  } else if (/\b(taste|flavou?r|packaging|package)\b/.test(normalized)) {
    theme = /\b(packaging|package)\b/.test(normalized) ? "Packaging" : "Taste";
  } else if (/\b(price|pricing|charged|charge|billing|bill)\b/.test(normalized)) {
    theme = "Pricing";
  } else if (/\b(support|service|agent)\b/.test(normalized)) {
    theme = "Customer Service";
  } else if (/\b(app|website|checkout|dashboard|search|sign in|password|notification|layout|settings|task list|setup|update)\b/.test(normalized)) {
    theme = "App/Website";
  }

  const negativeSignal = /\b(freez(?:e|es|ing)|cannot|can't|charged twice|distracting|unavailable|long time|stopped working|disappeared|confusing|harder)\b/.test(normalized);
  const positiveSignal = /\b(simple to use|saved me time|looks good|arrived as scheduled|helpful|fixed the issue|nice product|accurate and easy|like the idea|instructions are clear)\b/.test(normalized);
  const sentiment = negativeSignal ? "Negative" : positiveSignal ? "Positive" : "Neutral";
  const highImpact = /\b(charged twice|cannot complete|cannot sign|cannot get through|unavailable|disappeared)\b/.test(normalized);
  const severity = sentiment !== "Negative" ? "Low" : highImpact ? "High" : "Medium";
  const description = isFeatureRequest
    ? text.replace(/^(could you|please|it would help(?: if)?|i wish|wish)\s*/i, "").trim()
    : "";

  return {
    review_id: review.review_id,
    review_text: text,
    theme,
    sentiment,
    severity,
    feature_request: isFeatureRequest ? "Yes" : "No",
    processed: description || "—"
  };
}

function setRunStatus(status, note) {
  elements.runStatus.textContent = status;
  elements.runStatusNote.textContent = note;
}

function setProgress(percent) {
  elements.progress.style.width = `${percent}%`;
}

function wait(milliseconds) {
  return new Promise((resolve) => window.setTimeout(resolve, milliseconds));
}

async function runWorkflow() {
  if (isRunning || !demoAssets) {
    return;
  }

  isRunning = true;
  elements.runButton.disabled = true;
  elements.downloadButton.disabled = true;
  elements.search.disabled = true;
  elements.sentimentFilter.disabled = true;
  elements.runButton.querySelector("span:last-child").textContent = "Running demo…";
  elements.liveMessage.textContent = "Starting a local simulation of the Make.com module sequence.";
  elements.resultBody.replaceChildren();
  results = [];
  setRunStatus("Running", "Local simulation in progress");
  setProgress(0);

  try {
    for (let index = 0; index < demoAssets.modules.length; index += 1) {
      setStageState(index, "running", "Running");
      elements.liveMessage.textContent = `${index + 1} of ${demoAssets.modules.length} · ${moduleDetails[demoAssets.modules[index]].name}`;
      await wait(480);

      if (index === 1) {
        results = demoAssets.reviews.map(classifyReview);
      }

      setStageState(index, "complete", "Complete");
      setProgress(((index + 1) / demoAssets.modules.length) * 100);
    }

    renderResults();
    const negativeCount = results.filter((result) => result.sentiment === "Negative").length;
    const requestCount = results.filter((result) => result.feature_request === "Yes").length;
    elements.metricReviews.textContent = String(results.length);
    elements.metricNegative.textContent = String(negativeCount);
    elements.metricRequests.textContent = String(requestCount);
    elements.search.disabled = false;
    elements.sentimentFilter.disabled = false;
    elements.downloadButton.disabled = false;
    elements.liveMessage.textContent = `Demo complete · ${results.length} synthetic reviews processed locally. No external service was called.`;
    setRunStatus("Complete", "Preview is ready");
  } catch (error) {
    elements.liveMessage.textContent = `The demo could not finish: ${error.message}`;
    setRunStatus("Error", "See the message above");
    throw error;
  } finally {
    isRunning = false;
    elements.runButton.disabled = false;
    elements.runButton.querySelector("span:last-child").textContent = "Run once";
  }
}

function createTag(value, tone) {
  const tag = document.createElement("span");
  tag.className = `tag ${tone ? `tag-${tone}` : ""}`;
  tag.textContent = value;
  return tag;
}

function renderResults() {
  const searchTerm = elements.search.value.trim().toLowerCase();
  const sentiment = elements.sentimentFilter.value;
  const visibleResults = results.filter((result) => {
    const matchesText = !searchTerm || `${result.review_id} ${result.review_text} ${result.theme}`.toLowerCase().includes(searchTerm);
    const matchesSentiment = sentiment === "all" || result.sentiment === sentiment;
    return matchesText && matchesSentiment;
  });

  elements.resultBody.replaceChildren();
  if (visibleResults.length === 0) {
    const row = document.createElement("tr");
    row.className = "empty-row";
    const cell = document.createElement("td");
    cell.colSpan = 7;
    cell.textContent = "No reviews match these filters.";
    row.append(cell);
    elements.resultBody.append(row);
  } else {
    visibleResults.forEach((result) => {
      const row = document.createElement("tr");
      const idCell = document.createElement("td");
      idCell.className = "review-id";
      idCell.textContent = result.review_id;
      const reviewCell = document.createElement("td");
      reviewCell.className = "review-text";
      reviewCell.textContent = result.review_text;
      const themeCell = document.createElement("td");
      themeCell.textContent = result.theme;
      const sentimentCell = document.createElement("td");
      sentimentCell.append(createTag(result.sentiment, result.sentiment.toLowerCase()));
      const severityCell = document.createElement("td");
      severityCell.append(createTag(result.severity, result.severity.toLowerCase()));
      const requestCell = document.createElement("td");
      requestCell.append(createTag(result.feature_request, result.feature_request === "Yes" ? "positive" : ""));
      const processedCell = document.createElement("td");
      processedCell.className = "processed";
      processedCell.textContent = result.processed;
      row.append(idCell, reviewCell, themeCell, sentimentCell, severityCell, requestCell, processedCell);
      elements.resultBody.append(row);
    });
  }

  elements.resultCount.textContent = `${visibleResults.length} of ${results.length} reviews`;
}

function xmlEscape(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function columnName(number) {
  let name = "";
  while (number > 0) {
    const remainder = (number - 1) % 26;
    name = String.fromCharCode(65 + remainder) + name;
    number = Math.floor((number - 1) / 26);
  }
  return name;
}

function buildWorksheet(rows) {
  const allRows = [
    ["review_id", "review_text", "theme", "sentiment", "severity", "feature_request", "processed"],
    ...rows.map((result) => [
      result.review_id,
      result.review_text,
      result.theme,
      result.sentiment,
      result.severity,
      result.feature_request,
      result.processed
    ])
  ];
  const sheetRows = allRows.map((values, rowIndex) => {
    const cells = values.map((value, columnIndex) => {
      const reference = `${columnName(columnIndex + 1)}${rowIndex + 1}`;
      return `<c r="${reference}" t="inlineStr"><is><t xml:space="preserve">${xmlEscape(value)}</t></is></c>`;
    }).join("");
    return `<row r="${rowIndex + 1}">${cells}</row>`;
  }).join("");
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><dimension ref="A1:G${allRows.length}"/><sheetViews><sheetView workbookViewId="0"/></sheetViews><sheetFormatPr defaultRowHeight="15"/><sheetData>${sheetRows}</sheetData></worksheet>`;
}

const crcTable = (() => {
  const table = new Uint32Array(256);
  for (let index = 0; index < 256; index += 1) {
    let value = index;
    for (let bit = 0; bit < 8; bit += 1) {
      value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
    }
    table[index] = value >>> 0;
  }
  return table;
})();

function crc32(bytes) {
  let checksum = 0xffffffff;
  for (const byte of bytes) {
    checksum = crcTable[(checksum ^ byte) & 0xff] ^ (checksum >>> 8);
  }
  return (checksum ^ 0xffffffff) >>> 0;
}

function concatenateBytes(chunks) {
  const size = chunks.reduce((total, chunk) => total + chunk.length, 0);
  const output = new Uint8Array(size);
  let offset = 0;
  chunks.forEach((chunk) => {
    output.set(chunk, offset);
    offset += chunk.length;
  });
  return output;
}

function createStoredZip(files) {
  const encoder = new TextEncoder();
  const localChunks = [];
  const centralChunks = [];
  let localOffset = 0;

  files.forEach(({ name, content }) => {
    const fileName = encoder.encode(name);
    const fileData = encoder.encode(content);
    const checksum = crc32(fileData);
    const localHeader = new Uint8Array(30 + fileName.length);
    const localView = new DataView(localHeader.buffer);
    localView.setUint32(0, 0x04034b50, true);
    localView.setUint16(4, 20, true);
    localView.setUint16(6, 0x0800, true);
    localView.setUint16(8, 0, true);
    localView.setUint16(10, 0, true);
    localView.setUint16(12, 0, true);
    localView.setUint32(14, checksum, true);
    localView.setUint32(18, fileData.length, true);
    localView.setUint32(22, fileData.length, true);
    localView.setUint16(26, fileName.length, true);
    localView.setUint16(28, 0, true);
    localHeader.set(fileName, 30);
    localChunks.push(localHeader, fileData);

    const centralHeader = new Uint8Array(46 + fileName.length);
    const centralView = new DataView(centralHeader.buffer);
    centralView.setUint32(0, 0x02014b50, true);
    centralView.setUint16(4, 20, true);
    centralView.setUint16(6, 20, true);
    centralView.setUint16(8, 0x0800, true);
    centralView.setUint16(10, 0, true);
    centralView.setUint16(12, 0, true);
    centralView.setUint16(14, 0, true);
    centralView.setUint32(16, checksum, true);
    centralView.setUint32(20, fileData.length, true);
    centralView.setUint32(24, fileData.length, true);
    centralView.setUint16(28, fileName.length, true);
    centralView.setUint16(30, 0, true);
    centralView.setUint16(32, 0, true);
    centralView.setUint16(34, 0, true);
    centralView.setUint16(36, 0, true);
    centralView.setUint32(38, 0, true);
    centralView.setUint32(42, localOffset, true);
    centralHeader.set(fileName, 46);
    centralChunks.push(centralHeader);

    localOffset += localHeader.length + fileData.length;
  });

  const centralDirectory = concatenateBytes(centralChunks);
  const endRecord = new Uint8Array(22);
  const endView = new DataView(endRecord.buffer);
  endView.setUint32(0, 0x06054b50, true);
  endView.setUint16(4, 0, true);
  endView.setUint16(6, 0, true);
  endView.setUint16(8, files.length, true);
  endView.setUint16(10, files.length, true);
  endView.setUint32(12, centralDirectory.length, true);
  endView.setUint32(16, localOffset, true);
  endView.setUint16(20, 0, true);

  return concatenateBytes([...localChunks, centralDirectory, endRecord]);
}

function downloadWorkbook() {
  if (results.length === 0) {
    return;
  }
  const files = [
    {
      name: "[Content_Types].xml",
      content: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>'
    },
    {
      name: "_rels/.rels",
      content: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'
    },
    {
      name: "xl/workbook.xml",
      content: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Feedback Triage" sheetId="1" r:id="rId1"/></sheets></workbook>'
    },
    {
      name: "xl/_rels/workbook.xml.rels",
      content: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>'
    },
    {
      name: "xl/worksheets/sheet1.xml",
      content: buildWorksheet(results)
    }
  ];
  const workbook = createStoredZip(files);
  const blob = new Blob([workbook], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  const downloadUrl = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = downloadUrl;
  anchor.download = "customer-feedback-triage-demo.xlsx";
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(downloadUrl);
}

elements.runButton.addEventListener("click", () => {
  runWorkflow().catch((error) => {
    console.error("Local prototype run failed.", error);
  });
});
elements.downloadButton.addEventListener("click", downloadWorkbook);
elements.search.addEventListener("input", renderResults);
elements.sentimentFilter.addEventListener("change", renderResults);

loadDemoAssets()
  .then((assets) => {
    demoAssets = assets;
    buildWorkflowStages(assets.modules);
    elements.assetStatus.textContent = "Demo files ready";
    elements.reviewCount.textContent = String(assets.reviews.length);
    elements.runButton.disabled = false;
    elements.liveMessage.textContent = `${assets.reviews.length} synthetic reviews and the sanitized workflow blueprint are ready.`;
  })
  .catch((error) => {
    elements.assetStatus.textContent = "Demo files unavailable";
    elements.assetStatus.parentElement.classList.add("is-error");
    elements.liveMessage.textContent = `Could not load the demo assets: ${error.message} Open the hosted demo or serve this folder over HTTP.`;
    setRunStatus("Unavailable", "Demo assets could not be loaded");
    console.error("Local prototype setup failed.", error);
  });
