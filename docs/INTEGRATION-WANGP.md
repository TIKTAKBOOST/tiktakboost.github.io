# Intégration WanGP — Mia Universe

Source officielle : https://github.com/deepbeepmeep/WanGP

## État
WanGP est un moteur Python/PyTorch qui génère des vidéos et expose une API. Il **ne peut pas s'exécuter sur GitHub Pages**. Aucun serveur GPU WanGP n'est actuellement configuré pour Mia Universe. Ne pas présenter l'intégration comme fonctionnelle tant qu'un test de génération et de téléchargement MP4 n'a pas réussi.

## Architecture cible
1. Le visiteur saisit son scénario dans atelier.html.
2. Un serveur WanGP autorisé reçoit une demande de génération via un relais authentifié (ne jamais exposer un serveur WanGP ouvert au public).
3. Le serveur exécute la génération et conserve l'identifiant de tâche.
4. Le navigateur interroge l'état de la tâche avec un délai et des erreurs explicites.
5. Le serveur fournit un fichier MP4 téléchargeable, avec Content-Type video/mp4, Content-Disposition attachment, et accès CORS approprié si nécessaire.
6. L'atelier vérifie le conteneur vidéo avant d'afficher la lecture et le lien de téléchargement.

## Prérequis non satisfaits
- Une machine GPU accessible, avec WanGP installé et ses modèles téléchargés.
- Un service de génération protégé, un stockage temporaire et une politique de nettoyage.
- Une vérification des routes et du schéma de l'API WanGP sur la version réellement déployée.
- Un test bout en bout sur Android.

## Contraintes
- Ne pas modifier l'avatar 3D, la voix ni les autres pages.
- Ne pas substituer un diaporama ou un montage de texte à une vidéo générative.
- Ne pas ajouter de compte, de clé API commerciale ou de service payant sans accord.
- Ne pas publier de secrets ni de liens de téléchargement privés dans GitHub.
- Respecter la licence du logiciel et les licences propres aux poids des modèles.

## Validation
- Une scène de 5 secondes générée depuis le prompt « Un potager au lever du soleil, caméra avançant lentement entre les tomates ».
- Un MP4 réel, lisible sur Android et téléchargeable sans erreur « fichier non autorisé ».
- Un message d'erreur clair lorsque le GPU est indisponible.
