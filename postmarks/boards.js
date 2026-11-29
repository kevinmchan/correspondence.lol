// Boards from the server's stock, loaded into this browser's pool
// (difficulty.js). The server draws boards and rates them ahead of time
// (supabase/functions/boards) and deals them out in batches: of one level, at
// any size, or so many of each of the sizes asked for. A board dealt has left
// the stock, so no two people are given the same one.
import { rpc } from '/shared/api.js';
import { load, myToken, save } from '/shared/identity.js';
import { poolAdd, poolFrom } from './difficulty.js';

export const POOL_KEY = 'postmarks:boards:v1'; // boards rated but not yet played, by level; a new key if the scale changes

// Load a batch of a level into the pool. Says how many went in (none, if the
// stock has none of it just now); fails if the server cannot be reached, and
// then boards are drawn here instead, as they were before there was a stock.
export async function loadBoards(level, { sizes = null, count = 4 } = {}) {
  const boards = await rpc('postmarks_boards', { p_token: myToken(), p_level: level, p_sizes: sizes, p_count: count });
  const pool = poolFrom(load(POOL_KEY)); // (read now, not before asking: a board may have been taken meanwhile)
  const added = poolAdd(pool, boards);
  if (added) save(POOL_KEY, pool);
  return added;
}
