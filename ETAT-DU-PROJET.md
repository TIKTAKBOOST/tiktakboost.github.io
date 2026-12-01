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
