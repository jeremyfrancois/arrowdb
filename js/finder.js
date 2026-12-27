// Arrow finder: ranks every shaft of the database against the archer's set-up.
import {
  t, addStrings, translatePage, $, $$, esc, icon, isNum, loadArrows, CATEGORY_ICONS,
  categoriesHtml, colorsHtml, linkHtml, straightnessHtml, lang,
} from './common.js';
import { BOW_TYPES, rate, arrowMetrics, idealSpine, woodSpine, WOOD_DIAMETERS, speedCorrection, SPEED_LIMITS } from './spine.js';
import { STU_BOWS, STU_STRINGS, STU_STRIKES, STU_TOLERANCE, stuRequired, stuRate, stuStaticFor, stuSpeed } from './stumiller.js';

addStrings({
  en: {
    'f.bow': 'Your bow',
    'f.bowType': 'Bow type',
    'bow.recurve': 'Recurve',
    'bow.longbow': 'Longbow',
    'bow.compound': 'Compound',
    'f.limbs': 'Limb type',
    'f.limbs.longbow_standard': 'Standard (wood / fibreglass)',
    'f.limbs.longbow_carbon': 'Carbon',
    'f.limbs.longbow_standard.hint': '',
    'f.limbs.longbow_carbon.hint': 'Faster than standard limbs: needs a slightly stiffer shaft',
    'f.limbs.recurve_standard': 'Standard',
    'f.limbs.recurve_competition': 'Competition (carbon)',
    'f.limbs.recurve_super': 'Super-recurve',
    'f.limbs.recurve_standard.hint': 'Traditional recurve, wood / fibreglass limbs',
    'f.limbs.recurve_competition.hint': 'Olympic recurve and barebow',
    'f.limbs.recurve_super.hint': 'Limbs with a pronounced recurve (Border CV2 and above, Uukha VX…)',
    'f.drawWeight': 'Draw weight on the fingers',
    'f.drawWeight.peak': 'Peak draw weight',
    'f.drawWeight.hint': 'Measured at your own draw length',
    'f.drawWeight.peakHint': 'As set on the bow, before let-off',
    'f.drawLength': 'Draw length (AMO)',
    'f.braceHeight': 'Brace height',
    'f.cam': 'Cam profile',
    'f.cam.soft': 'Soft / smooth',
    'f.cam.medium': 'Medium',
    'f.cam.hard': 'Hard / speed cam',
    'f.string': 'String',
    'f.string.dacron': 'Dacron (B-50)',
    'f.string.modern': 'Modern (Fast Flight, 8125…)',
    'f.centershot': 'Arrow shelf',
    'f.centershot.past': 'Cut past centre',
    'f.centershot.center': 'Cut to centre',
    'f.centershot.before': 'Not cut to centre',
    'f.details': 'Details & adjustments',
    'f.details.hint': 'Optional: a speed measured with a chronograph, at the draw weight and draw length above, refines the spine calculation.',
    'f.speed': 'Measured arrow speed',
    'f.speedMass': 'Weight of the arrow measured',
    'f.speed.both': 'Fill in both the speed and the total weight of that arrow to apply the correction.',
    'f.speed.invalid': 'Not applied: the speed must be {s0}–{s1} fps and the arrow weight {m0}–{m1} gr.',
    'f.speed.result': 'Expected for this set-up: about {exp} fps. Measured: {fps} fps. Equivalent weight corrected by {pct}.',
    'f.speed.clamped': 'The gap is unusually large, so the correction was capped. Check the speed, arrow weight and draw weight.',
    'factor.speed': 'Measured speed',
    'f.arrow': 'Your arrow',
    'f.arrowLength': 'Arrow length',
    'f.arrowLength.hint': 'Nock throat to end of shaft',
    'f.point': 'Point weight',
    'f.insert': 'Insert',
    'f.insert.hint': 'Empty: the shaft\'s own insert',
    'f.nock': 'Nock',
    'f.nock.hint': 'Empty: the shaft\'s own nock',
    'f.fletching': 'Fletching (total)',
    'f.fletching.hint': 'e.g. 3 vanes × 6 gr = 18',
    'f.auto': 'auto',
    'f.material': 'Shaft',
    'f.material.carbon': 'Carbon / aluminium (catalogue)',
    'f.material.wood': 'Wooden shaft',
    'f.woodDia': 'Outer diameter',
    'f.woodGpi': 'Shaft weight',
    'f.woodGpi.hint': 'Empty: {gpi} gpi, typical for {dia}',
    'f.woodGpi.total': '{gr} gr for the shaft alone',
    'f.woodSpine': 'Wooden shaft spine',
    'f.woodGroup': 'Order a {lo}–{hi} lb spine group',
    'f.woodFor': '{dia} shaft, {gpi} gpi, cut at {len}"',
    'f.woodRange': 'Usual range for {dia}: {lo}–{hi} lb.',
    'f.woodOut': 'This spine is outside the usual range of {dia} shafts ({lo}–{hi} lb).',
    'f.woodSuggest': 'Consider {dias}.',
    'f.woodNote': 'Wooden shafts vary from one to the next: have them spined and weighed, then confirm with bare-shaft tuning. Spine in lb follows the AMO standard (2 lb on a 26" span).',
    'f.or': ' or ',
    'f.model': 'Calculation model',
    'f.model.arrowdb': 'ArrowDB',
    'f.model.stu': 'Stu Miller (Dynamic Spine Calculator)',
    'f.model.arrowdb.hint': 'ArrowDB\'s own model, based on shaft mechanics',
    'f.model.stu.hint': 'Formulas of Stu Miller\'s spreadsheet (rev. 12/25/10-V2): the arrow\'s dynamic spine should be within 2 lb of the bow\'s',
    'f.stuBow': 'Bow class',
    'f.stuBow.selfLongbow': 'Self bow / straight-limbed longbow',
    'f.stuBow.drLongbow': 'Deflex-reflex longbow',
    'f.stuBow.recurve': 'Recurve',
    'f.stuBow.perfRecurve': 'Performance recurve / horsebow',
    'f.stuBow.hint': 'Performance: carbon or foam-core limbs, highly recurved bows',
    'f.stuString': 'String',
    'f.stuString.b50': 'Dacron (B-50)',
    'f.stuString.ff': 'Fast Flight, {n} strands',
    'f.strike': 'Strike plate position',
    'f.strike.centre': 'centre',
    'f.strike.hint': 'From the string centreline to the strike plate surface. Negative: cut past centre; positive: not cut to centre',
    'f.formFactor': 'Personal form factor',
    'f.formFactor.hint': 'Usually 0. Each point adds 1.5% to the required spine',
    'f.stuRequired': 'Required dynamic spine',
    'f.stuRequired.detail': '{w} lb × {k} + {s} lb for the strike plate',
    'factor.stuBow': 'Bow class',
    'factor.stuString': 'String',
    'factor.form': 'Personal form factor',
    'factor.strike': 'Strike plate position',
    'r.dynamic': 'Dyn. spine',
    'r.speed': 'Speed',
    'fit.labelLb': '{lb} lb {dir} than required',
    'f.prefs': 'Preferences',
    'f.allCats': 'All',
    'f.innerDia': 'Inner diameter',
    'f.innerDia.any': 'All diameters',
    'f.innerDia.option': '{inch}" · {mm} mm ({n} {n|shaft|shafts})',
    'f.innerDia.hint': 'Close sizes (±0.002") are grouped: they take the same points and inserts',
    'f.brands': 'Brands',
    'f.brands.hint': 'Narrow the matching arrows to one or more brands',
    'f.sort': 'Sort results by',
    'f.sort.fit': 'Best spine match',
    'f.sort.light': 'Lightest arrow',
    'f.sort.heavy': 'Heaviest arrow',
    'f.sort.foc': 'Highest FOC',
    'f.reset': 'Reset to defaults',
    'f.share': 'Copy link to this set-up',
    'f.copied': 'Link copied',
    'f.more': 'Show more',
    'f.jump': 'See the {n} results ↓',
    'f.invalid': 'Fill in the bow and arrow fields to see recommendations.',
    'f.idealSpine': 'Ideal static spine',
    'f.equivWeight': 'Equivalent bow weight',
    'f.idealFor': 'for a {gpi} gpi shaft cut at {len}"',
    'f.factors': 'Adjustments',
    'factor.bowType': 'Bow type',
    'factor.cam': 'Cam profile',
    'factor.string': 'String material',
    'factor.centershot': 'Centre shot',
    'factor.powerStroke': 'Power stroke (draw length − brace height)',
    'factor.frontMass': 'Front mass (point + insert)',
    'f.count': '{n} {n|model matches|models match} your set-up',
    'f.none': 'No shaft in the database matches this set-up. Try another category or diameter limit, or check the draw weight and arrow length.',
    'grade.good': 'Good match',
    'grade.tunable': 'Tunable',
    'fit.stiffer': 'stiffer',
    'fit.weaker': 'weaker',
    'fit.exact': 'right on',
    'fit.label': '{pct} {dir} than ideal',
    'gauge.stiff': 'Stiff',
    'gauge.weak': 'Weak',
    'r.spine': 'Spine',
    'r.total': 'Total weight',
    'r.foc': 'FOC',
    'r.gpp': 'gr/lb',
    'r.od': 'O.D.',
    'r.also': 'Also',
    'r.gppWarn': 'Under 5 gr per lb: check your bow maker\'s minimum arrow weight before shooting.',
    'r.cut': 'Shaft {len}" long: too short for your arrow length',
    'f.about': 'How does it work?',
    'f.about.body': `
      <p>ArrowDB estimates the <strong>dynamic spine</strong> your set-up needs, then ranks each shaft in the database by how close its static spine is to that ideal, for your own arrow length and components. By default it uses an original model, described below. You can also choose the formulas of Stu Miller's Dynamic Spine Calculator (see the end of this section).</p>
      <ol>
        <li><strong>Physics.</strong> During the shot the string pushes the nock while the arrow's mass resists. The shaft behaves like a slender column under load: how much it flexes depends on that load compared with its bending stiffness. This is the mechanism described by Klopsteg (1943), modelled by Pekalski (1990), Kooi &amp; Sparenberg (1997) and Park (2013).</li>
        <li><strong>Static spine.</strong> The spine number (ASTM F2031: deflection in thousandths of an inch under 1.94 lb on a 28" span) is inversely proportional to the shaft's bending stiffness.</li>
        <li><strong>Arrow length.</strong> Required stiffness grows with length to the power 2.5, between Euler buckling (2) and static bending (3). Williams (Bristol, 2025), using Park's model, found that manufacturer charts recommend shafts that are too stiff for long arrows.</li>
        <li><strong>Front mass.</strong> A heavier point and insert increase the load carried by the shaft: the arrow acts weaker. The effect is computed from the share of the arrow's mass in front of the shaft's middle.</li>
        <li><strong>Bow.</strong> The draw weight is scaled by the bow and limb type (efficiency and how the string is released), the cam profile, the string material, the centre shot and the power stroke.</li>
        <li><strong>Measured speed (optional).</strong> The arrow's kinetic energy is compared with that of a typical bow of the same type and settings. At equal arrow weight, the force on the shaft follows the square of the speed: a bow 3% faster than expected needs a shaft about 6% stiffer. The correction is limited to −25% / +30%.</li>
        <li><strong>Calibration.</strong> The model is set so that its results agree with manufacturers' selection charts for reference set-ups (for example, a recurve with competition limbs at 40 lb with a 28" arrow needs a spine of about 600).</li>
      </ol>
      <p><strong>Wooden shafts.</strong> Wooden shafts are sold by spine in pounds and by outer diameter (5/16", 11/32", 23/64"). ArrowDB runs the same model with the wooden shaft's weight (gpi) and no insert, then converts the ideal static spine to AMO pounds: 26 divided by the deflection in inches under 2 lb on a 26" span. This spine is often higher than the draw weight of the bow.</p>
      <p><strong>Stu Miller model.</strong> For longbows and recurves, ArrowDB can apply the formulas of Stu Miller's <em>Dynamic Spine Calculator</em> spreadsheet (rev. 12/25/10-V2), checked against the spreadsheet itself on 200 random set-ups. It compares two numbers in pounds. The bow requires: draw weight × bow class (0.97 to 1.07) × string (1 for Dacron, 1.025 to 1.15 for Fast Flight depending on the strand count) × form factor, plus 18 lb (strike plate 3/16" past centre) to −27 lb (7/8" outside). The arrow provides: its AMO static spine (ASTM spine × 0.825), corrected for shaft length (relative to 29"), point and insert weight (relative to 125 gr, minus what sits at the back: nock and fletching), total weight and outer diameter (relative to 11/32"). The two numbers should be within about 2 lb; brace height and strike plate do the rest. The speed shown is Stu Miller's estimate, calibrated on a shooting machine: read it as a maximum.</p>
      <p><strong>Limits.</strong> Tapered or barrelled shafts (X10, A/C/E…) are treated as parallel shafts of the same spine. Release quality, plunger setting and bow tuning are not modelled. Treat the result as a starting point and confirm it with bare-shaft or paper tuning. On a compound, recent tests show that a slightly stiffer shaft is easier to tune than a weaker one, so the stiff side tolerance is wider.</p>
      <p class="refs"><strong>References.</strong> Klopsteg P.E., <em>Physics of bows and arrows</em>, Am. J. Phys. 11 (1943). Pekalski R., <em>Experimental and theoretical research in archery</em>, J. Sports Sci. 8 (1990). Kooi B.W. &amp; Sparenberg J.A., <em>On the mechanics of the arrow: Archer's Paradox</em>, J. Eng. Math. (1997). Park J.L., <em>Arrow behaviour in the lateral plane during and immediately following the power stroke of a recurve archery bow</em>, Proc. IMechE P 227 (2013). Williams A., <em>Modelling arrow dynamics for optimised recurve archery arrow selection</em>, University of Bristol (2025). ASTM F2031, <em>Standard test method for measurement of arrow shaft static spine</em>.</p>`,
  },
  fr: {
    'f.bow': 'Votre arc',
    'f.bowType': 'Type d\'arc',
    'bow.recurve': 'Recurve',
    'bow.longbow': 'Longbow',
    'bow.compound': 'Poulies',
    'f.limbs': 'Type de branches',
    'f.limbs.longbow_standard': 'Standard (bois / fibre de verre)',
    'f.limbs.longbow_carbon': 'Carbone',
    'f.limbs.longbow_standard.hint': '',
    'f.limbs.longbow_carbon.hint': 'Plus rapide qu\'un longbow standard : demande un tube un peu plus raide',
    'f.limbs.recurve_standard': 'Standard',
    'f.limbs.recurve_competition': 'Compétition (carbone)',
    'f.limbs.recurve_super': 'Super-recurve',
    'f.limbs.recurve_standard.hint': 'Recurve traditionnel, branches bois / fibre de verre',
    'f.limbs.recurve_competition.hint': 'Classique olympique et barebow',
    'f.limbs.recurve_super.hint': 'Branches à forte courbure (Border CV2 et plus, Uukha VX…)',
    'f.drawWeight': 'Puissance aux doigts',
    'f.drawWeight.peak': 'Puissance maximale',
    'f.drawWeight.hint': 'Mesurée à votre allonge',
    'f.drawWeight.peakHint': 'Réglée sur l\'arc, avant le let-off',
    'f.drawLength': 'Allonge (AMO)',
    'f.braceHeight': 'Band (brace height)',
    'f.cam': 'Profil des cames',
    'f.cam.soft': 'Doux',
    'f.cam.medium': 'Moyen',
    'f.cam.hard': 'Agressif',
    'f.string': 'Corde',
    'f.string.dacron': 'Dacron (B-50)',
    'f.string.modern': 'Moderne (Fast Flight, 8125…)',
    'f.centershot': 'Fenêtre',
    'f.centershot.past': 'Au-delà du centre',
    'f.centershot.center': 'Au centre',
    'f.centershot.before': 'En deçà du centre',
    'f.details': 'Détails et ajustements',
    'f.details.hint': 'Facultatif : une vitesse mesurée au chronographe, à la puissance et à l\'allonge indiquées ci-dessus, affine le calcul du spine.',
    'f.speed': 'Vitesse de flèche mesurée',
    'f.speedMass': 'Poids de la flèche mesurée',
    'f.speed.both': 'Renseignez la vitesse et le poids total de cette flèche pour appliquer la correction.',
    'f.speed.invalid': 'Non appliqué : la vitesse doit être de {s0} à {s1} fps et le poids de flèche de {m0} à {m1} gr.',
    'f.speed.result': 'Attendue pour ce réglage : environ {exp} fps. Mesurée : {fps} fps. Puissance équivalente corrigée de {pct}.',
    'f.speed.clamped': 'L\'écart est inhabituel : la correction a été plafonnée. Vérifiez la vitesse, le poids de flèche et la puissance.',
    'factor.speed': 'Vitesse mesurée',
    'f.arrow': 'Votre flèche',
    'f.arrowLength': 'Longueur de flèche',
    'f.arrowLength.hint': 'Du fond d\'encoche au bout du tube',
    'f.point': 'Poids de pointe',
    'f.insert': 'Insert',
    'f.insert.hint': 'Vide : l\'insert du tube',
    'f.nock': 'Encoche',
    'f.nock.hint': 'Vide : l\'encoche du tube',
    'f.fletching': 'Empennage (total)',
    'f.fletching.hint': 'ex. 3 plumes × 6 gr = 18',
    'f.auto': 'auto',
    'f.material': 'Matériau du tube',
    'f.material.carbon': 'Carbone / alu (catalogue)',
    'f.material.wood': 'Fût bois',
    'f.woodDia': 'Diamètre extérieur',
    'f.woodGpi': 'Poids du fût',
    'f.woodGpi.hint': 'Vide : {gpi} gpi, typique en {dia}',
    'f.woodGpi.total': '{gr} gr pour le fût seul',
    'f.woodSpine': 'Spine du fût bois',
    'f.woodGroup': 'Commander des fûts de {lo}–{hi} lb',
    'f.woodFor': 'fût {dia}, {gpi} gpi, coupé à {len}"',
    'f.woodRange': 'Plage habituelle en {dia} : {lo}–{hi} lb.',
    'f.woodOut': 'Ce spine sort de la plage habituelle des fûts {dia} ({lo}–{hi} lb).',
    'f.woodSuggest': 'Envisagez plutôt {dias}.',
    'f.woodNote': 'Les fûts bois varient d\'un fût à l\'autre : faites-les trier par spine et par poids, puis confirmez par un réglage tube nu. Le spine en livres suit la norme AMO (2 lb, entraxe de 26").',
    'f.or': ' ou ',
    'f.model': 'Modèle de calcul',
    'f.model.arrowdb': 'ArrowDB',
    'f.model.stu': 'Stu Miller (Dynamic Spine Calculator)',
    'f.model.arrowdb.hint': 'Modèle propre à ArrowDB, fondé sur la mécanique des tubes',
    'f.model.stu.hint': 'Formules du tableur de Stu Miller (rév. 12/25/10-V2) : le spine dynamique de la flèche doit être à moins de 2 lb de celui de l\'arc',
    'f.stuBow': 'Catégorie d\'arc',
    'f.stuBow.selfLongbow': 'Arc tout bois / longbow à branches droites',
    'f.stuBow.drLongbow': 'Longbow deflex-reflex',
    'f.stuBow.recurve': 'Recurve',
    'f.stuBow.perfRecurve': 'Recurve performant / arc de cheval',
    'f.stuBow.hint': 'Performant : branches carbone ou à noyau mousse, arcs très recurvés',
    'f.stuString': 'Corde',
    'f.stuString.b50': 'Dacron (B-50)',
    'f.stuString.ff': 'Fast Flight, {n} brins',
    'f.strike': 'Position de la plaque d\'appui',
    'f.strike.centre': 'centre',
    'f.strike.hint': 'De l\'axe de la corde à la surface de la plaque. Négatif : fenêtre au-delà du centre ; positif : en deçà',
    'f.formFactor': 'Facteur de forme personnel',
    'f.formFactor.hint': 'En général 0. Chaque point ajoute 1,5 % au spine requis',
    'f.stuRequired': 'Spine dynamique requis',
    'f.stuRequired.detail': '{w} lb × {k} + {s} lb pour la plaque d\'appui',
    'factor.stuBow': 'Catégorie d\'arc',
    'factor.stuString': 'Corde',
    'factor.form': 'Facteur de forme personnel',
    'factor.strike': 'Position de la plaque d\'appui',
    'r.dynamic': 'Spine dyn.',
    'r.speed': 'Vitesse',
    'fit.labelLb': '{lb} lb {dir} que requis',
    'f.prefs': 'Préférences',
    'f.allCats': 'Toutes',
    'f.innerDia': 'Diamètre intérieur',
    'f.innerDia.any': 'Tous les diamètres',
    'f.innerDia.option': '{inch}" · {mm} mm ({n} {n|tube|tubes})',
    'f.innerDia.hint': 'Les tailles proches (±0,002") sont regroupées : elles acceptent les mêmes pointes et inserts',
    'f.brands': 'Marques',
    'f.brands.hint': 'Restreindre les flèches adaptées à une ou plusieurs marques',
    'f.sort': 'Trier les résultats par',
    'f.sort.fit': 'Meilleur spine',
    'f.sort.light': 'Flèche la plus légère',
    'f.sort.heavy': 'Flèche la plus lourde',
    'f.sort.foc': 'FOC le plus élevé',
    'f.reset': 'Valeurs par défaut',
    'f.share': 'Copier le lien de ce réglage',
    'f.copied': 'Lien copié',
    'f.more': 'Voir plus',
    'f.jump': 'Voir les {n} résultats ↓',
    'f.invalid': 'Renseignez l\'arc et la flèche pour voir les recommandations.',
    'f.idealSpine': 'Spine statique idéal',
    'f.equivWeight': 'Puissance équivalente',
    'f.idealFor': 'pour un tube de {gpi} gpi coupé à {len}"',
    'f.factors': 'Ajustements',
    'factor.bowType': 'Type d\'arc',
    'factor.cam': 'Profil des cames',
    'factor.string': 'Matériau de corde',
    'factor.centershot': 'Fenêtre (centre shot)',
    'factor.powerStroke': 'Course de propulsion (allonge − band)',
    'factor.frontMass': 'Masse à l\'avant (pointe + insert)',
    'f.count': '{n} {n|modèle correspond|modèles correspondent} à votre réglage',
    'f.none': 'Aucun tube de la base ne convient à ce réglage. Essayez une autre catégorie ou limite de diamètre, ou vérifiez la puissance et la longueur de flèche.',
    'grade.good': 'Bon accord',
    'grade.tunable': 'Réglable',
    'fit.stiffer': 'plus raide',
    'fit.weaker': 'plus souple',
    'fit.exact': 'idéal',
    'fit.label': '{pct} {dir} que l\'idéal',
    'gauge.stiff': 'Raide',
    'gauge.weak': 'Souple',
    'r.spine': 'Spine',
    'r.total': 'Poids total',
    'r.foc': 'FOC',
    'r.gpp': 'gr/lb',
    'r.od': 'D.E.',
    'r.also': 'Aussi',
    'r.gppWarn': 'Moins de 5 gr par livre : vérifiez le poids de flèche minimal imposé par le fabricant de l\'arc avant de tirer.',
    'r.cut': 'Tube de {len}" : trop court pour votre longueur de flèche',
    'f.about': 'Comment ça marche ?',
    'f.about.body': `
      <p>ArrowDB estime le <strong>spine dynamique</strong> dont votre réglage a besoin, puis classe chaque tube de la base selon l'écart entre son spine statique et cet idéal, pour votre longueur de flèche et vos composants. Par défaut, il utilise un modèle original, décrit ci-dessous. Vous pouvez aussi choisir les formules du Dynamic Spine Calculator de Stu Miller (voir la fin de cette section).</p>
      <ol>
        <li><strong>Physique.</strong> Pendant le tir, la corde pousse l'encoche tandis que la masse de la flèche résiste. Le tube se comporte comme une colonne élancée sous charge : sa flexion dépend du rapport entre cette charge et sa rigidité en flexion. C'est le mécanisme décrit par Klopsteg (1943) et modélisé par Pekalski (1990), Kooi &amp; Sparenberg (1997) et Park (2013).</li>
        <li><strong>Spine statique.</strong> Le spine (ASTM F2031 : flèche en millièmes de pouce sous 1,94 lb sur un entraxe de 28") est inversement proportionnel à la rigidité en flexion du tube.</li>
        <li><strong>Longueur.</strong> La rigidité nécessaire croît avec la longueur à la puissance 2,5, entre le flambage d'Euler (2) et la flexion statique (3). Williams (Bristol, 2025), avec le modèle de Park, montre que les tables des fabricants recommandent des tubes trop raides pour les flèches longues.</li>
        <li><strong>Masse à l'avant.</strong> Une pointe et un insert plus lourds augmentent la charge supportée par le tube : la flèche se comporte plus souple. L'effet est calculé à partir de la part de la masse située en avant du milieu du tube.</li>
        <li><strong>Arc.</strong> La puissance est corrigée selon le type d'arc et de branches (rendement et mode de lâcher), le profil des cames, la corde, la fenêtre et la course de propulsion.</li>
        <li><strong>Vitesse mesurée (facultatif).</strong> L'énergie cinétique de la flèche est comparée à celle d'un arc courant de même type et de mêmes réglages. À poids de flèche égal, la force exercée sur le tube suit le carré de la vitesse : un arc 3 % plus rapide que prévu demande un tube environ 6 % plus raide. La correction est limitée à −25 % / +30 %.</li>
        <li><strong>Calibrage.</strong> Le modèle est réglé pour concorder avec les tables des fabricants sur des réglages de référence (par exemple un recurve à branches de compétition de 40 lb avec une flèche de 28" demande un spine d'environ 600).</li>
      </ol>
      <p><strong>Fûts bois.</strong> Les fûts bois sont vendus par spine en livres et par diamètre extérieur (5/16", 11/32", 23/64"). ArrowDB applique le même modèle avec le poids du fût (gpi), sans insert, puis convertit le spine statique idéal en livres AMO : 26 divisé par la déflexion en pouces sous 2 lb avec un entraxe de 26". Ce spine est souvent supérieur à la puissance de l'arc.</p>
      <p><strong>Modèle Stu Miller.</strong> Pour les longbows et les recurves, ArrowDB peut appliquer les formules du tableur <em>Dynamic Spine Calculator</em> de Stu Miller (rév. 12/25/10-V2), vérifiées contre le tableur lui-même sur 200 réglages tirés au hasard. Il compare deux valeurs en livres. L'arc demande : puissance × catégorie d'arc (0,97 à 1,07) × corde (1 en Dacron, 1,025 à 1,15 en Fast Flight selon le nombre de brins) × facteur de forme, plus 18 lb (plaque 3/16" au-delà du centre) à −27 lb (7/8" à l'extérieur). La flèche fournit : son spine statique AMO (spine ASTM × 0,825), corrigé par la longueur du tube (par rapport à 29"), le poids de pointe et d'insert (par rapport à 125 gr, moins ce qui se trouve à l'arrière : encoche et empennage), le poids total et le diamètre extérieur (par rapport à 11/32"). Les deux valeurs doivent être à moins de 2 lb environ ; le band et la plaque d'appui font le reste. La vitesse affichée est l'estimation de Stu Miller, calibrée sur une machine de tir : c'est un maximum.</p>
      <p><strong>Limites.</strong> Les tubes coniques ou en tonneau (X10, A/C/E…) sont traités comme des tubes droits de même spine. La qualité du lâcher, le réglage du berger button et le réglage de l'arc ne sont pas modélisés. Prenez le résultat comme point de départ et confirmez-le par un réglage tube nu ou au papier. Sur un arc à poulies, des essais récents montrent qu'un tube un peu plus raide se règle plus facilement qu'un tube trop souple : la tolérance côté raide est donc plus large.</p>
      <p class="refs"><strong>Références.</strong> Klopsteg P.E., <em>Physics of bows and arrows</em>, Am. J. Phys. 11 (1943). Pekalski R., <em>Experimental and theoretical research in archery</em>, J. Sports Sci. 8 (1990). Kooi B.W. &amp; Sparenberg J.A., <em>On the mechanics of the arrow: Archer's Paradox</em>, J. Eng. Math. (1997). Park J.L., <em>Arrow behaviour in the lateral plane during and immediately following the power stroke of a recurve archery bow</em>, Proc. IMechE P 227 (2013). Williams A., <em>Modelling arrow dynamics for optimised recurve archery arrow selection</em>, University of Bristol (2025). ASTM F2031, <em>Standard test method for measurement of arrow shaft static spine</em>.</p>`,
  },
});

