# Mia Universe — guide de réception finale (site et Android)

Ce document est un plan de tests et de dépannage, **pas** une attestation que les fonctions sont prêtes. Mise à jour : 1 décembre 2026.

## 1. Site public
- Adresse : https://miauniverse.github.io/
- Ouvrir dans un navigateur privé : poser deux questions, rafraîchir, vérifier que l'historique ne réapparaît pas.
- Vérifier le micro, la voix française, les interruptions, la saisie écrite et le mode sans connexion.
- Si la page est 404 : contrôler le nom du dépôt, la branche GitHub Pages, les chemins absolus et la publication GitHub Actions.
- Si Mia ne répond pas : regarder les erreurs réseau, le Worker Cloudflare et le CORS ; utiliser temporairement la saisie écrite si la voix est indisponible.

## 2. Compte personnel (à développer)
- Se connecter avec Google, puis fermer la session et vérifier que l'historique n'est plus affiché.
- Se connecter à un second compte sur le même navigateur : aucune conversation du premier ne doit être visible ou récupérable par l'API.
- Tester la passkey/WebAuthn lorsque disponible ; sinon utiliser le mécanisme de connexion Google prévu, sans jamais recueillir les codes ou empreintes dans le site.
- Ne pas activer de comptes personnels tant que l'authentification et l'isolation serveur ne sont pas vérifiées.

## 3. Atelier vidéo (à finaliser)
- Entrer un scénario de cinq secondes, demander la création, attendre un état de fin clair, lire puis télécharger un MP4 valide.
- Si le fournisseur est saturé : proposer un second adaptateur de fournisseur **seulement s'il est réellement configuré** ; sinon indiquer l'indisponibilité, sans faux téléchargement.
- Vérifier les limites de durée, les coûts éventuels, les droits d'utilisation et la confidentialité des fichiers envoyés.

## 4. Application Android (à reconstruire et tester)
- Installer l'APK de test portant un nom/version distincts, ouvrir l'application et vérifier l'absence de 404.
- Autoriser le microphone via Android, tester la voix française, la transcription, l'interruption de Mia et le redémarrage de l'écoute.
- Couper Internet, vérifier la réponse locale annoncée comme limitée ; remettre Internet, demander l'accord avant tout envoi des questions conservées.
- Si la voix échoue : conserver l'échange écrit et relever les erreurs de synthèse/reconnaissance vocale.
- Ne fournir un lien APK que lorsque le fichier existe et que son installation a été vérifiée.

## 5. Modules complémentaires (à développer)
- Musique, e-books EPUB/PDF, transformation de fichiers : vérifier séparément la génération, l'ouverture et le téléchargement ; ne pas afficher de module factice.
- Dons facultatifs, sans blocage des fonctions gratuites.

## 6. Conditions de validation finale
- Aucun accès inter-comptes ; aucune fuite de données sensibles ; aucune clé privée exposée dans GitHub Pages.
- Site et APK utilisables, liens vérifiés, erreurs explicites, solutions de repli documentées.
- Une seule séance de réception utilisateur, puis une liste priorisée des défauts observés et des corrections.

**État au 1 décembre 2026 :** prototype visiteur fusionné ; tests réels, authentification Google, protections Cloudflare, moteur vidéo final et APK opérationnel non confirmés.
