const path = require('node:path');
const fs = require('node:fs');
const { resolveKey } = require('../crypto');
const { decryptAndExtract } = require('../package');
const { getDrop } = require('../store');

async function get(id, options) {
  const drop = getDrop(id);
  if (!drop) {
    throw new Error(`Drop not found: ${id}`);
  }

  const outputDir = options.output || process.cwd();

  // Print message if present
  if (drop.message) {
    console.log('\n--- Message ---');
    console.log(drop.message);
    console.log('--- End ---\n');
  }

  // Handle files
  if (drop.files) {
    if (!drop.meta.encrypted) {
      // Files were stored unencrypted — just note it
      console.warn(
        'WARNING: This drop contains files that are NOT encrypted.'
      );
      const filesOut = path.join(outputDir, id);
      fs.mkdirSync(filesOut, { recursive: true });
      fs.writeFileSync(path.join(filesOut, 'package.bin'), drop.files);
      console.log(`Raw file data saved to ${filesOut}/package.bin`);
      return;
    }

    // Files are encrypted — try to find a key
    const keyResult = resolveKey(options.keyPath);

    if (!keyResult) {
      console.warn(
        'WARNING: This drop contains encrypted files but no encryption key was found.\n' +
          'Files are being downloaded but cannot be decrypted.\n' +
          'Provide --key-path or place a .dead-drop-key file in the current directory.\n' +
          'You can decrypt later with: dead-drop decrypt <input> <output> --key-path <key>'
      );

      // Save the raw encrypted blob so the user can decrypt later
      const filesOut = path.join(outputDir, id);
      fs.mkdirSync(filesOut, { recursive: true });
      const blobPath = path.join(filesOut, 'package.enc');
      fs.writeFileSync(blobPath, drop.files);
      console.log(`Encrypted package saved to ${blobPath}`);
      return;
    }

    // Decrypt and extract
    const filesOut = path.join(outputDir, id);
    console.log(`Decrypting files with key from ${keyResult.source}...`);
    const extracted = await decryptAndExtract(drop.files, keyResult.key, filesOut);
    console.log(`Extracted ${extracted.length} file(s) to ${filesOut}/`);
    for (const f of extracted) {
      console.log(`  ${f}`);
    }
  }

  if (!drop.message && !drop.files) {
    console.log('Drop is empty.');
  }
}

module.exports = get;
