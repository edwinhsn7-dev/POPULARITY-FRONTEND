POPULARITY — Mini App (prototype interface)

CONTENU
- index.html : structure de la Mini App
- style.css  : design responsive
- app.js     : interactions de démonstration

OUVRIR
1. Décompressez le dossier.
2. Ouvrez index.html dans un navigateur pour voir le prototype.
3. Pour Telegram, la page devra ensuite être publiée en HTTPS et reliée au bot.

IMPORTANT
Cette version est uniquement le premier prototype visuel.
Les membres et votes affichés sont des données de démonstration.
Aucun vote réel n'est enregistré.
Ne mettez pas de token Telegram, clé Supabase secrète ou mot de passe dans les fichiers frontend.

PROCHAINE ÉTAPE
Créer le backend Python et la base Supabase, puis connecter :
- l'authentification Telegram Mini App (validation serveur de initData),
- l'inscription et les profils,
- le vote avec délai global de 2 minutes,
- le classement mondial,
- les fonctions administrateur protégées côté serveur.


MODIFICATIONS DEMANDÉES
- Délai entre deux votes : 2 minutes.
- Bouton « Ajouter » pour rechercher un membre avec son @username.

LIMITE IMPORTANTE DE TELEGRAM
Un bot ne peut pas retrouver automatiquement l’identifiant Telegram privé de n’importe quel @username arbitraire. Il pourra reconnaître les personnes dont il connaît déjà l’identifiant (par exemple parce qu’elles ont démarré le bot ou interagi dans un groupe où le bot est présent). Pour les autres, une fiche provisoire peut être créée à partir du pseudo, puis la personne devra démarrer le bot pour confirmer/associer son compte. Cette vérification sera gérée par le backend.
