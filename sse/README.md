# Laverie de la résidence : Server-Sent Events

## L'application

`http://localhost:3000` : on réserve une machine en choisissant un cycle
(Rapide 15 s, Coton 25 s, Éco 50 s). Chaque cycle passe par 4 phases :
lavage (30 % de la durée), rinçage (20 %), essorage (20 %), séchage (30 %).

Aujourd'hui, la page fait du **short polling** : elle redemande l'état de toutes les machines
toutes les secondes (`setInterval` dans `app.js`), même quand rien ne bouge.

## À faire

Remplacer le short polling par des **Server-Sent Events** :

1. Côté serveur, créer `GET /api/stream` (`Content-Type: text/event-stream`), garder la liste
   des clients connectés et leur envoyer l'état des machines.
2. Côté client, supprimer le `setInterval` et suivre le flux avec `EventSource`.
   `showMachines(machines)` sert déjà à afficher ce qui est reçu.
3. Le serveur doit prévenir les clients :
   - quand une machine est réservée ou libérée ;
   - à chaque changement de phase et à la fin du cycle, alors qu'aucune requête n'arrive à ce moment-là.

## Mesures

Le panneau en bas à droite affiche les requêtes, les messages reçus, le volume et la latence
(ici : délai entre le début d'une phase sur le serveur et son affichage).
Pensez à appeler `countMessage(event.data.length)` pour chaque événement SSE reçu.

Scénario identique (2 minutes, 2 onglets, un cycle Rapide puis un cycle Coton, avec des moments
où aucune machine ne tourne). Remplir le tableau :

| Version                              | Requêtes | Messages | Données reçues | Latence moyenne |
|--------------------------------------|----------|----------|----------------|-----------------|
| Short polling 1 s (version actuelle) |          |          |                |                 |
| SSE : état complet chaque seconde    |          |          |                |                 |
| SSE : uniquement les changements     |          |          |                |                 |

Pour la dernière version, le serveur n'envoie que les événements (réservation, changement de
phase, fin, libération) avec les dates utiles, et le client calcule lui-même le pourcentage et le
temps restant. Comparer le volume et la fluidité de la barre de progression.

## Robustesse

- **Serveur coupé puis relancé** : `EventSource` se reconnecte seul. Afficher l'état
  (`onopen`, `onerror` → `setStatus()`) et vérifier qu'aucun changement n'est raté :
  envoyer l'état complet à chaque connexion, ou numéroter les événements (`id:`) et utiliser `Last-Event-ID`.
- **Mode hors ligne** (onglet Réseau > Offline) : même vérification au retour.
- **Clients partis** : retirer de la liste les connexions fermées (`req.on('close')`), sinon le serveur
  écrit dans le vide. Vérifier avec un `console.log` du nombre de clients.
- **Connexion silencieuse** : envoyer un commentaire (`: ping`) toutes les 20 s pour que les
  proxys ne coupent pas une connexion inactive.
- **Plusieurs onglets réservent la même machine en même temps** : un seul doit réussir, et l'autre
  doit voir un message clair.
