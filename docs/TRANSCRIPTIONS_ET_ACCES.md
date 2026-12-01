# Mia Universe — répertoire de transcriptions et sécurité avant ouverture publique
Date : 2026-12-01
Statut : spécification validée pour la feuille de route ; développement non commencé.

## Fonction souhaitée
Dans l'application Android, prévoir un répertoire « Transcriptions du site » permettant au propriétaire autorisé de retrouver les échanges du site Mia Universe, de les consulter, rechercher, exporter et supprimer selon ses droits. Les transcriptions des utilisateurs ne doivent **jamais** être visibles par défaut à d'autres utilisateurs ou au propriétaire sans base légale, information et autorisation adaptées. L'accès aux conversations d'autrui nécessite une politique de confidentialité et des droits explicitement définis.

## Architecture recommandée
- Le site reste libre d'accès pendant la conception, avec avertissement clair et sans collecte de données sensibles.
- Ne pas transférer les conversations privées via un répertoire GitHub public, localStorage partagé, URL publique, ni un secret inclus dans le JavaScript ou l'APK.
- Pour synchroniser entre site et application, prévoir un backend authentifié avec stockage privé, chiffrement au repos et en transit, permissions serveur par utilisateur, journalisation d'accès et durée de conservation définie.
- Sans compte, proposer un export local explicite de ses propres transcriptions, puis import volontaire dans l'application. La synchronisation automatique multi-utilisateur attendra l'authentification.
- Les actions d'export/suppression peuvent être pilotées manuellement ou par la voix ; confirmation explicite avant export, suppression ou partage.

## Prévention des contournements
- Contrôler identité, autorisation, quotas et limites de génération côté serveur (jamais seulement dans le JavaScript).
- Validation stricte des entrées, protection contre injections, abus de requêtes et accès aux fichiers d'autres comptes.
- Protection contre la modification des instructions et demandes visant à contourner les droits ; les contrôles critiques restent dans le code serveur, pas dans les réponses de l'IA.
- Séparer espaces publics, espaces privés et administration ; secrets exclusivement côté serveur.
- Audits et tests de sécurité avant ouverture de la génération de vidéos, musique et e-books.

## Étapes
- [x] Besoin de répertoire et de récupération des transcriptions consigné.
- [x] Exigence d'inscription à la fin du développement consignée.
- [x] Exigence de sécurisation préalable des générateurs IA consignée.
- [ ] Définir précisément quelles transcriptions peuvent être récupérées et par qui.
- [ ] Implémenter l'export local de ses propres transcriptions et les contrôles de consentement.
- [ ] Choisir et auditer le stockage privé et l'authentification.
- [ ] Développer le répertoire Android, recherche, export et suppression.
- [ ] Mettre en place les inscriptions avant ouverture publique finale.
- [ ] Auditer puis activer vidéo, musique et e-books côté serveur.
- [ ] Effectuer des tests réels de confidentialité, permissions, contournements et charge.

Aucune fonctionnalité de ce document n'est présentée comme déjà opérationnelle.
