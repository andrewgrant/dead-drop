const { resolveKey } = require('../crypto');
const { bundleAndEncrypt } = require('../package');
const { createDrop } = require('../store');

async function put(options) {
  const files = options.file || [];
  const message = options.message;

  if (!message && files.length === 0) {
    throw new Error('Nothing to drop. Provide --message and/or --file.');
  }

  // Encryption key is REQUIRED when files are included
  const keyResult = resolveKey(options.keyPath);

  if (files.length > 0 && !keyResult) {
    throw new Error(
      'Encryption key required when including files. ' +
        'Provide --key-path or place a .dead-drop-key file in the current directory. ' +
        'Generate one with: dead-drop generate-key'
    );
  }

  let encryptedFiles = null;
  if (files.length > 0) {
    console.log(`Encrypting ${files.length} file(s) with key from ${keyResult.source}...`);
    encryptedFiles = await bundleAndEncrypt(files, keyResult.key);
  }

  const id = createDrop({
    message,
    files: encryptedFiles,
    encrypted: !!encryptedFiles,
  });

  console.log(`Drop created: ${id}`);
  if (message) console.log('  Message: included');
  if (encryptedFiles) console.log(`  Files: ${files.length} file(s), encrypted`);

  return id;
}

module.exports = put;
