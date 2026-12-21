import { app } from "../../scripts/app.js";
import { api } from "../../scripts/api.js";

// =========================================================================
// Kotari File Manager — ComfyUI Sidebar Extension
// =========================================================================

const STYLE = `
.kotari-fm {
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  font-size: 13px;
  color: #ddd;
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
}

.kotari-fm * { box-sizing: border-box; }

/* Header / Quick Nav */
.kotari-header {
  padding: 10px;
  border-bottom: 1px solid #444;
  flex-shrink: 0;
}
.kotari-header h3 {
  margin: 0 0 8px 0;
  font-size: 14px;
  font-weight: 600;
  color: #fff;
}
.kotari-quick-nav {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin-bottom: 8px;
}
.kotari-quick-nav button {
  padding: 3px 8px;
  font-size: 11px;
  background: #383838;
  color: #ccc;
  border: 1px solid #555;
  border-radius: 4px;
  cursor: pointer;
  white-space: nowrap;
}
.kotari-quick-nav button:hover { background: #4a4a4a; color: #fff; }
.kotari-quick-nav button.add-nav {
  background: #2f3f5f;
  border-style: dashed;
  color: #9db4e8;
}

/* Path bar */
.kotari-path-bar {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-bottom: 6px;
}
.kotari-path-bar input {
  flex: 1;
  padding: 4px 6px;
  font-size: 12px;
  background: #2a2a2a;
  color: #ddd;
  border: 1px solid #555;
  border-radius: 4px;
  outline: none;
}
.kotari-path-bar input:focus { border-color: #7b8cde; }

/* Toolbar */
.kotari-toolbar {
  display: flex;
  gap: 4px;
  margin-bottom: 6px;
  flex-wrap: wrap;
}
.kotari-btn {
  padding: 4px 10px;
  font-size: 12px;
  background: #383838;
  color: #ccc;
  border: 1px solid #555;
  border-radius: 4px;
  cursor: pointer;
  white-space: nowrap;
}
.kotari-btn:hover { background: #4a4a4a; color: #fff; }
.kotari-btn:disabled { opacity: 0.5; cursor: default; }
.kotari-btn-primary {
  background: #4a6fa5;
  border-color: #5a80b6;
  color: #fff;
}
.kotari-btn-primary:hover { background: #5a80b6; }
.kotari-btn-danger {
  background: #8b3a3a;
  border-color: #a04a4a;
  color: #fff;
}
.kotari-btn-danger:hover { background: #a04a4a; }

/* Disk usage */
.kotari-disk {
  font-size: 11px;
  color: #999;
  margin-bottom: 4px;
}
.kotari-disk-bar {
  height: 4px;
  background: #333;
  border-radius: 2px;
  overflow: hidden;
  margin-top: 2px;
}
.kotari-disk-bar-fill {
  height: 100%;
  background: #5b8cde;
  transition: width 0.3s;
}

/* File list */
.kotari-file-list {
  flex: 1;
  overflow-y: auto;
  border-top: 1px solid #444;
}
.kotari-fm.kotari-drag-over {
  outline: 2px dashed #5b8cde;
  outline-offset: -4px;
  background: #1c2534;
}
.kotari-drop-hint {
  font-size: 11px;
  color: #777;
  margin-top: 6px;
}
.kotari-file-item {
  display: flex;
  align-items: center;
  padding: 6px 10px;
  cursor: pointer;
  border-bottom: 1px solid #333;
  gap: 8px;
}
.kotari-file-item:hover { background: #353535; }
.kotari-file-item.selected { background: #3a4a6a; }
.kotari-check {
  width: 14px;
  height: 14px;
  flex-shrink: 0;
  cursor: pointer;
  accent-color: #5b8cde;
}
.kotari-file-icon { font-size: 16px; flex-shrink: 0; width: 20px; text-align: center; }
.kotari-file-name {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 12px;
}
.kotari-file-size {
  font-size: 11px;
  color: #888;
  flex-shrink: 0;
}
.kotari-file-actions {
  display: flex;
  gap: 2px;
  flex-shrink: 0;
  opacity: 0;
  transition: opacity 0.15s;
}
.kotari-file-item:hover .kotari-file-actions { opacity: 1; }
.kotari-file-actions button {
  padding: 2px 5px;
  font-size: 11px;
  background: #444;
  color: #ccc;
  border: 1px solid #555;
  border-radius: 3px;
  cursor: pointer;
}
.kotari-file-actions button:hover { background: #666; color: #fff; }
.kotari-file-actions button.danger:hover { background: #a04a4a; }

/* Actions panel */
.kotari-actions-panel {
  border-top: 1px solid #444;
  padding: 10px;
  flex-shrink: 0;
}
.kotari-actions-panel h4 {
  margin: 0 0 8px 0;
  font-size: 12px;
  color: #999;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}
.kotari-action-btns {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.kotari-action-btns button {
  width: 100%;
  text-align: left;
}

/* Settings bar (bottom) */
.kotari-settings-bar {
  display: flex;
  gap: 4px;
  padding: 8px 10px;
  border-top: 1px solid #444;
  flex-shrink: 0;
}

/* Settings modal */
.kotari-settings-list {
  max-height: 320px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.kotari-settings-row {
  display: flex;
  gap: 4px;
  align-items: center;
}
.kotari-settings-row input {
  flex: 1;
  min-width: 0;
  padding: 5px 6px;
  font-size: 12px;
  background: #1e1e1e;
  color: #ddd;
  border: 1px solid #555;
  border-radius: 4px;
  outline: none;
}
.kotari-settings-row input:focus { border-color: #7b8cde; }
.kotari-settings-row input.label-input { flex: 0 0 38%; }
.kotari-settings-btns {
  display: flex;
  gap: 8px;
  margin-top: 12px;
  justify-content: flex-end;
}

/* Modal overlay */
.kotari-modal-overlay {
  position: fixed;
  top: 0; left: 0; right: 0; bottom: 0;
  background: rgba(0,0,0,0.6);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 10000;
}
.kotari-modal {
  background: #2a2a2a;
  border: 1px solid #555;
  border-radius: 8px;
  padding: 20px;
  min-width: 360px;
  max-width: 500px;
  width: 90%;
}
.kotari-modal h3 {
  margin: 0 0 12px 0;
  font-size: 15px;
  color: #fff;
}
.kotari-modal label {
  display: block;
  font-size: 12px;
  color: #aaa;
  margin-bottom: 4px;
  margin-top: 8px;
}
.kotari-modal input, .kotari-modal select, .kotari-modal textarea {
  width: 100%;
  padding: 6px 8px;
  font-size: 13px;
  background: #1e1e1e;
  color: #ddd;
  border: 1px solid #555;
  border-radius: 4px;
  outline: none;
  font-family: inherit;
}
.kotari-modal textarea {
  resize: vertical;
  min-height: 70px;
}
.kotari-modal input:focus, .kotari-modal textarea:focus { border-color: #7b8cde; }
.kotari-modal-btns {
  display: flex;
  gap: 8px;
  justify-content: flex-end;
  margin-top: 16px;
}

/* Progress */
.kotari-progress {
  margin-top: 10px;
}
.kotari-progress-bar {
  height: 6px;
  background: #333;
  border-radius: 3px;
  overflow: hidden;
}
.kotari-progress-bar-fill {
  height: 100%;
  background: #5b8cde;
  transition: width 0.2s;
  width: 0%;
}
.kotari-progress-text {
  font-size: 11px;
  color: #aaa;
  margin-top: 4px;
}

/* Preview panel */
.kotari-preview {
  flex: 1;
  overflow: auto;
  padding: 10px;
  background: #1e1e1e;
  border-top: 1px solid #444;
}
.kotari-preview pre {
  margin: 0;
  font-size: 12px;
  font-family: "SF Mono", "Fira Code", monospace;
  white-space: pre-wrap;
  word-break: break-all;
  color: #ccc;
}
.kotari-preview-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 6px 10px;
  background: #2a2a2a;
  border-top: 1px solid #444;
  flex-shrink: 0;
}

/* Status bar */
.kotari-status {
  padding: 4px 10px;
  font-size: 11px;
  color: #888;
  border-top: 1px solid #444;
  flex-shrink: 0;
  min-height: 22px;
}
.kotari-status.error { color: #e88; }
.kotari-status.success { color: #8e8; }

/* Loading */
.kotari-loading {
  text-align: center;
  padding: 20px;
  color: #888;
}

/* Empty state */
.kotari-empty {
  text-align: center;
  padding: 20px;
  color: #666;
  font-size: 12px;
}
`;

