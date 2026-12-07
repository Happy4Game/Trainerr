# 0008 — Séance stable d'une fois sur l'autre, sans mouvement en double

Date : 2026-12-07 · Statut : accepté (plan validé par Thibaut le 2026-12-07 : « Tu peux commencer »)

## Contexte

Thibaut choisit sa charge et ses répétitions d'après l'historique de chaque machine. Or l'appli reconstruisait la séance à chaque fois : les muscles en retard sur la semaine, les machines restées occupées ou un nouveau favori changeaient les exercices et leur place. Un même exercice fait plus tard dans la séance donne moins de répétitions à charge égale (Simão et al. 2005 et 2007, résumés dans [Simão et al. 2010](https://pmc.ncbi.nlm.nih.gov/articles/PMC3737971/)) : l'historique mélangeait alors progrès et fatigue.

Le choix glouton (`pickCovering`) prenait aussi, une fois les muscles couverts, le premier polyarticulaire venu : souvent un 2e développé couché (barre puis haltères), alors que les deux font le même travail des pecs ([Saeterbakken et al. 2011](https://read.qxmd.com/read/21225489/a-comparison-of-muscle-activity-and-1-rm-strength-of-three-chest-press-exercises-with-different-stability-requirements)) et que varier sans méthode n'aide pas ([Kassiano et al. 2022](https://pubmed.ncbi.nlm.nih.gov/35438660/)).

## Décision

1. **Séance stable** : `stableSession` reprend la séance précédente du même type (template), dans son ordre. L'ordre est gardé dans les réglages (`sessionOrders`, avant les remplacements de machine) au début de chaque séance normale ; sans lui, le plan de la dernière séance du même type sert de point de départ. Seules sortent les machines retirées des favoris, celles d'une zone à ménager et les mouvements en double ; `buildSession` remplit leur place, au même rôle.
2. **Recalcul à la demande** : le bouton « Recalculer la séance » n'apparaît que si la séance reconstruite serait différente. Il remplace l'ordre gardé.
3. **Mouvement** (`movementOf`) : muscles principaux + polyarticulaire ou isolation + angle lu dans l'identifiant du catalogue (incliné, décliné, dips). Barre, haltères et machine au même angle = un seul mouvement. `buildSession` ne répète un mouvement que si rien d'autre ne remplit la séance.

## Conséquences

- Les muscles en retard ne changent plus la séance tout seuls : ils comptent quand la séance est construite ou recalculée. Le compteur de séries par muscle continue de prévenir.
- La première séance après la mise à jour peut perdre un mouvement en double une fois ; ensuite, elle ne bouge plus.
- L'angle déduit du nom peut se tromper sur quelques exercices rares du catalogue ; les développés courants sont testés.
- Séances perso, séances types, express et à la maison ne changent pas.
