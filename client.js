// Generated from src/client.tsx by npm run build.
window.__ModuleLoader__.load({
  id: "dsh-marklens",
  factory(require) {
    'use strict';
    const module = { exports: {} };
"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/client.tsx
var client_exports = {};
__export(client_exports, {
  default: () => client_default
});
module.exports = __toCommonJS(client_exports);
var React5 = __toESM(require("react"), 1);

// src/persistence/hash.ts
var K = new Uint32Array([
  1116352408,
  1899447441,
  3049323471,
  3921009573,
  961987163,
  1508970993,
  2453635748,
  2870763221,
  3624381080,
  310598401,
  607225278,
  1426881987,
  1925078388,
  2162078206,
  2614888103,
  3248222580,
  3835390401,
  4022224774,
  264347078,
  604807628,
  770255983,
  1249150122,
  1555081692,
  1996064986,
  2554220882,
  2821834349,
  2952996808,
  3210313671,
  3336571891,
  3584528711,
  113926993,
  338241895,
  666307205,
  773529912,
  1294757372,
  1396182291,
  1695183700,
  1986661051,
  2177026350,
  2456956037,
  2730485921,
  2820302411,
  3259730800,
  3345764771,
  3516065817,
  3600352804,
  4094571909,
  275423344,
  430227734,
  506948616,
  659060556,
  883997877,
  958139571,
  1322822218,
  1537002063,
  1747873779,
  1955562222,
  2024104815,
  2227730452,
  2361852424,
  2428436474,
  2756734187,
  3204031479,
  3329325298
]);
var rotate = (x, n) => x >>> n | x << 32 - n;
async function softwareDigest(bytes, signal) {
  const state = new Uint32Array([
    1779033703,
    3144134277,
    1013904242,
    2773480762,
    1359893119,
    2600822924,
    528734635,
    1541459225
  ]);
  const words = new Uint32Array(64);
  const compress = (block, offset) => {
    for (let i = 0; i < 16; i++) words[i] = block.getUint32(offset + i * 4);
    for (let i = 16; i < 64; i++) {
      const x = words[i - 15], y = words[i - 2];
      const s0 = rotate(x, 7) ^ rotate(x, 18) ^ x >>> 3;
      const s1 = rotate(y, 17) ^ rotate(y, 19) ^ y >>> 10;
      words[i] = words[i - 16] + s0 + words[i - 7] + s1;
    }
    let [a, b, c, d, e, f, g, h] = state;
    for (let i = 0; i < 64; i++) {
      const sum1 = rotate(e, 6) ^ rotate(e, 11) ^ rotate(e, 25);
      const t1 = h + sum1 + (e & f ^ ~e & g) + K[i] + words[i];
      const sum0 = rotate(a, 2) ^ rotate(a, 13) ^ rotate(a, 22);
      const t2 = sum0 + (a & b ^ a & c ^ b & c);
      h = g;
      g = f;
      f = e;
      e = d + t1 | 0;
      d = c;
      c = b;
      b = a;
      a = t1 + t2 | 0;
    }
    state[0] += a;
    state[1] += b;
    state[2] += c;
    state[3] += d;
    state[4] += e;
    state[5] += f;
    state[6] += g;
    state[7] += h;
  };
  const data = new DataView(bytes);
  const end = bytes.byteLength - bytes.byteLength % 64;
  for (let i = 0; i < end; i += 64) {
    if (i && i % (2 * 1024 * 1024) === 0) {
      await new Promise((resolve) => setTimeout(resolve, 0));
      signal?.throwIfAborted();
    }
    compress(data, i);
  }
  const remainder = new Uint8Array(bytes, end);
  const tail = new Uint8Array(remainder.length < 56 ? 64 : 128);
  tail.set(remainder);
  tail[remainder.length] = 128;
  const padded = new DataView(tail.buffer);
  padded.setBigUint64(tail.length - 8, BigInt(bytes.byteLength) * 8n);
  for (let i = 0; i < tail.length; i += 64) compress(padded, i);
  return Array.from(state, (word) => word.toString(16).padStart(8, "0")).join("");
}
var byteLimit = 32 * 1024 * 1024;
async function fingerprint(blob, signal) {
  signal?.throwIfAborted();
  if (blob.size > byteLimit) throw new Error("size");
  return digestBytes(await blob.arrayBuffer(), signal);
}
async function digestBytes(bytes, signal) {
  signal?.throwIfAborted();
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) return softwareDigest(bytes, signal);
  const digest = await subtle.digest("SHA-256", bytes);
  signal?.throwIfAborted();
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

// src/persistence/raster.ts
var pixelLimit = 32e6;
var rasterType = /^image\/(?:png|jpeg|gif|webp|bmp|avif)$/;
function checkSize(width, height) {
  if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height) || width <= 0 || height <= 0 || width * height > pixelLimit)
    throw new Error("size");
}
function checkJpeg(view) {
  let offset = 2;
  while (offset + 4 <= view.byteLength && view.getUint8(offset) === 255) {
    while (offset < view.byteLength && view.getUint8(offset) === 255) offset++;
    if (offset + 3 > view.byteLength) break;
    const marker = view.getUint8(offset++);
    const length = view.getUint16(offset);
    if (length < 2 || offset + length > view.byteLength || marker === 218) break;
    if (marker >= 192 && marker <= 207 && ![196, 200, 204].includes(marker) && length >= 7) {
      checkSize(view.getUint16(offset + 5), view.getUint16(offset + 3));
      return;
    }
    offset += length;
  }
  throw new Error("source");
}
function rasterMime(buffer) {
  const data = new DataView(buffer);
  const n = data.byteLength;
  const ascii = (offset, length) => String.fromCharCode(...new Uint8Array(buffer, offset, length));
  if (n >= 24 && data.getUint32(0) === 2303741511 && data.getUint32(4) === 218765834 && ascii(12, 4) === "IHDR") {
    checkSize(data.getUint32(16), data.getUint32(20));
    return "image/png";
  }
  if (n >= 4 && data.getUint16(0) === 65496 && data.getUint8(2) === 255) {
    checkJpeg(data);
    return "image/jpeg";
  }
  if (n >= 10 && /^GIF8[79]a$/.test(ascii(0, 6))) {
    checkSize(data.getUint16(6, true), data.getUint16(8, true));
    return "image/gif";
  }
  if (n >= 26 && ascii(0, 2) === "BM") {
    if (data.getUint32(14, true) === 12) checkSize(data.getUint16(18, true), data.getUint16(20, true));
    else checkSize(data.getInt32(18, true), Math.abs(data.getInt32(22, true)));
    return "image/bmp";
  }
  if (n >= 30 && ascii(0, 4) === "RIFF" && ascii(8, 4) === "WEBP") {
    const codec = ascii(12, 4);
    if (codec === "VP8X")
      checkSize((data.getUint32(24, true) & 16777215) + 1, (data.getUint32(26, true) >>> 8) + 1);
    else if (codec === "VP8 ") checkSize(data.getUint16(26, true) & 16383, data.getUint16(28, true) & 16383);
    else if (codec === "VP8L") {
      const size = data.getUint32(21, true);
      checkSize((size & 16383) + 1, (size >>> 14 & 16383) + 1);
    } else throw new Error("source");
    return "image/webp";
  }
  if (n >= 16 && ascii(4, 4) === "ftyp") {
    const end = Math.min(data.getUint32(0), n, 1024);
    for (let i = 8; i + 4 <= end; i += 4) {
      if (i !== 12 && /^avi[fs]$/.test(ascii(i, 4))) return "image/avif";
    }
  }
  throw new Error("source");
}

// src/persistence/store.ts
function keyFor(sessionId, hash) {
  return `${encodeURIComponent(sessionId)}:${hash}`;
}
function open() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("dsh-marklens", 1);
    let blocked = false;
    request.onupgradeneeded = () => {
      const db = request.result;
      db.createObjectStore("edits", { keyPath: "key" });
      db.createObjectStore("images");
      db.createObjectStore("summaries", { keyPath: "key" }).createIndex("session", "sessionId");
    };
    request.onblocked = () => {
      blocked = true;
      reject(new Error("storage"));
    };
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      if (blocked) db.close();
      else resolve(db);
    };
  });
}
async function transact(mode, begin) {
  const db = await open();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(["edits", "images", "summaries"], mode);
      tx.onabort = () => reject(tx.error ?? new Error("storage"));
      try {
        const result = begin(tx);
        tx.oncomplete = () => {
          try {
            resolve(result());
          } catch (error) {
            reject(error);
          }
        };
      } catch (error) {
        tx.abort();
        reject(error);
      }
    });
  } finally {
    db.close();
  }
}
var kinds = /* @__PURE__ */ new Set(["rect", "circle", "ellipse", "polygon", "pen", "line", "arrow", "pin"]);
var positive = (n) => Number.isSafeInteger(n) && n > 0;
function requireValid(ok) {
  if (!ok) throw new Error("storage");
}
function validate(draft) {
  const { original, nextId, view, marks } = draft;
  requireValid(draft.schemaVersion === 1 && !!original && !!view && Array.isArray(marks));
  const { width, height, blob, sessionId, hash } = original;
  checkSize(width, height);
  requireValid(
    typeof sessionId === "string" && !!sessionId && typeof original.name === "string" && typeof hash === "string" && /^[a-f0-9]{64}$/.test(hash) && keyFor(sessionId, hash) === draft.key && blob instanceof Blob && blob.size > 0 && blob.size <= byteLimit && rasterType.test(blob.type)
  );
  requireValid(
    typeof draft.general === "string" && positive(nextId) && positive(draft.revision) && Number.isSafeInteger(draft.imported) && draft.imported >= 0 && draft.imported <= draft.revision && Number.isFinite(draft.updated) && Number.isFinite(view.zoom) && view.zoom >= 0 && Number.isFinite(view.x) && Number.isFinite(view.y)
  );
  const ids = /* @__PURE__ */ new Set();
  for (const mark of marks) {
    requireValid(
      !!mark && positive(mark.id) && mark.id < nextId && !ids.has(mark.id) && typeof mark.note === "string" && typeof mark.color === "string" && /^#[a-f0-9]{6}$/i.test(mark.color) && Number.isFinite(mark.width) && mark.width > 0 && kinds.has(mark.type) && Array.isArray(mark.points)
    );
    ids.add(mark.id);
    const count = mark.points.length;
    if (mark.type === "polygon") requireValid(count >= 3);
    else if (mark.type === "pen") requireValid(count >= 2);
    else requireValid(count === (mark.type === "pin" ? 1 : 2));
    for (const point2 of mark.points) {
      requireValid(
        !!point2 && Number.isFinite(point2.x) && Number.isFinite(point2.y) && point2.x >= -1e-6 && point2.x <= width + 1e-6 && point2.y >= -1e-6 && point2.y <= height + 1e-6
      );
    }
    if (mark.type === "circle") {
      const [a, b] = mark.points;
      requireValid(Math.abs(Math.abs(a.x - b.x) - Math.abs(a.y - b.y)) <= 1e-6);
    }
  }
}
async function saveDraft(draft) {
  validate(draft);
  const { original, ...edits } = draft;
  const { name, sessionId, width, height, hash, blob } = original;
  const row = { ...edits, original: { name, sessionId, width, height, hash } };
  await transact("readwrite", (tx) => {
    tx.objectStore("edits").put(row);
    tx.objectStore("summaries").put({
      sessionId,
      key: row.key,
      name,
      count: row.marks.length,
      updated: row.updated
    });
    const images2 = tx.objectStore("images");
    const existing = images2.getKey(row.key);
    existing.onsuccess = () => {
      if (existing.result === void 0) images2.add(blob, row.key);
    };
    return () => void 0;
  });
}
function getDraft(key) {
  return transact("readonly", (tx) => {
    const edits = tx.objectStore("edits").get(key);
    const image = tx.objectStore("images").get(key);
    return () => {
      const row = edits.result;
      if (row === void 0) return void 0;
      const draft = { ...row, original: { ...row.original, blob: image.result } };
      requireValid(draft.key === key);
      validate(draft);
      return draft;
    };
  });
}
function listDrafts(sessionId) {
  return transact("readonly", (tx) => {
    const request = tx.objectStore("summaries").index("session").getAll(sessionId);
    return () => {
      const result = [];
      for (const { key, name, updated, count } of request.result) {
        if (typeof key !== "string" || !key.startsWith(keyFor(sessionId, "")) || typeof name !== "string" || !Number.isFinite(updated) || !Number.isSafeInteger(count))
          continue;
        result.push({ key, name, updated, count });
      }
      return result.sort((a, b) => b.updated - a.updated);
    };
  });
}
function deleteDraft(key) {
  return transact("readwrite", (tx) => {
    tx.objectStore("edits").delete(key);
    tx.objectStore("images").delete(key);
    tx.objectStore("summaries").delete(key);
    return () => void 0;
  });
}

