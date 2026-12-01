# Mia Universe — suivi de finalisation

Mise à jour : 1 décembre 2026. Réception utilisateur prévue à la fin, sur le site ET l'application Android.

## Réalisé
- [x] Feuille d'architecture d'accès dans ARCHITECTURE-ACCES-MIA.md.
- [x] Prototype de mode visiteur sans mémoire intégré à main (PR #1, fusion b094a40c08f480d807bed9715f3fc9d2eed1583e).
- [x] Contrôles statiques de confidentialité et syntaxe ajoutés au workflow GitHub.

## À terminer — site web
- [ ] Vérifier le déploiement public et le fonctionnement du mode visiteur sur un navigateur réel.
- [ ] Vérifier les workflows GitHub Actions et corriger tout échec.
- [ ] Mettre en place l'authentification Google OIDC avec vérification serveur des jetons.
- [ ] Isoler strictement les historiques de chaque compte côté serveur, avec consentement explicite.
- [ ] Ajouter une authentification renforcée par passkey/WebAuthn lorsque disponible.
- [ ] Auditer Cloudflare Worker : CORS, secrets, contrôle d'accès, limites, journalisation et conservation.
- [ ] Finaliser les modules vidéo, musique, e-books et fichiers un par un, avec téléchargement vérifié.
- [ ] Vérifier les pages légales et l'ergonomie mobile.

## À terminer — application Android
- [ ] Corriger la réponse vocale française et la synchronisation de la bouche.
- [ ] Vérifier l'écoute, l'interruption de la voix, les autorisations micro et le comportement Android.
- [ ] Réparer la gestion hors ligne et la reprise consentie des questions.
- [ ] Vérifier les liens embarqués pour éviter les pages 404.
- [ ] Construire un APK distinct, installable et tester l'ouverture, la voix et le réseau sur appareil.
- [ ] Vérifier la confidentialité locale et la séparation entre site et application.

## Règles de livraison
- Conserver les conversations existantes sans suppression automatique.
- Ne pas annoncer une fonctionnalité comme opérationnelle avant un test réel.
- Ne pas mettre de paiement obligatoire ; les dons restent facultatifs.
- Préparer une version candidate complète pour validation finale de l'utilisateur, puis corriger les défauts constatés.

## Statut
Le site et l'APK ne sont pas encore finalisés. Le mode visiteur a été fusionné, mais le déploiement et les tests en conditions réelles ne sont pas confirmés. L'authentification Google et WebAuthn ne sont pas installées.

## Options prévues pour éviter les refontes

Chaque option est une capacité future, pas une fonctionnalité déjà opérationnelle. L'interface ne doit afficher comme disponible que ce qui fonctionne réellement.

| Domaine | Option principale | Solutions de repli et évolutions |
| --- | --- | --- |
| Accès | Visiteur gratuit sans historique | Compte Google facultatif ; autre fournisseur OIDC ultérieurement sans réécrire le modèle de compte |
| Sécurité du compte | Session authentifiée et isolée côté serveur | Passkey/WebAuthn si disponible ; connexion Google normale si appareil incompatible |
| Mémoire | Aucune pour visiteur | Historique privé sur consentement ; export et suppression ; migration explicite de l'ancien historique local |
| Voix | Voix française et transcription | Saisie texte accessible ; moteur vocal alternatif si indisponible ; arrêt immédiat quand l'utilisateur parle |
| Réseau | Réponses en ligne via API | Réponses locales limitées et signalées ; questions hors ligne avec consentement explicite avant envoi |
| Vidéo | Génération avec fournisseur configurable | Autre fournisseur compatible, file d'attente et reprise ; MP4 téléchargeable, échec explicite |
| Créations | Vidéo | Montage, musique/instrumental, e-book EPUB/PDF, conversion de fichiers ; modules séparés |
| Distribution | Site GitHub Pages | APK Android indépendant ; version de test puis version stable ; liens sans 404 |
| Financement | Accès gratuit et dons facultatifs | Étude de coûts avant toute offre payante, jamais activée sans décision ultérieure |

### Architecture modulaire attendue
- Interface : ne connaît que les fonctions publiques et leur état (disponible, indisponible, en attente).
- Adaptateurs : un adaptateur par fournisseur IA/voix/vidéo ; ne jamais placer les clés secrètes dans GitHub Pages.
- Passerelle Cloudflare : vérifie les identités, les quotas, les autorisations et les appels aux fournisseurs.
- Données : historiques séparés par identifiant utilisateur vérifié côté serveur ; aucun accès inter-comptes.
- Android : couche voix et stockage locaux séparés des modules web, avec permissions explicites.
- Tests : scénarios visiteur, deux comptes sur le même appareil, perte de réseau, fournisseur indisponible, échec téléchargement et retour arrière.

**Ordre d'exécution :** sécuriser accès et données, stabiliser la voix, finaliser une chaîne vidéo téléchargeable, ajouter les modules, puis construire et tester l'APK. Les alternatives ne doivent pas devenir des boutons factices.
