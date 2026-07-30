'use strict';

/**
 * @typedef {Object} Phase
 * @property {string} name
 * @property {'cyclic'|'hold-empty'|'hold-full'|'timed'|'rest'} type
 * @property {number} [cycles]
 * @property {number} [inhale]
 * @property {number} [exhale]
 * @property {number} [duration]
 * @property {boolean} [waitForTap]
 * @property {'in'|'out'|'hold'|'hold-empty'} [breathDir]
 * @property {string} instruction
 * @property {string} [instructionAlt]
 */

/**
 * @typedef {Object} Protocol
 * @property {string} id
 * @property {string} name
 * @property {string} description
 * @property {number} rounds
 * @property {Phase[]} phases
 */

const Protocols = {
  /** @type {Object<string, Protocol>} */
  list: {
    'power-hold': {
      id: 'power-hold',
      name: 'Power Breath Hold',
      description: '3 rounds of power breathing, breath retention, and recovery',
      rounds: 3,
      phases: [
        {
          name: 'Power Breathing',
          type: 'cyclic',
          cycles: 30,
          inhale: 2.0,
          exhale: 1.5,
          instruction: 'Inhale deeply through your belly',
          instructionAlt: 'Exhale through your mouth'
        },
        {
          name: 'Breath Hold',
          type: 'hold-empty',
          waitForTap: true,
          instruction: 'Hold after exhale. Tap when you need to breathe.'
        },
        {
          name: 'Recovery Hold',
          type: 'hold-full',
          duration: 15,
          instruction: 'Inhale deeply and hold'
        },
        {
          name: 'Rest',
          type: 'rest',
          duration: 15,
          instruction: 'Exhale. Relax. Feel the sensations.'
        }
      ]
    },
    'box': {
      id: 'box',
      name: 'Box Breathing',
      description: 'Inhale 4s → Hold 4s → Exhale 4s → Hold 4s',
      rounds: 8,
      phases: [
        {
          name: 'Inhale',
          type: 'timed',
          duration: 4,
          breathDir: 'in',
          instruction: 'Inhale slowly through your nose'
        },
        {
          name: 'Hold',
          type: 'timed',
          duration: 4,
          breathDir: 'hold',
          instruction: 'Hold your breath'
        },
        {
          name: 'Exhale',
          type: 'timed',
          duration: 4,
          breathDir: 'out',
          instruction: 'Exhale slowly through your mouth'
        },
        {
          name: 'Hold',
          type: 'timed',
          duration: 4,
          breathDir: 'hold-empty',
          instruction: 'Hold your breath'
        }
      ]
    },
    '4-7-8': {
      id: '4-7-8',
      name: '4-7-8 Breathing',
      description: 'Inhale 4s → Hold 7s → Exhale 8s',
      rounds: 4,
      phases: [
        {
          name: 'Inhale',
          type: 'timed',
          duration: 4,
          breathDir: 'in',
          instruction: 'Inhale quietly through your nose'
        },
        {
          name: 'Hold',
          type: 'timed',
          duration: 7,
          breathDir: 'hold',
          instruction: 'Hold your breath'
        },
        {
          name: 'Exhale',
          type: 'timed',
          duration: 8,
          breathDir: 'out',
          instruction: 'Exhale completely through your mouth'
        }
      ]
    }
  },

  /** @param {string} id @returns {Protocol|undefined} */
  get(id) {
    return this.list[id] || null;
  },

  /** @returns {Protocol[]} */
  getAll() {
    return Object.values(this.list);
  },

  /** @type {Object<string, number>} */
  roundOverrides: {},

  /** @param {string} id @returns {number} */
  getRounds(id) {
    const p = this.list[id];
    if (!p) return 3;
    return this.roundOverrides[id] !== undefined ? this.roundOverrides[id] : p.rounds;
  },

  /** @param {string} id @param {number} n */
  setRounds(id, n) {
    const p = this.list[id];
    if (!p) return;
    n = Math.max(1, Math.min(99, Math.round(n)));
    this.roundOverrides[id] = n;
    try {
      localStorage.setItem('breathing-rounds', JSON.stringify(this.roundOverrides));
    } catch (e) {
      console.warn('Failed to save rounds overrides:', e);
    }
  },

  loadRoundOverrides() {
    try {
      const saved = localStorage.getItem('breathing-rounds');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') {
          this.roundOverrides = parsed;
        }
      }
    } catch (e) {
      console.warn('Failed to load rounds overrides:', e);
    }
  }
};

Protocols.loadRoundOverrides();