// Defaults by bow profile: draw weight, brace height, point, fletching, arrow length offset from draw length.
const DEFAULTS = {
  recurve_competition: { drawWeight: 38, drawLength: 28, braceHeight: 8.75, point: 110, fletching: 6,  lengthOffset: 0.5, cats: ['target'], stuBow: 'perfRecurve', strike: -0.1875 },
  recurve_super:       { drawWeight: 40, drawLength: 28, braceHeight: 8.75, point: 110, fletching: 6,  lengthOffset: 0.5, cats: ['target'], stuBow: 'perfRecurve', strike: -0.1875 },
  recurve_standard:    { drawWeight: 45, drawLength: 28, braceHeight: 7.75, point: 125, fletching: 15, lengthOffset: 1, cats: [], string: 'modern', centershot: 'past', stuBow: 'recurve', strike: -0.1875 },
  longbow_standard:    { drawWeight: 45, drawLength: 28, braceHeight: 7,    point: 125, fletching: 15, lengthOffset: 1, cats: [], string: 'modern', centershot: 'before', stuBow: 'drLongbow', strike: 0.0625 },
  longbow_carbon:      { drawWeight: 45, drawLength: 28, braceHeight: 7,    point: 125, fletching: 15, lengthOffset: 1, cats: [], string: 'modern', centershot: 'before', stuBow: 'drLongbow', strike: 0.0625 },
  compound:            { drawWeight: 60, drawLength: 29, braceHeight: 6.5,  point: 100, fletching: 18, lengthOffset: -1, cats: ['target', 'hunting'], cam: 'medium' },
};
const BOW_KINDS = ['recurve', 'longbow', 'compound'];
const LIMBS = { recurve: ['standard', 'competition', 'super'], longbow: ['standard', 'carbon'] };
const DEFAULT_LIMBS = { recurve: 'competition', longbow: 'standard', compound: '' };
// Bow types of earlier versions, still found in saved set-ups and shared links.
const LEGACY_TYPES = { olympic: 'competition', barebow: 'competition', hyper: 'super', trad_recurve: 'standard' };
// Profile of the spine model for a bow type and, for recurves and longbows, its limbs.
const profileOf = (type, limbs) => (LIMBS[type] ? `${type}_${limbs}` : type);
const FIELDS = ['model', 'stuBow', 'stuString', 'strike', 'formFactor', 'limbs', 'speed', 'speedMass', 'material', 'woodDia', 'woodGpi', 'drawWeight', 'drawLength', 'braceHeight', 'cam', 'string', 'centershot', 'arrowLength', 'point', 'insert', 'nock', 'fletching', 'innerDia', 'sort'];
const DEFAULT_INSERT = 12;
const DEFAULT_NOCK = 8;
const PAGE = 15;
const STORE_KEY = 'arrowdb.finder';

