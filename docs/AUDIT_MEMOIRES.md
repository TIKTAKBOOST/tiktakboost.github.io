# Audit ciblé — mémoires de Mia (2026-12-01)

## Périmètre effectivement inspecté
Code de `index.html` et `moteur.js` dans le dépôt `miauniverse/miauniverse.github.io`. Pas d'accès vérifié au code natif Android ni à la configuration du Worker Cloudflare.

## Constats confirmés
1. Historique : `mia.conversation.v1` est enregistré par `localStorage.setItem` sous forme JSON en clair. Au chargement, jusqu'à 100 messages sont relus. Les écritures après réponse limitent l'historique à environ 100 messages. Aucun chiffrement ni durée d'expiration n'est visible dans ce mécanisme.
2. Questions hors ligne : `mia.android.pending-questions.v1` conserve jusqu'à 20 questions dans `localStorage`, également en clair. À la reconnexion, `replayOfflineQuestions()` peut transmettre automatiquement ces questions au moteur distant.
3. Effacement : le bouton « Nouvelle conversation » réinitialise l'historique et la file hors ligne en écrivant des tableaux vides. Ce n'est pas une garantie d'effacement sécurisé des données résiduelles sur l'appareil, des sauvegardes ou des journaux serveur.
4. Transmission : `moteur.js` transmet des extraits de conversation via HTTPS au Worker Cloudflare. La politique de conservation côté serveur n'a pas été examinée.
5. Le stockage local du site ne constitue pas une mémoire permanente fiable ou protégée : l'utilisateur ou le navigateur peut l'effacer, et tout JavaScript exécuté sur la même origine peut potentiellement y accéder.

## Corrections prioritaires (non encore réalisées)
- Prévoir un filtrage des données sensibles avant toute sauvegarde ou transmission, sans prétendre qu'un filtre automatique est infaillible.
- Désactiver par défaut la synchronisation automatique des questions hors ligne sensibles et demander un accord explicite pour leur envoi.
- Définir une rétention limitée, un effacement contrôlable et une interface claire de gestion de la mémoire.
- Isoler la mémoire privée de l'application dans un stockage Android protégé et utiliser Android Keystore pour les clés si un chiffrement est mis en œuvre.
- Auditer le Worker : journaux, rétention, accès, secrets et éventuelles sauvegardes.
- Tester la suppression, la reconnexion et la confidentialité sur un appareil réel.

## État
Audit statique initial terminé pour ces mécanismes ; aucune garantie de sécurité globale ni de protection native Android à ce stade.
