// Registry map DIPLOMASI GAGAL.
import * as kampung from './kampung.js';
import * as sawah from './sawah.js';
import * as stasiun from './stasiun.js';
import * as pasar from './pasar.js';
import * as perkotaan from './perkotaan.js';
import * as industri from './industri.js';

export const MAP_ORDER = ['kampung', 'sawah', 'stasiun', 'pasar', 'perkotaan', 'industri'];
export const MAP_MODULES = { kampung, sawah, stasiun, pasar, perkotaan, industri };
export const MAP_META = Object.fromEntries(MAP_ORDER.map((id) => [id, MAP_MODULES[id].meta]));