const form = $('#setup');
let rows = [];
let models = [];
let results = [];
let shown = 0;
let state = {};

// ---------- State ----------
function defaultsFor(type, limbs) {
  const d = DEFAULTS[profileOf(type, limbs)];
  return {
    type,
    limbs,
    drawWeight: d.drawWeight,
    drawLength: d.drawLength,
    braceHeight: d.braceHeight,
    cam: d.cam || 'medium',
    string: d.string || 'modern',
    centershot: d.centershot || 'past',
    arrowLength: d.drawLength + d.lengthOffset,
    point: d.point,
    insert: '',
    nock: '',
    fletching: d.fletching,
    innerDia: '',
    sort: 'fit',
    material: 'carbon',
    woodDia: '22',
    woodGpi: '',
    speed: '',
    speedMass: '',
    model: 'arrowdb',
    stuBow: d.stuBow || 'recurve',
    stuString: 'ff16',
    strike: String(d.strike ?? -0.1875),
    formFactor: '',
    cats: [...d.cats],
    brands: [],
  };
}

function loadState() {
  const fromHash = new URLSearchParams(location.hash.slice(1));
  let saved = {};
  if (fromHash.get('type')) {
    fromHash.forEach((v, k) => { saved[k] = v; });
    saved.cats = saved.cats ? saved.cats.split(',') : [];
    saved.brands = saved.brands ? saved.brands.split(',') : [];
  } else {
    try { saved = JSON.parse(localStorage.getItem(STORE_KEY)) || {}; } catch { saved = {}; }
  }
  if (Object.hasOwn(LEGACY_TYPES, saved.type)) {
    saved.limbs = LEGACY_TYPES[saved.type];
    saved.type = 'recurve';
  }
  const type = BOW_KINDS.includes(saved.type) ? saved.type : 'recurve';
  const limbs = LIMBS[type]?.includes(saved.limbs) ? saved.limbs : DEFAULT_LIMBS[type];
  state = { ...defaultsFor(type, limbs), ...pick(saved, [...FIELDS, 'cats', 'brands']), type, limbs };
  state.cats = (state.cats || []).filter(c => CATEGORY_ICONS[c]);
  state.brands = Array.isArray(state.brands) ? state.brands : [];
  if (state.material !== 'wood') state.material = 'carbon';
  if (!WOOD_DIAMETERS[state.woodDia]) state.woodDia = '22';
  if (state.model !== 'stu') state.model = 'arrowdb';
  if (!STU_BOWS[state.stuBow]) state.stuBow = defaultsFor(type, limbs).stuBow;
  if (!STU_STRINGS[state.stuString]) state.stuString = 'ff16';
  if (!STU_STRIKES.some(v => Math.abs(v - Number(state.strike)) < 1e-6)) state.strike = defaultsFor(type, limbs).strike;
}

