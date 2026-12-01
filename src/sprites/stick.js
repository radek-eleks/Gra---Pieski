// The stick (C8). 12 by 3, placeholder pixels. Drawn on the ground at its resting
// place, in the air during its flight, and at the dog's mouth while carried.
// This module imports nothing (C8).

import { makeGrid } from './grid.js';

const ROWS = ['ssssssssssss', 'ssssssssssss', 'ssssssssssss'];

export const STICK = makeGrid('stick', ROWS);