// =========================================================================
// State
// =========================================================================

let state = {
  currentPath: "/",
  items: [],
  shortcuts: [],
  selectedItems: new Set(),
  clipboard: null,          // { mode: "cut"|"copy", paths: [...] }
  previewMode: false,
  previewContent: null,
  diskUsage: null,
  downloading: false,
  downloadProgress: null,
  cloning: false,
  settingsPath: "",
  statusMsg: "",
  statusType: "",
};

let rootEl = null;
let dragDepth = 0;

// =========================================================================
// API helpers
// =========================================================================

async function apiFetch(path, options = {}) {
  const resp = await api.fetchApi(path, options);
  return await resp.json();
}

async function browse(dirPath) {
  state.selectedItems = new Set();
  state.previewMode = false;
  state.previewContent = null;
  const data = await apiFetch(`/kotari/browse?path=${encodeURIComponent(dirPath)}`);
  if (data.error) {
    setStatus(data.error, "error");
    return;
  }
  state.currentPath = data.path;
  state.items = data.items;
  setStatus(`${data.items.length} items`);
  render();
}

async function fetchSystemInfo() {
  const data = await apiFetch("/kotari/system_info");
  if (!data.error) {
    state.shortcuts = data.shortcuts || [];
    state.currentPath = data.comfyui_base || "/";
  }
}

async function fetchSettings() {
  const data = await apiFetch("/kotari/settings");
  if (!data.error) {
    state.settingsPath = data.config_path || "";
    if (data.shortcuts && data.shortcuts.length >= 0) {
      state.shortcuts = data.shortcuts;
    }
  }
  return data;
}

async function saveSettings(shortcuts) {
  const data = await apiFetch("/kotari/settings", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ shortcuts }),
  });
  return data;
}

async function fetchDiskUsage() {
  const data = await apiFetch(`/kotari/disk_usage?path=${encodeURIComponent(state.currentPath)}`);
  if (!data.error) {
    state.diskUsage = data;
  }
}

async function readFile(filePath) {
  const data = await apiFetch(`/kotari/read_file?path=${encodeURIComponent(filePath)}`);
  return data;
}

async function doDelete(itemPath) {
  const data = await apiFetch("/kotari/delete", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ path: itemPath, confirm: true }),
  });
  return data;
}

async function doMove(source, destination) {
  const data = await apiFetch("/kotari/move", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ source, destination }),
  });
  return data;
}

async function doCopy(sources, destination, mode = "copy") {
  const data = await apiFetch("/kotari/copy", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ sources, destination, mode }),
  });
  return data;
}

async function doMkdir(dirPath) {
  const data = await apiFetch("/kotari/mkdir", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ path: dirPath }),
  });
  return data;
}

async function doDownload(urls, destination) {
  const data = await apiFetch("/kotari/download", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ urls, destination }),
  });
  return data;
}

