| Version                                 | Requêtes | Messages | Données reçues | Latence moyenne |
| --------------------------------------- | -------- | -------- | -------------- | --------------- |
| Short polling 1 s (version actuelle)    | 100      | 0        | 41 ko          | 316ms           |
| SSE : état complet chaque seconde       | 4        | 0        | 0.4 ko         | 500ms           |
| SSE : uniquement les changements        | 8        | 0        | 0.7 ko         | 280ms           |
| SSE : uniquement les changements + Gzip | 0        | 0        | 0 ko           | 0ms             |
