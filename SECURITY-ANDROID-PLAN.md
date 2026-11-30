# Mia Universe — règles de sécurité avant application Android

Statut : exigences de développement, NON implémentées ni validées. Ce fichier n'est pas une preuve de sécurité.

## Périmètre
- Le site GitHub Pages existant reste en ligne. L'application Android est distincte et reste non publiée (ni site ni Google Play).
- Ne jamais intégrer de secrets, jetons, identifiants, cookies de session, données bancaires ou fichiers personnels au dépôt, à l'APK ou au code JavaScript public.
- Ne pas accorder à Mia d'accès autonome au compte GitHub personnel, aux comptes Google, TikTok, PayPal ou bancaires.
- Les autorisations du propriétaire restent inchangées.

## Architecture obligatoire avant toute autonomie
1. Moteur IA et exécution de code dans des environnements distincts, isolés et éphémères. Aucun montage du répertoire personnel, des cookies, du navigateur, des clés SSH ou des identifiants.
2. Pas d'exécution arbitraire de code ou de commandes déclenchée par un message utilisateur. Si une exécution devient nécessaire, utiliser un sandbox sans privilèges, avec quotas CPU/mémoire/temps, système de fichiers limité et réseau sortant désactivé par défaut.
3. Accès Internet aux sources publiques via un service intermédiaire à liste d'autorisation ; bloquer les adresses locales, privées, métadonnées cloud et redirections non approuvées (SSRF).
4. GitHub : identité technique dédiée, droits minimaux sur un seul dépôt, modifications uniquement sur branche de travail ; fusion, secrets, workflows et paramètres de sécurité réservés à un humain. Aucun jeton dans le client Android ou la page web.
5. Traiter les pages web, réponses de modèles, fichiers et messages comme des données non fiables. Ne jamais exécuter leurs instructions en tant que commandes privilégiées.
6. Pas de collecte intentionnelle de secrets. Minimiser les journaux, définir une durée de conservation, contrôler les accès, chiffrer les données nécessaires ; le masquage automatique des secrets n'est pas infaillible.
7. Vérifier les dépendances, épingler leurs versions, analyser le code et les composants avant livraison. Signer les versions Android et contrôler les permissions demandées.
8. Les politiques de sécurité, clés et autorisations sont contrôlées hors de l'environnement de Mia ; Mia ne peut pas les modifier.

## Critères de validation avant installation privée
- Tests d'injection de prompt, de fuite de données, d'accès aux fichiers, de SSRF, de dépendances malveillantes, de commandes interdites et d'élévation de privilèges.
- Vérification qu'une compromission du composant IA ne donne accès à aucun compte personnel.
- Revue indépendante des permissions Android, du trafic réseau, du stockage et des journaux.
- Toute faille critique bloque la distribution. Aucun système n'offre de garantie absolue.

## Publication
Aucune publication de l'application Android sur le site ou Google Play sans décision explicite du propriétaire après validation.