async function doGitClone(repoUrl, destination, branch) {
  const data = await apiFetch("/kotari/git_clone", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ repo_url: repoUrl, destination, branch }),
  });
  return data;
}

// entries: [{ file: File, relPath: "folder/sub/name.ext" }, ...]
async function doUpload(entries, destination) {
  const formData = new FormData();
  formData.append("destination", destination);
  for (const entry of entries) {
    formData.append("rel", entry.relPath || entry.file.name);
    formData.append("file", entry.file, entry.file.name);
  }
  const resp = await api.fetchApi("/kotari/upload", {
    method: "POST",
    body: formData,
  });
  return await resp.json();
}

// =========================================================================
// Status
// =========================================================================

function setStatus(msg, type = "") {
  state.statusMsg = msg;
  state.statusType = type;
  const el = rootEl?.querySelector(".kotari-status");
  if (el) {
    el.textContent = msg;
    el.className = "kotari-status" + (type ? " " + type : "");
  }
}

// =========================================================================
// Modal helpers
// =========================================================================

function showModal(title, fields, onSubmit) {
  const overlay = document.createElement("div");
  overlay.className = "kotari-modal-overlay";

  const modal = document.createElement("div");
  modal.className = "kotari-modal";

  let html = `<h3>${title}</h3>`;
  for (const f of fields) {
    html += `<label>${f.label}</label>`;
    if (f.type === "textarea") {
      html += `<textarea id="kotari-field-${f.id}" placeholder="${f.placeholder || ""}">${f.value || ""}</textarea>`;
    } else {
      html += `<input type="${f.type || "text"}" id="kotari-field-${f.id}" value="${f.value || ""}" placeholder="${f.placeholder || ""}" />`;
    }
  }
  html += `<div class="kotari-progress" id="kotari-modal-progress" style="display:none">
    <div class="kotari-progress-bar"><div class="kotari-progress-bar-fill" id="kotari-modal-progress-fill"></div></div>
    <div class="kotari-progress-text" id="kotari-modal-progress-text"></div>
  </div>`;
  html += `<div class="kotari-modal-btns">
    <button class="kotari-btn" id="kotari-modal-cancel">Cancel</button>
    <button class="kotari-btn kotari-btn-primary" id="kotari-modal-ok">OK</button>
  </div>`;

  modal.innerHTML = html;
  overlay.appendChild(modal);
  document.body.appendChild(overlay);

  overlay.querySelector("#kotari-modal-cancel").onclick = () => overlay.remove();
  overlay.addEventListener("click", (e) => { if (e.target === overlay) overlay.remove(); });

  overlay.querySelector("#kotari-modal-ok").onclick = async () => {
    const values = {};
    for (const f of fields) {
      const el = overlay.querySelector(`#kotari-field-${f.id}`);
      values[f.id] = f.type === "textarea" ? el.value : el.value;
    }
    await onSubmit(values, overlay);
  };

  // Focus first input
  setTimeout(() => {
    const first = overlay.querySelector("input, textarea");
    if (first) first.focus();
  }, 50);

  // Enter key submits (skip for textarea)
  modal.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && e.target.tagName !== "TEXTAREA") {
      overlay.querySelector("#kotari-modal-ok").click();
    }
  });

  return overlay;
}

function showConfirm(message, onConfirm) {
  const overlay = document.createElement("div");
  overlay.className = "kotari-modal-overlay";
  const modal = document.createElement("div");
  modal.className = "kotari-modal";
  modal.innerHTML = `
    <h3>Confirm</h3>
    <p style="color:#ccc;font-size:13px;margin:8px 0">${message}</p>
    <div class="kotari-modal-btns">
      <button class="kotari-btn" id="kotari-confirm-no">Cancel</button>
      <button class="kotari-btn kotari-btn-danger" id="kotari-confirm-yes">Delete</button>
    </div>
  `;
  overlay.appendChild(modal);
  document.body.appendChild(overlay);
  overlay.querySelector("#kotari-confirm-no").onclick = () => overlay.remove();
  overlay.addEventListener("click", (e) => { if (e.target === overlay) overlay.remove(); });
  overlay.querySelector("#kotari-confirm-yes").onclick = async () => {
    overlay.remove();
    await onConfirm();
  };
}

// =========================================================================
// Settings modal (customizable quick-nav directories)
// =========================================================================

