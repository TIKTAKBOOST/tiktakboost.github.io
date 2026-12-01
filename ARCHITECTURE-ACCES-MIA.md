# Mia Universe — Squelette d'accès et confidentialité (proposition, non déployée)

## Décision produit
- **Visiteur** : accès libre à Mia sans inscription, sans historique persistant ni restauration des questions passées. Les questions nécessaires à la réponse sont transmises au service IA ; aucune promesse de non-conservation côté fournisseur sans vérification.
- **Compte gratuit** : connexion Google facultative, espace privé et historique propre au compte après consentement et configuration d'un stockage sécurisé.
- **Vérification supplémentaire** : passkey/WebAuthn lorsque disponible (biométrie ou déverrouillage local selon appareil). Ne jamais collecter empreinte, PIN ou schéma.
- **Dons** : volontaires, sans droit d'accès privilégié automatique.
- **Abonnements** : non activés ; décision future selon les coûts et dons.
- **Ateliers futurs** : vidéos, montage, PDF, EPUB/e-books, transformation de texte et téléchargements, ajoutés par modules après tests.

## Architecture cible
1. Front-end GitHub Pages : écran Mia public, bouton de connexion facultatif, modules masqués tant que non prêts.
2. Service d'identité : connexion Google via OIDC avec validation côté serveur ; sessions sécurisées, expiration et révocation.
3. Cloudflare Worker : valide chaque session et chaque autorisation avant accès aux ressources privées ; limitation de débit et contrôle des abus pour visiteurs.
4. Données privées : stockage serveur isolé par identifiant utilisateur authentifié ; règles interdisant toute lecture/écriture entre comptes. Aucun secret ni donnée privée dans le dépôt GitHub.
5. Historique : mode visiteur sans écriture persistante ; mode compte avec consentement explicite, politique de rétention, export/suppression et migration contrôlée de l'historique local existant.
6. WebAuthn/passkeys : seconde vérification à intégrer et tester avec les navigateurs/appareils pris en charge. Ne pas prétendre que Google + passkey est opérationnel avant validation de bout en bout.
7. Observabilité : journaliser uniquement les erreurs techniques nécessaires, sans messages privés ni identifiants sensibles.

## Séquence de réalisation
- [x] Décision : accès libre et compte facultatif.
- [x] Squelette architectural documenté, sans changement des données existantes.
- [ ] Auditer les traitements actuels de localStorage et de la file hors ligne.
- [ ] Implémenter le mode visiteur sans mémoire et tester qu'aucune donnée n'est restaurée ou persistée.
- [ ] Vérifier le déploiement réel et la configuration Cloudflare, CORS, secrets et limitations.
- [ ] Configurer le fournisseur Google/OIDC et les domaines autorisés.
- [ ] Implémenter la session et les contrôles d'accès serveur.
- [ ] Ajouter WebAuthn/passkey avec solution de repli adaptée à l'appareil.
- [ ] Tester deux comptes et un visiteur sur appareil partagé ; aucun accès croisé.
- [ ] Prévoir la migration de l'historique existant sans suppression silencieuse.
- [ ] Ajouter les ateliers par étapes après validation sécurité.
- [ ] Évaluer les dons et coûts avant toute décision d'abonnement.

## Tests bloquants avant lancement
- Visiteur A puis visiteur B sur le même navigateur : aucun historique précédent visible.
- Utilisateur A puis utilisateur B sur le même navigateur : aucune conversation croisée.
- Appels API sans session et tentatives d'accès à un autre compte : refus systématique.
- Déconnexion : effacement des données de session accessibles localement, sans effacement involontaire des données du compte.
- Consentement refusé : aucune retransmission de questions hors ligne.
- Contrôle GitHub Actions et vérification manuelle des réponses du Worker.

**Statut : plan uniquement.** Les services d'authentification, la base privée et les ateliers ne sont pas encore déployés.
