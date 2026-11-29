# MIA — Studio créatif : cahier d'implémentation

Statut : spécification, fonctionnalités non déployées.

## Objectifs
- Produire sur demande des e-books (chapitres, révisions, export), musiques vocales et instrumentales (styles variés), vidéos et courts métrages.
- Mode quotidien, à activer explicitement après configuration des moteurs, quotas, stockage et destination de livraison : objectif 1 musique et 1 film par jour.
- Les utilisateurs ne doivent jamais voir les projets privés de l'administrateur.

## Pipeline de production
1. Générer un brief (sujet, langue, durée, style, format, budget maximum).
2. Écrire le scénario, le storyboard, les paroles facultatives et les prompts.
3. Exécuter des moteurs audio/vidéo autorisés côté serveur, en tâches asynchrones.
4. Contrôler les erreurs, les droits d'utilisation et les coûts; assembler et exporter.
5. Stocker les livrables dans un espace privé, produire des liens signés à durée limitée.
6. Envoyer une notification e-mail avec liens, jamais de clés ou fichiers volumineux joints.

## Sécurité et conformité
- Authentification forte administrateur et séparation des rôles utilisateurs.
- Secrets de génération et d'envoi d'e-mails uniquement côté serveur (Cloudflare).
- Quotas, limites de dépenses, journal des tâches, arrêt d'urgence.
- Pas de publication automatique sans configuration des autorisations et règles des plateformes.
- Licences et conditions commerciales des modèles à vérifier individuellement.

## Architecture cible
- GitHub Pages : interface de suivi des projets.
- Cloudflare Worker : API authentifiée et orchestration.
- Stockage objet privé (ex. R2), base de suivi (ex. D1), tâches planifiées/queues selon limites du plan.
- Prestataire ou infrastructure de calcul compatible pour la génération audio et vidéo.
- Service e-mail transactionnel configuré par l'administrateur.

## Critères d'acceptation
- Un utilisateur autorisé lance une tâche et retrouve son statut et ses fichiers.
- Les générations ratées ne sont pas comptées comme terminées.
- Le programme quotidien respecte quotas et budget; ne lance rien avant activation.
- L'administrateur peut suspendre la production et supprimer les fichiers.
- Une notification n'est envoyée qu'après stockage réussi.

## État au 30 novembre 2026
Le site existant dispose d'un assistant conversationnel. Les moteurs audio/vidéo, l'orchestrateur quotidien, le stockage privé et l'e-mail ne sont pas encore raccordés.