function showSettingsModal(addNew = false) {
  const overlay = document.createElement("div");
  overlay.className = "kotari-modal-overlay";
  const modal = document.createElement("div");
  modal.className = "kotari-modal";
  modal.style.maxWidth = "560px";

  modal.innerHTML = `
    <h3>⚙ Quick-Nav Settings</h3>
    <p style="color:#aaa;font-size:12px;margin:0 0 10px">Buttons shown in the top navigation row. Add, edit or remove directories, then save.</p>
    <div class="kotari-settings-list" id="kotari-settings-list"></div>
    <div class="kotari-settings-btns">
      <button class="kotari-btn" id="kotari-settings-add">+ Add Folder</button>
      <button class="kotari-btn" id="kotari-settings-cancel">Cancel</button>
      <button class="kotari-btn kotari-btn-primary" id="kotari-settings-save">Save</button>
    </div>
    <p style="color:#666;font-size:11px;margin:10px 0 0">Saved to: <code id="kotari-settings-path">—</code></p>
  `;
  overlay.appendChild(modal);
  document.body.appendChild(overlay);

  const listEl = modal.querySelector("#kotari-settings-list");
  const rows = state.shortcuts.map((s) => ({ label: s.label, path: s.path }));
  if (addNew) rows.push({ label: "", path: "" });

  function renderRows() {
    listEl.innerHTML = "";
    rows.forEach((row, idx) => {
      const rowEl = document.createElement("div");
      rowEl.className = "kotari-settings-row";
      rowEl.innerHTML = `
        <input class="label-input" type="text" placeholder="Name" value="${escapeAttr(row.label)}" />
        <input type="text" placeholder="/path/to/folder" value="${escapeAttr(row.path)}" />
        <button class="kotari-btn kotari-btn-danger" title="Remove">✕</button>
      `;
      rowEl.querySelector(".label-input").oninput = (e) => { row.label = e.target.value; };
      rowEl.querySelectorAll("input")[1].oninput = (e) => { row.path = e.target.value; };
      rowEl.querySelector("button").onclick = () => {
        rows.splice(idx, 1);
        renderRows();
      };
      listEl.appendChild(rowEl);
    });
    if (rows.length === 0) {
      listEl.innerHTML = `<div style="color:#666;font-size:12px;text-align:center;padding:10px">No directories yet — click “+ Add Folder”.</div>`;
    }
  }

  renderRows();

  modal.querySelector("#kotari-settings-add").onclick = () => {
    rows.push({ label: "", path: "" });
    renderRows();
    const inputs = listEl.querySelectorAll("input");
    if (inputs.length) inputs[inputs.length - 2]?.focus();
  };
  modal.querySelector("#kotari-settings-cancel").onclick = () => overlay.remove();
  overlay.addEventListener("click", (e) => { if (e.target === overlay) overlay.remove(); });

  modal.querySelector("#kotari-settings-save").onclick = async () => {
    const saved = await saveSettings(rows);
    if (saved.error) {
      setStatus(saved.error, "error");
      return;
    }
    state.shortcuts = saved.shortcuts || [];
    overlay.remove();
    render();
    setStatus(`Saved ${state.shortcuts.length} nav buttons`, "success");
  };

  // Load settings metadata (config path) in the background
  fetchSettings().then((data) => {
    if (!data.error && data.config_path) {
      modal.querySelector("#kotari-settings-path").textContent = data.config_path;
    }
  });
}

// =========================================================================
// File type helpers
// =========================================================================

function getFileIcon(item) {
  if (item.is_dir) return "\uD83D\uDCC1"; // folder
  const ext = item.name.split(".").pop().toLowerCase();
  const images = ["png", "jpg", "jpeg", "gif", "webp", "bmp", "svg"];
  const code = ["py", "js", "json", "yaml", "yml", "toml", "cfg", "ini", "sh", "bat"];
  const models = ["safetensors", "ckpt", "pt", "pth", "bin", "onnx", "gguf"];
  if (images.includes(ext)) return "\uD83D\uDDBC\uFE0F"; // image
  if (code.includes(ext)) return "\uD83D\uDCDD"; // code
  if (models.includes(ext)) return "\uD83E\uDDE0"; // model
  if (ext === "md" || ext === "txt" || ext === "log") return "\uD83D\uDCC4"; // doc
  return "\uD83D\uDCC4"; // generic file
}

function isPreviewable(name) {
  const ext = name.split(".").pop().toLowerCase();
  const textExts = ["py", "js", "json", "yaml", "yml", "toml", "cfg", "ini", "sh", "bat",
                     "md", "txt", "log", "csv", "xml", "html", "css", "conf", "env",
                     "gitignore", "dockerfile"];
  return textExts.includes(ext) || name.startsWith(".");
}

function escapeAttr(s) {
  return String(s || "").replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
}

// Submit a hidden form so the browser downloads natively (streams to disk).
function triggerZipDownload(paths) {
  let frame = document.getElementById("kotari-dl-frame");
  if (!frame) {
    frame = document.createElement("iframe");
    frame.id = "kotari-dl-frame";
    frame.name = "kotari-dl-frame";
    frame.style.display = "none";
    document.body.appendChild(frame);
  }
  const form = document.createElement("form");
  form.method = "POST";
  form.action = api.apiURL("/kotari/download_selected");
  form.target = "kotari-dl-frame";
  form.style.display = "none";
  for (const p of paths) {
    const input = document.createElement("input");
    input.type = "hidden";
    input.name = "paths";
    input.value = p;
    form.appendChild(input);
  }
  document.body.appendChild(form);
  form.submit();
  setTimeout(() => form.remove(), 0);
}

// =========================================================================
// Render
// =========================================================================

