# Clue Builder

## Description

A command-line or TUI tool that will find clues for a word game and create updated data JSON with the clues added. The input data has a list of words. The "clue builder" tool should go through each word and find a suitable clue for that word. The general process should be this:

- Choose an input file
- When an input file is chosen, read the file and ask the user for confirmation like this: "Game selected has letters 'ABCDEFG' (25 words). Do you want to create clues for this game?"
- If the user says no, exit the program.
- If the user says yes, continue.
- Then, for each word in the game:
  - Get clue candidates by querying the `clues` table in the `xd.db` database.
  - Present the clues to the user and allow the user to select one of them.
  - In addition to the clues from the database, there should be an option for the user to enter their own clue.
  - If there are no clues for the given word in the database, then the user should be prompted to enter their own clue.
- Once all the words have clues, then an updated file should be written to the `output` directory with the same name as the input.

## Implementation notes

The format for the input and output JSON files are defined in `src/schemas.mts`.

The `xd.db` database has a `clues` table with these relevant columns:

- answer
- clue

## Tech

The code should be written in TypeScript with no compile step -- it will be run directly from node.

The database is a sqlite file in `db/xd.db`.
