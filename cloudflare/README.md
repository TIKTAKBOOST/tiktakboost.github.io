# Mia Universe — mémoire cloud (développement)
Ce dossier contient une première API de mémoire privée, **non déployée**. Il ne modifie ni l'APK ni le moteur vocal actuel.

## Configuration Cloudflare
1. Créer une base D1, puis exécuter `schema.sql` avec la console D1.
2. Créer un Worker séparé avec le contenu de `memory-api.js` et lui associer la liaison D1 nommée `DB`.
3. Définir un secret Worker `JWT_SECRET` (valeur aléatoire forte, jamais côté client).
4. Implémenter et vérifier l'authentification OAuth TikTok/Instagram/Facebook **côté serveur**. Le fournisseur d'identité devra émettre des JWT HS256 avec `iss=mia-universe`, `aud=mia-memory`, `sub` stable par utilisateur, `exp` court, et les signer avec `JWT_SECRET`. Aucun jeton ne doit être fabriqué par le navigateur.
5. Intégrer ensuite l'interface d'historique à l'application, une fois l'authentification opérationnelle.

## Sécurité
Toutes les requêtes nécessitent un jeton vérifié et chaque accès SQL est filtré par `user_id`. Ne pas exposer l'API directement aux visiteurs anonymes. Ne jamais mettre les secrets dans le dépôt. Prévoir RGPD : politique de conservation, export/suppression des données et information des utilisateurs. Le stockage R2 et la transformation de fichiers ne sont pas encore implémentés. L'API n'est pas utilisable en production sans configuration OAuth, tests et déploiement.
