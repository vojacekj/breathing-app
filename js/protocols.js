const Protocols = {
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
      description: 'Inhale 4s \u2192 Hold 4s \u2192 Exhale 4s \u2192 Hold 4s',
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
      description: 'Inhale 4s \u2192 Hold 7s \u2192 Exhale 8s',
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

  get(id) {
    return this.list[id];
  },

  getAll() {
    return Object.values(this.list);
  }
};