function render() {
  if (!rootEl) return;

  // Quick nav buttons
  const shortcutBtns = state.shortcuts
    .map((s) => `<button data-nav="${escapeAttr(s.path)}">${escapeAttr(s.label)}</button>`)
    .join("");

  // Disk usage
  let diskHtml = "";
  if (state.diskUsage) {
    const d = state.diskUsage;
    diskHtml = `
      <div class="kotari-disk">
        ${d.free_h} free / ${d.total_h} total (${d.percent_used}% used)
        <div class="kotari-disk-bar"><div class="kotari-disk-bar-fill" style="width:${d.percent_used}%"></div></div>
      </div>
    `;
  }

  // File list
  const selCount = state.selectedItems.size;
  let fileListHtml = "";
  if (state.items.length === 0) {
    fileListHtml = `<div class="kotari-empty">Empty directory</div>`;
  } else {
    for (const item of state.items) {
      const icon = getFileIcon(item);
      const sizeStr = item.size_h || "";
      const selected = state.selectedItems.has(item.name) ? " selected" : "";
      const check = `<input type="checkbox" class="kotari-check" data-check="${escapeAttr(item.name)}" ${state.selectedItems.has(item.name) ? "checked" : ""} />`;
      const previewBtn = !item.is_dir && isPreviewable(item.name)
        ? `<button data-preview="${escapeAttr(item.name)}" title="Preview">👁</button>`
        : "";
      const exportBtn = !item.is_dir
        ? `<button data-export="${escapeAttr(item.name)}" title="Download to local">⬇</button>`
        : "";
      fileListHtml += `
        <div class="kotari-file-item${selected}" data-name="${escapeAttr(item.name)}" data-isdir="${item.is_dir}">
          ${check}
          <span class="kotari-file-icon">${icon}</span>
          <span class="kotari-file-name" title="${escapeAttr(item.name)}">${escapeAttr(item.name)}</span>
          <span class="kotari-file-size">${sizeStr}</span>
          <span class="kotari-file-actions">
            ${previewBtn}
            ${exportBtn}
            <button data-rename="${escapeAttr(item.name)}" title="Rename">✏️</button>
            <button class="danger" data-delete="${escapeAttr(item.name)}" title="Delete">🗑</button>
          </span>
        </div>
      `;
    }
  }

  // Preview panel
  let previewHtml = "";
  if (state.previewMode && state.previewContent) {
    const escaped = state.previewContent.content
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
    previewHtml = `
      <div class="kotari-preview-header">
        <span style="font-size:12px;color:#aaa">${state.previewContent.path?.split("/").pop() || "Preview"} (${state.previewContent.size_h || ""})</span>
        <button class="kotari-btn" id="kotari-close-preview">Close</button>
      </div>
      <div class="kotari-preview"><pre>${escaped}</pre></div>
    `;
  }

  const downloadSelBtn = selCount > 0
    ? `<button class="kotari-btn kotari-btn-primary" id="kotari-download-sel">⬇ Download Selected (${selCount})</button>`
    : "";

  // Clipboard toolbar: cut / copy / paste
  const hasSelection = selCount > 0;
  const hasClipboard = !!(state.clipboard && state.clipboard.paths && state.clipboard.paths.length);
  const clipBadge = hasClipboard ? ` (${state.clipboard.paths.length})` : "";

  rootEl.innerHTML = `
    <div class="kotari-header">
      <h3>\uD83D\uDCC2 Kotari File Manager</h3>
      <div class="kotari-quick-nav">
        <button data-nav="/">Root</button>
        ${shortcutBtns}
        <button class="add-nav" id="kotari-add-folder" title="Add a folder shortcut">+ Folder</button>
      </div>
      <div class="kotari-path-bar">
        <button class="kotari-btn" id="kotari-up" title="Go up">\u2191</button>
        <input type="text" id="kotari-path-input" value="${escapeAttr(state.currentPath)}" />
        <button class="kotari-btn" id="kotari-go" title="Navigate">Go</button>
      </div>
      <div class="kotari-toolbar">
        <button class="kotari-btn" id="kotari-refresh" title="Refresh">\u21BB</button>
        <button class="kotari-btn" id="kotari-new-folder" title="New folder">+ Folder</button>
        <button class="kotari-btn" id="kotari-cut" title="Cut selected" ${hasSelection ? "" : "disabled"}>\u2702 Cut</button>
        <button class="kotari-btn" id="kotari-copy" title="Copy selected" ${hasSelection ? "" : "disabled"}>\uD83D\uDCCB Copy</button>
        <button class="kotari-btn kotari-btn-primary" id="kotari-paste" title="Paste into this folder" ${hasClipboard ? "" : "disabled"}>\uD83D\uDCCC Paste${clipBadge}</button>
        ${downloadSelBtn}
      </div>
      ${diskHtml}
    </div>
    <div class="kotari-file-list" id="kotari-file-list">
      ${fileListHtml}
    </div>
    ${previewHtml}
    <div class="kotari-actions-panel">
      <h4>Actions</h4>
      <div class="kotari-action-btns">
        <button class="kotari-btn" id="kotari-upload-btn">\u2B06 Upload Files</button>
      </div>
      <div class="kotari-drop-hint">Tip: drag files or whole folders into this panel to upload.</div>
    </div>
    <div class="kotari-settings-bar">
      <button class="kotari-btn" id="kotari-settings-btn">\u2699 Settings</button>
    </div>
    <div class="kotari-status ${state.statusType}">${state.statusMsg}</div>
  `;

  bindEvents();
}

// =========================================================================
// Event Binding
// =========================================================================

