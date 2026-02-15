const fs = require('node:fs');
const path = require('node:path');
const { v4: uuidv4 } = require('uuid');

const STORE_DIR =
  process.env.DEAD_DROP_STORE || path.join(require('os').homedir(), '.dead-drop', 'drops');

function ensureStore() {
  fs.mkdirSync(STORE_DIR, { recursive: true });
}

function dropPath(id) {
  return path.join(STORE_DIR, id);
}

function metaPath(id) {
  return path.join(STORE_DIR, `${id}.meta.json`);
}

/**
 * Create a new drop. Returns the drop ID.
 *
 * payload: {
 *   message?: string,
 *   files?: Buffer,      // encrypted package blob (or raw archive if unencrypted)
 *   encrypted: boolean,
 * }
 */
function createDrop(payload) {
  ensureStore();
  const id = uuidv4();

  const meta = {
    id,
    createdAt: new Date().toISOString(),
    hasMessage: !!payload.message,
    hasFiles: !!payload.files,
    encrypted: payload.encrypted,
  };

  fs.writeFileSync(metaPath(id), JSON.stringify(meta, null, 2));

  if (payload.message) {
    fs.writeFileSync(path.join(STORE_DIR, `${id}.message`), payload.message);
  }
  if (payload.files) {
    fs.writeFileSync(path.join(STORE_DIR, `${id}.files`), payload.files);
  }

  return id;
}

/**
 * Retrieve a drop by ID.
 * Returns { meta, message?, files? } or null if not found.
 */
function getDrop(id) {
  ensureStore();
  const mp = metaPath(id);
  if (!fs.existsSync(mp)) {
    return null;
  }

  const meta = JSON.parse(fs.readFileSync(mp, 'utf8'));
  const result = { meta };

  const msgPath = path.join(STORE_DIR, `${id}.message`);
  if (fs.existsSync(msgPath)) {
    result.message = fs.readFileSync(msgPath, 'utf8');
  }

  const filesPath = path.join(STORE_DIR, `${id}.files`);
  if (fs.existsSync(filesPath)) {
    result.files = fs.readFileSync(filesPath);
  }

  return result;
}

/**
 * List all drop IDs.
 */
function listDrops() {
  ensureStore();
  return fs
    .readdirSync(STORE_DIR)
    .filter((f) => f.endsWith('.meta.json'))
    .map((f) => f.replace('.meta.json', ''));
}

/**
 * Delete a drop and all associated files.
 */
function deleteDrop(id) {
  ensureStore();
  for (const suffix of ['.meta.json', '.message', '.files']) {
    const p = path.join(STORE_DIR, `${id}${suffix}`);
    if (fs.existsSync(p)) fs.unlinkSync(p);
  }
}

module.exports = { createDrop, getDrop, listDrops, deleteDrop, STORE_DIR };
