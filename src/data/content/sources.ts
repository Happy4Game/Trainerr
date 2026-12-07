/** Scientific and technical sources cited in the app (SPEC.md, "Sources"). */
export interface Source {
  readonly id: string;
  readonly label: string;
  readonly url: string;
  readonly theme: 'programme' | 'nutrition' | 'technique' | 'health' | 'models' | 'order';
}

export const SOURCES: readonly Source[] = [
  {
    id: 'ramosCampo2024',
    label:
      'Ramos-Campo et al., 2024 — séances séparées ou full body : force et muscle (Journal of Strength and Conditioning Research)',
    url: 'https://doi.org/10.1519/JSC.0000000000004774',
    theme: 'programme',
  },
  {
    id: 'schoenfeld2019',
    label:
      'Schoenfeld, Grgic & Krieger, 2019 — fréquence par muscle à volume égal (Journal of Sports Sciences)',
    url: 'https://doi.org/10.1080/02640414.2018.1555906',
    theme: 'programme',
  },
  {
    id: 'eddens2018',
    label:
      'Eddens, van Someren & Howatson, 2018 — ordre muscu et cardio dans la même séance (Sports Medicine)',
    url: 'https://doi.org/10.1007/s40279-017-0784-1',
    theme: 'programme',
  },
  {
    id: 'schumann2022',
    label:
      'Schumann et al., 2022 — cardio et muscu menés ensemble : force, muscle et explosivité (Sports Medicine)',
    url: 'https://doi.org/10.1007/s40279-021-01587-7',
    theme: 'programme',
  },
  {
    id: 'who2020',
    label: 'OMS, 2020 — lignes directrices sur l’activité physique et la sédentarité',
    url: 'https://www.ncbi.nlm.nih.gov/books/NBK566048/',
    theme: 'health',
  },
  {
    id: 'cdcIntensity',
    label: 'CDC — mesurer l’intensité d’une activité (le test de la parole)',
    url: 'https://www.cdc.gov/physical-activity-basics/measuring/',
    theme: 'health',
  },
  {
    id: 'schoenfeld2016',
    label: 'Schoenfeld, Ogborn & Krieger, 2016 — fréquence et hypertrophie (Sports Medicine)',
    url: 'https://pubmed.ncbi.nlm.nih.gov/27102172/',
    theme: 'programme',
  },
  {
    id: 'schoenfeld2017',
    label:
      'Schoenfeld, Ogborn & Krieger, 2017 — volume et hypertrophie (Journal of Sports Sciences)',
    url: 'https://researchgate.net/profile/Brad-Schoenfeld/publication/305455324_Dose-response_relationship_between_weekly_resistance_training_volume_and_increases_in_muscle_mass_A_systematic_review_and_meta-analysis/links/59dc0269458515e9ab4527d6/Dose-response-relationship-between-weekly-resistance-training-volume-and-increases-in-muscle-mass-A-systematic-review-and-meta-analysis.pdf',
    theme: 'programme',
  },
  {
    id: 'schoenfeld2017load',
    label:
      'Schoenfeld, Grgic, Ogborn & Krieger, 2017 — charges lourdes ou légères : force et muscle (Journal of Strength and Conditioning Research)',
    url: 'https://doi.org/10.1519/JSC.0000000000002200',
    theme: 'programme',
  },
  {
    id: 'schoenfeld2021',
    label:
      'Schoenfeld, Grgic, Van Every & Plotkin, 2021 — le continuum des répétitions réexaminé (Sports)',
    url: 'https://doi.org/10.3390/sports9020032',
    theme: 'programme',
  },
  {
    id: 'sbs',
    label: 'Stronger By Science — synthèse sur le volume d’entraînement',
    url: 'https://www.strongerbyscience.com/?p=56687',
    theme: 'programme',
  },
  {
    id: 'haugen2023',
    label: 'Haugen et al., 2023 — machines ou poids libres',
    url: 'https://oda.oslomet.no/oda-xmlui/handle/11250/3107243',
    theme: 'programme',
  },
  {
    id: 'zhang2025',
    label: 'Zhang et al., 2025 — supersets et séries classiques (Sports Medicine)',
    url: 'https://eprints.leedsbeckett.ac.uk/id/eprint/11908',
    theme: 'programme',
  },
  {
    id: 'morton2018',
    label:
      'Morton et al., 2018 — protéines et gains musculaires (British Journal of Sports Medicine)',
    url: 'https://openrepository.aut.ac.nz/items/8dea98a4-4e37-4c60-be43-4b6ece0bd9a5/full',
    theme: 'nutrition',
  },
  {
    id: 'collagen',
    label: 'Revue systématique — collagène et protéines (PMC)',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8521576/',
    theme: 'nutrition',
  },
  {
    id: 'barbend',
    label: 'BarBend — technique du développé couché',
    url: 'https://barbend.com/?p=54412',
    theme: 'technique',
  },
  {
    id: 'cressey',
    label: 'Eric Cressey — angle des coudes au développé couché',
    url: 'https://ericcressey.com/5-lose-fat-gain-muscle-get-strong-move-better-62/',
    theme: 'technique',
  },
  {
    id: 'bjsm2024',
    label: 'British Journal of Sports Medicine, 2024 — craquements du genou',
    url: 'https://bjsm.bmj.com/content/59/2/126',
    theme: 'health',
  },
  {
    id: 'fradkin2010',
    label:
      'Fradkin, Zazryn & Smoliga, 2010 — l’échauffement améliore la performance : revue et méta-analyse (Journal of Strength and Conditioning Research)',
    url: 'https://pubmed.ncbi.nlm.nih.gov/19996770/',
    theme: 'technique',
  },
  {
    id: 'behm2011',
    label:
      'Behm & Chaouachi, 2011 — étirements statiques et dynamiques avant l’effort (European Journal of Applied Physiology)',
    url: 'https://pubmed.ncbi.nlm.nih.gov/21373870/',
    theme: 'technique',
  },
  {
    id: 'acsm2011',
    label:
      'American College of Sports Medicine (Garber et al.), 2011 — quantité et qualité de l’exercice, dont l’échauffement (Medicine & Science in Sports & Exercise)',
    url: 'https://pubmed.ncbi.nlm.nih.gov/21694556/',
    theme: 'technique',
  },
  {
    id: 'herbert2022',
    label:
      'Herbert, de Noronha & Kamper, 2022 — s’étirer ne réduit pas les courbatures (revue Cochrane)',
    url: 'https://doi.org/10.1002/14651858.CD004577.pub3',
    theme: 'technique',
  },
  {
    id: 'afonso2021',
    label:
      'Afonso et al., 2021 — étirements et musculation améliorent autant l’amplitude articulaire : revue et méta-analyse (Healthcare)',
    url: 'https://doi.org/10.3390/healthcare9040427',
    theme: 'technique',
  },
  {
    id: 'jeffreysRamp',
    label: 'Ian Jeffreys — la méthode d’échauffement RAMP (Human Kinetics)',
    url: 'https://us.humankinetics.com/blogs/strength-conditioning-fitness/the-ramp-system',
    theme: 'technique',
  },
  {
    id: 'acsm2009',
    label:
      'American College of Sports Medicine, 2009 — modèles de progression en musculation (Medicine & Science in Sports & Exercise)',
    url: 'https://pubmed.ncbi.nlm.nih.gov/19204579/',
    theme: 'order',
  },
  {
    id: 'simao2012',
    label: 'Simão et al., 2012 — l’ordre des exercices en musculation (Sports Medicine)',
    url: 'https://pubmed.ncbi.nlm.nih.gov/22292516/',
    theme: 'order',
  },
  {
    id: 'nunes2021',
    label:
      'Nunes et al., 2021 — ordre des exercices, force et hypertrophie : méta-analyse (European Journal of Sport Science)',
    url: 'https://doi.org/10.1080/17461391.2020.1733672',
    theme: 'order',
  },
  {
    id: 'strengthlog',
    label: 'StrengthLog — comparatif des splits',
    url: 'https://www.strengthlog.com/best-workout-splits/',
    theme: 'models',
  },
  {
    id: 'phul',
    label: 'Power Lifting Technique — programme PHUL',
    url: 'https://powerliftingtechnique.com/phul-workout-program-power-hypertrophy-upper-lower/',
    theme: 'models',
  },
  {
    id: 'refalo2023',
    label:
      'Refalo et al., 2023 — aller ou non jusqu’à l’échec : effet sur le muscle (Sports Medicine)',
    url: 'https://pubmed.ncbi.nlm.nih.gov/36334240/',
    theme: 'programme',
  },
  {
    id: 'schoenfeld2016rest',
    label:
      'Schoenfeld et al., 2016 — 3 min de repos entre les séries contre 1 min (Journal of Strength and Conditioning Research)',
    url: 'https://pubmed.ncbi.nlm.nih.gov/26605807/',
    theme: 'programme',
  },
  {
    id: 'cheung2003',
    label:
      'Cheung, Hume & Maxwell, 2003 — les courbatures : durée et prise en charge (Sports Medicine)',
    url: 'https://pubmed.ncbi.nlm.nih.gov/12617692/',
    theme: 'health',
  },
  {
    id: 'watson2015',
    label:
      'Watson et al., 2015 — durée de sommeil recommandée chez l’adulte, consensus AASM et SRS (Journal of Clinical Sleep Medicine)',
    url: 'https://pubmed.ncbi.nlm.nih.gov/25979105/',
    theme: 'health',
  },
  {
    id: 'mcgillBig3',
    label:
      'MUSC Health — « The Big Three » de Stuart McGill : curl-up, gainage latéral et bird dog pour un tronc solide qui ménage le dos',
    url: 'https://muschealth.org/content-hub/News/2022/12/20/the-big-three',
    theme: 'technique',
  },
  {
    id: 'vispute2011',
    label:
      'Vispute et al., 2011 — 6 semaines d’abdos seuls ne réduisent pas la graisse du ventre (Journal of Strength and Conditioning Research)',
    url: 'https://pubmed.ncbi.nlm.nih.gov/21804427/',
    theme: 'programme',
  },
];

/** The "Warm up" tip follows these. */
export const WARMUP_SOURCE_IDS = ['jeffreysRamp', 'acsm2011', 'fradkin2010', 'behm2011'] as const;

/** The guided joint warm-up before each session: dynamic moves, no long static stretch. */
export const JOINT_WARMUP_SOURCE_IDS = ['fradkin2010', 'behm2011'] as const;

/** The core work: order in the session, spine-friendly moves, and what makes abs visible. */
export const CORE_SOURCE_IDS = ['acsm2009', 'mcgillBig3', 'vispute2011'] as const;

/** The guided stretches: 60 s per muscle, flexibility only, not before lifting. */
export const STRETCHING_SOURCE_IDS = ['acsm2011', 'afonso2021', 'herbert2022', 'behm2011'] as const;

/** Exercise order in a session: the ready-made sessions follow these. */
export const ORDER_SOURCE_IDS = ['acsm2009', 'simao2012', 'nunes2021'] as const;

export function sourceById(id: string): Source | undefined {
  return SOURCES.find((s) => s.id === id);
}