// src/persistence/index.ts
var dataImage = /^data:image\/(?:png|jpeg|webp|gif|bmp|avif);base64,/i;
async function readSource(ctx, { sessionId, path, url, draftId }, signal) {
  if (draftId !== void 0) {
    const owner = ctx.get("conversation");
    const binding = ctx.sessions.binding(sessionId);
    if (!binding || !owner?.input?.for(binding.ctx).state.getSnapshot().attachmentIds.includes(draftId))
      throw new Error("stale");
    const item = owner.resolveDraftAttachments([draftId])[0];
    if (item?.kind !== "image" || item.id !== draftId || !(item.file instanceof Blob))
      throw new Error("stale");
    return item.file;
  }
  if (path) {
    if (!/\.(?:jpe?g|png|webp|gif|bmp|avif)$/i.test(path) || /^[a-z][a-z0-9+.-]*:\/\//i.test(path))
      throw new Error("source");
    const result = await ctx.remote.workspaceFiles.readBytes(sessionId, path, {}, signal);
    signal.throwIfAborted();
    if (!result.ok) throw new Error(result.error?.code === "workspace-file/too-large" ? "size" : "read");
    const { data, eof } = result.value;
    if (!(data instanceof Uint8Array) || eof === false) throw new Error("read");
    if (data.byteLength > byteLimit) throw new Error("size");
    return data.buffer instanceof ArrayBuffer && data.byteLength === data.buffer.byteLength ? data.buffer : Uint8Array.from(data).buffer;
  }
  if (!url || !/^blob:/i.test(url) && !dataImage.test(url)) throw new Error("source");
  if (dataImage.test(url) && url.length - url.indexOf(",") - 1 > Math.ceil(byteLimit / 3) * 4)
    throw new Error("size");
  const response = await fetch(url, { signal, redirect: "error" });
  if (!response.ok) throw new Error("read");
  if (Number(response.headers.get("Content-Length")) > byteLimit) throw new Error("size");
  return response.blob();
}
async function loadOriginal(ctx, source, signal) {
  signal.throwIfAborted();
  const { sessionId, key, draftId } = source;
  if (!sessionId) throw new Error("source");
  if (key !== void 0) {
    if (!key.startsWith(keyFor(sessionId, ""))) throw new Error("stale");
    const draft = await getDraft(key);
    signal.throwIfAborted();
    if (!draft || draft.original.sessionId !== sessionId) throw new Error("storage");
    const { original } = draft;
    const bytes2 = await original.blob.arrayBuffer();
    if (rasterMime(bytes2) !== original.blob.type || await digestBytes(bytes2, signal) !== original.hash)
      throw new Error("storage");
    return original;
  }
  const input = await readSource(ctx, source, signal);
  signal.throwIfAborted();
  if (input instanceof Blob && input.size > byteLimit) throw new Error("size");
  const bytes = input instanceof ArrayBuffer ? input : await input.arrayBuffer();
  signal.throwIfAborted();
  const type = rasterMime(bytes);
  const blob = new Blob([bytes], { type });
  const bitmap = await createImageBitmap(blob);
  const { width, height } = bitmap;
  bitmap.close();
  signal.throwIfAborted();
  checkSize(width, height);
  const hash = await digestBytes(bytes, signal);
  const filename = "name" in input && typeof input.name === "string" ? input.name : source.name;
  const name = (filename || source.path || "").split(/[\\/]/).pop();
  return {
    sessionId,
    hash,
    blob,
    width,
    height,
    ...draftId ? { draftId } : {},
    name: !name || name === "image" ? `image.${type.slice(6)}` : name
  };
}

// src/integrations/dsh/controller.ts
var kind = "marklens";
var supported = (s) => s.path ? /\.(png|webp|jpe?g|gif)$/i.test(s.path) : /^(blob:|data:image\/(png|jpeg|gif|webp);base64,)/i.test(s.url ?? "");
function imageAction(target, current, confirmTarget, open2) {
  const sessionId = current();
  if (!sessionId || target.sessionId !== void 0 && target.sessionId !== sessionId) return;
  const path = target.sessionId ? target.path : void 0;
  const url = target.url;
  if (!supported({ path, url })) return;
  const name = target.name ?? path?.split(/[\\/]/).pop() ?? "image";
  return async () => {
    if (current() !== sessionId) throw Error("stale");
    if (!target.sessionId && !confirmTarget(sessionId)) return;
    await open2({ sessionId, name, path, url });
  };
}
function images(ctx, ids) {
  try {
    const resolved = ctx.get("conversation")?.resolveDraftAttachments?.(ids) ?? [];
    return resolved.filter((a) => a.kind === "image" && ids.includes(a.id));
  } catch {
    return [];
  }
}
async function withAttachment(ctx, original, signal) {
  const binding = ctx.sessions.binding(original.sessionId);
  if (!binding) throw Error("stale");
  const input = ctx.get("conversation").input.for(binding.ctx);
  const start = input.state.getSnapshot();
  const ids = [...start.attachmentIds];
  let draftId;
  for (const item of images(ctx, ids)) {
    signal.throwIfAborted();
    if (item.file === original.blob || item.file.size === original.blob.size && await fingerprint(item.file, signal) === original.hash) {
      draftId = item.id;
      break;
    }
  }
  signal.throwIfAborted();
  const now = input.state.getSnapshot();
  if (ctx.sessions.binding(original.sessionId) !== binding || ctx.get("conversation").input.for(binding.ctx) !== input || now.draftRev !== start.draftRev || now.attachmentIds.length !== ids.length || ids.some((id2, i) => now.attachmentIds[i] !== id2))
    throw Error("stale");
  return { ...original, draftId };
}
var Controller = class {
  constructor(ctx) {
    this.ctx = ctx;
  }
  ctx;
  abort = new AbortController();
  states = /* @__PURE__ */ new Map();
  listeners = /* @__PURE__ */ new Set();
  jobs = /* @__PURE__ */ new Map();
  generations = /* @__PURE__ */ new Map();
  active = /* @__PURE__ */ new Set();
  tabs = /* @__PURE__ */ new Map();
  unfinished = /* @__PURE__ */ new Set();
  drawing(key, value) {
    if (value) this.unfinished.add(key);
    else this.unfinished.delete(key);
  }
  closeNotice(sessionId, tabId) {
    const key = this.tabs.get(JSON.stringify([sessionId, tabId]));
    if (!key) return "";
    const status = this.status(key);
    void this.flush(key);
    if (this.unfinished.has(key)) return "unfinished";
    return status === "saved" ? "" : status === "saving" ? "closing" : "closeFailed";
  }
  deleting = /* @__PURE__ */ new Set();
  subscribe = (fn) => {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  };
  state = (id2) => {
    if (!this.states.has(id2)) this.states.set(id2, { pending: 0, saved: [], error: "", unavailable: false });
    return this.states.get(id2);
  };
  update(id2, delta) {
    this.states.set(id2, { ...this.state(id2), ...delta });
    this.listeners.forEach((fn) => fn());
  }
  async refresh(id2) {
    const seq = (this.generations.get(id2) ?? 0) + 1;
    this.generations.set(id2, seq);
    let entries = [], unavailable = false;
    try {
      entries = await listDrafts(id2);
    } catch {
      unavailable = true;
      entries = this.state(id2).saved;
    }
    if (seq !== this.generations.get(id2) || this.abort.signal.aborted) return;
    const saved = new Map(entries.map((entry) => [entry.key, entry]));
    for (const { draft } of this.jobs.values()) {
      if (draft.original.sessionId === id2)
        saved.set(draft.key, {
          key: draft.key,
          name: draft.original.name,
          updated: draft.updated,
          count: draft.marks.length
        });
    }
    this.update(id2, { saved: [...saved.values()].sort((a, b) => b.updated - a.updated), unavailable });
  }
  async open(source) {
    const id2 = source.sessionId;
    const current = () => this.ctx.sidebarRight.mounted.getSnapshot() === id2 && !this.abort.signal.aborted;
    if (!current()) throw Error("stale");
    this.update(id2, { pending: this.state(id2).pending + 1, error: "" });
    try {
      const cached = source.key && this.jobs.get(source.key);
      const original = cached ? cached.draft.original : await loadOriginal(this.ctx, source, this.abort.signal);
      const key = keyFor(id2, original.hash);
      if (!current() || original.sessionId !== id2 || this.deleting.has(key)) throw Error("stale");
      this.ctx.sidebarRight.openContent(kind, { original, key }, { key });
    } catch (e) {
      this.update(id2, { error: e instanceof Error && e.message === "size" ? "size" : "loadError" });
      throw e;
    } finally {
      this.update(id2, { pending: this.state(id2).pending - 1 });
    }
  }
  attach(key, sessionId, tabId) {
    const address = JSON.stringify([sessionId, tabId]);
    this.active.add(key);
    this.tabs.set(address, key);
    return () => {
      this.tabs.delete(address);
      this.unfinished.delete(key);
      this.active.delete(key);
      void this.flush(key);
    };
  }
  async restore(key) {
    const local = this.jobs.get(key)?.draft;
    if (local) return local;
    if (this.memoryOnly.has(key)) return void 0;
    return await getDraft(key);
  }
  // Explicit opt-in after a failed read: never overwrite unknown durable data.
  memoryOnly = /* @__PURE__ */ new Set();
  temporary(key) {
    this.memoryOnly.add(key);
  }
  isTemporary(key) {
    return this.memoryOnly.has(key);
  }
  async discard(id2, key) {
    if (this.active.has(key)) return this.update(id2, { error: "closeFirst" });
    if (this.deleting.has(key) || !this.state(id2).saved.some((x) => x.key === key)) return;
    this.deleting.add(key);
    try {
      const job = this.jobs.get(key);
      clearTimeout(job?.timer);
      await (job?.task ?? job?.previous);
      if (!this.memoryOnly.delete(key)) await deleteDraft(key);
      this.jobs.delete(key);
      this.update(id2, { saved: this.state(id2).saved.filter((s) => s.key !== key) });
      this.update(id2, { error: "" });
    } catch {
      this.update(id2, { error: "storageError" });
    } finally {
      this.deleting.delete(key);
      void this.refresh(id2);
    }
  }
  status(key) {
    const job = this.jobs.get(key);
    return !job ? "saved" : job.failed ? "storageError" : "saving";
  }
  queue(draft, delay = 0) {
    const old = this.jobs.get(draft.key);
    clearTimeout(old?.timer);
    const entry = { draft, failed: false, previous: old?.task ?? old?.previous };
    this.jobs.set(draft.key, entry);
    if (this.memoryOnly.has(draft.key)) {
      entry.failed = true;
      const { sessionId, name } = draft.original;
      const saved = this.state(sessionId).saved.filter((row) => row.key !== draft.key);
      this.update(sessionId, {
        saved: [{ key: draft.key, name, count: draft.marks.length, updated: draft.updated }, ...saved]
      });
      return;
    }
    entry.timer = setTimeout(() => void this.flush(draft.key), delay);
    this.update(draft.original.sessionId, {});
  }
  async flush(key) {
    const entry = this.jobs.get(key);
    if (!entry || this.memoryOnly.has(key)) return;
    clearTimeout(entry.timer);
    if (entry.task) return entry.task;
    entry.failed = false;
    entry.task = (async () => {
      await entry.previous;
      if (this.jobs.get(key) !== entry) return;
      try {
        await saveDraft(entry.draft);
        if (this.jobs.get(key) === entry) this.jobs.delete(key);
      } catch {
        entry.failed = true;
        if (this.jobs.get(key) === entry)
          this.update(entry.draft.original.sessionId, { error: "storageError" });
      } finally {
        entry.task = void 0;
        this.update(entry.draft.original.sessionId, {});
        void this.refresh(entry.draft.original.sessionId);
      }
    })();
    await entry.task;
  }
  flushAll = () => {
    for (const key of this.jobs.keys()) void this.flush(key);
  };
  beforeUnload = (event) => {
    if (!this.jobs.size && !this.unfinished.size) return;
    this.flushAll();
    event.preventDefault();
    event.returnValue = true;
  };
  dispose() {
    this.abort.abort();
    this.flushAll();
    this.listeners.clear();
  }
};

// src/components/Editor.tsx
var React4 = __toESM(require("react"), 1);

// src/canvas/index.tsx
var React = __toESM(require("react"), 1);

// src/core/interaction.ts
function selection(id2) {
  return { id: id2 };
}
function selectForTool(tool, current) {
  return selection(tool === "select" ? current : null);
}
function revealRow(top, height, scroll, visible) {
  return top < scroll || top + height > scroll + visible ? top : scroll;
}
var listMinimum = 96;
var listMaximum = 450;
var listHeight = (value) => Math.max(listMinimum, Math.min(listMaximum, Math.round(value)));
function composing(event) {
  return event.isComposing || event.keyCode === 229;
}

// src/canvas/geometry.ts
var clamp = (n, min, max) => Math.max(min, Math.min(n, max));
var distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
var midpoint = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
var center = ({ width, height }) => ({ x: width / 2, y: height / 2 });
var constrain = (p, image) => ({
  x: clamp(p.x, 0, image.width),
  y: clamp(p.y, 0, image.height)
});
function camera(image, frame, view) {
  const fit = Math.min(frame.width / image.width, frame.height / image.height);
  const scale = view.zoom || fit;
  const axis = (space, length, offset) => {
    const extent = (space + length) / 2 - Math.min(32, space / 2, length / 2);
    const shift = clamp(offset, -extent, extent);
    return { shift, start: (space - length) / 2 + shift };
  };
  const h = axis(frame.width, image.width * scale, view.x);
  const v = axis(frame.height, image.height * scale, view.y);
  return {
    fit,
    scale,
    view: { zoom: view.zoom, x: h.shift, y: v.shift },
    screen: (p) => ({ x: h.start + p.x * scale, y: v.start + p.y * scale }),
    source: (p) => ({ x: (p.x - h.start) / scale, y: (p.y - v.start) / scale })
  };
}
function navigate(image, frame, view, from, to, factor = 1) {
  const start = camera(image, frame, view);
  const target = start.source(from);
  const zoom = factor === 1 ? view.zoom : clamp(start.scale * factor, Math.min(start.fit / 4, 1), Math.max(start.fit, 32));
  const scale = zoom || start.fit;
  return camera(image, frame, {
    zoom,
    x: to.x - frame.width / 2 - (target.x - image.width / 2) * scale,
    y: to.y - frame.height / 2 - (target.y - image.height / 2) * scale
  }).view;
}
function bounds(points) {
  let x = Infinity, y = Infinity, right = -Infinity, bottom = -Infinity;
  for (const p of points) {
    x = Math.min(x, p.x);
    y = Math.min(y, p.y);
    right = Math.max(right, p.x);
    bottom = Math.max(bottom, p.y);
  }
  return { x, y, right, bottom, width: right - x, height: bottom - y };
}
function focus(image, frame, view, mark) {
  const box = bounds(mark.points);
  const current = camera(image, frame, view);
  const scale = Math.min(current.scale, frame.width * 0.8 / box.width, frame.height * 0.8 / box.height);
  return camera(image, frame, {
    zoom: scale === current.scale ? view.zoom : scale,
    x: (image.width / 2 - box.x - box.width / 2) * scale,
    y: (image.height / 2 - box.y - box.height / 2) * scale
  }).view;
}
function draw(mark, p, image) {
  const { type, points } = mark;
  const a = points[0];
  let b = constrain(p, image);
  if (type === "pin" || type === "polygon") return mark;
  if (type === "pen") {
    if (distance(points[points.length - 1], b) < 0.1) return mark;
    return { ...mark, points: [...points, b] };
  }
  if (type === "circle") {
    const dx = b.x - a.x, dy = b.y - a.y;
    const sx = Math.sign(dx) || (a.x <= image.width / 2 ? 1 : -1);
    const sy = Math.sign(dy) || (a.y <= image.height / 2 ? 1 : -1);
    const side = Math.min(
      Math.max(Math.abs(dx), Math.abs(dy)),
      sx > 0 ? image.width - a.x : a.x,
      sy > 0 ? image.height - a.y : a.y
    );
    b = { x: a.x + sx * side, y: a.y + sy * side };
  }
  return { ...mark, points: [a, b] };
}
function valid({ type, points }, min = 0.01) {
  if (type === "pin") return points.length === 1;
  if (points.length < 2) return false;
  if (type === "polygon") {
    if (points.length < 3 || new Set(points.map((p) => `${p.x}:${p.y}`)).size !== points.length) return false;
    const [a, b] = points;
    return points.some((p) => Math.abs((b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x)) >= min * min);
  }
  const box = bounds(points);
  return type === "line" || type === "arrow" || type === "pen" ? Math.hypot(box.width, box.height) >= min : Math.min(box.width, box.height) >= min;
}
function vertex(points, p, radius) {
  if (points.length >= 3 && distance(points[0], p) <= radius) return "close";
  return points.some((q) => distance(q, p) < radius / 5) ? points : [...points, p];
}
function undoVertex(polygon) {
  return polygon && polygon.points.length > 1 ? { ...polygon, points: polygon.points.slice(0, -1) } : null;
}
function handleAt(mark, p, radius) {
  let best = -1;
  controls(mark).forEach((q, i) => {
    const d = distance(p, q);
    if (d <= radius) {
      best = i;
      radius = d;
    }
  });
  return best;
}
function move(mark, delta, image) {
  const box = bounds(mark.points);
  const dx = clamp(delta.x, -box.x, image.width - box.right);
  const dy = clamp(delta.y, -box.y, image.height - box.bottom);
  if (!dx && !dy) return mark;
  return { ...mark, points: mark.points.map((p) => constrain({ x: p.x + dx, y: p.y + dy }, image)) };
}
function controls(mark) {
  const { type, points } = mark;
  if (type === "pin" || type === "pen") return [];
  if (type === "line" || type === "arrow" || type === "polygon") return points;
  const { x, y, right, bottom } = bounds(points);
  if (type === "rect")
    return [
      { x, y },
      { x: right, y },
      { x: right, y: bottom },
      { x, y: bottom }
    ];
  const c = midpoint(points[0], points[1]);
  return [
    { x, y: c.y },
    { x: c.x, y },
    { x: right, y: c.y },
    { x: c.x, y: bottom }
  ];
}
function resize(mark, index, target, image) {
  const p = constrain(target, image);
  const handles = controls(mark);
  if (!handles[index]) return mark;
  if (mark.type === "rect") return { ...mark, points: [handles[(index + 2) % 4], p] };
  if (mark.type === "circle" || mark.type === "ellipse") {
    const [a, b] = mark.points;
    const c = midpoint(a, b);
    const limitX = Math.min(c.x, image.width - c.x), limitY = Math.min(c.y, image.height - c.y);
    let rx = Math.min(Math.abs((index % 2 ? a : p).x - c.x), limitX);
    let ry = Math.min(Math.abs((index % 2 ? p : a).y - c.y), limitY);
    if (mark.type === "circle") rx = ry = Math.min(index % 2 ? ry : rx, limitX, limitY);
    return {
      ...mark,
      points: [
        { x: c.x - rx, y: c.y - ry },
        { x: c.x + rx, y: c.y + ry }
      ]
    };
  }
  return { ...mark, points: mark.points.map((q, i) => i === index ? p : q) };
}
function badge(mark, image, cssPixel = 0) {
  const unit = Math.max(0.5, Math.max(image.width, image.height) / 900, cssPixel * 0.8);
  const radius = Math.min(unit * (String(mark.id).length > 2 ? 14 : 11), image.width / 2, image.height / 2);
  const a = ["rect", "ellipse", "circle"].includes(mark.type) ? bounds(mark.points) : mark.points[0];
  const axis = (v, length, direction) => clamp(v + direction * radius, radius, length - radius);
  const x = a.x < radius * 2.2 ? 1.2 : -1.2;
  const y = a.y < radius * 2.2 ? 1.2 : -1.2;
  const place = (dx, dy) => ({
    x: axis(a.x, image.width, dx),
    y: axis(a.y, image.height, dy),
    radius
  });
  const preferred = place(x, y);
  if (mark.type !== "arrow" && mark.type !== "line") return preferred;
  const b = mark.points[1];
  const clear = (p) => segment(p, a, b) > radius + mark.width / 2 && distance(p, b) > radius * 1.5;
  return [preferred, place(-x, y), place(x, -y), place(-x, -y), place(x * 2, y * 2)].find(clear) ?? preferred;
}
function wings(mark) {
  const [a, b] = mark.points;
  const angle = Math.atan2(a.y - b.y, a.x - b.x);
  const d = Math.min(distance(a, b) * 0.45, Math.max(10, mark.width * 5));
  return [angle - 0.5, angle + 0.5].map((t) => ({ x: b.x + Math.cos(t) * d, y: b.y + Math.sin(t) * d }));
}
function segment(p, a, b) {
  const x = b.x - a.x, y = b.y - a.y;
  const t = clamp(((p.x - a.x) * x + (p.y - a.y) * y) / (x * x + y * y || 1), 0, 1);
  return distance(p, { x: a.x + x * t, y: a.y + y * t });
}
function contains(mark, p, tolerance, fill) {
  const { type, points } = mark;
  const r = tolerance + mark.width / 2;
  if (type === "pin") return distance(points[0], p) <= r + Math.max(2, mark.width);
  if (type === "rect" || type === "circle" || type === "ellipse") {
    const { width, height } = bounds(points);
    const c = midpoint(points[0], points[1]), rx = width / 2, ry = height / 2;
    const x = Math.abs(p.x - c.x), y = Math.abs(p.y - c.y);
    const inside2 = (w, h) => type === "rect" ? x <= w && y <= h : Math.hypot(x / w, y / h) <= 1;
    return inside2(rx + r, ry + r) && (fill || rx <= r || ry <= r || !inside2(rx - r, ry - r));
  }
  if (type === "arrow" && wings(mark).some((q) => segment(p, q, points[1]) <= r)) return true;
  let inside = false;
  for (let i = type === "polygon" ? 0 : 1; i < points.length; i++) {
    const a = points[(i || points.length) - 1];
    const b = points[i];
    if (segment(p, a, b) <= r) return true;
    if (fill && a.y > p.y !== b.y > p.y && p.x < a.x + (b.x - a.x) * (p.y - a.y) / (b.y - a.y))
      inside = !inside;
  }
  return inside;
}
function hit(marks, p, image, tolerance, cssPixel = 0) {
  const top = [...marks].reverse();
  return top.find((m) => {
    const label2 = badge(m, image, cssPixel);
    return distance(label2, p) <= label2.radius;
  }) ?? top.find((m) => contains(m, p, tolerance, false)) ?? top.find(
    (m) => ["rect", "circle", "ellipse", "polygon"].includes(m.type) && contains(m, p, tolerance, true)
  );
}

// src/canvas/painting.ts
var tau = Math.PI * 2;
function trace(mark, open2) {
  const { type, points } = mark;
  const path = new Path2D();
  const [a, b] = points;
  if (type === "rect" || type === "ellipse" || type === "circle") {
    const { x, y, width, height } = bounds(points);
    if (type === "rect") path.rect(x, y, width, height);
    else path.ellipse(x + width / 2, y + height / 2, width / 2, height / 2, 0, 0, tau);
  } else if (type === "pin") {
    path.arc(a.x, a.y, Math.max(2, mark.width), 0, tau);
  } else {
    path.moveTo(a.x, a.y);
    for (const p of points.slice(1)) path.lineTo(p.x, p.y);
    if (type === "polygon" && !open2) path.closePath();
    if (type === "arrow" && b) {
      for (const p of wings(mark)) {
        path.moveTo(b.x, b.y);
        path.lineTo(p.x, p.y);
      }
    }
  }
  return path;
}
function dot(ctx, p, radius, fill, stroke, width) {
  ctx.beginPath();
  ctx.arc(p.x, p.y, radius, 0, tau);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = width;
  ctx.stroke();
}
function contrast(color) {
  const channel = (start) => {
    const v = Number.parseInt(color.slice(start, start + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5) > 0.179 ? "#000" : "#fff";
}
function label(ctx, image, mark, overlay) {
  const pos = badge(mark, image, overlay?.unit);
  const highlight = mark.id === overlay?.selected ? overlay.unit : 0;
  const { x, y, radius } = pos;
  if (highlight) dot(ctx, pos, radius + 3 * highlight, mark.color, contrast(mark.color), highlight);
  dot(ctx, pos, radius, mark.color, contrast(mark.color), radius * 0.11);
  ctx.font = `bold ${radius * 1.2}px sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = contrast(mark.color);
  ctx.fillText(String(mark.id), x, y + radius * 0.05, radius * 1.65);
}
function paint(ctx, image, marks, overlay) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, image.width, image.height);
  ctx.clip();
  ctx.drawImage(image, 0, 0);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const mark of overlay?.pending ? [...marks, overlay.pending] : marks) {
    const path = trace(mark, mark === overlay?.pending);
    if (overlay?.selected === mark.id) {
      ctx.save();
      ctx.globalAlpha = 0.25;
      ctx.strokeStyle = mark.color;
      ctx.lineWidth = mark.width + 8 * overlay.unit;
      ctx.stroke(path);
      if (["rect", "circle", "ellipse", "polygon"].includes(mark.type)) {
        ctx.fillStyle = mark.color;
        ctx.fill(path, "evenodd");
      }
      ctx.restore();
    }
    ctx.strokeStyle = contrast(mark.color);
    ctx.lineWidth = mark.width * 1.55;
    ctx.stroke(path);
    ctx.strokeStyle = mark.color;
    ctx.lineWidth = mark.width;
    ctx.stroke(path);
    if (mark.type === "pin") {
      ctx.fillStyle = mark.color;
      ctx.fill(path);
    }
  }
  for (const mark of marks) label(ctx, image, mark, overlay);
  ctx.restore();
  if (!overlay) return;
  const { unit, pending, selected } = overlay;
  const active = overlay.handles && marks.find((m) => m.id === selected);
  if (active) {
    for (const p of controls(active)) dot(ctx, p, 4.5 * unit, contrast(active.color), active.color, 2 * unit);
  }
  if (pending?.type === "polygon") {
    pending.points.forEach(
      (p, i) => dot(ctx, p, (i ? 4 : 6) * unit, pending.color, contrast(pending.color), 1.5 * unit)
    );
  }
}
function preview(canvas, frame, image, view, marks, selected, pending, handles) {
  if (!frame.width || !frame.height || !image.width) return;
  const ratio = Math.min(window.devicePixelRatio || 1, 4096 / Math.max(frame.width, frame.height));
  const width = Math.max(1, Math.round(frame.width * ratio)), height = Math.max(1, Math.round(frame.height * ratio));
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const transform = camera(image, frame, view);
  const origin = transform.screen({ x: 0, y: 0 });
  ctx.resetTransform();
  ctx.clearRect(0, 0, width, height);
  ctx.scale(width / frame.width, height / frame.height);
  ctx.translate(origin.x, origin.y);
  ctx.scale(transform.scale, transform.scale);
  paint(ctx, image, marks, { selected, pending, handles, unit: 1 / transform.scale });
}
async function encode(image, marks) {
  const canvas = document.createElement("canvas");
  canvas.width = image.width;
  canvas.height = image.height;
  try {
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas unavailable");
    paint(ctx, image, marks);
    return await new Promise((resolve, reject) => {
      canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("PNG encoding failed")), "image/png");
    });
  } finally {
    canvas.width = canvas.height = 0;
  }
}

// src/canvas/index.tsx
function point(target, event) {
  const rect = target.getBoundingClientRect();
  return { x: event.clientX - rect.left, y: event.clientY - rect.top };
}
var Canvas = React.forwardRef(function Canvas2(props, ref) {
  const {
    image,
    marks,
    tool,
    ink,
    selected,
    visible,
    nextId,
    view,
    focusRequest,
    onView,
    onSelect,
    onCreate,
    onChange,
    onPending,
    t
  } = props;
  const canvas = React.useRef(null);
  const gesture = React.useRef(null);
  const touches = React.useRef(/* @__PURE__ */ new Map());
  const [frame, setFrame] = React.useState({ width: 1, height: 1 });
  const [space, setSpace] = React.useState(false);
  const [error, setError] = React.useState(false);
  const [polygon, setPolygon] = React.useState(null);
  const [draft, setDraft] = React.useState(null);
  const [moving, setMoving] = React.useState(null);
  const transform = camera(image, frame, view);
  const current = marks.find((m) => m.id === selected);
  const pan = space || !visible || tool === "pan";
  React.useLayoutEffect(() => {
    const el = canvas.current;
    if (!el) return;
    function measure() {
      if (!el) return;
      const { width, height } = el.getBoundingClientRect();
      if (width && height) setFrame({ width, height });
    }
    function release() {
      setSpace(false);
    }
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    measure();
    window.addEventListener("blur", release);
    return () => {
      observer.disconnect();
      window.removeEventListener("blur", release);
    };
  }, []);
  React.useLayoutEffect(() => {
    if (!canvas.current) return;
    const items = moving ? marks.map((m) => m.id === moving.id ? moving : m) : marks;
    preview(
      canvas.current,
      frame,
      image,
      view,
      visible ? items : [],
      moving?.id ?? selected,
      visible ? polygon ?? draft : null,
      tool === "select"
    );
  }, [image, frame, marks, view, visible, moving, selected, polygon, draft, tool]);
  const lastFocus = React.useRef(null);
  React.useLayoutEffect(() => {
    if (lastFocus.current === focusRequest || frame.width <= 1) return;
    lastFocus.current = focusRequest;
    const mark = marks.find((m) => m.id === focusRequest?.id);
    if (mark) onView(focus(image, frame, view, mark));
  }, [focusRequest, image, frame, view, marks, onView]);
  React.useLayoutEffect(() => {
    const el = canvas.current;
    if (!el) return;
    function wheel(e) {
      if (!el) return;
      e.preventDefault();
      e.stopPropagation();
      if (gesture.current) return;
      const start = point(el, e);
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? frame.height : 1;
      const dx = unit * e.deltaX, dy = unit * e.deltaY;
      const end = e.shiftKey && !dx ? { x: start.x - dy, y: start.y } : { x: start.x - dx, y: start.y - dy };
      onView(
        e.ctrlKey || e.metaKey ? navigate(image, frame, view, start, start, Math.exp(-dy / 300)) : navigate(image, frame, view, start, end)
      );
    }
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
  }, [image, frame, view, onView]);
  function reset() {
    gesture.current = null;
    touches.current.clear();
    setDraft(null);
    setMoving(null);
    setPolygon(null);
    setError(false);
    onPending(false);
  }
  function finish(mark, min = 0.01) {
    if (!valid(mark, min)) {
      setError(true);
      if (mark.type !== "polygon") onPending(false);
      return;
    }
    reset();
    onCreate(mark);
  }
  React.useImperativeHandle(ref, () => ({
    focus: () => canvas.current?.focus({ preventScroll: true }),
    cancel: reset,
    finish() {
      if (polygon) finish(polygon);
    },
    undoPoint() {
      const previous = undoVertex(polygon);
      if (previous) {
        setPolygon(previous);
        setError(false);
      } else reset();
    },
    zoom(value) {
      if (typeof value === "number") onView({ zoom: value, x: 0, y: 0 });
      else onView(navigate(image, frame, view, center(frame), center(frame), value === "in" ? 1.25 : 0.8));
    },
    anchor(mark) {
      return transform.screen(mark.points[mark.points.length - 1]);
    }
  }));
  function down(e) {
    if (e.button !== 0 && e.button !== 1) return;
    const el = e.currentTarget, id2 = e.pointerId, start = point(el, e);
    if (gesture.current && (e.pointerType !== "touch" || touches.current.size !== 1)) return;
    e.preventDefault();
    el.focus({ preventScroll: true });
    el.setPointerCapture(id2);
    setError(false);
    if (e.pointerType === "touch") {
      touches.current.set(id2, start);
      if (touches.current.size === 2) {
        const [a, b] = [...touches.current.values()];
        setMoving(null);
        setDraft(null);
        onPending(!!polygon);
        gesture.current = { mode: "pinch", start: midpoint(a, b), span: Math.max(1, distance(a, b)), view };
        return;
      }
    }
    const p = transform.source(start), q = constrain(p, image);
    const tolerance = (e.pointerType === "touch" ? 12 : 7) / transform.scale;
    if (pan || e.button === 1) {
      gesture.current = { mode: "pan", id: id2, start, view, deselect: false };
      return;
    }
    if (tool === "select") {
      const handle = current ? handleAt(current, p, tolerance) : -1;
      const mark2 = handle >= 0 ? current : hit(marks, p, image, tolerance, 1 / transform.scale);
      if (mark2) {
        gesture.current = { mode: "edit", id: id2, start, mark: mark2, handle };
        onPending(true);
      } else gesture.current = { mode: "pan", id: id2, start, view, deselect: true };
      return;
    }
    if (distance(p, q) > 0) {
      gesture.current = { mode: "pan", id: id2, start, view, deselect: false };
      return;
    }
    const mark = { ...ink, type: tool, id: nextId, note: "", points: [q] };
    gesture.current = { mode: "create", id: id2, mark };
    onPending(true);
  }
  function motion(e, end) {
    const g = gesture.current;
    if (!g) return;
    const pos = point(e.currentTarget, e);
    if (g.mode === "pinch") {
      if (!touches.current.has(e.pointerId)) return;
      touches.current.set(e.pointerId, pos);
      const [a, b] = [...touches.current.values()];
      if (end) {
        touches.current.delete(e.pointerId);
        const [[id2, start]] = [...touches.current];
        gesture.current = { mode: "pan", id: id2, start, view, deselect: false };
      } else onView(navigate(image, frame, g.view, g.start, midpoint(a, b), distance(a, b) / g.span));
      return;
    }
    if (g.id !== e.pointerId) return;
    if (touches.current.has(g.id)) touches.current.set(g.id, pos);
    if (end) {
      gesture.current = null;
      touches.current.delete(g.id);
      setMoving(null);
      setDraft(null);
    }
    const touch = e.pointerType === "touch";
    const threshold = touch ? 6 : 2;
    if (g.mode === "pan") {
      if (end && g.deselect && distance(g.start, pos) < threshold) onSelect(null);
      else if (!end) onView(navigate(image, frame, g.view, g.start, pos));
      return;
    }
    const p = transform.source(pos);
    if (g.mode === "edit") {
      const delta = { x: (pos.x - g.start.x) / transform.scale, y: (pos.y - g.start.y) / transform.scale };
      const handle = controls(g.mark)[g.handle];
      const next = distance(pos, g.start) < threshold ? g.mark : handle ? resize(g.mark, g.handle, { x: handle.x + delta.x, y: handle.y + delta.y }, image) : move(g.mark, delta, image);
      if (!end) {
        setMoving(next);
        return;
      }
      onPending(false);
      onSelect(g.mark.id);
      if (next !== g.mark && valid(next)) onChange(next);
      return;
    }
    const mark = g.mark;
    if (mark.type === "polygon") {
      if (!end) return;
      onSelect(null);
      if (!polygon) {
        setPolygon(mark);
        return;
      }
      const points = vertex(polygon.points, mark.points[0], (touch ? 15 : 9) / transform.scale);
      if (points === "close") finish(polygon);
      else setPolygon({ ...polygon, points });
      return;
    }
    if (mark.type === "pen" && !end) {
      for (const sample of e.nativeEvent.getCoalescedEvents?.() ?? []) {
        g.mark = draw(g.mark, transform.source(point(e.currentTarget, sample)), image);
      }
    }
    g.mark = draw(g.mark, p, image);
    if (!end) {
      setDraft(g.mark);
      return;
    }
    finish(g.mark, Math.min(1, threshold / transform.scale));
  }
  function abort(e) {
    const g = gesture.current;
    if (!g || (g.mode === "pinch" ? !touches.current.has(e.pointerId) : g.id !== e.pointerId)) return;
    gesture.current = null;
    touches.current.clear();
    setMoving(null);
    setDraft(null);
    onPending(!!polygon);
  }
  return /* @__PURE__ */ React.createElement("div", { style: { position: "relative", width: "100%", height: "100%" } }, /* @__PURE__ */ React.createElement(
    "canvas",
    {
      ref: canvas,
      tabIndex: 0,
      "aria-label": `${t("viewport")} · ${t(tool)}`,
      style: {
        display: "block",
        width: "100%",
        height: "100%",
        touchAction: "none",
        userSelect: "none",
        cursor: pan ? "grab" : tool === "select" ? "default" : "crosshair"
      },
      onPointerDown: down,
      onPointerMove: (e) => motion(e, false),
      onPointerUp: (e) => motion(e, true),
      onPointerCancel: abort,
      onLostPointerCapture: abort,
      onKeyDown: (e) => {
        if (e.code === "Space" && !composing(e.nativeEvent) && !e.ctrlKey && !e.altKey && !e.metaKey) {
          e.preventDefault();
          e.stopPropagation();
          setSpace(true);
        }
      },
      onKeyUp: (e) => {
        if (e.code === "Space") setSpace(false);
      },
      onBlur: () => setSpace(false)
    }
  ), visible && error && /* @__PURE__ */ React.createElement(
    "div",
    {
      role: "status",
      style: {
        position: "absolute",
        inset: "auto 8px 8px",
        pointerEvents: "none",
        background: "var(--dsw-alias-bg-layer-1)",
        padding: "4px 8px",
        borderRadius: 6
      }
    },
    t("tooSmall")
  ));
});

// src/core/history.ts
function fresh(original, key) {
  return {
    schemaVersion: 1,
    original,
    key,
    nextId: 1,
    marks: [],
    general: "",
    view: { zoom: 0, x: 0, y: 0 },
    revision: 1,
    imported: 0,
    updated: Date.now()
  };
}
function edit(state, action) {
  const { draft, past, future } = state;
  const current = { marks: draft.marks, general: draft.general };
  if (action.type === "view") return { ...state, draft: { ...draft, view: action.view } };
  if (action.type === "imported")
    return { ...state, group: void 0, draft: { ...draft, imported: draft.revision } };
  const next = { ...draft, revision: draft.revision + 1 };
  if (action.type === "undo")
    return !past.length ? state : {
      past: past.slice(0, -1),
      future: [current, ...future],
      draft: { ...next, ...past.at(-1) }
    };
  if (action.type === "redo")
    return !future.length ? state : {
      past: [...past, current],
      future: future.slice(1),
      draft: { ...next, ...future[0] }
    };
  if (action.type === "put") {
    const mark = action.mark;
    if (mark.id === draft.nextId) {
      next.marks = [...draft.marks, mark];
      next.nextId++;
    } else if (draft.marks.some((m) => m.id === mark.id))
      next.marks = draft.marks.map((m) => m.id === mark.id ? mark : m);
    else return state;
  } else if (action.type === "clear") next.marks = [];
  else if (action.type === "delete") next.marks = current.marks.filter((m) => m.id !== action.id);
  else if (action.type === "general") next.general = action.text;
  const group = "group" in action ? action.group : void 0;
  return {
    draft: next,
    future: [],
    group,
    past: group && state.group === group ? past : [...past.slice(-79), current]
  };
}

// src/components/Toolbar.tsx
var React2 = __toESM(require("react"), 1);
var keys = {
  v: "select",
  r: "rect",
  c: "circle",
  e: "ellipse",
  p: "polygon",
  f: "pen",
  l: "line",
  a: "arrow",
  i: "pin",
  h: "pan"
};
var paths = {
  select: "M5 3l15 10-7 1-4 7z",
  rect: "M3 5h18v14H3z",
  circle: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0",
  ellipse: "M22 12a10 7 0 1 1-20 0 10 7 0 1 1 20 0",
  polygon: "M3 10l8-7 10 6-3 11H7z",
  pen: "M2 16C6 5 11 3 9 12S9 22 13 14s5-6 4-2-1 7 5 0",
  line: "M4 20L20 4",
  arrow: "M4 20L20 4M9 4h11v11",
  undo: "M9 5l-6 6 6 6M3 11h11q7 0 7 8",
  redo: "M15 5l6 6-6 6M21 11H10q-7 0-7 8",
  delete: "M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7",
  pin: "M12 22C9 18 5 13 5 9a7 7 0 1 1 14 0c0 4-4 9-7 13ZM15 9a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
  pan: "M7 12V5a1.5 1.5 0 0 1 3 0v5-7a1.5 1.5 0 0 1 3 0v7-5a1.5 1.5 0 0 1 3 0v6-3a1.5 1.5 0 0 1 3 0v7a7 7 0 0 1-13 4l-4-6c-1-2 1-3 3-1l2 2z",
  zoomOut: "M5 12h14",
  zoomIn: "M5 12h14M12 5v14",
  hide: "M2 12Q12-3 22 12Q12 27 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
  show: "M2 12Q12-3 22 12Q12 27 2 12ZM3 3l18 18"
};
function Icon({
  name,
  title,
  ...rest
}) {
  return /* @__PURE__ */ React2.createElement("button", { type: "button", "aria-label": title, title, ...rest }, /* @__PURE__ */ React2.createElement(
    "svg",
    {
      width: "17",
      height: "17",
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: 1.8,
      strokeLinecap: "round",
      strokeLinejoin: "round",
      "aria-hidden": "true"
    },
    /* @__PURE__ */ React2.createElement("path", { d: paths[name] })
  ));
}
var colors = ["#EF4444", "#F97316", "#EAB308", "#22C55E", "#3B82F6", "#A855F7", "#111827", "#FFFFFF"];
function Tools({
  t,
  tool,
  choose,
  ink,
  change,
  id: id2,
  disabled
}) {
  const [hex, setHex] = React2.useState(ink.color);
  React2.useEffect(() => setHex(ink.color), [ink.color, id2]);
  return /* @__PURE__ */ React2.createElement("fieldset", { className: "ml-tools", disabled, "aria-label": t("tools") }, /* @__PURE__ */ React2.createElement("div", { className: "ml-row" }, Object.entries(keys).map(([key, name]) => /* @__PURE__ */ React2.createElement(
    Icon,
    {
      key,
      name,
      title: `${t(name)} (${key.toUpperCase()})`,
      "aria-pressed": tool === name,
      onClick: () => choose(name)
    }
  ))), /* @__PURE__ */ React2.createElement("div", { className: "ml-row" }, /* @__PURE__ */ React2.createElement("small", null, id2 ? `${t("style")} #${id2}` : t("ink")), colors.map((color) => /* @__PURE__ */ React2.createElement(
    "button",
    {
      type: "button",
      key: color,
      className: "ml-dot",
      title: color,
      "aria-label": color,
      "aria-pressed": color === ink.color.toUpperCase(),
      onClick: () => change({ color, width: ink.width })
    },
    /* @__PURE__ */ React2.createElement("span", { style: { background: color } })
  )), /* @__PURE__ */ React2.createElement(
    "input",
    {
      type: "color",
      value: ink.color,
      title: t("custom"),
      "aria-label": t("custom"),
      onChange: (e) => change({ color: e.target.value, width: ink.width })
    }
  ), /* @__PURE__ */ React2.createElement(
    "input",
    {
      className: "ml-hex",
      value: hex,
      maxLength: 7,
      "aria-label": "HEX",
      onBlur: () => setHex(ink.color),
      onChange: (e) => {
        const v = e.target.value;
        setHex(v);
        if (/^#[0-9a-f]{6}$/i.test(v)) change({ color: v, width: ink.width });
      }
    }
  ), /* @__PURE__ */ React2.createElement("label", null, t("width"), " ", /* @__PURE__ */ React2.createElement(
    "select",
    {
      value: ink.width,
      onChange: (e) => change({ color: ink.color, width: Number(e.target.value) })
    },
    [.../* @__PURE__ */ new Set([1, 2, 3, 4, 5, 6, 8, 10, 12, 16, 20, 24, 32, 48, 64, ink.width])].sort((a, b) => a - b).map((w) => /* @__PURE__ */ React2.createElement("option", { key: w, value: w }, w, " px"))
  ))));
}

