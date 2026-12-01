# Mia Universe — critères de validation avant livraison Android

Statut : **en développement**. Ne pas annoncer d'APK fonctionnel sans compilation réussie et test sur appareil.

## Exigences produit

| Exigence | Constat dans le dépôt | Validation encore requise |
| --- | --- | --- |
| Site et conversation Mia | `index.html` existe | Test réel des réponses et du réseau |
| Application Android | Projet Gradle et `MainActivity.java` présents | Compilation puis installation APK |
| Microphone automatique | `SpeechRecognizer` et autorisation `RECORD_AUDIO` présents | Permissions, reprise après pause, comportement Android |
| Éviter que Mia s'écoute | Reconnaissance suspendue pendant la synthèse vocale | Test audio sur téléphone, y compris interruption |
| Voix française | Synthèse vocale Android configurée en français | Vérifier voix disponible, débit, rendu et interruptions |
| Fonctionnement hors ligne | Reconnaissance sur appareil prévue si Android le permet; ressources web embarquées en partie | Tester réseau coupé, disponibilité des modèles et réponses IA hors ligne; ne pas promettre un modèle local absent |
| Visage de Mia | Identité visuelle demandée | Confirmer l'image effectivement intégrée, l'icône et le démarrage |
| Animation lèvres, yeux et tête | Non vérifiée | Tester animation et synchronisation lèvres/voix |
| Historique et mémoire hors ligne | Non vérifiés | Tester persistance, confidentialité, reprise de synchronisation |
| Import/export de fichiers | Sélecteur Android et export texte présents | Vérifier formats, limites et messages d'erreur |
| Création vidéo et musique | Hors périmètre de la validation Android actuelle | Tester séparément les services, GPU, téléchargement |
| Confidentialité et conformité | Autorisation micro déclarée | Vérifier politique de confidentialité, consentement, données stockées et permissions |

## Tests de livraison obligatoires

1. GitHub Actions : job vert, APK non vide, artefact téléchargeable.
2. Installation Android : aucun conflit de package, démarrage sans erreur 404.
3. Affichage : seul le visage validé de Mia doit être visible, sans écran de test parasite.
4. Microphone : permission explicite, écoute au premier plan, arrêt à la mise en arrière-plan.
5. Audio : pas de boucle de reconnaissance, pas de réactivation pendant la synthèse vocale, reprise après réponse.
6. Hors ligne : vérifier précisément quelles réponses et données sont disponibles sans Internet.
7. Retour en ligne : vérifier synchronisation et conservation des conversations, sans perte ni doublons.
8. Confidentialité : documenter accès micro, stockage, suppression et éventuels services tiers.
9. APK : contrôler nom, icône, version et signature avant distribution.

## Règles de publication

- Ne jamais confondre un commit GitHub, une exécution de workflow et un APK validé.
- Ne pas présenter l'avatar statique comme une animation fonctionnelle.
- Ne pas présenter un service distant comme un modèle IA fonctionnant hors ligne.
- Préserver les fonctionnalités déjà validées avant tout changement.
