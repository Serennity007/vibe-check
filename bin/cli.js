#!/usr/bin/env node

const { program } = require('commander');
const chalk = require('chalk');
const fs = require('fs');
const path = require('path');
const { runVibeCheck } = require('../src/index');

const pkg = require(path.join(__dirname, '..', 'package.json'));

program
  .name('vibe-check')
  .description('Check if your project is AI-friendly and get a vibe score')
  .version(pkg.version)
  .argument('[directory]', 'Directory to check', '.')
  .option('-j, --json', 'Output as JSON')
  .option('-v, --verbose', 'Show detailed information')
  .option('-m, --min-score <number>', 'Exit with non-zero code if score is below this threshold (CI mode)')
  .option('--no-color', 'Disable colors')
  .action(async (directory, options) => {
    // Honor --no-color for every chalk consumer (chalk, gradient-string, boxen)
    if (options.color === false) chalk.level = 0;

    const targetDir = path.resolve(directory);
    if (!fs.existsSync(targetDir)) {
      console.error(chalk.red(`Error: Directory not found: ${targetDir}`));
      process.exit(1);
    }
    if (!fs.statSync(targetDir).isDirectory()) {
      console.error(chalk.red(`Error: Not a directory: ${targetDir}`));
      process.exit(1);
    }

    try {
      const result = await runVibeCheck(targetDir, { ...options, returnResult: true });

      // CI mode: exit non-zero if score below threshold
      if (options.minScore !== undefined) {
        const threshold = parseInt(options.minScore, 10);
        if (isNaN(threshold) || threshold < 0 || threshold > 100) {
          console.error(chalk.red(`Error: --min-score must be a number between 0 and 100, got "${options.minScore}"`));
          process.exit(1);
        }
        if (result.score < threshold) {
          if (!options.json) {
            console.error(chalk.red(`\n❌ Score ${result.score} is below minimum threshold ${threshold}`));
          }
          process.exit(1);
        }
      }
    } catch (error) {
      console.error(chalk.red(`Error: ${error.message}`));
      process.exit(1);
    }
  });

program.parse();
