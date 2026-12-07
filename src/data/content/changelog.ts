/**
 * "Nouveautés" page, newest first. Texts live in the translation files
 * (`changelog.items.<id>`), written for users, not developers. Add an entry
 * with each pull request that changes what the user sees.
 */
export interface ChangelogEntry {
  /** Title in `changelog.titles.<id>`. */
  readonly id: string;
  /** ISO date of the merge on main. */
  readonly date: string;
  readonly items: readonly string[];
}

export const CHANGELOG: readonly ChangelogEntry[] = [
  {
    id: 'stableSessions',
    date: '2026-12-07',
    items: ['sameOrder', 'noRepeat'],
  },
  {
    id: 'coreCircuit',
    date: '2026-12-07',
    items: ['coreAfter', 'coreBefore', 'coreProgram', 'coreOwn'],
  },
  {
    id: 'detailsDecember',
    date: '2026-12-01',
    items: [
      'warmupCounted',
      'recordsToday',
      'noteKept',
      'photoCompare',
      'screenOn',
      'cardioKept',
      'weighingConfirm',
      'biggerButtons',
      'fewerNudges',
      'iosFrench',
    ],
  },
  {
    id: 'reliabilityDecember',
    date: '2026-12-01',
    items: ['splitMachine', 'errorsShown', 'photoImport', 'cameraStuck', 'pastSessionEdit'],
  },
  {
    id: 'adviceDecember',
    date: '2026-12-01',
    items: ['weeklyAdvice', 'moreTips', 'noServer'],
  },
  {
    id: 'privacyDecember',
    date: '2026-12-01',
    items: ['googleBackup', 'photosStay', 'galleryCopiesRemoved'],
  },
  {
    id: 'fixesDecember',
    date: '2026-12-01',
    items: [
      'bicepsPhotos',
      'tiredEverySet',
      'poundsCsv',
      'doubleTap',
      'makeUpSession',
      'crowdedBanner',
      'zeroRepRecord',
    ],
  },
  {
    id: 'mascot',
    date: '2026-11-26',
    items: ['mascotCheers', 'mascotTalks', 'waves', 'liveNumbers', 'decorationsSetting'],
  },
  {
    id: 'smoothMotion',
    date: '2026-11-26',
    items: ['tabFade', 'segmentSlide', 'sessionSteps', 'foldOpen', 'reducedMotion'],
  },
  {
    id: 'warmupRest',
    date: '2026-11-26',
    items: ['warmupRest', 'ownWarmupAlways', 'lightWeekReminder'],
  },
  {
    id: 'newDay',
    date: '2026-11-19',
    items: ['newDay'],
  },
  {
    id: 'reliableBackups',
    date: '2026-11-19',
    items: ['encryptedBackupFix', 'errorsTranslated'],
  },
  {
    id: 'photoPoses',
    date: '2026-11-19',
    items: ['cameraLoading', 'poseGuides', 'photosInGallery'],
  },
  {
    id: 'historyOnCard',
    date: '2026-11-16',
    items: ['historyOnCard'],
  },
  {
    id: 'busyReorder',
    date: '2026-11-15',
    items: ['busyReorder', 'busyInOrder'],
  },
  {
    id: 'notInShapeVisible',
    date: '2026-11-14',
    items: ['tiredReminder', 'tiredBetter'],
  },
  {
    id: 'ownWarmup',
    date: '2026-11-14',
    items: ['ownWarmupLog', 'ownWarmupFix', 'ownWarmupSkip'],
  },
  {
    id: 'autoFinish',
    date: '2026-11-13',
    items: ['autoFinish', 'autoFinishCardio'],
  },
  {
    id: 'twoTimesBack',
    date: '2026-11-12',
    items: ['twoTimesBack', 'fullHistory'],
  },
  {
    id: 'machineSplit',
    date: '2026-11-09',
    items: ['legPressSplit', 'rowSplit', 'splitQuestion'],
  },
  {
    id: 'guidedStretching',
    date: '2026-11-07',
    items: ['guidedStretchingSteps', 'guidedStretchingAnytime', 'guidedStretchingMuscles'],
  },
  {
    id: 'guidedWarmup',
    date: '2026-11-07',
    items: ['guidedWarmupSteps', 'guidedWarmupMuscles', 'guidedWarmupSkip'],
  },
  {
    id: 'rirRest',
    date: '2026-11-06',
    items: ['rirButtons', 'fixedRest', 'calendar'],
  },
  {
    id: 'failureAndRest',
    date: '2026-11-05',
    items: ['failureKept', 'restPreview', 'compareSets', 'machineRange', 'machineSwitch'],
  },
  {
    id: 'photosAndReminders',
    date: '2026-11-05',
    items: [
      'photoViewer',
      'photoCompare',
      'moreSlots',
      'exactSlots',
      'moreReminders',
      'reminderTap',
      'fixPastReminders',
      'fixPlanningStart',
      'fixDisplay',
    ],
  },
  {
    id: 'restEverywhere',
    date: '2026-10-30',
    items: ['restInExports', 'restInSummary'],
  },
  {
    id: 'drawingsAndRest',
    date: '2026-10-28',
    items: ['moreDrawings', 'tapDrawing', 'historyDrawings', 'restTaken', 'cardioDrawings'],
  },
  {
    id: 'catalogTab',
    date: '2026-10-27',
    items: ['catalogTab'],
  },
  {
    id: 'flexibleSession',
    date: '2026-10-27',
    items: ['precisionEdit', 'newestFirst', 'busyChoice', 'addFocus', 'restKept', 'ownRepRange'],
  },
  {
    id: 'planningTab',
    date: '2026-10-27',
    items: ['planningTab'],
  },
  {
    id: 'bodyTab',
    date: '2026-10-27',
    items: ['bodyTab', 'inAppCamera', 'photoCount'],
  },
  {
    id: 'cameraFix',
    date: '2026-10-27',
    items: ['cameraFix'],
  },
  {
    id: 'programChoice',
    date: '2026-10-27',
    items: ['programChoice'],
  },
  {
    id: 'cardio',
    date: '2026-10-27',
    items: ['cardioSessions', 'cardioLog', 'cardioCatalog'],
  },
  {
    id: 'photoGallery',
    date: '2026-10-27',
    items: ['photoGallery', 'photoImport', 'photoCompare'],
  },
  {
    id: 'smootherStart',
    date: '2026-10-27',
    items: ['autoNext', 'testSetQuestion', 'usualLoadsToday'],
  },
  {
    id: 'sessionSwap',
    date: '2026-10-27',
    items: ['sessionSwap'],
  },
  {
    id: 'longerRest',
    date: '2026-10-27',
    items: ['longerRest', 'searchLabel'],
  },
  {
    id: 'sessionInsights',
    date: '2026-10-27',
    items: ['sessionInsights'],
  },
  {
    id: 'carryOverOrder',
    date: '2026-10-27',
    items: ['carryOverOrder'],
  },
  {
    id: 'clearFeedback',
    date: '2026-10-27',
    items: ['setSaved', 'switchSheet'],
  },
  {
    id: 'healthConnect',
    date: '2026-10-27',
    items: ['healthConnectImport'],
  },
  {
    id: 'easySwitch',
    date: '2026-10-27',
    items: ['switchButton', 'switchNext'],
  },
  {
    id: 'bodyWeight',
    date: '2026-10-27',
    items: ['weightCurve', 'weightDate', 'weightImport'],
  },
  {
    id: 'clearerSession',
    date: '2026-10-27',
    items: ['feedback', 'changelog', 'scrollTop', 'steppers'],
  },
  {
    id: 'wholeWeek',
    date: '2026-10-27',
    items: [
      'neglected',
      'closeMachines',
      'addToPlan',
      'noLoadCap',
      'muscleSearch',
      'updateCheck',
      'pastSession',
    ],
  },
  {
    id: 'newLook',
    date: '2026-10-27',
    items: ['design', 'stats', 'exports', 'notInShape', 'trophies', 'shareRecap'],
  },
  {
    id: 'firstRelease',
    date: '2026-10-26',
    items: ['presets', 'swapMachine', 'machineSetup', 'assisted', 'restScreen', 'autoUpdate'],
  },
];
