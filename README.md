# Veera Siva Abhishek, portfolio

Live at https://veera-siva-abhishek.onrender.com/. Render serves the `site` folder of this branch. There is no build step, and pushing to this branch updates the live site.

- `site/index.html`, `site/css`, `site/js`: the page, its styles and its 3D code (Three.js, in `site/vendor`)
- `site/film`: the opening film, wide and tall
- `site/voice`: the recorded lines, and the soundtrack of the glass break
- `site/models`: 3D models as JSON
- `site/speech`: eSpeak NG, the open-source speech engine that says the robot's made-up answers (GNU GPL 3, licence and source links in that folder). `site/js/throat.js` gives it the robot's tone
- `site/resume`: resume PDFs offered for download

Visitors load the film, the voices and the models from GitHub Pages (the `gh-pages` branch, folder `v3`). The copies here are the backup, used when GitHub Pages is slow or down. The `files` tag in `site/index.html` sets that address.

How the film, the voices, the glass break and the launch video were made is on the `making-of` branch. The earlier portfolio is on `main`.