// Stu Miller's model only covers bows shot with fingers.
const stuMode = () => state.type !== 'compound' && state.model === 'stu';

const pick = (obj, keys) => Object.fromEntries(keys.filter(k => obj[k] !== undefined && obj[k] !== null).map(k => [k, obj[k]]));

function saveState() {
  localStorage.setItem(STORE_KEY, JSON.stringify(state));
  history.replaceState(null, '', location.pathname + location.search);
}

function shareUrl() {
  const p = new URLSearchParams();
  p.set('type', state.type);
  FIELDS.forEach(k => { if (state[k] !== '' && state[k] !== undefined) p.set(k, state[k]); });
  if (state.cats.length) p.set('cats', state.cats.join(','));
  if (state.brands.length) p.set('brands', state.brands.join(','));
  return `${location.origin}${location.pathname}#${p}`;
}

// Other limbs on the same bow: adopt their defaults, but keep every value the archer has changed.
function changeLimbs(limbs) {
  const before = defaultsFor(state.type, state.limbs);
  const after = defaultsFor(state.type, limbs);
  const length = Number(state.drawLength);
  before.arrowLength = length + DEFAULTS[profileOf(state.type, state.limbs)].lengthOffset;
  after.arrowLength = length + DEFAULTS[profileOf(state.type, limbs)].lengthOffset;
  ['drawWeight', 'braceHeight', 'point', 'fletching', 'arrowLength', 'cats', 'stuBow', 'strike'].forEach(k => {
    if (String(state[k]) === String(before[k])) state[k] = after[k];
  });
  state.limbs = limbs;
}

