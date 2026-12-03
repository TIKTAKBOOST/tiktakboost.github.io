# Voix française du site Mia Universe

Voix : **Piper Siwis medium**, français de France (22 050 Hz). Modèle [rhasspy/piper-voices – fiche Siwis medium](https://huggingface.co/rhasspy/piper-voices/blob/9642c3d66c983be64ac78d7c95eaa30aee17f638/fr/fr_FR/siwis/medium/MODEL_CARD). Allen et al., [jeu de données SIWIS](https://datashare.is.ed.ac.uk/handle/10283/2353), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Le modèle n’est pas modifié ; le site ajuste uniquement les paramètres de génération.

Le navigateur télécharge les fichiers publics de synthèse au premier usage et traite les paroles dans un Worker local. Le modèle (environ 61 Mio) est conservé dans le cache du navigateur quand le stockage est autorisé. Aucun texte n’est envoyé aux hébergeurs de ces fichiers. La voix française intégrée au navigateur reste disponible comme solution de repli ; la voie de synthèse du pont Android natif n’est pas modifiée par ce code.

Le navigateur peut attendre une première interaction avant d’autoriser le son. Pour vérifier manuellement, posez une question, attendez que Mia commence à parler et choisissez « Couper la parole » ou utilisez Échap. Les sous-titres ne doivent pas être bloqués par une voix indisponible.
