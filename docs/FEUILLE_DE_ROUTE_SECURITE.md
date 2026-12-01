# Mia Universe — feuille de route et audit de sécurité
Date : 2026-12-01

## Ordre validé
1. Site web : audit de sécurité, corrections, tests, puis validation de l'accès Internet de Mia.
2. Application Android : audit du code et de l'APK, protection des données, puis personnalisation par commandes vocales et commandes manuelles.
3. Conserver l'apparence validée, stabiliser la voix et la mémoire ; envisager ensuite le dialogue avec ChatGPT et les autres fonctionnalités.

## Site : observations vérifiées dans le dépôt
- Dépôt : miauniverse/miauniverse.github.io, branche main.
- index.html conserve l'historique dans localStorage (clé mia.conversation.v1) et une file de questions hors ligne dans localStorage. Ce n'est pas un stockage chiffré : risque de confidentialité sur appareil partagé ou compromis.
- moteur.js envoie jusqu'à six messages à un endpoint HTTPS Cloudflare Worker (/chat). La connexion Internet existe déjà dans le code ; son fonctionnement réel et la sécurité du Worker ne sont pas encore validés.
- index.html contient une recherche Wikipédia par requête HTTPS. Cela ne prouve pas l'accès à une recherche Web générale.
- L'avatar charge des modules JavaScript tiers depuis des CDN ; vérifier versionnement, intégrité et politique de sécurité du contenu.
- Le mode microphone automatique et les événements Android sont présents dans index.html ; les permissions et comportements natifs restent à tester.

## Contrôles à effectuer avant validation de l'accès Internet
- Examiner le code Cloudflare Worker, ses secrets, ses autorisations CORS, les limites de débit, la journalisation et la validation des requêtes.
- Vérifier les permissions et destinations réseau, les données sensibles, les délais d'attente et les erreurs.
- Limiter et nettoyer les historiques ; éviter de sauvegarder codes, identifiants, données bancaires et informations administratives.
- Tester en conditions réelles les parcours en ligne, hors ligne et reconnexion ; ne pas annoncer de succès sans test.

## Application Android : à auditer
- Retrouver les sources Android et la version exacte de l'APK installé.
- Examiner AndroidManifest.xml, WebView, JavaScript bridge, permissions micro, stockage local, sauvegardes, trafic réseau et mises à jour.
- Prévoir des réglages modifiables manuellement et par commandes vocales, avec confirmation pour toute action sensible.
- Ne pas considérer la sécurité Android comme vérifiée avant accès au code natif et tests sur l'appareil.

## État au 2026-12-01
- [x] Dépôt du site identifié.
- [x] Première inspection de index.html et moteur.js.
- [x] Points de risque documentés.
- [ ] Audit du Worker et tests réseau.
- [ ] Correctifs du site et vérification de leur déploiement.
- [ ] Identification des sources et de l'APK Android.
- [ ] Audit, correctifs et tests Android.
- [ ] Personnalisation manuelle et vocale validée.

Toute case ne doit être cochée qu'après preuve de réalisation.
