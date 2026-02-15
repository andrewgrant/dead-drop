const path = require('node:path');
const fs = require('node:fs');
const { resolveKey } = require('../crypto');
const { decryptAndExtract } = require('../package');
const { getDrop } = require('../store');

async function getPackage(id, options) {
  const drop = getDrop(id);
  if (!drop) {
    throw new Error(`Drop not found: ${id}`);
  }

  if (!drop.files) {
    throw new Error(`Drop ${id} does not contain any files.`);
  }

  const outputDir = options.output || process.cwd();

  if (!drop.meta.encrypted) {
    // Files stored without encryption
    console.warn(
      'WARNING: This package is NOT encrypted.'
    );
    const filesOut = path.join(outputDir, id);
    fs.mkdirSync(filesOut, { recursive: true });
    fs.writeFileSync(path.join(filesOut, 'package.bin'), drop.files);
    console.log(`Raw package saved to ${filesOut}/package.bin`);
    return;
  }

  // Encrypted package — try to find a key
  const keyResult = resolveKey(options.keyPath);

  if (!keyResult) {
    console.warn(
      'WARNING: No encryption key found. Downloading encrypted package as-is.\n' +
        'Provide --key-path or place a .dead-drop-key file in the current directory.\n' +
        'You can decrypt later with: dead-drop decrypt <input> <output> --key-path <key>'
    );

    const filesOut = path.join(outputDir, id);
    fs.mkdirSync(filesOut, { recursive: true });
    const blobPath = path.join(filesOut, 'package.enc');
    fs.writeFileSync(blobPath, drop.files);
    console.log(`Encrypted package saved to ${blobPath}`);
    return;
  }

  // Decrypt and extract
  const filesOut = path.join(outputDir, id);
  console.log(`Decrypting package with key from ${keyResult.source}...`);
  const extracted = await decryptAndExtract(drop.files, keyResult.key, filesOut);
  console.log(`Extracted ${extracted.length} file(s) to ${filesOut}/`);
  for (const f of extracted) {
    console.log(`  ${f}`);
  }
}

module.exports = getPackage;
