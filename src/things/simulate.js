/* The list of small worlds that follow the laws of physics. */
import { balls } from './balls.js';
import { pendulum } from './pendulum.js';
import { planets } from './planets.js';
import { spring } from './spring.js';

/* the order is that of the words of the language */
export const worlds = { pendulum, spring, balls, planets };
export const WORLDS = Object.keys(worlds);
/** Makes a simulation. "at(t)" gives its state after t seconds. */
export const simulate = (kind, options = {}) => worlds[kind].simulate(options);