function bindEvents() {
  if (!rootEl) return;

  // Quick nav
  rootEl.querySelectorAll("[data-nav]").forEach((btn) => {
    btn.onclick = () => {
      browse(btn.dataset.nav);
      fetchDiskUsage().then(render);
    };
  });

  // Add folder shortcut (top nav row)
  const addFolderNavBtn = rootEl.querySelector("#kotari-add-folder");
  if (addFolderNavBtn) addFolderNavBtn.onclick = () => showSettingsModal(true);

  // Settings button (bottom bar)
  const settingsBtn = rootEl.querySelector("#kotari-settings-btn");
  if (settingsBtn) settingsBtn.onclick = () => showSettingsModal(false);

  // Path input
  const pathInput = rootEl.querySelector("#kotari-path-input");
  const goBtn = rootEl.querySelector("#kotari-go");
  if (goBtn) goBtn.onclick = () => browse(pathInput.value);
  if (pathInput) pathInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") browse(pathInput.value);
  });

  // Up
  const upBtn = rootEl.querySelector("#kotari-up");
  if (upBtn) upBtn.onclick = () => {
    const parent = state.currentPath.replace(/\/[^/]+\/?$/, "") || "/";
    browse(parent);
  };

  // Refresh
  const refreshBtn = rootEl.querySelector("#kotari-refresh");
  if (refreshBtn) refreshBtn.onclick = () => {
    browse(state.currentPath);
    fetchDiskUsage().then(render);
  };

  // New folder
  const newFolderBtn = rootEl.querySelector("#kotari-new-folder");
  if (newFolderBtn) newFolderBtn.onclick = () => {
    showModal("New Folder", [
      { id: "name", label: "Folder name", placeholder: "new_folder" },
    ], async (values, overlay) => {
      if (!values.name) return;
      const result = await doMkdir(state.currentPath + "/" + values.name);
      overlay.remove();
      if (result.ok) {
        setStatus(`Created: ${values.name}`, "success");
        browse(state.currentPath);
      } else {
        setStatus(result.error, "error");
      }
    });
  };

  // ---- Clipboard: cut / copy / paste ----
  const cutBtn = rootEl.querySelector("#kotari-cut");
  if (cutBtn) cutBtn.onclick = () => {
    if (state.selectedItems.size === 0) return;
    state.clipboard = {
      mode: "cut",
      paths: [...state.selectedItems].map((n) => state.currentPath + "/" + n),
    };
    setStatus(`Cut ${state.clipboard.paths.length} item(s) — navigate to target folder and Paste`, "success");
    render();
  };

  const copyBtn = rootEl.querySelector("#kotari-copy");
  if (copyBtn) copyBtn.onclick = () => {
    if (state.selectedItems.size === 0) return;
    state.clipboard = {
      mode: "copy",
      paths: [...state.selectedItems].map((n) => state.currentPath + "/" + n),
    };
    setStatus(`Copied ${state.clipboard.paths.length} item(s) — navigate to target folder and Paste`, "success");
    render();
  };

  const pasteBtn = rootEl.querySelector("#kotari-paste");
  if (pasteBtn) pasteBtn.onclick = async () => {
    const cb = state.clipboard;
    if (!cb || !cb.paths || cb.paths.length === 0) return;
    const mode = cb.mode;
    setStatus(`Pasting ${cb.paths.length} item(s)...`);
    const result = await doCopy(cb.paths, state.currentPath, mode);
    if (result.error) {
      setStatus(result.error, "error");
      return;
    }
    const ok = result.succeeded?.length || 0;
    const skip = result.skipped?.length || 0;
    const err = result.errors?.length || 0;
    // Cut clears the clipboard after a successful paste; copy keeps it.
    if (mode === "cut" && ok > 0) state.clipboard = null;
    let msg = `${mode === "cut" ? "Moved" : "Copied"} ${ok} item(s)`;
    if (skip) msg += `, skipped ${skip} (name already exists)`;
    if (err) msg += `, ${err} failed`;
    await browse(state.currentPath);
    setStatus(msg, skip || err ? "error" : "success");
    fetchDiskUsage().then(render);
  };

  // Download selected (files and/or whole folders) as one zip
  const downloadSelBtn = rootEl.querySelector("#kotari-download-sel");
  if (downloadSelBtn) downloadSelBtn.onclick = async () => {
    const names = [...state.selectedItems];
    if (names.length === 0) return;
    const paths = names.map((n) => state.currentPath + "/" + n);
    setStatus(`Checking ${names.length} item(s)...`);

    const check = await apiFetch("/kotari/download_check", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ paths }),
    });
    if (check.error) {
      setStatus(check.error, "error");
      return;
    }

    // Native browser download: a multi-GB zip streams to disk instead of
    // being buffered in page memory (which is what blob() would do).
    triggerZipDownload(paths);
    setStatus(`Download started — ${names.length} item(s) zipping`, "success");
  };

  // File items — click to navigate / select
  rootEl.querySelectorAll(".kotari-file-item").forEach((el) => {
    el.onclick = (e) => {
      // Don't handle clicks on action buttons
      if (e.target.closest(".kotari-file-actions")) return;
      // Don't treat checkbox clicks as row clicks
      if (e.target.classList.contains("kotari-check")) return;

      const name = el.dataset.name;
      const isDir = el.dataset.isdir === "true";
      if (isDir) {
        browse(state.currentPath + "/" + name);
      } else {
        if (state.selectedItems.has(name)) state.selectedItems.delete(name);
        else state.selectedItems.add(name);
        render();
      }
    };
  });

  // Checkbox toggle
  rootEl.querySelectorAll("[data-check]").forEach((cb) => {
    cb.onchange = () => {
      const name = cb.dataset.check;
      if (cb.checked) state.selectedItems.add(name);
      else state.selectedItems.delete(name);
      cb.closest(".kotari-file-item").classList.toggle("selected", cb.checked);
      // Refresh selection-dependent controls without a full re-render
      const btn = rootEl.querySelector("#kotari-download-sel");
      const cutB = rootEl.querySelector("#kotari-cut");
      const copyB = rootEl.querySelector("#kotari-copy");
      const n = state.selectedItems.size;
      if (cutB) cutB.disabled = n === 0;
      if (copyB) copyB.disabled = n === 0;
      if (n > 0) {
        if (!btn) {
          render();
        } else {
          btn.textContent = `⬇ Download Selected (${n})`;
        }
      } else if (btn) {
        btn.remove();
      }
    };
  });

  // Preview buttons
  rootEl.querySelectorAll("[data-preview]").forEach((btn) => {
    btn.onclick = async (e) => {
      e.stopPropagation();
      const name = btn.dataset.preview;
      const filePath = state.currentPath + "/" + name;
      setStatus("Loading preview...");
      const data = await readFile(filePath);
      if (data.error) {
        setStatus(data.error, "error");
      } else {
        state.previewMode = true;
        state.previewContent = data;
        setStatus("");
        render();
      }
    };
  });

  // Close preview
  const closePreviewBtn = rootEl.querySelector("#kotari-close-preview");
  if (closePreviewBtn) closePreviewBtn.onclick = () => {
    state.previewMode = false;
    state.previewContent = null;
    render();
  };

  // Export (download to local) buttons
  rootEl.querySelectorAll("[data-export]").forEach((btn) => {
    btn.onclick = (e) => {
      e.stopPropagation();
      const name = btn.dataset.export;
      const filePath = state.currentPath + "/" + name;
      const url = api.apiURL("/kotari/export_file?path=" + encodeURIComponent(filePath));
      const a = document.createElement("a");
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
    };
  });

  // Rename buttons
  rootEl.querySelectorAll("[data-rename]").forEach((btn) => {
    btn.onclick = (e) => {
      e.stopPropagation();
      const oldName = btn.dataset.rename;
      showModal("Rename / Move", [
        { id: "newpath", label: "New name or full path", value: state.currentPath + "/" + oldName },
      ], async (values, overlay) => {
        const src = state.currentPath + "/" + oldName;
        const dst = values.newpath;
        if (!dst || src === dst) { overlay.remove(); return; }
        const result = await doMove(src, dst);
        overlay.remove();
        if (result.ok) {
          setStatus(`Moved: ${oldName}`, "success");
          browse(state.currentPath);
        } else {
          setStatus(result.error, "error");
        }
      });
    };
  });

  // Delete buttons
  rootEl.querySelectorAll("[data-delete]").forEach((btn) => {
    btn.onclick = (e) => {
      e.stopPropagation();
      const name = btn.dataset.delete;
      showConfirm(`Delete <strong>${name}</strong>? This cannot be undone.`, async () => {
        const result = await doDelete(state.currentPath + "/" + name);
        if (result.ok) {
          setStatus(`Deleted: ${name}`, "success");
          browse(state.currentPath);
          fetchDiskUsage().then(render);
        } else {
          setStatus(result.error, "error");
        }
      });
    };
  });

  // Download button (multi-URL)
  const dlBtn = rootEl.querySelector("#kotari-download-btn");
  if (dlBtn) dlBtn.onclick = () => {
    const overlay = showModal("Download Files from URLs", [
      { id: "urls", type: "textarea", label: "URLs (one per line)", placeholder: "https://...\nhttps://..." },
      { id: "destination", label: "Save to directory", value: state.currentPath },
    ], async (values, ov) => {
      const urls = (values.urls || "")
        .split("\n")
        .map((u) => u.trim())
        .filter(Boolean);
      if (urls.length === 0) return;

      const progressEl = ov.querySelector("#kotari-modal-progress");
      const fillEl = ov.querySelector("#kotari-modal-progress-fill");
      const textEl = ov.querySelector("#kotari-modal-progress-text");
      const okBtn = ov.querySelector("#kotari-modal-ok");
      progressEl.style.display = "block";
      okBtn.disabled = true;
      okBtn.textContent = "Downloading...";
      textEl.textContent = `Starting ${urls.length} download(s)...`;

      state.downloading = true;

      const result = await doDownload(urls, values.destination);
      state.downloading = false;

      if (result.error) {
        textEl.textContent = `Error: ${result.error}`;
        okBtn.disabled = false;
        okBtn.textContent = "Retry";
        setStatus(result.error, "error");
        return;
      }

      const ok = result.succeeded ?? (result.ok ? 1 : 0);
      const fail = result.failed ?? 0;
      fillEl.style.width = "100%";
      textEl.textContent = `Done! ${ok} succeeded, ${fail} failed.`;
      setStatus(
        fail === 0 ? `Downloaded ${ok} file(s)` : `Downloaded ${ok}, failed ${fail}`,
        fail === 0 ? "success" : "error"
      );
      setTimeout(() => {
        ov.remove();
        browse(state.currentPath);
        fetchDiskUsage().then(render);
      }, 1000);
    });
  };

  // Clone button
  const cloneBtn = rootEl.querySelector("#kotari-clone-btn");
  if (cloneBtn) cloneBtn.onclick = () => {
    const shortcutPath = state.shortcuts.find((s) => s.label === "Custom Nodes")?.path;
    const defaultDest = shortcutPath || state.currentPath;
    showModal("Clone Git Repository", [
      { id: "repo_url", label: "Repository URL", placeholder: "https://github.com/user/repo.git" },
      { id: "destination", label: "Clone to", value: defaultDest },
      { id: "branch", label: "Branch (optional)", placeholder: "default branch" },
    ], async (values, ov) => {
      if (!values.repo_url) return;
      const progressEl = ov.querySelector("#kotari-modal-progress");
      const textEl = ov.querySelector("#kotari-modal-progress-text");
      const okBtn = ov.querySelector("#kotari-modal-ok");
      progressEl.style.display = "block";
      okBtn.disabled = true;
      okBtn.textContent = "Cloning...";
      textEl.textContent = "Cloning repository...";

      // Determine final destination path
      let dest = values.destination;
      const repoName = values.repo_url.replace(/\.git$/, "").split("/").pop();
      if (dest && !dest.endsWith(repoName)) {
        dest = dest.replace(/\/$/, "") + "/" + repoName;
      }

      const result = await doGitClone(values.repo_url, dest, values.branch);

      if (result.ok) {
        textEl.textContent = "Clone complete!";
        setStatus(`Cloned to: ${result.destination}`, "success");
        setTimeout(() => {
          ov.remove();
          browse(state.currentPath);
        }, 1000);
      } else {
        textEl.textContent = `Error: ${result.error}`;
        okBtn.disabled = false;
        okBtn.textContent = "Retry";
        setStatus(result.error, "error");
      }
    });
  };

  // Upload button (multi-file picker)
  const uploadBtn = rootEl.querySelector("#kotari-upload-btn");
  if (uploadBtn) uploadBtn.onclick = () => {
    const input = document.createElement("input");
    input.type = "file";
    input.multiple = true;
    input.onchange = async () => {
      const entries = Array.from(input.files || []).map((file) => ({
        file,
        relPath: file.name,
      }));
      await runUpload(entries);
    };
    input.click();
  };

  // Drag & drop upload (accepts multiple files AND folders)
  // stopPropagation keeps ComfyUI's own canvas drop handlers from stealing the event.
  rootEl.ondragenter = (e) => {
    if (!e.dataTransfer || !Array.from(e.dataTransfer.types || []).includes("Files")) return;
    e.preventDefault();
    e.stopPropagation();
    dragDepth += 1;
    rootEl.classList.add("kotari-drag-over");
  };
  rootEl.ondragover = (e) => {
    if (!e.dataTransfer || !Array.from(e.dataTransfer.types || []).includes("Files")) return;
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = "copy";
  };
  rootEl.ondragleave = () => {
    dragDepth = Math.max(0, dragDepth - 1);
    if (dragDepth === 0) rootEl.classList.remove("kotari-drag-over");
  };
  rootEl.ondrop = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    dragDepth = 0;
    rootEl.classList.remove("kotari-drag-over");
    if (!e.dataTransfer) return;
    setStatus("Reading dropped files...");
    const entries = await collectDroppedEntries(e.dataTransfer);
    await runUpload(entries);
  };
}

