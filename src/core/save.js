const KEY = 'barometer-zero';
export const defaults = { master: 0.8, music: 0.6, sfx: 0.8, difficulty: 3, rounds: 2, time: 99, shake: true, touch: 'auto' };
let data = { settings: {}, story: 0, cleared: [] };
try { data = { ...data, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { /* private mode */ }
data.settings = { ...defaults, ...data.settings };
export const save = data;
export function persist() { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* ignore */ } }
