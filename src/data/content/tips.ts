/**
 * "Bien débuter" cards (SPEC.md). Texts live in the translation files
 * (`tips.items.<id>.title` / `.body`). Every health or training card cites
 * a source (src/data/content/sources.ts): the Today tab shows one per week.
 */
import { ORDER_SOURCE_IDS, WARMUP_SOURCE_IDS } from './sources';

export interface Tip {
  readonly id: string;
  readonly theme:
    | 'technique'
    | 'effort'
    | 'progression'
    | 'programme'
    | 'nutrition'
    | 'recovery'
    | 'health'
    | 'motivation'
    | 'etiquette';
  readonly sourceIds: readonly string[];
  readonly status: 'sourced' | 'coachReview' | 'internal' | 'none';
}

export const TIPS: readonly Tip[] = [
  { id: 'completeReps', theme: 'technique', sourceIds: [], status: 'coachReview' },
  {
    id: 'warmup',
    theme: 'technique',
    sourceIds: WARMUP_SOURCE_IDS,
    status: 'sourced',
  },
  { id: 'benchElbows', theme: 'technique', sourceIds: ['barbend', 'cressey'], status: 'sourced' },
  { id: 'repsInReserve', theme: 'effort', sourceIds: ['refalo2023'], status: 'sourced' },
  { id: 'progression', theme: 'progression', sourceIds: [], status: 'internal' },
  { id: 'setsPerWeek', theme: 'programme', sourceIds: ['schoenfeld2017'], status: 'sourced' },
  {
    id: 'heavyOrLight',
    theme: 'effort',
    sourceIds: ['schoenfeld2017load', 'schoenfeld2021'],
    status: 'sourced',
  },
  { id: 'restBetweenSets', theme: 'effort', sourceIds: ['schoenfeld2016rest'], status: 'sourced' },
  { id: 'exerciseOrder', theme: 'programme', sourceIds: [...ORDER_SOURCE_IDS], status: 'sourced' },
  { id: 'frequency', theme: 'programme', sourceIds: ['schoenfeld2016', 'sbs'], status: 'sourced' },
  { id: 'machines', theme: 'programme', sourceIds: ['haugen2023'], status: 'sourced' },
  {
    id: 'splitOrFullBody',
    theme: 'programme',
    sourceIds: ['ramosCampo2024', 'schoenfeld2019', 'schoenfeld2016'],
    status: 'sourced',
  },
  {
    id: 'cardioOrder',
    theme: 'programme',
    sourceIds: ['eddens2018', 'schumann2022'],
    status: 'sourced',
  },
  { id: 'cardioAmount', theme: 'health', sourceIds: ['who2020'], status: 'sourced' },
  { id: 'cardioIntensity', theme: 'health', sourceIds: ['cdcIntensity'], status: 'sourced' },
  { id: 'protein', theme: 'nutrition', sourceIds: ['morton2018'], status: 'sourced' },
  { id: 'collagen', theme: 'nutrition', sourceIds: ['collagen'], status: 'sourced' },
  { id: 'soreness', theme: 'recovery', sourceIds: ['cheung2003'], status: 'sourced' },
  { id: 'sleep', theme: 'recovery', sourceIds: ['watson2015'], status: 'sourced' },
  { id: 'kneeCracking', theme: 'health', sourceIds: ['bjsm2024'], status: 'sourced' },
  { id: 'photo', theme: 'motivation', sourceIds: [], status: 'none' },
  { id: 'etiquette', theme: 'etiquette', sourceIds: [], status: 'none' },
];
