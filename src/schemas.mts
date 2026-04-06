import { z } from 'zod';

export const gameSchema = z.object({
  id: z.string(),
  letters: z.string(),
  words: z.array(
    z.object({
      word: z.string(),
      clue: z.string().optional(),
    }),
  ),
  cluesBy: z.string().optional(),
});

export type Game = z.infer<typeof gameSchema>;
