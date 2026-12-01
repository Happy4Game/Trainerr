import type { PresetExercise, PresetModel, PresetSession } from '@/domain/presets';

/** One exercise of a session: sets × [min, max] reps, rest in seconds, its place and why. */
function ex(
  exerciseId: string,
  sets: number,
  [min, max]: readonly [number, number],
  restSeconds: number,
  role: PresetExercise['role'],
  why: string,
  more: Pick<PresetExercise, 'alternatives' | 'perSide' | 'timed'> = {},
): PresetExercise {
  return { exerciseId, sets, reps: { min, max }, restSeconds, role, why, ...more };
}

/** Leg session, also the lower day of Upper / Lower. */
const LEGS: PresetSession = {
  id: 'legs',
  exercises: [
    ex('Barbell_Squat', 4, [5, 8], 180, 'mainCompound', 'squatFirst', {
      alternatives: ['Leg_Press', 'Hack_Squat'],
    }),
    ex('Romanian_Deadlift', 3, [8, 10], 150, 'mainCompound', 'rdlSecond'),
    ex('Dumbbell_Lunges', 3, [10, 10], 120, 'secondaryCompound', 'lungesThird', {
      alternatives: ['Barbell_Walking_Lunge'],
      perSide: true,
    }),
    ex('Leg_Extensions', 3, [12, 15], 75, 'isolation', 'legExtensionAfterSquat'),
    ex('Lying_Leg_Curls', 3, [12, 15], 75, 'isolation', 'legCurlAfterRdl', {
      alternatives: ['Seated_Leg_Curl'],
    }),
    ex('Standing_Calf_Raises', 3, [12, 15], 60, 'isolation', 'calvesLast', {
      alternatives: ['Seated_Calf_Raise'],
    }),
  ],
};

/**
 * Ready-made sessions, in the recommended order: heavy compound → secondary
 * compound → isolation (ACSM 2009, Simão 2012, Nunes 2021, see sources.ts).
 * Sets, reps and rests to be proofread by a coach.
 */
export const PRESET_MODELS: readonly PresetModel[] = [
  {
    id: 'push',
    sessions: [
      {
        id: 'push',
        exercises: [
          ex('Barbell_Bench_Press_-_Medium_Grip', 4, [6, 8], 150, 'mainCompound', 'benchFirst', {
            alternatives: ['Dumbbell_Bench_Press', 'Leverage_Chest_Press'],
          }),
          ex('Incline_Dumbbell_Press', 3, [8, 10], 120, 'secondaryCompound', 'inclineSecond'),
          ex(
            'Machine_Shoulder_Military_Press',
            3,
            [8, 10],
            120,
            'secondaryCompound',
            'shoulderPressAfterChest',
            { alternatives: ['Dumbbell_Shoulder_Press'] },
          ),
          ex('Side_Lateral_Raise', 3, [12, 15], 75, 'isolation', 'lateralRaiseAfterPress', {
            alternatives: ['trainerr:machine-lateral-raise'],
          }),
          ex('Triceps_Pushdown', 3, [10, 12], 75, 'isolation', 'tricepsLast', {
            alternatives: ['Triceps_Pushdown_-_Rope_Attachment'],
          }),
        ],
      },
    ],
  },
  {
    id: 'pull',
    sessions: [
      {
        id: 'pull',
        exercises: [
          ex('Pullups', 4, [6, 8], 150, 'mainCompound', 'pullupsFirst', {
            alternatives: ['trainerr:assisted-pullup', 'Wide-Grip_Lat_Pulldown'],
          }),
          ex('Bent_Over_Barbell_Row', 3, [8, 10], 120, 'mainCompound', 'rowSecond', {
            alternatives: ['Leverage_Iso_Row', 'trainerr:diverging-seated-row'],
          }),
          ex('Seated_Cable_Rows', 3, [10, 12], 90, 'secondaryCompound', 'cableRowThird'),
          ex('Face_Pull', 3, [12, 15], 60, 'isolation', 'facePullAfterRows', {
            alternatives: ['Reverse_Machine_Flyes'],
          }),
          ex('Dumbbell_Bicep_Curl', 3, [10, 12], 75, 'isolation', 'curlLast', {
            alternatives: ['Hammer_Curls'],
          }),
        ],
      },
    ],
  },
  { id: 'legs', sessions: [LEGS] },
  {
    id: 'fullBodyBeginner',
    sessions: [
      {
        id: 'fullBodyBeginner',
        exercises: [
          ex('Leg_Press', 3, [10, 10], 120, 'mainCompound', 'beginnerLegPress'),
          ex('Leverage_Chest_Press', 3, [10, 10], 120, 'mainCompound', 'beginnerChestPress'),
          ex('Wide-Grip_Lat_Pulldown', 3, [10, 10], 120, 'mainCompound', 'beginnerPulldown'),
          ex('Leverage_Iso_Row', 3, [10, 10], 90, 'secondaryCompound', 'beginnerRow', {
            alternatives: ['Seated_Cable_Rows', 'trainerr:diverging-seated-row'],
          }),
          ex('Plank', 3, [30, 30], 60, 'isolation', 'plankLast', { timed: true }),
        ],
      },
    ],
  },
  {
    id: 'upperLower',
    sessions: [
      {
        id: 'upper',
        exercises: [
          ex('Barbell_Bench_Press_-_Medium_Grip', 4, [6, 8], 150, 'mainCompound', 'upperBench', {
            alternatives: ['Dumbbell_Bench_Press', 'Leverage_Chest_Press'],
          }),
          ex('Bent_Over_Barbell_Row', 4, [6, 8], 150, 'mainCompound', 'upperRow', {
            alternatives: ['Leverage_Iso_Row', 'trainerr:diverging-seated-row'],
          }),
          ex(
            'Machine_Shoulder_Military_Press',
            3,
            [8, 10],
            120,
            'secondaryCompound',
            'upperShoulderPress',
            { alternatives: ['Dumbbell_Shoulder_Press'] },
          ),
          ex('Wide-Grip_Lat_Pulldown', 3, [8, 10], 120, 'secondaryCompound', 'upperPulldown', {
            alternatives: ['trainerr:assisted-pullup'],
          }),
          ex('Dumbbell_Bicep_Curl', 3, [10, 12], 75, 'isolation', 'upperCurl', {
            alternatives: ['Hammer_Curls'],
          }),
          ex('Triceps_Pushdown', 3, [10, 12], 75, 'isolation', 'upperTriceps', {
            alternatives: ['Triceps_Pushdown_-_Rope_Attachment'],
          }),
        ],
      },
      // The lower day is the leg session.
      { ...LEGS, id: 'lower' },
    ],
  },
];

export function presetSession(id: string): PresetSession | undefined {
  return PRESET_MODELS.flatMap((m) => m.sessions).find((s) => s.id === id);
}