// =========================================================================
// Drag-and-drop upload helpers
// =========================================================================

function walkEntry(entry, prefix, out) {
  return new Promise((resolve) => {
    if (entry.isFile) {
      entry.file(
        (file) => {
          out.push({ file, relPath: prefix + file.name });
          resolve();
        },
        () => resolve()
      );
      return;
    }
    if (entry.isDirectory) {
      const reader = entry.createReader();
      const dirPrefix = prefix + entry.name + "/";
      const readBatch = () => {
        reader.readEntries(
          async (batch) => {
            if (!batch.length) {
              resolve();
              return;
            }
            for (const child of batch) {
              await walkEntry(child, dirPrefix, out);
            }
            readBatch();
          },
          () => resolve()
        );
      };
      readBatch();
      return;
    }
    resolve();
  });
}

// Entries must be grabbed synchronously: DataTransferItem is invalid after the event.
function collectDroppedEntries(dataTransfer) {
  const entries = [];
  const items = dataTransfer.items;
  if (items && items.length) {
    for (const item of items) {
      if (item.kind !== "file" || typeof item.webkitGetAsEntry !== "function") continue;
      const entry = item.webkitGetAsEntry();
      if (entry) entries.push(entry);
    }
  }
  if (!entries.length) {
    // Fallback: plain files only (folders are not expanded)
    return Promise.resolve(
      Array.from(dataTransfer.files || []).map((file) => ({ file, relPath: file.name }))
    );
  }
  return (async () => {
    const out = [];
    for (const entry of entries) {
      await walkEntry(entry, "", out);
    }
    return out;
  })();
}

