import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';
import { intro, outro, confirm, select, text, isCancel, cancel } from '@clack/prompts';
import { gameSchema, type Game } from './schemas.mjs';

function parseArgs() {
  const args = process.argv.slice(2);
  let inputFile: string | null = null;
  let dbPath = 'db/xd.db';

  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--db' && i + 1 < args.length) {
      dbPath = args[i + 1];
      i++; // Skip next arg
    } else if (!args[i].startsWith('--')) {
      inputFile = args[i];
    }
  }

  if (!inputFile) {
    console.error('Usage: node --experimental-strip-types src/index.mts <inputFile> [--db <dbPath>]');
    process.exit(1);
  }

  return { inputFile, dbPath };
}

async function main() {
  intro('Clue Builder');

  const { inputFile, dbPath } = parseArgs();

  if (!fs.existsSync(inputFile)) {
    cancel(`Input file not found: ${inputFile}`);
    process.exit(1);
  }

  let db: Database.Database;
  try {
    db = new Database(dbPath, { fileMustExist: true });
  } catch (err: any) {
    cancel(`Could not open database at ${dbPath}: ${err.message}`);
    process.exit(1);
    return;
  }

  const fileContent = fs.readFileSync(inputFile, 'utf-8');
  let gameData: any;
  try {
    gameData = JSON.parse(fileContent);
  } catch (err) {
    cancel(`Failed to parse JSON from ${inputFile}`);
    process.exit(1);
    return;
  }

  const parsed = gameSchema.safeParse(gameData);
  if (!parsed.success) {
    cancel(`Invalid game data in ${inputFile}: ${parsed.error.message}`);
    process.exit(1);
    return;
  }

  const game = parsed.data;

  const shouldContinue = await confirm({
    message: `Game selected has letters '${game.letters}' (${game.words.length} words). Do you want to create clues for this game?`,
  });

  if (isCancel(shouldContinue) || !shouldContinue) {
    cancel('Operation cancelled.');
    process.exit(0);
  }

  const stmt = db.prepare('SELECT clue FROM clues WHERE answer = ? COLLATE NOCASE');

  const CUSTOM_CLUE_VALUE = '__CUSTOM_CLUE__';
  const KEEP_EXISTING_VALUE = '__KEEP_EXISTING__';

  for (const wordObj of game.words) {
    const word = wordObj.word;
    const existingClue = wordObj.clue;

    const rows = stmt.all(word) as { clue: string }[];
    // De-duplicate clues
    const dbClues = [...new Set(rows.map(r => r.clue))];

    const options = dbClues.map(c => ({ value: c, label: c }));

    if (existingClue) {
      options.unshift({ value: KEEP_EXISTING_VALUE, label: `Keep existing: "${existingClue}"` });
    }

    options.push({ value: CUSTOM_CLUE_VALUE, label: 'Enter custom clue...' });

    let selectedClue: string | symbol;

    if (options.length === 1 && options[0].value === CUSTOM_CLUE_VALUE) {
       // Only custom clue option available
       const customClue = await text({
          message: `No database clues found for "${word}". Enter a clue:`,
          validate(value) {
            if (!value || value.trim().length === 0) return 'Clue cannot be empty.';
          }
       });

       if (isCancel(customClue)) {
         cancel('Operation cancelled.');
         process.exit(0);
       }
       selectedClue = customClue;
    } else {
      selectedClue = await select({
        message: `Select a clue for "${word}"`,
        options,
      });

      if (isCancel(selectedClue)) {
        cancel('Operation cancelled.');
        process.exit(0);
      }

      if (selectedClue === CUSTOM_CLUE_VALUE) {
        const customClue = await text({
          message: `Enter custom clue for "${word}":`,
          validate(value) {
            if (!value || value.trim().length === 0) return 'Clue cannot be empty.';
          }
        });

        if (isCancel(customClue)) {
          cancel('Operation cancelled.');
          process.exit(0);
        }
        selectedClue = customClue;
      }
    }

    if (selectedClue !== KEEP_EXISTING_VALUE) {
      wordObj.clue = selectedClue as string;
    }
  }

  const outputDir = path.join(process.cwd(), 'output');
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  const inputFilename = path.basename(inputFile);
  const outputPath = path.join(outputDir, inputFilename);

  fs.writeFileSync(outputPath, JSON.stringify(game, null, 2), 'utf-8');

  outro(`Successfully saved updated game to ${outputPath}`);
}

main().catch(console.error);