// ---------- Form ----------
function buildForm() {
  const types = $('#bowTypes');
  BOW_KINDS.forEach(type => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip';
    b.dataset.type = type;
    b.textContent = t('bow.' + type);
    b.addEventListener('click', () => {
      if (state.type === type) return;
      // Keep what the archer typed for their body (draw length); reset bow-specific values.
      const keep = { model: state.model, drawLength: state.drawLength, innerDia: state.innerDia, sort: state.sort, brands: state.brands, material: state.material, woodDia: state.woodDia, woodGpi: state.woodGpi };
      const limbs = DEFAULT_LIMBS[type];
      const { lengthOffset } = DEFAULTS[profileOf(type, limbs)];
      state = { ...defaultsFor(type, limbs), ...keep, arrowLength: Number(keep.drawLength) + lengthOffset };
      fillForm();
      update();
    });
    types.append(b);
  });

  const cats = $('#prefCats');
  const all = document.createElement('button');
  all.type = 'button';
  all.className = 'chip';
  all.dataset.cat = '';
  all.textContent = t('f.allCats');
  all.addEventListener('click', () => { state.cats = []; fillForm(); update(); });
  cats.append(all);
  Object.entries(CATEGORY_ICONS).forEach(([key, paths]) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip';
    b.dataset.cat = key;
    b.innerHTML = `${icon(paths)}${t('cat.' + key)}`;
    b.addEventListener('click', () => {
      state.cats = state.cats.includes(key) ? state.cats.filter(c => c !== key) : [...state.cats, key];
      fillForm();
      update();
    });
    cats.append(b);
  });

  $$('#material [data-material]').forEach(b => b.addEventListener('click', () => {
    if (state.material === b.dataset.material) return;
    state.material = b.dataset.material;
    fillForm();
    update();
  }));

  Object.entries(WOOD_DIAMETERS).forEach(([key, d]) => {
    form.woodDia.append(new Option(`${d.label} · ${num(d.inch * 25.4, 1)} mm`, key));
  });
  Object.keys(STU_BOWS).forEach(k => form.stuBow.append(new Option(t('f.stuBow.' + k), k)));
  Object.keys(STU_STRINGS).forEach(k => form.stuString.append(new Option(
    k === 'b50' ? t('f.stuString.b50') : t('f.stuString.ff', { n: Number(k.slice(2)) }), k)));
  STU_STRIKES.forEach(v => form.strike.append(new Option(strikeLabel(v), String(v))));

  form.addEventListener('input', e => {
    const name = e.target.name;
    if (!name) return;
    if (name === 'limbs') {
      changeLimbs(e.target.value);
      fillForm();
      update();
      return;
    }
    state[name] = e.target.value;
    // Arrow length follows draw length until the archer edits it.
    if (name === 'drawLength' && !form.arrowLength.dataset.touched) {
      const v = Number(e.target.value) + DEFAULTS[profileOf(state.type, state.limbs)].lengthOffset;
      if (Number.isFinite(v)) { state.arrowLength = v; form.arrowLength.value = v; }
    }
    if (name === 'arrowLength') form.arrowLength.dataset.touched = '1';
    updateMetricHints();
    scheduleUpdate();
  });
  form.addEventListener('submit', e => e.preventDefault());

  $('#resetSetup').addEventListener('click', () => {
    state = { ...defaultsFor(state.type, state.limbs), material: state.material };
    delete form.arrowLength.dataset.touched;
    fillForm();
    update();
  });

  $('#share').addEventListener('click', async () => {
    const url = shareUrl();
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      window.prompt('', url);
      return;
    }
    const btn = $('#share');
    btn.textContent = t('f.copied');
    setTimeout(() => { btn.textContent = t('f.share'); }, 2000);
  });

  $('#more').addEventListener('click', () => renderResults(false));

  // Mobile: the form comes first, so offer a shortcut to the results while they are below the fold.
  const jump = $('#jump');
  jump.addEventListener('click', () => $('#summary').scrollIntoView({ behavior: 'smooth', block: 'start' }));
  new IntersectionObserver(([e]) => {
    jump.hidden = e.isIntersecting || e.boundingClientRect.top < 0;
  }).observe($('#summary'));
}

function fillForm() {
  const limbTypes = LIMBS[state.type] || [];
  form.limbs.replaceChildren(...limbTypes.map(l => new Option(t(`f.limbs.${state.type}_${l}`), l)));
  FIELDS.forEach(k => { if (form[k]) form[k].value = state[k] ?? ''; });
  $$('#bowTypes [data-type]').forEach(b => b.setAttribute('aria-pressed', b.dataset.type === state.type));
  $$('#prefCats [data-cat]').forEach(b => {
    const on = b.dataset.cat === '' ? state.cats.length === 0 : state.cats.includes(b.dataset.cat);
    b.setAttribute('aria-pressed', on);
  });
  const compound = state.type === 'compound';
  const wood = state.material === 'wood';
  // data-only lists conditions that must all hold for the element to show.
  const when = { compound, trad: !compound, limbs: limbTypes.length > 0, wood, carbon: !wood, stu: stuMode(), arrowdb: !stuMode() };
  $$('[data-only]').forEach(n => { n.hidden = !n.dataset.only.split(' ').every(k => when[k]); });
  $('#modelHint').textContent = t(`f.model.${state.model}.hint`);
  $('#limbsHint').textContent = limbTypes.length ? t(`f.limbs.${profileOf(state.type, state.limbs)}.hint`) : '';
  $('#drawWeightLabel').textContent = t(compound ? 'f.drawWeight.peak' : 'f.drawWeight');
  $('#drawWeightHint').textContent = t(compound ? 'f.drawWeight.peakHint' : 'f.drawWeight.hint');
  if (state.speed !== '' || state.speedMass !== '') $('#bowDetails').open = true;
  $$('#material [data-material]').forEach(b => b.setAttribute('aria-pressed', b.dataset.material === state.material));
  updateMetricHints();
}