async function runUpload(entries) {
  if (!entries.length) {
    setStatus("Nothing to upload", "error");
    return;
  }
  setStatus(`Uploading ${entries.length} file(s)...`);
  const result = await doUpload(entries, state.currentPath);
  if (result.error) {
    setStatus(result.error, "error");
    return;
  }
  const count = result.count || entries.length;
  const skipped = (result.skipped || []).length;
  setStatus(
    skipped ? `Uploaded ${count} file(s), skipped ${skipped}` : `Uploaded ${count} file(s)`,
    skipped ? "error" : "success"
  );
  browse(state.currentPath);
  fetchDiskUsage().then(render);
}

// =========================================================================
// WebSocket event listeners for download/clone progress
// =========================================================================

function setupProgressListeners() {
  api.addEventListener("kotari.download.progress", (event) => {
    const d = event.detail;
    const fillEl = document.querySelector("#kotari-modal-progress-fill");
    const textEl = document.querySelector("#kotari-modal-progress-text");
    if (fillEl && d.percent) fillEl.style.width = d.percent + "%";
    if (textEl) textEl.textContent = `${d.filename}: ${d.downloaded_h} / ${d.total_h} (${d.percent}%)`;
  });

  api.addEventListener("kotari.download.complete", (event) => {
    const d = event.detail;
    const fillEl = document.querySelector("#kotari-modal-progress-fill");
    const textEl = document.querySelector("#kotari-modal-progress-text");
    if (fillEl) fillEl.style.width = "100%";
    if (textEl) textEl.textContent = `Complete: ${d.filename} (${d.size_h})`;
  });

  api.addEventListener("kotari.clone.progress", (event) => {
    const textEl = document.querySelector("#kotari-modal-progress-text");
    if (textEl) textEl.textContent = event.detail.status === "started"
      ? `Cloning ${event.detail.repo_url}...`
      : event.detail.status;
  });

  api.addEventListener("kotari.clone.complete", (event) => {
    const textEl = document.querySelector("#kotari-modal-progress-text");
    if (textEl) textEl.textContent = "Clone complete!";
  });
}

// =========================================================================
// Extension Registration
// =========================================================================

app.registerExtension({
  name: "kotari.filemanager",
  async setup() {
    // Inject styles
    const styleEl = document.createElement("style");
    styleEl.textContent = STYLE;
    document.head.appendChild(styleEl);

    // Set up progress listeners
    setupProgressListeners();

    // Register sidebar tab
    app.extensionManager.registerSidebarTab({
      id: "kotari-file-manager",
      icon: "pi pi-folder",
      title: "Kotari File Manager",
      tooltip: "File Manager — browse, download, manage files",
      type: "custom",
      render: async (el) => {
        rootEl = el;
        rootEl.classList.add("kotari-fm");
        rootEl.innerHTML = `<div class="kotari-loading">Loading...</div>`;

        // Initialize
        await fetchSystemInfo();
        await fetchSettings();
        await browse(state.currentPath);
        await fetchDiskUsage();
        render();
      },
    });
  },
});