// src/components/Preview.tsx
var React3 = __toESM(require("react"), 1);

// src/export/limits.ts
function validateBatch(access, mode, existing, added) {
  if (!access.prompt || mode !== "text" && !access.upload) throw Error("denied");
  const limits = access.limits;
  if (!limits || mode === "text") return;
  if (added.some((b) => !limits.mediaTypes.includes(b.type))) throw Error("unsupported");
  if (existing.length + added.length > limits.maxImagesPerMessage) throw Error("tooMany");
  if (added.some((b) => b.size > limits.maxImageBytes)) throw Error("tooLarge");
  if ([...existing, ...added].reduce((n, b) => n + b.size, 0) > limits.maxMessageImageBytes)
    throw Error("totalLimit");
}

// src/export/protocol.ts
var exportCopy = {
  mlSource: ["源图", "Source"],
  mlOriginal: ["原图（未经标注）", "Original (unmarked)"],
  mlGuide: ["标注图", "Annotated guide"],
  mlOverlay: [
    "标注图上的图形和编号仅用于定位，不是原图内容。编号对应下方批注。",
    "Shapes and numbers on the guide locate the notes below. They are not part of the original image."
  ],
  mlGuideOnly: ["本次不添加原图。", "No original image is added with these notes."],
  mlTextOnly: ["本次仅添加文字，不添加图片。", "Text only. No image is added with these notes."],
  mlAxes: [
    "原图坐标：左上角为 (0, 0)，向右为 x 正方向，向下为 y 正方向。百分比分别相对原图宽、高。",
    "Source coordinates: (0, 0) at top left, x increases rightward and y downward. Percentages are of source width and height, respectively."
  ],
  mlGeneral: ["总体说明", "Overall notes"],
  mlMarks: ["逐条批注", "Annotations"],
  mlNote: ["批注", "Note"],
  mlEmpty: ["（未填写）", "(no text)"],
  mlNone: ["（无标记）", "(no marks)"],
  mlBox: ["范围（左上 → 右下）", "Bounds (top left → bottom right)"],
  mlCenter: ["圆心", "Center"],
  mlRadius: ["半径（宽、高占比）", "Radius (% of width, height)"],
  mlRadii: ["半径 (rx, ry)", "Radii (rx, ry)"],
  mlVertices: ["顶点（依次闭合）", "Vertices (closed in order)"],
  mlStroke: ["轨迹采样（起点 → 终点）", "Stroke samples (start → end)"],
  mlLine: ["端点", "Endpoints"],
  mlArrow: ["起点 → 箭头目标", "Start → arrow tip (target)"],
  mlPin: ["落点", "Pin location"]
};
function version(draft) {
  return `v${String(draft.revision).padStart(3, "0")}`;
}
function namesFor(draft, taken = [], reuse) {
  const used = new Set(taken.map((name2) => name2.toLowerCase()));
  const unique = (stem2, suffix) => {
    let name2 = stem2 + suffix;
    for (let i = 2; used.has(name2.toLowerCase()); i++) name2 = `${stem2}-${i}${suffix}`;
    used.add(name2.toLowerCase());
    return name2;
  };
  const name = draft.original.name.split(/[/\\]/).pop()?.trim() || "image";
  const safe = name.replace(/[\r\n\t:*?"<>|]/g, "_");
  const ext = safe.lastIndexOf(".") > 0 ? safe.slice(safe.lastIndexOf(".")) : "";
  const stem = safe.slice(0, safe.length - ext.length);
  const originalName = reuse ? reuse.name : unique(stem, ext);
  const guideName = unique(`${stem}-marklens`, `-${version(draft)}.png`);
  return { originalName, guideName };
}
function position(mark, size, t) {
  const { points, type } = mark;
  const [a, b] = points;
  const px = (value) => Number(value.toFixed(2));
  const pct = (value, span) => `${Number((value * 100 / span).toFixed(4))}%`;
  const ratio = (x, y) => `(${pct(x, size.width)}, ${pct(y, size.height)})`;
  const point2 = ({ x, y }) => `(${px(x)}, ${px(y)}) px ${ratio(x, y)}`;
  const box = () => {
    let left = a.x, right = a.x, top = a.y, bottom = a.y;
    for (const { x, y } of points) {
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }
    return `${t("mlBox")}: ${point2({ x: left, y: top })} → ${point2({ x: right, y: bottom })}`;
  };
  switch (type) {
    case "rect":
      return box();
    case "circle":
    case "ellipse": {
      const center2 = point2({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
      const rx = Math.abs(a.x - b.x) / 2, ry = Math.abs(a.y - b.y) / 2;
      const radii = type === "circle" ? `${t("mlRadius")}: ${px(rx)} px ${ratio(rx, rx)}` : `${t("mlRadii")}: ${point2({ x: rx, y: ry })}`;
      return `${t("mlCenter")}: ${center2}; ${radii}`;
    }
    case "polygon":
      return `${t("mlVertices")}: ${points.map(point2).join(" → ")}`;
    case "pen": {
      const count = Math.min(points.length, 8);
      const samples = Array.from(
        { length: count },
        (_, i) => point2(points[Math.round(i * (points.length - 1) / Math.max(1, count - 1))])
      );
      return `${box()}; ${t("mlStroke")}: ${samples.join(" → ")}`;
    }
    case "line":
    case "arrow":
      return `${t(type === "line" ? "mlLine" : "mlArrow")}: ${point2(a)} → ${point2(b)}`;
    case "pin":
      return `${t("mlPin")}: ${point2(a)}`;
  }
}
function plan(draft, mode, t, names = namesFor(draft)) {
  const { originalName, guideName } = names;
  const { width, height } = draft.original;
  const note = (value) => (value || t("mlEmpty")).replace(/\r\n?/g, "\n").replace(/^/gm, "  ");
  const lines = [`MarkLens v1 · ${version(draft)}`, `${t("mlSource")}: ${width} × ${height} px`];
  if (mode === "text") {
    lines.push(`${JSON.stringify(originalName)} · ${t("mlTextOnly")}`);
  } else {
    if (mode === "full") lines.push(`${t("mlOriginal")}: ${JSON.stringify(originalName)}`);
    lines.push(`${t("mlGuide")}: ${JSON.stringify(guideName)}`);
    if (mode === "guide") lines.push(t("mlGuideOnly"));
    lines.push(t("mlOverlay"));
  }
  lines.push(t("mlAxes"), "", `${t("mlGeneral")}:`, note(draft.general), "", `${t("mlMarks")}:`);
  if (!draft.marks.length) lines.push(t("mlNone"));
  for (const mark of draft.marks) {
    lines.push(
      `#${mark.id} · ${t(mark.type)} · ${mark.color}`,
      position(mark, draft.original, t),
      `${t("mlNote")}:`,
      note(mark.note),
      ""
    );
  }
  if (lines.at(-1) === "") lines.pop();
  return { text: lines.join("\n"), guideName, originalName };
}

// src/export/index.ts
var imageTypes = /* @__PURE__ */ new Set(["image/png", "image/jpeg", "image/webp", "image/gif"]);
var attachedHashes = /* @__PURE__ */ new WeakMap();
var ImportError = class extends Error {
};
function check(value, reason2) {
  if (!value) throw new ImportError(reason2);
}
function hostCall(run) {
  try {
    return run();
  } catch (error) {
    if (error instanceof ImportError) throw error;
    throw new Error("failed", { cause: error });
  }
}
function prepare(ctx, draft, mode, signal) {
  return hostCall(() => {
    const { sessionId, blob, draftId, hash } = draft.original;
    check(
      typeof ctx?.sidebarRight?.mounted?.getSnapshot === "function" && typeof ctx.sessions?.binding === "function" && typeof ctx.get === "function",
      "unsupported"
    );
    const active = () => !signal.aborted && ctx.sidebarRight.mounted.getSnapshot() === sessionId;
    check(active(), "stale");
    const binding = ctx.sessions.binding(sessionId);
    check(binding?.sessionId === sessionId && binding.ctx, "stale");
    const owner = ctx.get("conversation");
    const hub = owner?.input;
    check(
      typeof hub?.for === "function" && typeof hub.requestDraftInitialization === "function",
      "unsupported"
    );
    const input = hub.for(binding.ctx);
    check(
      typeof input?.state?.getSnapshot === "function" && typeof input.canInsertReferences === "function",
      "unsupported"
    );
    const snapshot = () => input.state.getSnapshot();
    const initial = snapshot();
    check(Array.isArray(initial?.attachmentIds) && Number.isInteger(initial.draftRev), "unsupported");
    const revision = initial.draftRev;
    const ids = [...initial.attachmentIds];
    const guard = (expected) => {
      check(
        active() && ctx.sessions.binding(sessionId) === binding && ctx.get("conversation")?.input === hub && hub.for(binding.ctx) === input,
        "stale"
      );
      const now = snapshot();
      check(now.phase === "plain" && input.canInsertReferences(), "busy");
      check(
        now.draftRev === revision && now.attachmentIds.length === expected.length && expected.every((id2, i) => now.attachmentIds[i] === id2),
        "stale"
      );
    };
    guard(ids);
    let existing = [];
    if (mode !== "text") {
      check(
        typeof File === "function" && typeof owner.createDrafts === "function" && typeof owner.resolveDraftAttachments === "function" && typeof owner.releaseDraftAttachments === "function" && typeof input.addAttachments === "function" && typeof input.removeAttachment === "function" && typeof binding.session?.getSnapshot === "function",
        "unsupported"
      );
      existing = owner.resolveDraftAttachments(ids);
      check(existing.length === ids.length && existing.every((a, i) => a.id === ids[i]), "stale");
    }
    if (mode === "full") check(imageTypes.has(blob.type) && blob.size > 0, "unsupported");
    const reuse = mode === "full" ? existing.find(
      (a) => a.kind === "image" && (a.id === draftId || a.file === blob || hash && attachedHashes.get(a.file) === hash)
    ) : void 0;
    const names = namesFor(
      draft,
      existing.map((a) => a.file.name),
      reuse?.file
    );
    let used = false;
    return {
      ...names,
      reuse: Boolean(reuse),
      validate(access, guide) {
        guard(ids);
        const files = existing.filter((a) => a.kind === "image").map((a) => a.file);
        const added = mode === "full" && !reuse ? [blob] : [];
        if (guide) added.push(guide);
        validateBatch(access, mode, files, added);
      },
      commit(guide, text, guideName) {
        hostCall(() => {
          check(!used, "stale");
          used = true;
          guard(ids);
          check(text.trim(), "failed");
          const created = [];
          try {
            if (mode !== "text") {
              check(guide && guide.size > 0 && guide.type === "image/png", "failed");
              check(guideName === names.guideName, "stale");
              const current = owner.resolveDraftAttachments(ids);
              check(
                existing.every((a, i) => current[i]?.id === a.id && current[i].file === a.file),
                "stale"
              );
              const ordinary = binding.session.getSnapshot().subagent === null;
              const stage = (file) => {
                const batch = owner.createDrafts(sessionId, [file], ordinary);
                created.push(...batch);
                check(batch.length === 1 && batch[0].kind === "image", "unsupported");
                guard(ids);
              };
              if (mode === "full" && !reuse) {
                const file = new File([blob], names.originalName, { type: blob.type });
                attachedHashes.set(file, hash);
                stage(file);
              }
              stage(new File([guide], guideName, { type: "image/png" }));
              const added = created.map((a) => a.id);
              check(input.addAttachments(added), "busy");
              guard([...ids, ...added]);
            }
            const result = hub.requestDraftInitialization(binding, {
              prompt: text,
              whenDraftExists: "append"
            });
            check(result === "applied", "busy");
          } catch (error) {
            for (const item of created) {
              try {
                if (snapshot().attachmentIds.includes(item.id) && !input.removeAttachment(item.id)) continue;
                owner.releaseDraftAttachments([item]);
              } catch {
              }
            }
            throw error;
          }
        });
      }
    };
  });
}

// src/components/Preview.tsx
function reason(e) {
  return e instanceof Error && ["busy", "stale", "unsupported", "tooLarge", "tooMany", "denied", "totalLimit"].includes(e.message) ? e.message : "failed";
}
function useURL(blob) {
  const [url, set] = React3.useState("");
  React3.useEffect(() => {
    if (!blob) {
      set("");
      return;
    }
    const value = URL.createObjectURL(blob);
    set(value);
    return () => URL.revokeObjectURL(value);
  }, [blob]);
  return url;
}
function Preview(props) {
  const [mode, choose] = React3.useState("full");
  return /* @__PURE__ */ React3.createElement("section", { className: "ml-preview" }, /* @__PURE__ */ React3.createElement("div", { className: "ml-row" }, /* @__PURE__ */ React3.createElement("button", { type: "button", onClick: props.back }, "‹ ", props.t("back")), /* @__PURE__ */ React3.createElement("select", { "aria-label": props.t("mode"), value: mode, onChange: (e) => choose(e.target.value) }, ["full", "guide", "text"].map((m) => /* @__PURE__ */ React3.createElement("option", { key: m, value: m }, props.t(m))))), /* @__PURE__ */ React3.createElement(Review, { ...props, mode, key: mode }));
}
function Review({ access, ctx, draft, image, signal, t, back, done, mode }) {
  const [result, set] = React3.useState();
  const [status, say] = React3.useState("");
  const [attempt, retry] = React3.useReducer((n) => n + 1, 0);
  const area = React3.useRef(null);
  const originalURL = useURL(mode === "full" ? draft.original.blob : null);
  const guideURL = useURL(result?.guide);
  React3.useEffect(() => {
    const abort = new AbortController();
    const stop = () => abort.abort();
    if (signal.aborted) return;
    signal.addEventListener("abort", stop);
    set(void 0);
    say("");
    async function generate() {
      let txn2, error2 = "", guide2 = null;
      try {
        const original = mode === "full" ? await withAttachment(ctx, draft.original, abort.signal) : draft.original;
        txn2 = prepare(ctx, { ...draft, original }, mode, abort.signal);
      } catch (e) {
        error2 = reason(e);
      }
      const preview3 = plan(draft, mode, t, txn2);
      if (mode !== "text" && !abort.signal.aborted) {
        try {
          guide2 = await encode(image, draft.marks);
        } catch {
          error2 = "failed";
          txn2 = void 0;
        }
      }
      try {
        txn2?.validate(access, guide2);
      } catch (e) {
        error2 = reason(e);
        txn2 = void 0;
      }
      if (!abort.signal.aborted) set({ txn: txn2, error: error2, guide: guide2, preview: preview3 });
    }
    void generate();
    return () => {
      stop();
      signal.removeEventListener("abort", stop);
    };
  }, [signal, ctx, draft, mode, t, image, attempt, access]);
  if (!result) return /* @__PURE__ */ React3.createElement("progress", { "aria-label": t("loading") });
  const { guide, txn, preview: preview2, error } = result;
  const duplicate = draft.imported === draft.revision;
  function commit() {
    if (!txn || signal.aborted) return;
    try {
      txn.validate(access, guide);
      txn.commit(guide, preview2.text, preview2.guideName);
    } catch (e) {
      set({ preview: preview2, guide, txn: void 0, error: reason(e) });
      return;
    }
    done();
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(preview2.text);
      say("copied");
    } catch {
      area.current?.focus();
      area.current?.select();
      say("manual");
    }
  }
  return /* @__PURE__ */ React3.createElement(React3.Fragment, null, /* @__PURE__ */ React3.createElement("div", { className: "ml-figures" }, mode === "full" && originalURL && /* @__PURE__ */ React3.createElement("figure", null, /* @__PURE__ */ React3.createElement("img", { src: originalURL, alt: t("mlOriginal") }), /* @__PURE__ */ React3.createElement("figcaption", null, txn?.reuse && `${t("reuse")} · `, preview2.originalName)), mode !== "text" && guideURL && /* @__PURE__ */ React3.createElement("figure", null, /* @__PURE__ */ React3.createElement("img", { src: guideURL, alt: t("mlGuide") }), /* @__PURE__ */ React3.createElement("figcaption", null, preview2.guideName))), /* @__PURE__ */ React3.createElement("textarea", { ref: area, "aria-label": t("notes"), readOnly: true, rows: 9, value: preview2.text }), /* @__PURE__ */ React3.createElement("div", { className: "ml-row" }, /* @__PURE__ */ React3.createElement("button", { type: "button", onClick: copy }, t("copy")), guideURL && /* @__PURE__ */ React3.createElement("a", { href: guideURL, download: preview2.guideName }, t("download")), /* @__PURE__ */ React3.createElement("small", { role: "status" }, status && t(status))), error && /* @__PURE__ */ React3.createElement("div", { role: "alert" }, t(error), " ", /* @__PURE__ */ React3.createElement("button", { type: "button", onClick: retry }, t("retry"))), duplicate && /* @__PURE__ */ React3.createElement("strong", null, t("duplicate")), /* @__PURE__ */ React3.createElement("small", null, t("warning")), /* @__PURE__ */ React3.createElement("div", { className: "ml-row" }, /* @__PURE__ */ React3.createElement("button", { type: "button", onClick: back }, t("cancel")), /* @__PURE__ */ React3.createElement("button", { type: "button", className: "ml-primary ml-grow", disabled: !txn, onClick: commit }, t(duplicate ? "again" : "insert"))));
}

// src/components/Editor.tsx
function Editor(props) {
  const { controller, docKey, signal, t, tabId } = props;
  const original = React4.useRef(props.original).current;
  const [ready, set] = React4.useState();
  const [error, fail] = React4.useState("");
  const [attempt, retry] = React4.useReducer((n) => n + 1, 0);
  React4.useEffect(() => {
    const detach = controller.attach(docKey, original.sessionId, tabId);
    let live = true, image;
    async function load() {
      fail("");
      const stored = await controller.restore(docKey).catch(() => {
        throw Error("recoverError");
      });
      if (!live || signal.aborted) return;
      const draft = stored ? { ...stored, original } : fresh(original, docKey);
      const bitmap = await createImageBitmap(original.blob);
      if (!live || signal.aborted) return bitmap.close();
      if (bitmap.width !== original.width || bitmap.height !== original.height) {
        bitmap.close();
        throw Error("size");
      }
      image = bitmap;
      if (!stored) controller.queue(draft);
      set({ image, draft });
    }
    void load().catch((e) => {
      if (live) fail(e.message === "recoverError" ? "recoverError" : "loadError");
    });
    return () => {
      live = false;
      detach();
      image?.close();
    };
  }, [attempt, controller, docKey, signal, original, tabId]);
  if (error)
    return /* @__PURE__ */ React4.createElement("div", { role: "alert" }, t(error), " ", /* @__PURE__ */ React4.createElement("button", { type: "button", onClick: retry }, t("retry")), error === "recoverError" && /* @__PURE__ */ React4.createElement(
      "button",
      {
        type: "button",
        onClick: () => {
          controller.temporary(docKey);
          retry();
        }
      },
      t("temporary")
    ));
  if (!ready)
    return /* @__PURE__ */ React4.createElement("div", { role: "status" }, t("loading"), /* @__PURE__ */ React4.createElement("progress", null));
  return /* @__PURE__ */ React4.createElement(Workspace, { ...props, ...ready });
}
function Workspace({
  controller,
  access,
  signal,
  visible,
  image,
  t,
  draft: initial
}) {
  const timeline = React4.useRef({ past: [], future: [], draft: initial });
  const [history, setHistory] = React4.useState(timeline.current);
  const { draft, past, future } = history;
  const { marks, view, original } = draft;
  const [tool, setTool] = React4.useState("rect");
  const [ink, setInk] = React4.useState({
    color: colors[0],
    width: Math.max(2, Math.min(64, Math.round(Math.max(image.width, image.height) / 400)))
  });
  const [request, select] = React4.useState(() => selection(null));
  const selected = request.id;
  const [pending, plot] = React4.useState(false);
  const [shown, show] = React4.useState(true);
  const [focusRequest, focus2] = React4.useState(null);
  const [inline, pop] = React4.useState(false);
  const [preview2, review] = React4.useState(false);
  const [message, say] = React4.useState("");
  const [expanded, expand] = React4.useState(true);
  const [height, resize2] = React4.useState(134);
  const group = React4.useRef(0);
  const canvas = React4.useRef(null);
  const list = React4.useRef(null);
  const drag = React4.useRef(null);
  const current = marks.find((m) => m.id === selected);
  const status = React4.useSyncExternalStore(controller.subscribe, () => controller.status(draft.key));
  const polygon = pending && tool === "polygon";
  React4.useEffect(() => {
    if (!visible) {
      review(false);
      void controller.flush(draft.key);
    }
  }, [visible, controller, draft.key]);
  React4.useLayoutEffect(() => {
    const row = list.current?.querySelector('[aria-current="true"]');
    if (!row || !list.current) return;
    const parent = list.current;
    parent.scrollTop = revealRow(row.offsetTop, row.offsetHeight, parent.scrollTop, parent.clientHeight);
  }, [request, expanded, height, marks.length, preview2]);
  function apply(action) {
    const next = edit(timeline.current, action);
    if (next === timeline.current) return;
    next.draft.updated = Date.now();
    timeline.current = next;
    setHistory(next);
    controller.queue(next.draft, action.type === "view" ? 250 : "group" in action && action.group ? 800 : 0);
    if (action.type !== "view") say("");
  }
  function choose(value) {
    if (pending) return;
    show(true);
    setTool(value);
    select(selectForTool(value, selected));
    pop(false);
  }
  function pick(id2) {
    select(selection(id2));
    pop(false);
    if (id2 !== null) expand(true);
  }
  function put(mark) {
    apply({ type: "put", mark });
  }
  function changeText(mark, note) {
    apply({ type: "put", mark: { ...mark, note }, group: `${mark.id}:${group.current}` });
  }
  function remove(id2) {
    apply({ type: "delete", id: id2 });
    pick(null);
  }
  function travel(type) {
    if (pending) {
      if (type === "undo") canvas.current?.undoPoint();
      return;
    }
    apply({ type });
    pick(null);
  }
  function closeNote() {
    pop(false);
    canvas.current?.focus();
  }
  function keydown(e) {
    if (composing(e.nativeEvent) || e.altKey || e.defaultPrevented || e.target.closest("textarea,input,select,[contenteditable=true]"))
      return;
    const key = e.key.toLowerCase();
    if (e.ctrlKey || e.metaKey) {
      if (key === "z") travel(e.shiftKey ? "redo" : "undo");
      else if (key === "0") canvas.current?.zoom(0);
      else return;
    } else if (key === "escape") {
      canvas.current?.cancel();
      pick(null);
    } else if (key === "delete" && current && !pending) remove(current.id);
    else if (key === "enter" && polygon && e.target.tagName !== "BUTTON")
      canvas.current?.finish();
    else if (keys[key]) choose(keys[key]);
    else return;
    e.preventDefault();
    e.stopPropagation();
  }
  const hint = tool === "polygon" ? "polygonHint" : tool === "select" ? "selectHint" : tool === "pin" ? "pinHint" : tool === "pan" ? "panHint" : "drawHint";
  if (preview2 && visible)
    return /* @__PURE__ */ React4.createElement(
      Preview,
      {
        access,
        ctx: controller.ctx,
        draft,
        image,
        signal,
        t,
        back: () => review(false),
        done: () => {
          apply({ type: "imported" });
          say("success");
          review(false);
        }
      }
    );
  return /* @__PURE__ */ React4.createElement("div", { className: "ml-body", onKeyDown: keydown }, /* @__PURE__ */ React4.createElement("div", { className: "ml-row" }, /* @__PURE__ */ React4.createElement("strong", { className: "ml-name ml-grow", title: original.name }, original.name), /* @__PURE__ */ React4.createElement("small", null, image.width, " × ", image.height), /* @__PURE__ */ React4.createElement("small", { role: "status" }, t(controller.isTemporary(draft.key) ? "temporaryWarning" : status)), status === "storageError" && !controller.isTemporary(draft.key) && /* @__PURE__ */ React4.createElement("button", { type: "button", onClick: () => void controller.flush(draft.key) }, t("retry"))), /* @__PURE__ */ React4.createElement(
    Tools,
    {
      tool,
      choose,
      ink: current ?? ink,
      id: current?.id,
      t,
      disabled: pending,
      change: (next) => current ? put({ ...current, ...next }) : setInk(next)
    }
  ), /* @__PURE__ */ React4.createElement("div", { className: "ml-row" }, /* @__PURE__ */ React4.createElement(
    Icon,
    {
      name: "undo",
      title: t("undo"),
      disabled: !pending && !past.length,
      onClick: () => travel("undo")
    }
  ), /* @__PURE__ */ React4.createElement(
    Icon,
    {
      name: "redo",
      title: t("redo"),
      disabled: pending || !future.length,
      onClick: () => travel("redo")
    }
  ), /* @__PURE__ */ React4.createElement(
    Icon,
    {
      name: "delete",
      title: t("delete"),
      disabled: pending || !current,
      onClick: () => current && remove(current.id)
    }
  ), /* @__PURE__ */ React4.createElement(
    "button",
    {
      type: "button",
      disabled: pending || !marks.length,
      onClick: () => {
        if (window.confirm(t("confirmClear"))) {
          apply({ type: "clear" });
          pick(null);
        }
      }
    },
    t("clear")
  ), /* @__PURE__ */ React4.createElement(
    Icon,
    {
      name: shown ? "hide" : "show",
      title: t(shown ? "hide" : "show"),
      "aria-pressed": !shown,
      disabled: pending,
      onClick: () => {
        show(!shown);
        pick(null);
      }
    }
  ), /* @__PURE__ */ React4.createElement("span", { className: "ml-grow" }), /* @__PURE__ */ React4.createElement(Icon, { name: "zoomOut", title: t("zoomOut"), onClick: () => canvas.current?.zoom("out") }), /* @__PURE__ */ React4.createElement("button", { type: "button", title: t("actual"), onClick: () => canvas.current?.zoom(1) }, "1:1"), /* @__PURE__ */ React4.createElement(Icon, { name: "zoomIn", title: t("zoomIn"), onClick: () => canvas.current?.zoom("in") }), /* @__PURE__ */ React4.createElement("button", { type: "button", "aria-pressed": !view.zoom, onClick: () => canvas.current?.zoom(0) }, t("fit"))), /* @__PURE__ */ React4.createElement("div", { className: "ml-row" }, /* @__PURE__ */ React4.createElement("small", { className: "ml-grow" }, shown ? `${t(tool)} · ${t(hint)}` : t("mlOriginal")), polygon && /* @__PURE__ */ React4.createElement(React4.Fragment, null, /* @__PURE__ */ React4.createElement("button", { type: "button", onClick: () => canvas.current?.finish() }, t("finish")), /* @__PURE__ */ React4.createElement("button", { type: "button", onClick: () => canvas.current?.cancel() }, t("cancel")))), /* @__PURE__ */ React4.createElement(
    "div",
    {
      className: "ml-viewport",
      onPointerDownCapture: (e) => {
        if (e.target.tagName === "CANVAS") pop(false);
      }
    },
    /* @__PURE__ */ React4.createElement(
      Canvas,
      {
        ref: canvas,
        image,
        tool,
        marks,
        ink,
        view,
        selected,
        nextId: draft.nextId,
        t,
        focusRequest,
        onPending: (value) => {
          controller.drawing(draft.key, value);
          plot(value);
        },
        onView: (value) => apply({ type: "view", view: value }),
        onSelect: pick,
        visible: shown,
        onTool: choose,
        onCreate: (mark) => {
          put(mark);
          pick(mark.id);
          pop(true);
        },
        onChange: put
      }
    ),
    current && inline && /* @__PURE__ */ React4.createElement(
      Inline,
      {
        key: current.id,
        mark: current,
        canvas,
        t,
        view,
        start: () => group.current++,
        onText: (v) => changeText(current, v),
        close: closeNote
      }
    )
  ), /* @__PURE__ */ React4.createElement(
    "div",
    {
      className: "ml-split",
      role: "separator",
      "aria-label": t("resize"),
      "aria-valuenow": height,
      "aria-valuemin": listMinimum,
      "aria-valuemax": listMaximum,
      tabIndex: 0,
      onPointerDown: (e) => {
        drag.current = { y: e.clientY, h: height };
        e.currentTarget.setPointerCapture(e.pointerId);
        expand(true);
      },
      onPointerMove: (e) => {
        if (drag.current) resize2(listHeight(drag.current.h + drag.current.y - e.clientY));
      },
      onLostPointerCapture: () => {
        drag.current = null;
      },
      onKeyDown: (e) => {
        if (["ArrowUp", "ArrowDown"].includes(e.key)) {
          e.preventDefault();
          resize2(listHeight(height + (e.key === "ArrowUp" ? 16 : -16)));
        }
      }
    }
  ), /* @__PURE__ */ React4.createElement("div", { className: "ml-row" }, /* @__PURE__ */ React4.createElement("button", { type: "button", "aria-expanded": expanded, onClick: () => expand(!expanded) }, t("notes"), " (", marks.length, ") ", expanded ? "⌃" : "⌄"), current && /* @__PURE__ */ React4.createElement(
    "button",
    {
      type: "button",
      disabled: pending,
      onClick: () => {
        setTool("select");
        pop(false);
        show(true);
        focus2({ id: current.id });
      }
    },
    t("style"),
    " #",
    current.id
  )), expanded && marks.length > 0 && /* @__PURE__ */ React4.createElement("div", { className: "ml-list", ref: list, style: { height } }, marks.map((mark) => /* @__PURE__ */ React4.createElement("div", { className: "ml-item", key: mark.id, "aria-current": mark.id === selected }, /* @__PURE__ */ React4.createElement(
    "button",
    {
      type: "button",
      disabled: pending,
      onClick: () => {
        pick(mark.id);
        setTool("select");
        show(true);
        focus2({ id: mark.id });
      }
    },
    /* @__PURE__ */ React4.createElement("span", { className: "ml-chip", style: { background: mark.color } }),
    " #",
    mark.id,
    " ",
    t(mark.type)
  ), mark.id === selected ? /* @__PURE__ */ React4.createElement(
    "textarea",
    {
      "aria-label": `${t("notes")} #${mark.id}`,
      value: mark.note,
      rows: 2,
      placeholder: t("note"),
      onFocus: () => {
        pop(false);
        group.current++;
      },
      onChange: (e) => changeText(mark, e.target.value)
    }
  ) : /* @__PURE__ */ React4.createElement(
    "button",
    {
      type: "button",
      className: "ml-excerpt",
      disabled: pending,
      onClick: () => {
        pick(mark.id);
        setTool("select");
        show(true);
        focus2({ id: mark.id });
      }
    },
    mark.note || t("empty")
  ), /* @__PURE__ */ React4.createElement(
    Icon,
    {
      name: "delete",
      disabled: pending,
      title: `${t("delete")} #${mark.id}`,
      onClick: () => remove(mark.id)
    }
  )))), /* @__PURE__ */ React4.createElement(
    "textarea",
    {
      "aria-label": t("general"),
      rows: 2,
      placeholder: t("general"),
      value: draft.general,
      onFocus: () => {
        group.current++;
        pop(false);
      },
      onChange: (e) => apply({ type: "general", text: e.target.value, group: `general:${group.current}` })
    }
  ), /* @__PURE__ */ React4.createElement("div", { className: "ml-row ml-footer" }, /* @__PURE__ */ React4.createElement("small", { className: "ml-grow", role: "status" }, t(message || "privacy")), /* @__PURE__ */ React4.createElement(
    "button",
    {
      type: "button",
      className: "ml-primary",
      disabled: pending || !marks.length && !draft.general.trim(),
      onClick: () => {
        pop(false);
        focus2(null);
        review(true);
      }
    },
    t("preview"),
    " ›"
  )));
}
function Inline({
  canvas,
  mark,
  view,
  t,
  start,
  onText,
  close
}) {
  const box = React4.useRef(null);
  React4.useLayoutEffect(() => {
    const node = box.current, parent = node?.parentElement;
    if (!node || !parent) return;
    const position2 = () => {
      const p = canvas.current?.anchor(mark);
      if (!p) return;
      const y = p.y + node.offsetHeight + 10 > parent.clientHeight ? p.y - node.offsetHeight - 10 : p.y + 10;
      node.style.left = `${Math.max(4, Math.min(parent.clientWidth - node.offsetWidth - 4, p.x + 8))}px`;
      node.style.top = `${Math.max(4, Math.min(parent.clientHeight - node.offsetHeight - 4, y))}px`;
    };
    position2();
    const observer = new ResizeObserver(position2);
    observer.observe(parent);
    observer.observe(node);
    return () => observer.disconnect();
  }, [mark, view, canvas]);
  return /* @__PURE__ */ React4.createElement("div", { className: "ml-inline", ref: box }, /* @__PURE__ */ React4.createElement(
    "textarea",
    {
      autoFocus: true,
      rows: 2,
      "aria-label": `${t("notes")} #${mark.id}`,
      value: mark.note,
      placeholder: t("note"),
      onFocus: start,
      onChange: (e) => onText(e.target.value),
      onKeyDown: (e) => {
        e.stopPropagation();
        if (!composing(e.nativeEvent) && (e.key === "Escape" || e.key === "Enter" && !e.shiftKey)) {
          e.preventDefault();
          close();
        }
      }
    }
  ), /* @__PURE__ */ React4.createElement("div", { className: "ml-row" }, /* @__PURE__ */ React4.createElement("small", { className: "ml-grow" }, "#", mark.id, " ", t(mark.type)), /* @__PURE__ */ React4.createElement("button", { type: "button", onClick: close }, t(mark.note ? "finish" : "skip"))));
}

// src/i18n.ts
var pairs = {
  ...exportCopy,
  open: ["用 MarkLens 批注", "Annotate with MarkLens"],
  annotate: ["批注", "Annotate"],
  library: ["图片与草稿", "Images & drafts"],
  confirmTarget: [
    "图片菜单未提供来源会话。将此图保存到以下主会话的本地批注草稿，并以它作为导入目标？",
    "This image menu did not identify its source session. Save locally and target imports to this main session?"
  ],
  openError: ["请回到原会话重试。", "Retry in the original session."],
  loadError: [
    "无法打开图片。请重新打开预览，或从消息框旁的 MarkLens 恢复草稿。",
    "Cannot open image. Reopen the preview or recover from MarkLens by the composer."
  ],
  size: ["图片超过 32 MiB 或 3200 万像素。", "Over 32 MiB or 32 megapixels."],
  loading: ["正在读取图片…", "Loading image…"],
  retry: ["重试", "Retry"],
  confirmClose: ["仍要关闭此标签？", "Close this tab anyway?"],
  unfinished: [
    "正在绘制的图形尚未完成，不会随已完成的批注保存。",
    "The unfinished shape will not be saved with the completed notes."
  ],
  closing: [
    "正在保存最近的修改。关闭标签后请在 MarkLens 草稿列表检查保存结果。",
    "Saving recent edits. Check the MarkLens draft list after closing."
  ],
  closeFailed: [
    "保存失败。可在本页 MarkLens 草稿列表重新打开，刷新或退出前请先导出。",
    "Save failed. Reopen from MarkLens on this page and export before reloading or exiting."
  ],
  unsaved: ["未保存", "Unsaved"],
  saved: ["已在本机保存", "Saved locally"],
  saving: ["正在保存，请勿关闭", "Saving. Keep open."],
  storageError: [
    "无法保存，请勿关闭。检查浏览器存储空间后重试。",
    "Not saved. Keep open and check browser storage."
  ],
  temporary: ["仅本页临时编辑（不覆盖旧草稿）", "Edit in memory only (keep old draft)"],
  temporaryWarning: ["临时编辑，刷新前请导出。", "Temporary edits. Export before reloading."],
  deleteTemporary: [
    "丢弃本页临时副本？不删除已有本地草稿。",
    "Discard temporary copy? Stored draft will not be deleted."
  ],
  recoverError: [
    "无法读取本地草稿，请检查浏览器存储权限。",
    "Could not read local drafts. Check browser storage permissions."
  ],
  deleteDraft: ["永久删除此本地草稿和缓存图片？", "Delete this local draft and cached image?"],
  closeFirst: ["请先关闭对应的编辑标签。", "Close the matching editor tab first."],
  select: ["选择", "Select"],
  pan: ["平移", "Pan"],
  rect: ["矩形", "Rectangle"],
  circle: ["正圆", "Circle"],
  ellipse: ["椭圆", "Ellipse"],
  polygon: ["多边形", "Polygon"],
  pen: ["手绘", "Freehand"],
  line: ["直线", "Line"],
  arrow: ["箭头", "Arrow"],
  pin: ["图钉", "Pin"],
  tools: ["标注工具", "Drawing tools"],
  undo: ["撤销", "Undo"],
  redo: ["重做", "Redo"],
  delete: ["删除标注", "Delete mark"],
  clear: ["清空", "Clear"],
  confirmClear: ["清除所有标注及其批注？", "Remove all marks and their notes?"],
  hide: ["查看原图", "Show original"],
  show: ["显示标注", "Show marks"],
  ink: ["下一笔", "Next stroke"],
  style: ["编辑", "Edit"],
  width: ["线宽", "Stroke width"],
  custom: ["自定义颜色", "Custom color"],
  zoomIn: ["放大", "Zoom in"],
  zoomOut: ["缩小", "Zoom out"],
  fit: ["适应", "Fit"],
  actual: ["原始比例", "Actual size"],
  viewport: ["图片标注画布", "Annotation canvas"],
  polygonHint: ["逐点点击，点起点或按 Enter 闭合", "Add vertices. Click start or Enter to close."],
  selectHint: ["拖动标注或控制点", "Drag marks or handles"],
  drawHint: ["在图上拖动绘制", "Drag to draw"],
  pinHint: ["单击标记位置", "Click to pin"],
  panHint: ["拖动画布，双指缩放", "Drag to pan, pinch to zoom"],
  tooSmall: ["标注太小或顶点共线。", "Too small or collinear."],
  finish: ["完成", "Done"],
  cancel: ["取消", "Cancel"],
  skip: ["跳过", "Skip"],
  notes: ["批注", "Notes"],
  empty: ["无文字批注", "No note"],
  note: ["这里需要关注什么？", "What should change here?"],
  resize: ["调整列表高度", "Resize notes"],
  general: ["总体说明", "Overall notes"],
  preview: ["预览并导入", "Preview & add"],
  download: ["下载标注图", "Download PNG"],
  insert: ["导入当前消息框", "Add to draft"],
  again: ["再次追加", "Append again"],
  privacy: [
    "原图和批注保存在此浏览器，可从消息框旁的 MarkLens 清理。",
    "Images and notes stay in this browser. Clear via MarkLens by the composer."
  ],
  success: ["已加入草稿，请检查附件后手动发送。", "Added to draft. Review before sending."],
  stale: ["会话或草稿已变更，请重新预览。", "Session or draft changed. Reopen preview."],
  busy: ["输入框暂不可编辑，请稍后重试。", "Composer unavailable. Retry later."],
  unsupported: [
    "当前版本或格式无法导入，请下载图片并复制说明。",
    "Import unavailable. Download the guide and copy the notes."
  ],
  failed: ["操作失败，请重试或手动导出。", "Action failed. Retry or export manually."],
  full: ["完整 · 原图、标注图和文字", "Full · original, guide and notes"],
  guide: ["标准 · 标注图和文字", "Guide and notes"],
  text: ["仅文字", "Notes only"],
  tooLarge: ["单张图片超出 DSH 限制，请改用仅文字。", "An image exceeds the DSH size limit. Use notes only."],
  tooMany: [
    "图片数量超限，请移除部分附件或改用仅文字。",
    "Too many images. Remove attachments or choose notes only."
  ],
  totalLimit: [
    "图片总大小超过 DSH 限制，请减少附件。",
    "Total image size exceeds the DSH limit. Remove attachments."
  ],
  denied: [
    "当前会话无相应消息或上传权限，可手动导出。",
    "Prompt or upload access denied. You can still export manually."
  ],
  mode: ["导入模式", "Import mode"],
  reuse: ["复用现有附件", "Reuse attachment"],
  copy: ["复制说明", "Copy notes"],
  copied: ["已复制", "Copied"],
  manual: ["请手动复制已选中的说明。", "Copy the selected text manually."],
  duplicate: [
    "此版本已导入过。继续会向草稿追加内容。",
    "Already added this revision. Continuing appends another copy."
  ],
  warning: [
    "导入后 DSH 可能立即上传附件到主机，不会自动发送消息。",
    "DSH may upload attachments on import. No automatic send."
  ],
  back: ["返回编辑", "Back to editing"],
  close: ["关闭", "Close"]
};
var dictionary = (i) => Object.fromEntries(Object.entries(pairs).map(([k, v]) => [k, v[i]]));
var dictionaries = { zh: dictionary(0), en: dictionary(1) };

// src/components/marklens.css
var marklens_default = '.ml {\n  --ml-line: var(--dsw-alias-border-l3);\n  --ml-muted: var(--dsw-alias-label-secondary);\n  --ml-paper: var(--dsw-alias-bg-layer-1);\n  --ml-ink: var(--dsw-alias-label-primary);\n  --ml-hover: var(--dsw-alias-interactive-bg-hover);\n  color: var(--ml-ink);\n  font-size: 13px;\n  line-height: 1.4;\n}\n.ml,\n.ml * {\n  box-sizing: border-box;\n}\n.ml-shell {\n  height: 100%;\n  min-height: 0;\n  width: 100%;\n  overflow: auto;\n  padding: 10px;\n  container-type: inline-size;\n}\n.ml-body,\n.ml-preview,\n.ml-tools,\n.ml-library {\n  display: flex;\n  flex-direction: column;\n  min-width: 0;\n  gap: 6px;\n}\n.ml-body {\n  height: 100%;\n  min-height: 540px;\n}\n.ml-tools {\n  margin: 0;\n  border: 0;\n  padding: 0;\n}\n.ml-row {\n  display: flex;\n  align-items: center;\n  gap: 3px;\n  min-width: 0;\n  flex-wrap: wrap;\n}\n.ml-grow {\n  flex: 1;\n  min-width: 0;\n}\n.ml-name {\n  min-width: 0;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n.ml small,\n.ml label,\n.ml figcaption {\n  font-size: 12px;\n  color: var(--ml-muted);\n}\n.ml button,\n.ml textarea,\n.ml input,\n.ml select {\n  border: 1px solid transparent;\n  border-radius: 7px;\n  font: inherit;\n  color: inherit;\n  min-width: 0;\n  margin: 0;\n}\n.ml button,\n.ml a {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  gap: 5px;\n  min-width: 27px;\n  min-height: 29px;\n  padding: 4px 5px;\n  cursor: pointer;\n  background: transparent;\n  line-height: 1.35;\n}\n.ml a {\n  color: inherit;\n  text-decoration: underline;\n}\n.ml button:enabled:hover,\n.ml button[aria-pressed="true"],\n.ml-item[aria-current="true"] {\n  background: var(--ml-hover);\n}\n.ml button[aria-pressed="true"] {\n  border-color: var(--ml-muted);\n}\n.ml button:disabled,\n.ml fieldset:disabled {\n  opacity: 0.5;\n  cursor: default;\n}\n.ml :focus-visible {\n  outline: 2px solid var(--ml-muted);\n  outline-offset: -2px;\n}\n.ml textarea,\n.ml input,\n.ml select {\n  padding: 5px 7px;\n  background: var(--ml-paper);\n  border-color: var(--ml-line);\n  user-select: text;\n  max-width: 100%;\n}\n.ml textarea {\n  display: block;\n  width: 100%;\n  resize: vertical;\n  min-height: 44px;\n  line-height: 1.4;\n}\n.ml select {\n  font-size: 12px;\n  padding: 4px;\n}\n.ml input[type="color"] {\n  width: 24px;\n  height: 24px;\n  padding: 0;\n  cursor: pointer;\n}\n.ml input.ml-hex {\n  width: 75px;\n  font-family: monospace;\n  font-size: 12px;\n  padding: 4px;\n}\n.ml button.ml-dot {\n  min-width: 21px;\n  min-height: 21px;\n  padding: 2px;\n  border-radius: 50%;\n}\n.ml-dot span,\n.ml-chip {\n  display: inline-block;\n  width: 15px;\n  height: 15px;\n  border: 1px solid var(--ml-line);\n  border-radius: 50%;\n  flex: none;\n}\n.ml-viewport {\n  position: relative;\n  flex: 1 0 165px;\n  min-width: 0;\n  overflow: hidden;\n  border-radius: 8px;\n  background: var(--ml-hover);\n  outline: none;\n}\n.ml-inline {\n  position: absolute;\n  width: min(240px, calc(100% - 8px));\n  padding: 8px;\n  background: var(--ml-paper);\n  border: 1px solid var(--ml-line);\n  border-radius: 10px;\n  box-shadow: 0 3px 12px var(--ml-line);\n  max-height: calc(100% - 8px);\n  overflow: auto;\n}\n.ml-inline textarea {\n  resize: none;\n}\n.ml-split {\n  cursor: ns-resize;\n  padding: 4px;\n  touch-action: none;\n  flex: none;\n}\n.ml-split::before {\n  content: "";\n  display: block;\n  width: 48px;\n  height: 3px;\n  border-radius: 4px;\n  background: var(--ml-line);\n  margin: auto;\n}\n.ml-split:hover::before {\n  background: var(--ml-muted);\n}\n.ml-list {\n  overflow: auto;\n  flex: none;\n  min-height: 96px;\n  position: relative;\n  overscroll-behavior: contain;\n}\n.ml-item {\n  display: grid;\n  align-items: center;\n  grid-template-columns: auto minmax(0, 1fr) auto;\n  gap: 3px;\n  border-radius: 8px;\n  padding: 3px;\n}\n.ml .ml-excerpt {\n  display: block;\n  text-align: left;\n  white-space: nowrap;\n  overflow: hidden;\n  text-overflow: ellipsis;\n}\n.ml-footer {\n  border-top: 1px solid var(--ml-line);\n  padding: 8px 0;\n  flex: none;\n}\n.ml button.ml-primary {\n  color: var(--ml-paper);\n  background: var(--ml-ink);\n  padding: 7px 11px;\n  font-weight: 500;\n}\n.ml button.ml-primary:enabled:hover {\n  background: var(--ml-ink);\n  opacity: 0.86;\n}\n.ml-preview {\n  min-height: 100%;\n  gap: 10px;\n}\n.ml-preview textarea {\n  flex: 1 0 170px;\n  white-space: pre-wrap;\n  overflow-wrap: anywhere;\n}\n.ml-figures {\n  display: flex;\n  gap: 6px;\n  flex-wrap: wrap;\n}\n.ml-figures figure {\n  flex: 1 1 134px;\n  margin: 0;\n  min-width: 0;\n  overflow-wrap: anywhere;\n}\n.ml-figures img {\n  display: block;\n  width: 100%;\n  height: clamp(95px, 20vh, 260px);\n  object-fit: contain;\n  background: var(--ml-hover);\n  border-radius: 7px;\n}\n.ml-dock {\n  max-width: 100%;\n  min-width: 0;\n  font-size: 12px;\n}\n.ml-dock progress {\n  width: 42px;\n  height: 4px;\n}\n.ml-library {\n  max-height: 180px;\n  overflow: auto;\n  background: var(--ml-paper);\n  padding: 6px;\n  border: 1px solid var(--ml-line);\n  border-radius: 9px;\n}\n.ml-library button {\n  justify-content: flex-start;\n}\n.ml-library img {\n  object-fit: contain;\n}\n@container (max-width: 340px) {\n  .ml-body {\n    min-height: 610px;\n  }\n  .ml-tools button {\n    padding-inline: 3px;\n  }\n  .ml-item {\n    grid-template-columns: minmax(0, 1fr) auto;\n  }\n  .ml-item > :nth-child(2) {\n    grid-row: 2;\n    grid-column: 1 / -1;\n  }\n  .ml-item > :first-child {\n    justify-content: flex-start;\n  }\n}\n';

// src/integrations/dsh/seats.ts
var id = "dsh-marklens";
var locale = "markLens";
var seats = {
  editor: { name: "sidebar.right.pane.tab", key: id, locale },
  title: { name: "sidebar.right.pane.tab.title", key: id, locale },
  file: { name: "sidebar.right.tab.document.actions", id, order: 5, locale },
  dock: { name: "conversation.composer.dock", id, order: 35, locale },
  hero: { name: "conversation.hero.options", id, order: 35, locale }
};

// src/client.tsx
function Logo() {
  return /* @__PURE__ */ React5.createElement(
    "svg",
    {
      width: "17",
      height: "17",
      viewBox: "0 0 24 24",
      "aria-hidden": "true",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "1.8",
      strokeLinecap: "round",
      strokeLinejoin: "round"
    },
    /* @__PURE__ */ React5.createElement("path", { d: "M11 4H5a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h2v3l4-3h7a2 2 0 0 0 2-2v-5M10 14l1-4 8-8 3 3-8 8zM17 4l3 3" })
  );
}
var client_default = {
  inject: [
    "slots",
    "locale",
    "sessions",
    "conversation",
    "sidebarRight",
    "sidebarRightTabs",
    "remote",
    "remote.workspaceFiles"
  ],
  apply(ctx) {
    const controller = new Controller(ctx);
    ctx.effect(() => ctx.locale.register(locale, dictionaries));
    const t = ctx.locale.bind(locale);
    ctx.effect(() => {
      window.addEventListener("pagehide", controller.flushAll);
      window.addEventListener("beforeunload", controller.beforeUnload);
      return () => {
        window.removeEventListener("pagehide", controller.flushAll);
        window.removeEventListener("beforeunload", controller.beforeUnload);
        controller.dispose();
      };
    });
    ctx.effect(
      () => ctx.sidebarRightTabs.register({ id, kind, multiple: true, keepMounted: true, title: () => "MarkLens" })
    );
    if (ctx.sidebarRight.registerCloseHandler) {
      ctx.effect(
        () => ctx.sidebarRight.registerCloseHandler(kind, (sessionId, tab) => {
          const notice = controller.closeNotice(sessionId, tab.id);
          if (notice && !window.confirm(`${t(notice)}
${t("confirmClose")}`)) throw new Error(t("unsaved"));
        })
      );
    }
    function slot(options, component) {
      ctx.effect(() => ctx.slots.inject(options.name, () => ctx.slots.register(options, component)));
    }
    slot(seats.editor, function PageBody({ sessionId, useTabInfo, useAccess, useProjection, t: t2 }) {
      const prompt = useAccess("session/prompt"), upload = useAccess("fileUploads/upload"), limits = useProjection("imageLimits");
      const access = React5.useMemo(() => ({ prompt, upload, limits }), [prompt, upload, limits]);
      const { tab } = useTabInfo();
      const content = tab.navigation.params;
      if (!content || sessionId !== content.original?.sessionId) return /* @__PURE__ */ React5.createElement("p", { role: "alert" }, t2("loadError"));
      return /* @__PURE__ */ React5.createElement("div", { className: "ml ml-shell" }, /* @__PURE__ */ React5.createElement("style", null, marklens_default), /* @__PURE__ */ React5.createElement(
        Editor,
        {
          access,
          tabId: tab.id,
          key: content.key,
          controller,
          original: content.original,
          docKey: content.key,
          t: t2,
          signal: tab.signal,
          visible: tab.visible
        }
      ));
    });
    slot(seats.title, function TabTitle({ useTabInfo }) {
      const name = useTabInfo().tab.navigation.params?.original?.name;
      return /* @__PURE__ */ React5.createElement(React5.Fragment, null, /* @__PURE__ */ React5.createElement(Logo, null), /* @__PURE__ */ React5.createElement("span", { title: name }, name || "MarkLens"));
    });
    function launch(source) {
      void controller.open(source).catch(() => ctx.get("contextMenus")?.notify(t("openError"), false));
    }
    slot(seats.file, function FileAction({ sessionId, absolutePath, t: t2 }) {
      if (!supported({ path: absolutePath })) return null;
      const name = absolutePath.split(/[\\/]/).pop() || "image";
      return /* @__PURE__ */ React5.createElement("span", { className: "ml" }, /* @__PURE__ */ React5.createElement("style", null, marklens_default), /* @__PURE__ */ React5.createElement(
        "button",
        {
          type: "button",
          title: t2("open"),
          "aria-label": t2("open"),
          onClick: () => launch({ sessionId, path: absolutePath, name })
        },
        /* @__PURE__ */ React5.createElement(Logo, null)
      ));
    });
    ctx.inject(["contextMenus"], (child) => {
      child.effect(
        () => child.contextMenus.register({
          id,
          target: "image",
          order: 90,
          resolve(target) {
            const run = imageAction(
              target,
              () => ctx.sidebarRight.mounted.getSnapshot(),
              (sessionId) => window.confirm(`${t("confirmTarget")}
${sessionId}`),
              (source) => controller.open(source)
            );
            return run ? [{ id: "annotate", label: t("open"), failureLabel: t("openError"), run }] : [];
          }
        })
      );
    });
    function Library({ sessionId, t: t2, useInput, compact }) {
      const ids = useInput((s) => s.attachmentIds);
      const attachments = images(ctx, ids);
      const state = React5.useSyncExternalStore(controller.subscribe, () => controller.state(sessionId));
      const [expanded, expand] = React5.useState(false);
      React5.useEffect(() => {
        expand(false);
        void controller.refresh(sessionId);
      }, [sessionId]);
      if (!attachments.length && !state.saved.length && !state.pending && !state.error && !state.unavailable)
        return null;
      return /* @__PURE__ */ React5.createElement("div", { className: "ml ml-dock" }, /* @__PURE__ */ React5.createElement("style", null, marklens_default), /* @__PURE__ */ React5.createElement("div", { className: "ml-row" }, /* @__PURE__ */ React5.createElement(
        "button",
        {
          type: "button",
          "aria-expanded": expanded,
          title: `MarkLens · ${t2("library")}`,
          "aria-label": `MarkLens · ${t2("library")}`,
          onClick: () => {
            expand(!expanded);
            if (!expanded) void controller.refresh(sessionId);
          }
        },
        /* @__PURE__ */ React5.createElement(Logo, null),
        " ",
        compact ? "MarkLens" : `MarkLens · ${t2("library")} (${attachments.length + state.saved.length})`,
        " ",
        expanded ? "⌃" : "⌄"
      ), state.unavailable && /* @__PURE__ */ React5.createElement("button", { type: "button", onClick: () => void controller.refresh(sessionId) }, t2("recoverError"), " · ", t2("retry")), state.pending > 0 && /* @__PURE__ */ React5.createElement("progress", { "aria-label": t2("loading") }), state.error && /* @__PURE__ */ React5.createElement("button", { type: "button", role: "alert", onClick: () => controller.update(sessionId, { error: "" }) }, t2(state.error), " ×")), expanded && /* @__PURE__ */ React5.createElement("div", { className: "ml-library" }, attachments.map((a) => /* @__PURE__ */ React5.createElement(
        "button",
        {
          type: "button",
          key: a.id,
          onClick: () => {
            expand(false);
            launch({ sessionId, draftId: a.id, url: a.previewUrl, name: a.file.name });
          }
        },
        /* @__PURE__ */ React5.createElement("img", { src: a.previewUrl, alt: "", width: 26, height: 26 }),
        /* @__PURE__ */ React5.createElement("span", { className: "ml-name" }, a.file.name),
        t2("annotate")
      )), state.saved.map((s) => /* @__PURE__ */ React5.createElement("div", { key: s.key, className: "ml-row" }, /* @__PURE__ */ React5.createElement(
        "button",
        {
          type: "button",
          className: "ml-grow",
          onClick: () => {
            expand(false);
            launch({ sessionId, key: s.key, name: s.name });
          }
        },
        /* @__PURE__ */ React5.createElement("span", { className: "ml-name" }, s.name),
        /* @__PURE__ */ React5.createElement("small", null, s.count, " · ", new Date(s.updated).toLocaleString()),
        controller.status(s.key) === "storageError" && t2("unsaved")
      ), /* @__PURE__ */ React5.createElement(
        "button",
        {
          type: "button",
          title: t2("deleteDraft"),
          "aria-label": `${t2("deleteDraft")} ${s.name}`,
          onClick: () => {
            if (window.confirm(
              `${t2(controller.isTemporary(s.key) ? "deleteTemporary" : "deleteDraft")}
${s.name}`
            ))
              void controller.discard(sessionId, s.key);
          }
        },
        "×"
      )))));
    }
    slot(seats.dock, Library);
    slot(seats.hero, function HeroLibrary(props) {
      return /* @__PURE__ */ React5.createElement(Library, { ...props, compact: true });
    });
  }
};

    return module.exports.default;
  }
});