function updateMetricHints() {
  const fmt = (v, digits) => v.toLocaleString(lang, { maximumFractionDigits: digits });
  $$('[data-metric]').forEach(n => {
    const v = Number(state[n.dataset.metric]);
    if (!Number.isFinite(v) || state[n.dataset.metric] === '') { n.textContent = ''; return; }
    n.textContent = n.dataset.metric === 'point' ? `${fmt(v * 0.0648, 1)} g` : `${fmt(v * 2.54, 1)} cm`;
  });
  $('#speedMetric').textContent = state.speed !== '' ? `${fmt(Number(state.speed) * 0.3048, 1)} m/s` : '';
  $('#speedMassMetric').textContent = state.speedMass !== '' ? `${fmt(Number(state.speedMass) * 0.0648, 1)} g` : '';
  updateSpeedInfo();
  const d = WOOD_DIAMETERS[state.woodDia];
  const gpi = Number(state.woodGpi);
  const len = Number(state.arrowLength);
  $('#woodGpiHint').textContent = state.woodGpi !== '' && gpi > 0
    ? (len > 0 ? t('f.woodGpi.total', { gr: fmt(gpi * len, 0) }) : '')
    : t('f.woodGpi.hint', { gpi: fmt(d.gpi, 1), dia: d.label });
}

// Says what the measured speed changes, or why it is not used.
function updateSpeedInfo() {
  const box = $('#speedInfo');
  const bow = bowFromState();
  const empty = state.speed === '' && state.speedMass === '';
  box.hidden = empty || !valid(bow);
  if (box.hidden) return;
  const fix = speedCorrection(bow);
  box.classList.toggle('warning', !!fix?.clamped);
  if (fix) {
    const text = t('f.speed.result', { exp: num(fix.expected), fps: num(bow.speed), pct: signedPct(fix.factor) });
    box.textContent = fix.clamped ? `${text} ${t('f.speed.clamped')}` : text;
  } else if (state.speed === '' || state.speedMass === '') {
    box.textContent = t('f.speed.both');
  } else {
    const { speed: [s0, s1], speedMass: [m0, m1] } = SPEED_LIMITS;
    box.textContent = t('f.speed.invalid', { s0, s1, m0, m1 });
  }
}

// ---------- Computation ----------
function bowFromState() {
  return {
    type: profileOf(state.type, state.limbs),
    drawWeight: Number(state.drawWeight),
    drawLength: Number(state.drawLength),
    braceHeight: Number(state.braceHeight),
    cam: state.cam,
    string: state.string,
    centershot: state.centershot,
    speed: Number(state.speed),
    speedMass: Number(state.speedMass),
    stu: stuMode(),
    stuBow: state.stuBow,
    stuString: state.stuString,
    strike: Number(state.strike),
    formFactor: Number(state.formFactor) || 0,
  };
}

// Strike plate position as the workbook shows it: a fraction of an inch.
function strikeLabel(v) {
  if (v === 0) return `0 (${t('f.strike.centre')})`;
  const sixteenths = Math.round(Math.abs(v) * 16);
  let n = sixteenths, d = 16;
  while (n % 2 === 0 && d > 1) { n /= 2; d /= 2; }
  const sign = v < 0 ? '−' : '+';
  return `${sign}${d === 1 ? n : `${n}/${d}`}" · ${sign}${num(Math.abs(v) * 25.4, 1)} mm`;
}

function valid(bow) {
  const len = Number(state.arrowLength);
  return bow.drawWeight >= 10 && bow.drawWeight <= 90
    && bow.drawLength >= 20 && bow.drawLength <= 34
    && bow.braceHeight >= 4 && bow.braceHeight <= 11
    && len >= 20 && len <= 34
    && Number(state.point) >= 0 && state.point !== ''
    && Number(state.fletching) >= 0 && state.fletching !== ''
    && (!bow.stu || Math.abs(bow.formFactor) <= 15);
}

function groupModels(list) {
  const map = new Map();
  list.forEach(r => {
    if (!isNum(r._spine) || !isNum(r.weight)) return;
    if (!map.has(r._group)) map.set(r._group, []);
    map.get(r._group).push(r);
  });
  return [...map.values()];
}

function buildFor(spec) {
  const num = (v, fallback) => (v === '' || v === undefined || !Number.isFinite(Number(v)) ? fallback : Number(v));
  return {
    gpi: spec.weight,
    length: Number(state.arrowLength),
    point: Number(state.point),
    insert: num(state.insert, isNum(spec.insert) ? spec.insert : DEFAULT_INSERT),
    nock: num(state.nock, isNum(spec.nock) ? spec.nock : DEFAULT_NOCK),
    fletching: Number(state.fletching),
  };
}

// Wooden shafts: no insert unless the archer enters one; gpi typical of the diameter unless entered.
function woodBuild() {
  const d = WOOD_DIAMETERS[state.woodDia];
  const gpi = Number(state.woodGpi);
  return buildFor({ weight: state.woodGpi !== '' && gpi > 0 ? gpi : d.gpi, insert: 0 });
}

function computeWood(bow) {
  const build = woodBuild();
  const fit = bow.stu ? stuWood(bow, build, state.woodDia) : woodSpine(bow, build, state.woodDia);
  return { bow, wood: true, build, fit, metrics: arrowMetrics(bow, build), results: [] };
}

// Stu Miller's model gives the AMO spine (lb) a wooden shaft needs directly.
function stuWood(bow, build, dia) {
  const d = WOOD_DIAMETERS[dia];
  const req = stuRequired(bow);
  const { lb } = stuStaticFor(req.required, { wood: true, gpi: build.gpi, diameter: d.inch }, build);
  const low = Math.floor(lb / 5) * 5;
  const suits = Object.keys(WOOD_DIAMETERS).filter(k => {
    const other = stuStaticFor(req.required, { wood: true, gpi: build.gpi, diameter: WOOD_DIAMETERS[k].inch }, build).lb;
    return other >= WOOD_DIAMETERS[k].range[0] && other <= WOOD_DIAMETERS[k].range[1];
  });
  return { ...req, lb, group: [low, low + 5], inRange: lb >= d.range[0] && lb <= d.range[1], suits };
}

// Shaft as Stu Miller's model sees it: ASTM spine, gpi and outer diameter.
const stuShaft = s => ({ spine: s._spine, gpi: s.weight, diameter: isNum(s.outer_diameter) ? s.outer_diameter : undefined });

function rateShaft(bow, s, build) {
  if (!bow.stu) return { fit: rate(bow, build, s._spine) };
  const fit = stuRate(bow, stuShaft(s), build);
  return { fit, speed: stuSpeed(bow, fit.total) };
}

function compute() {
  const bow = bowFromState();
  if (!valid(bow)) return null;
  if (state.material === 'wood') return computeWood(bow);
  const family = state.innerDia ? idFamilies.byValue : null;
  const len = Number(state.arrowLength);
  const out = [];
  models.forEach(specs => {
    const first = specs[0];
    if (state.cats.length && !first._cats.some(c => state.cats.includes(c))) return;
    const candidates = specs
      .filter(s => !family || (isNum(s.inner_diameter) && family.get(idKey(s.inner_diameter)) === state.innerDia))
      .filter(s => !isNum(s.length) || s.length + 1e-6 >= len)
      .map(s => {
        const build = buildFor(s);
        return { spec: s, build, ...rateShaft(bow, s, build), metrics: arrowMetrics(bow, build) };
      })
      .filter(c => c.fit.grade !== 'out')
      .sort((a, b) => a.fit.score - b.fit.score);
    if (!candidates.length) return;
    out.push({ best: candidates[0], others: candidates.slice(1, 3) });
  });
  const sorters = {
    fit: (a, b) => a.best.fit.score - b.best.fit.score,
    light: (a, b) => a.best.metrics.total - b.best.metrics.total,
    heavy: (a, b) => b.best.metrics.total - a.best.metrics.total,
    foc: (a, b) => b.best.metrics.foc - a.best.metrics.foc,
  };
  out.sort((a, b) => sorters[state.sort](a, b) || a.best.fit.score - b.best.fit.score);
  // Brand counts are taken before the brand filter so every brand stays selectable.
  const brandCounts = {};
  out.forEach(r => { brandCounts[r.best.spec.maker] = (brandCounts[r.best.spec.maker] || 0) + 1; });
  const shown = state.brands.length ? out.filter(r => state.brands.includes(r.best.spec.maker)) : out;
  return { bow, results: shown, brandCounts };
}

