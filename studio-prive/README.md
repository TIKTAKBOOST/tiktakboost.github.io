# L'Univers de Mia — studio privé (chantier)
Ce dossier contient le **code source** du futur service privé, pas un studio accessible sur GitHub Pages. Aucun mot de passe ni média privé ne doit être placé dans ce dépôt public.

## Architecture
- Cloudflare Worker dédié, protégé par Cloudflare Access.
- Vérification cryptographique du JWT Access par le Worker, en plus de la politique Access.
- Bucket R2 privé pour les fichiers ; aucune URL publique.
- Endpoint GET /api/creations : liste des créations disponibles (préfixe creations/).
- Endpoint GET /api/download?key=... : téléchargement authentifié depuis R2.
- Aucun formulaire de mot de passe côté GitHub Pages.
- L'interface d'administration sera hébergée derrière Access, pas sur GitHub Pages.

## Prérequis de déploiement
1. Créer une application Cloudflare Access couvrant **tout** le domaine du Worker privé ; autoriser uniquement l'identité du propriétaire et activer MFA au niveau du fournisseur d'identité.
2. Configurer les secrets `ACCESS_TEAM_DOMAIN` (ex. equipe.cloudflareaccess.com), `ACCESS_AUD` (AUD de l'application), `OWNER_EMAIL` dans le Worker.
3. Créer un bucket R2 privé et le lier sous `MEDIA` ; ne pas activer d'accès public.
4. Installer les dépendances `npm install`, configurer le nom du Worker et la liaison R2 dans Wrangler, puis déployer après vérification.
5. Tester : sans cookie Access => 401 ; autre identité => 403 ; propriétaire => accès ; traversée de chemin => refus.
6. Pour la production, ajouter D1 pour métadonnées, pagination, audit, quotas et génération asynchrone.

Le code de départ **ne lance aucune production** et ne fournit pas encore d'interface graphique. Aucun déploiement n'est effectué par le simple ajout des fichiers GitHub.

## Formats
Les objets R2 attendus ont des clés `creations/YYYY-MM-DD/nom.ext`. Types de fichiers prévus : MP3/WAV, MP4/WebM, PDF/EPUB, Markdown.
