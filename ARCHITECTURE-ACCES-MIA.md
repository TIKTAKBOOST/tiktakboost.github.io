# Mia Universe — accès, inscription et mémoire privée

## Règles produit décidées

- **Visiteur** : peut voir la page d’accueil. Mia peut expliquer qui elle est, présenter ses fonctions et expliquer comment s’inscrire. Elle ne traite pas de questions générales et n’ouvre aucun outil.
- **Compte obligatoire** : l’accès au chat, aux recherches et aux outils est réservé aux comptes inscrits et connectés. Le Worker doit refuser aussi les appels directs sans session valide.
- **Inscription** : nom, prénom, pays, adresse e-mail et mot de passe. L’adresse doit être confirmée ; une procédure sécurisée de réinitialisation du mot de passe est nécessaire. Ajouter seulement les données indispensables, sans géolocalisation précise obligatoire.
- **Pannes et basculements** : Mia indique clairement si une demande n’a pas été traitée, si un service est indisponible ou si le mode de fonctionnement a changé.
- **Mémoire** : historique et souvenirs appartiennent à l’identifiant du compte vérifié par le serveur. Le client ne choisit jamais l’identifiant d’un autre compte. Chaque utilisateur peut consulter et supprimer ses données.
- **Données** : secrets côté serveur uniquement. Ne pas enregistrer les messages dans les journaux techniques. Ne pas collecter l’adresse IP ou la géolocalisation pour une surveillance générale.
- **E-mails transactionnels** : Resend est la solution gratuite retenue pour le démarrage (quota gratuit annoncé : 3 000 e-mails par mois, 100 par jour). L’envoi à tous les inscrits nécessite un domaine expéditeur vérifié et une clé API stockée comme secret Cloudflare. Aucun domaine n’est actuellement rattaché au compte Cloudflare.
- **Pages légales** : mettre à jour confidentialité, conditions et mentions avant de collecter les données d’inscription ; expliquer la finalité, la durée de conservation, l’export et la suppression.

## Architecture cible

1. **GitHub Pages** affiche l’accueil visiteur, le formulaire d’inscription/connexion et l’état clair du service. L’expérience visiteur ne contient qu’une présentation limitée de Mia.
2. **Cloudflare Worker** gère inscription, connexion, confirmation e-mail, réinitialisation et sessions. Chaque route privée vérifie la session avant d’appeler le modèle ou un outil.
3. **Stockage D1 UE** : comptes, sessions, consentements, historique et mémoire séparés par un identifiant interne immuable. Toute lecture ou écriture filtre par cet identifiant fourni par la session vérifiée.
4. **Résilience** : une erreur de service renvoie un état explicite et ne laisse pas l’interface afficher une réponse partielle comme complète.
5. **Migration** : ne pas importer automatiquement l’historique local des appareils. Demander une action explicite au titulaire du compte.
6. **Observabilité** : enregistrer les erreurs techniques nécessaires sans texte de conversation, jeton, mot de passe ou identifiant sensible.

## État vérifié et progression

- Le site n’avait pas d’inscription ni d’authentification.
- Les routes Cloudflare `/chat` et `/search` étaient accessibles sans session ; elles doivent être protégées avant d’ouvrir l’inscription.
- Le Worker n’avait aucune base D1 reliée. Le code de la page utilisait une mémoire locale au navigateur/appareil, pas un espace par compte.
- Une base D1 `mia-universe-users-eu` a été créée en juridiction UE. Son schéma de comptes, sessions, mémoire, historique, jetons e-mail et consentements est versionné dans `migrations/0001_accounts_memory.sql`.
- **La fonctionnalité n’est pas encore active** : le Worker n’est pas encore relié à cette base et les routes ne sont pas encore verrouillées. L’e-mail de confirmation/récupération attend un domaine expéditeur vérifié et une clé Resend.

## Étapes restantes avant lancement

- [ ] Relier la base D1 au Worker et appliquer la migration versionnée.
- [ ] Implémenter et raccorder inscription, connexion, confirmation e-mail, réinitialisation et déconnexion.
- [ ] Ajouter le formulaire à l’accueil avec les champs convenus et les consentements légaux requis.
- [ ] Limiter le mode visiteur à la présentation de Mia et aux informations d’inscription.
- [ ] Protéger `/chat`, `/search` et les futurs outils contre tout appel sans session.
- [ ] Raccorder chaque requête à la mémoire de l’utilisateur authentifié ; fournir suppression/export.
- [ ] Déployer et vérifier les scénarios compte A, compte B, visiteur, déconnexion et service en erreur.