// ---------- Rendering ----------
const num = (v, d = 0) => v.toLocaleString(lang, { minimumFractionDigits: d, maximumFractionDigits: d });
const signedPct = f => `${f >= 1 ? '+' : '−'}${num(Math.abs(f - 1) * 100, 0)} %`;

function renderBrands(data) {
  const box = $('#brandFilter');
  if (!data || data.wood) { box.hidden = true; return; }
  const counts = { ...data.brandCounts };
  state.brands.forEach(b => { if (!(b in counts)) counts[b] = 0; });
  const names = Object.keys(counts).sort((a, b) => a.localeCompare(b));
  box.hidden = names.length === 0;
  const chip = (value, label, n, on) => `<button type="button" class="chip" data-brand="${esc(value)}" aria-pressed="${on}">${esc(label)}${n === null ? '' : ` <small>${n}</small>`}</button>`;
  box.innerHTML = `<div class="brand-head"><h2>${esc(t('f.brands'))}</h2><small class="muted">${esc(t('f.brands.hint'))}</small></div>
    <div class="chips">${chip('', t('f.allCats'), null, state.brands.length === 0)}${names.map(n => chip(n, n, counts[n], state.brands.includes(n))).join('')}</div>`;
}

const idFamilies = { byValue: new Map() };
const idKey = v => Math.round(v * 1000) / 1000;
const fmtInch = v => v.toFixed(3).replace(/^0/, '');

function buildDiameterOptions() {
  // Inner diameters of the catalogue grouped into families: sizes within
  // 0.002" of each other (.165/.166, .244/.245/.246…) take the same components.
  const counts = new Map();
  rows.forEach(r => {
    if (!isNum(r.inner_diameter)) return;
    const k = idKey(r.inner_diameter);
    counts.set(k, (counts.get(k) || 0) + 1);
  });
  const values = [...counts.keys()].sort((a, b) => a - b);
  const families = [];
  values.forEach(v => {
    const last = families[families.length - 1];
    if (last && v - last.min <= 0.002 + 1e-9) last.values.push(v);
    else families.push({ min: v, values: [v] });
  });
  idFamilies.byValue = new Map();
  const sel = form.innerDia;
  [...sel.options].slice(1).forEach(o => o.remove());
  families.forEach(f => {
    // The family is named after its most common size.
    const main = f.values.reduce((a, b) => (counts.get(b) > counts.get(a) ? b : a));
    const key = main.toFixed(3);
    f.values.forEach(v => idFamilies.byValue.set(v, key));
    const n = f.values.reduce((sum, v) => sum + counts.get(v), 0);
    const inch = f.values.length > 1
      ? `${fmtInch(f.values[0])}–${fmtInch(f.values[f.values.length - 1])}`
      : fmtInch(main);
    sel.append(new Option(t('f.innerDia.option', { inch, mm: num(main * 25.4, 2), n }), key));
  });
  if (![...sel.options].some(o => o.value === state.innerDia)) state.innerDia = '';
  sel.value = state.innerDia;
}

function renderSummary(data) {
  const box = $('#summary');
  if (!data) {
    box.innerHTML = `<p class="muted">${esc(t('f.invalid'))}</p>`;
    return;
  }
  if (data.wood) { renderWood(data); return; }
  const { bow, results: res } = data;
  // Ideal spine shown for the best result's shaft, or a typical 8 gpi shaft.
  const ref = res[0]?.best.build || buildFor({ weight: 8 });
  const idealFor = esc(t('f.idealFor', { gpi: num(ref.gpi, 1), len: num(ref.length, 2).replace(/[.,]?0+$/, '') }));
  let kpis;
  if (bow.stu) {
    const req = stuRequired(bow);
    const spec = res[0]?.best.spec;
    const ideal = stuStaticFor(req.required, spec ? stuShaft(spec) : { gpi: ref.gpi }, ref);
    kpis = `<div class="kpi"><span>${esc(t('f.idealSpine'))}</span><strong>${num(ideal.spine)}</strong><small>${idealFor}</small></div>
      ${stuRequiredKpi(bow, req)}`;
  } else {
    const ideal = idealSpine(bow, ref);
    kpis = `<div class="kpi"><span>${esc(t('f.idealSpine'))}</span><strong>${num(ideal.spine)}</strong><small>${idealFor}</small></div>
      <div class="kpi"><span>${esc(t('f.equivWeight'))}</span><strong>${num(ideal.weight, 1)} lb</strong><small>${num(bow.drawWeight, 1)} lb × ${num(ideal.weight / bow.drawWeight, 2)}</small></div>`;
  }
  const factors = factorsHtml(bow, bow.stu ? null : idealSpine(bow, ref).factors);
  box.innerHTML = `
    <div class="kpis">${kpis}</div>
    ${factors}
    <p class="count">${t('f.count', { n: res.length })}</p>`;
  $('#jump').textContent = t('f.jump', { n: res.length });
}

// Adjustments applied to the draw weight, as a collapsible list.
function factorsHtml(bow, factors) {
  let items;
  if (bow.stu) {
    const r = stuRequired(bow);
    items = [['stuBow', r.eff], ['stuString', r.string], ['form', r.form]]
      .filter(([, f]) => Math.abs(f - 1) >= 0.0005)
      .map(([k, f]) => `<li><span>${esc(t('factor.' + k))}</span><b>× ${num(f, 3)}</b></li>`)
      .join('') + `<li><span>${esc(t('factor.strike'))}</span><b>${signedLb(r.strike)}</b></li>`;
  } else {
    items = factors
      .filter(([, f]) => Math.abs(f - 1) >= 0.005)
      .map(([k, f]) => `<li><span>${esc(t('factor.' + k))}</span><b>${signedPct(f)}</b></li>`)
      .join('');
  }
  return items ? `<details class="factors"><summary>${esc(t('f.factors'))}</summary><ul>${items}</ul></details>` : '';
}

const signedLb = v => `${v >= 0 ? '+' : '−'}${num(Math.abs(v), 1)} lb`;

function stuRequiredKpi(bow, req) {
  return `<div class="kpi"><span>${esc(t('f.stuRequired'))}</span><strong>${num(req.required, 1)} lb</strong><small>${esc(t('f.stuRequired.detail', { w: num(bow.drawWeight, 1), k: num(req.eff * req.string * req.form, 3), s: num(req.strike, 1) }))}</small></div>`;
}

