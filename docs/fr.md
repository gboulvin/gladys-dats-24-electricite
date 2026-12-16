# DATS 24 électricité

Contrat d'électricité dynamique : le prix horaire de votre contrat DATS 24 dans Gladys.

## Installation

Dans Gladys, ouvrez **Intégrations**, puis le store des intégrations externes, cherchez **DATS 24 électricité** et cliquez sur **Installer**. L'intégration est prévue pour la Belgique.

## D'où viennent les prix

DATS 24 ne publie pas d'API ouverte pour son contrat dynamique. L'intégration lit les prix du **marché belge day-ahead** sur le service gratuit [Energy-Charts](https://api.energy-charts.info/) (cloud, sans compte ni clé) et y ajoute les conditions de votre contrat. Le résultat est une **estimation** de votre prix tout compris, pas votre facture.

## Configuration

Ouvrez l'onglet **Configuration**, saisissez les conditions de votre contrat, puis utilisez **Tester le service de prix**.

- **Marge du fournisseur** (ct/kWh, hors TVA) : la marge ajoutée au prix spot, voir votre contrat.
- **Frais de réseau et taxes** (ct/kWh, hors TVA) : voir votre facture.
- **TVA** (%) : 6 par défaut.
- **Bas en dessous de / Élevé au-dessus de** (ct/kWh, TVA comprise) : les limites des niveaux de prix.

## Appareil

Ajoutez l'appareil **DATS 24 dynamic price** trouvé dans l'onglet Découverte. Il montre le **prix actuel** et le **prix suivant** en EUR/kWh, rafraîchis chaque minute, avec historique.

## Scènes et tableaux de bord

- **Déclencheur – Niveau de prix modifié** : se déclenche quand le prix devient bas, normal ou élevé. Filtre sur le nouveau niveau ; variables : niveaux nouveau et précédent, prix, prix suivant.
- **Action – Rafraîchir les prix** : relit le marché ; renvoie le prix et le niveau.
- **Action – Trouver les heures les moins chères** : trouve la plage de 1 à 24 heures consécutives la moins chère dans les prix connus (ceux de demain arrivent en début d'après-midi) ; renvoie si elle est trouvée, le début (date ISO), les minutes avant le début et le prix moyen. Utile pour lancer un chauffe-eau ou un chargeur.
- **Widget – Prix de l'électricité** : prix actuel, niveau, prix suivant, heure la moins chère, courbe des 24 h à venir et bouton de rafraîchissement.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez un ticket sur le [dépôt GitHub](https://github.com/gboulvin/gladys-dats-24-electricite/issues).
