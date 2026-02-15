const { resolveKey, encryptFile, decryptFile, generateKey } = require('../crypto');

function encryptCommand(input, output, options) {
  const keyResult = resolveKey(options.keyPath);
  if (!keyResult) {
    throw new Error(
      'Encryption key required. Provide --key-path or place a .dead-drop-key file in the current directory.'
    );
  }

  encryptFile(input, output, keyResult.key);
  console.log(`Encrypted: ${input} -> ${output}`);
  console.log(`Key: ${keyResult.source}`);
}

function decryptCommand(input, output, options) {
  const keyResult = resolveKey(options.keyPath);
  if (!keyResult) {
    throw new Error(
      'Encryption key required. Provide --key-path or place a .dead-drop-key file in the current directory.'
    );
  }

  decryptFile(input, output, keyResult.key);
  console.log(`Decrypted: ${input} -> ${output}`);
  console.log(`Key: ${keyResult.source}`);
}

function generateKeyCommand(options) {
  const dest = generateKey(options.output);
  console.log(`Key generated: ${dest}`);
  console.log('Keep this file safe — it is required to decrypt your drops.');
}

module.exports = { encryptCommand, decryptCommand, generateKeyCommand };