function renderWood({ bow, build, fit, metrics: m }) {
  const d = WOOD_DIAMETERS[state.woodDia];
  const factors = factorsHtml(bow, fit.factors);
  const range = { dia: d.label, lo: d.range[0], hi: d.range[1] };
  const others = fit.suits.filter(k => k !== state.woodDia).map(k => WOOD_DIAMETERS[k].label);
  const rangeNote = fit.inRange
    ? `<p class="muted">${esc(t('f.woodRange', range))}</p>`
    : `<p class="warning">${esc(t('f.woodOut', range))}${others.length ? ' ' + esc(t('f.woodSuggest', { dias: others.join(t('f.or')) })) : ''}</p>`;
  const lowGpp = bow.type === 'compound' && m.gpp < 5;
  $('#summary').innerHTML = `
    <div class="kpis">
      <div class="kpi"><span>${esc(t('f.woodSpine'))}</span><strong>${num(fit.lb)} lb</strong><small>${esc(t('f.woodGroup', { lo: fit.group[0], hi: fit.group[1] }))}<br>${esc(t('f.woodFor', { dia: d.label, gpi: num(build.gpi, 1), len: num(build.length, 2).replace(/[.,]?0+$/, '') }))}</small></div>
      ${bow.stu ? stuRequiredKpi(bow, fit) : `<div class="kpi"><span>${esc(t('f.equivWeight'))}</span><strong>${num(fit.weight, 1)} lb</strong><small>${num(bow.drawWeight, 1)} lb × ${num(fit.weight / bow.drawWeight, 2)}</small></div>`}
    </div>
    ${factors}
    <dl class="stats wood-stats">
      <div><dt>${esc(t('r.total'))}</dt><dd>${num(m.total)} gr</dd></div>
      <div><dt>${esc(t('r.foc'))}</dt><dd>${num(m.foc, 1)} %</dd></div>
      <div><dt>${esc(t('r.gpp'))}</dt><dd class="${lowGpp ? 'warn' : ''}">${num(m.gpp, 1)}</dd></div>
      <div><dt>GPI</dt><dd>${num(build.gpi, 1)}</dd></div>
      <div><dt>${esc(t('r.od'))}</dt><dd>${num(d.inch * 25.4, 1)} mm</dd></div>
      ${bow.stu ? `<div><dt>${esc(t('r.speed'))}</dt><dd>${num(stuSpeed(bow, m.total).fps)} fps</dd></div>` : ''}
    </dl>
    ${rangeNote}
    ${lowGpp ? `<p class="warning">${esc(t('r.gppWarn'))}</p>` : ''}
    <p class="muted wood-note">${esc(t('f.woodNote'))}</p>`;
  $('#jump').textContent = t('f.woodSpine') + ' ↓';
}

// Stu Miller: the gap between the arrow's and the bow's dynamic spines, in lb.
function stuGauge(fit) {
  const range = 2 * STU_TOLERANCE;
  const pos = v => ((Math.min(range, Math.max(-range, v)) + range) / (2 * range)) * 100;
  const weak = -fit.diff;
  const exact = Math.abs(fit.diff) < 0.05;
  const dir = exact ? t('fit.exact') : t(fit.diff > 0 ? 'fit.stiffer' : 'fit.weaker');
  const label = exact ? dir : t('fit.labelLb', { lb: num(Math.abs(fit.diff), 1), dir });
  return `<div class="gauge" role="img" aria-label="${esc(label)}">
      <div class="gauge-track" style="--ga:${pos(-STU_TOLERANCE)}%;--gb:${pos(STU_TOLERANCE)}%;--gc:50%"><span class="gauge-mark" style="left:${pos(weak)}%"></span></div>
      <div class="gauge-legend"><span>${esc(t('gauge.stiff'))}</span><span>${esc(label)}</span><span>${esc(t('gauge.weak'))}</span></div>
    </div>`;
}

function gauge(bow, fit) {
  if (bow.stu) return stuGauge(fit);
  const [stiffTol, weakTol] = BOW_TYPES[bow.type].tolerance;
  const lo = 1 - 2 * stiffTol;
  const hi = 1 + 2 * weakTol;
  const pos = v => ((Math.min(hi, Math.max(lo, v)) - lo) / (hi - lo)) * 100;
  const goodA = pos(1 - stiffTol);
  const goodB = pos(1 + weakTol);
  const dir = Math.abs(fit.ratio - 1) < 0.005 ? t('fit.exact') : t(fit.ratio < 1 ? 'fit.stiffer' : 'fit.weaker');
  const label = Math.abs(fit.ratio - 1) < 0.005 ? dir : t('fit.label', { pct: `${num(Math.abs(fit.ratio - 1) * 100)} %`, dir });
  return `<div class="gauge" role="img" aria-label="${esc(label)}">
      <div class="gauge-track" style="--ga:${goodA}%;--gb:${goodB}%;--gc:${pos(1)}%"><span class="gauge-mark" style="left:${pos(fit.ratio)}%"></span></div>
      <div class="gauge-legend"><span>${esc(t('gauge.stiff'))}</span><span>${esc(label)}</span><span>${esc(t('gauge.weak'))}</span></div>
    </div>`;
}

function resultCard(bow, item, rank) {
  const { best, others } = item;
  const s = best.spec;
  const m = best.metrics;
  const od = isNum(s.outer_diameter) ? `${num(s.outer_diameter * 25.4, 2)} mm` : '–';
  const lowGpp = bow.type === 'compound' && m.gpp < 5;
  const gap = o => (bow.stu ? `${num(o.fit.dynamic, 1)} lb` : signedPct(o.fit.ratio));
  const alt = others.map(o => `<span class="alt grade-${o.fit.grade}" title="${esc(t('grade.' + o.fit.grade))}">${esc(o.spec._spine)}${o.spec.size ? ` (${esc(o.spec.size)})` : ''} <small>${esc(gap(o))}</small></span>`).join('');
  return `<article class="card result">
    <div class="card-head">
      <span class="rank">${rank}</span>
      <div class="card-title">
        <h3>${esc(s.model)} <span class="spine-tag">${esc(s._spine)}</span>${s.size ? ` <small>(${esc(s.size)})</small>` : ''}</h3>
        <p>${esc(s.maker)} · <span class="grade grade-${best.fit.grade}">${esc(t('grade.' + best.fit.grade))}</span></p>
      </div>
      ${linkHtml(s)}
    </div>
    <div class="result-body">
      ${gauge(bow, best.fit)}
      <dl class="stats">
        <div><dt>${esc(t('r.total'))}</dt><dd>${num(m.total)} gr</dd></div>
        <div><dt>${esc(t('r.foc'))}</dt><dd>${num(m.foc, 1)} %</dd></div>
        <div><dt>${esc(t('r.gpp'))}</dt><dd class="${lowGpp ? 'warn' : ''}">${num(m.gpp, 1)}</dd></div>
        <div><dt>GPI</dt><dd>${num(s.weight, 1)}</dd></div>
        <div><dt>${esc(t('r.od'))}</dt><dd>${od}</dd></div>
        ${bow.stu ? `<div><dt>${esc(t('r.dynamic'))}</dt><dd>${num(best.fit.dynamic, 1)} lb</dd></div>
        <div><dt>${esc(t('r.speed'))}</dt><dd>${num(best.speed.fps)} fps</dd></div>` : ''}
      </dl>
      ${lowGpp ? `<p class="warning">${esc(t('r.gppWarn'))}</p>` : ''}
      <div class="card-meta">
        ${s._cats.length ? categoriesHtml(s._cats) : ''}
        ${s._colors.length ? colorsHtml(s._colors) : ''}
        ${s._straightness.length ? straightnessHtml(s._straightness) : ''}
        ${alt ? `<span class="alts">${esc(t('r.also'))} ${alt}</span>` : ''}
      </div>
    </div>
  </article>`;
}

let current = null;

function renderResults(reset) {
  const list = $('#results');
  if (reset) { list.innerHTML = ''; shown = 0; }
  if (!current || current.wood) { $('#more').hidden = true; return; }
  const res = current.results;
  if (!res.length) {
    list.innerHTML = `<p class="state">${esc(t('f.none'))}</p>`;
    $('#more').hidden = true;
    return;
  }
  const next = Math.min(res.length, shown + PAGE);
  list.insertAdjacentHTML('beforeend', res.slice(shown, next).map((item, i) => resultCard(current.bow, item, shown + i + 1)).join(''));
  shown = next;
  $('#more').hidden = shown >= res.length;
}

function update() {
  current = compute();
  renderSummary(current);
  renderBrands(current);
  renderResults(true);
  saveState();
}

let timer;
function scheduleUpdate() {
  clearTimeout(timer);
  timer = setTimeout(update, 150);
}

// ---------- Boot ----------
async function init() {
  translatePage();
  loadState();
  buildForm();
  fillForm();
  try {
    rows = await loadArrows();
  } catch (err) {
    console.error(err);
    $('#loading').innerHTML = `<p>${esc(t('error.load'))}</p>`;
    return;
  }
  models = groupModels(rows);
  buildDiameterOptions();
  $('#brandFilter').addEventListener('click', e => {
    const b = e.target.closest('[data-brand]');
    if (!b) return;
    const name = b.dataset.brand;
    state.brands = name === '' ? [] : state.brands.includes(name) ? state.brands.filter(x => x !== name) : [...state.brands, name];
    update();
  });
  $('#loading').hidden = true;
  update();
}

init();
