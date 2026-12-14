# Arbitrage — Micro ou SASU

Application web française comparant les revenus d’une micro-entreprise et d’une SASU à l’IS. Les données restent dans le navigateur (localStorage), avec import/export JSON.

## Démarrage

Node.js 22 ou ultérieur recommandé.

```sh
npm ci
npm run build
npm test
python3 -m http.server 8080 --directory dist
```

Ouvrir http://localhost:8080. Ne pas ouvrir index.html directement en file:// (modules JavaScript).

## Hébergement

Publier le dossier `dist/` sur un hébergeur statique. Le dépôt ne contient aucune liaison à un compte Vercel, aucune clé ni aucun identifiant de projet. Le code de la paie est embarqué et ne nécessite pas de connexion à une API.

## Fonctionnalités

- Revenus du foyer, mariage/PACS ou concubinage, sans enfant.
- Micro BNC/BIC/ventes : cotisations et abattement fiscal.
- SASU : paie président, IS, dividendes PFU ou barème et CSG déductible.
- Saisie de salaire brut, net avant IR ou coût employeur.
- Frais, TVA récupérable par ligne, IK, investissements et amortissements.
- Exploration de scénarios de rémunération et détail des flux.

La récupération de TVA et l’assujettissement sont distincts : pour comparer un même frais avec des récupérations différentes, créer une ligne micro uniquement et une ligne SASU uniquement.

## Périmètre et limites

Projection à activité constante, règles activité 2026 et barème IR connu sur revenus 2025. Les dividendes sont normalement distribués après clôture et approbation des comptes : vérifier les règles de leur année de versement.

Paie issue de `modele-social` 11.1.0 et `publicodes` 1.10.4 : président SASU sans ACRE/RGDU, moins de 5 salariés, métropole hors Alsace-Moselle, taux de décembre 2026 annualisés. Les paramètres AT/MP et mutuelle sont modifiables. Ce calcul ne remplace pas un bulletin de paie.

L’option « frais intégralement déductibles » est une hypothèse, pas une validation fiscale. La CSM complète, les autres revenus mobiliers, CEHR/CDHR, TVA de transition, bilan antérieur et BFR ne sont pas modélisés intégralement. Les cas incomplets sont signalés. L’éligibilité micro dépend de l’historique de chiffre d’affaires.

Les résultats servent à explorer des hypothèses et doivent être validés avec un professionnel avant une décision de statut.

## Structure

- `dist/engine.js` : calculs fiscaux et flux.
- `src/payroll.js` : adaptation du moteur de paie Urssaf.
- `dist/payroll.js` : bundle généré par `npm run build`.
- `dist/app.js` : interface et sauvegarde locale.
- `tests/` : exemples synthétiques et contrôles de calcul.

## Sources et dépendances

- [Simulateur SASU Urssaf](https://mon-entreprise.urssaf.fr/simulateurs/sasu)
- [Mon-entreprise, code source](https://github.com/betagouv/mon-entreprise)
- [Publicodes](https://publi.codes/)
- [Fiscalité micro](https://entreprendre.service-public.gouv.fr/vosdroits/F36244)
- [Impôt sur les sociétés](https://entreprendre.service-public.gouv.fr/vosdroits/F23575)

Les dépendances conservent leurs licences respectives. Cette copie publique exclut les données utilisateur, les rapports d’audit contenant des scénarios personnels et l’historique de travail privé.
