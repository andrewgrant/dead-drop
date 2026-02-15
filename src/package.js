const fs = require('node:fs');
const path = require('node:path');
const tar = require('tar');
const os = require('node:os');
const { encrypt, decrypt } = require('./crypto');

/**
 * Bundle files into a tar.gz archive, then encrypt the archive.
 * Returns the encrypted buffer.
 */
async function bundleAndEncrypt(filePaths, key) {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dead-drop-'));
  const archivePath = path.join(tmpDir, 'package.tar.gz');

  try {
    // Resolve all file paths and verify they exist
    const entries = filePaths.map((f) => {
      const resolved = path.resolve(f);
      if (!fs.existsSync(resolved)) {
        throw new Error(`File not found: ${f}`);
      }
      return { absolute: resolved, basename: path.basename(resolved) };
    });

    // Copy files into a staging directory to flatten the archive
    const stageDir = path.join(tmpDir, 'stage');
    fs.mkdirSync(stageDir);
    for (const entry of entries) {
      fs.copyFileSync(entry.absolute, path.join(stageDir, entry.basename));
    }

    // Create tar.gz
    await tar.create(
      {
        gzip: true,
        file: archivePath,
        cwd: stageDir,
      },
      entries.map((e) => e.basename)
    );

    const archiveBuffer = fs.readFileSync(archivePath);
    return encrypt(archiveBuffer, key);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

/**
 * Decrypt an encrypted archive buffer, then extract the files to outputDir.
 * Returns the list of extracted file names.
 */
async function decryptAndExtract(encryptedBuffer, key, outputDir) {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dead-drop-'));
  const archivePath = path.join(tmpDir, 'package.tar.gz');

  try {
    const archiveBuffer = decrypt(encryptedBuffer, key);
    fs.writeFileSync(archivePath, archiveBuffer);

    fs.mkdirSync(outputDir, { recursive: true });
    await tar.extract({
      file: archivePath,
      cwd: outputDir,
    });

    return fs.readdirSync(outputDir);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

/**
 * Extract an unencrypted archive buffer to outputDir.
 * Returns the list of extracted file names.
 */
async function extractUnencrypted(archiveBuffer, outputDir) {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dead-drop-'));
  const archivePath = path.join(tmpDir, 'package.tar.gz');

  try {
    fs.writeFileSync(archivePath, archiveBuffer);
    fs.mkdirSync(outputDir, { recursive: true });
    await tar.extract({
      file: archivePath,
      cwd: outputDir,
    });
    return fs.readdirSync(outputDir);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

module.exports = {
  bundleAndEncrypt,
  decryptAndExtract,
  extractUnencrypted,
};
