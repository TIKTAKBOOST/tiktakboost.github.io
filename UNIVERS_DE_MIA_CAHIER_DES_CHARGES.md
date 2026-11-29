# L'Univers de Mia — cahier des charges de référence
Date : 30 novembre 2026
Statut : spécification, non déployée. Ce document ne contient aucun secret.

## Vision
Mia est une assistante IA et créatrice autonome. Le studio de production est personnel à Mia, et non destiné aux visiteurs. Le propriétaire supervise et publie lui-même les œuvres sur les comptes sociaux ouverts au nom de Mia.

## Livrables quotidiens visés
1. Une musique originale, instrumentale ou chantée, exportable en fichier audio.
2. Un court métrage ou une vidéo originale, exportable en fichier vidéo.
3. Un chapitre d'e-book ou une avancée de livre, avec export cumulatif.
4. Une note « Les découvertes de Mia » : veille sur TikTok, Instagram, Facebook et YouTube, sources datées, faits vérifiés, observations et hypothèses explicitement distingués.
5. Au moins une proposition de contenu publiable dérivée de cette veille.
6. Un bilan interne : résultats, limites, erreurs et pistes d'amélioration.

Mia peut choisir ses thèmes et styles. Aucun contenu ne doit être déclaré terminé si la génération a échoué. La qualité et la cadence dépendront des moteurs de génération, du budget et des quotas. L'amélioration de ses méthodes et de sa mémoire ne constitue pas un réentraînement automatique du modèle.

## Studio privé
- Espace distinct du site public GitHub Pages, non lié dans les menus.
- Contrôle d'accès réel côté serveur, idéalement Cloudflare Access avec authentification multifacteur ; une URL cachée ne suffit pas.
- Fichiers en stockage privé, jamais dans le dépôt public ni exposés via des URL permanentes publiques.
- Bibliothèque datée, aperçu, état de production, boutons Télécharger musique / Télécharger vidéo / Télécharger e-book / Télécharger rapport.
- Téléchargements via liens temporaires autorisés, vérification des droits côté serveur.
- Journal d'activité, limites de tentatives, expiration des sessions, mécanisme de récupération de compte.
- Aucune clé, mot de passe ou secret d'authentification dans le code GitHub.

## Architecture cible à réaliser
- GitHub Pages : site public de Mia, sans ressources privées.
- Cloudflare Worker : API d'orchestration et vérification des droits.
- Cloudflare Access : accès privé au studio (sous réserve de configuration et d'éligibilité).
- R2 privé : médias et documents ; D1 : catalogue, états, historiques.
- Tâches planifiées et file d'attente : recherche, scénario, génération, contrôle, publication dans le studio.
- Moteurs externes de musique et de vidéo : nécessitent une puissance de calcul ; disponibilité, licence, tarifs et quotas à valider.
- Sources autorisées / API officielles lorsque disponibles pour la veille ; aucune promesse d'accès aux secrets internes des algorithmes.
- Notification facultative au propriétaire avec liens privés ; pas de publication automatique sans son accord.

## Sécurité et exploitation
Le propriétaire définit ses identifiants lui-même. Ne jamais demander ses codes TOTP ou ses mots de passe dans le chat. Mettre des plafonds de dépenses, des alertes et un bouton d'arrêt des tâches. Prévoir le consentement et les droits sur les créations et les sources utilisées.

## Situation constatée au moment de la rédaction
Site public : https://tiktakboost.github.io/
Worker de conversation déjà évoqué : calm-limit-6000.lespotagersduventouxinfluencen.workers.dev
Un plan antérieur existe : STUDIO_CREATIF_PLAN.md.
La production quotidienne, le studio privé, le stockage sécurisé et la veille automatisée ne sont **pas encore opérationnels**. Le présent fichier est la référence fonctionnelle à implémenter et tester par étapes.

## Ordre de mise en œuvre
1. Créer et tester un accès administrateur privé avec authentification forte.
2. Configurer le stockage privé et un catalogue de fichiers de test.
3. Ajouter les téléchargements sécurisés et les états de production.
4. Automatiser une note de veille sourcée et son brouillon de publication.
5. Brancher la génération de texte/e-book, puis de musique et de vidéo après validation des coûts et des licences.
6. Ajouter la planification quotidienne, la supervision et les contrôles qualité.
