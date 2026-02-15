#!/usr/bin/env node

const { Command } = require('commander');
const put = require('./commands/put');
const get = require('./commands/get');
const getPackage = require('./commands/get-package');
const { encryptCommand, decryptCommand, generateKeyCommand } = require('./commands/crypto-util');
const { listDrops } = require('./store');

const program = new Command();

program
  .name('dead-drop')
  .description('Encrypted dead-drop file and message exchange')
  .version('1.0.0');

// --- put ---
program
  .command('put')
  .description('Create a new drop with a message and/or files')
  .option('-m, --message <text>', 'Message to include in the drop')
  .option('-f, --file <path...>', 'File(s) to include (repeatable)')
  .option('-k, --key-path <path>', 'Path to encryption key file')
  .action(async (options) => {
    try {
      await put(options);
    } catch (err) {
      console.error(`Error: ${err.message}`);
      process.exit(1);
    }
  });

// --- get ---
program
  .command('get <id>')
  .description('Retrieve a drop (message + files)')
  .option('-o, --output <dir>', 'Output directory for files')
  .option('-k, --key-path <path>', 'Path to encryption key file')
  .action(async (id, options) => {
    try {
      await get(id, options);
    } catch (err) {
      console.error(`Error: ${err.message}`);
      process.exit(1);
    }
  });

// --- get-package ---
program
  .command('get-package <id>')
  .description('Retrieve only the file package from a drop')
  .option('-o, --output <dir>', 'Output directory for files')
  .option('-k, --key-path <path>', 'Path to encryption key file')
  .action(async (id, options) => {
    try {
      await getPackage(id, options);
    } catch (err) {
      console.error(`Error: ${err.message}`);
      process.exit(1);
    }
  });

// --- list ---
program
  .command('list')
  .description('List all drop IDs')
  .action(() => {
    const ids = listDrops();
    if (ids.length === 0) {
      console.log('No drops found.');
    } else {
      for (const id of ids) {
        console.log(id);
      }
    }
  });

// --- encrypt ---
program
  .command('encrypt <input> <output>')
  .description('Encrypt a file using dead-drop key')
  .option('-k, --key-path <path>', 'Path to encryption key file')
  .action((input, output, options) => {
    try {
      encryptCommand(input, output, options);
    } catch (err) {
      console.error(`Error: ${err.message}`);
      process.exit(1);
    }
  });

// --- decrypt ---
program
  .command('decrypt <input> <output>')
  .description('Decrypt a file using dead-drop key')
  .option('-k, --key-path <path>', 'Path to encryption key file')
  .action((input, output, options) => {
    try {
      decryptCommand(input, output, options);
    } catch (err) {
      console.error(`Error: ${err.message}`);
      process.exit(1);
    }
  });

// --- generate-key ---
program
  .command('generate-key')
  .description('Generate a new encryption key')
  .option('-o, --output <path>', 'Output path (default: ./.dead-drop-key)')
  .action((options) => {
    try {
      generateKeyCommand(options);
    } catch (err) {
      console.error(`Error: ${err.message}`);
      process.exit(1);
    }
  });

program.parse();
