# Mia Universe — test isolé Wan 2.1 1.3B

Prototype expérimental uniquement. **Aucune génération n'a encore été exécutée** et aucun GPU n'est connecté à GitHub Pages.

## Exécution

Sur un notebook Kaggle avec GPU et accès Internet activés :

```python
!pip install -q huggingface_hub
!python /kaggle/working/wan-kaggle-test.py
```

Importer le fichier `wan-kaggle-test.py` dans le notebook, ou copier son contenu dans un fichier du même nom. Le script télécharge le dépôt et les poids officiels, installe les dépendances, génère 81 images (environ cinq secondes à 16 i/s), puis vérifie la présence et les métadonnées d'un MP4. Résultat attendu : `/kaggle/working/mia-wan-test.mp4`.

La réussite dépend du GPU, de la RAM, des quotas, du stockage, des versions de dépendances et des règles Kaggle. Ce prototype n'ouvre aucun serveur public et ne modifie pas l'atelier existant. Ne pas utiliser les sessions Kaggle comme service de production permanent.

Modèle : https://github.com/Wan-Video/Wan2.1 et https://huggingface.co/Wan-AI/Wan2.1-T2V-1.3B
