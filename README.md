# Veera Siva Abhiram

Portfolio of a penetration tester. Red team, application security, SOC and secure builds.

**Live website: https://veera-siva-abhiram.onrender.com/**

[![Moving preview: a robot breaks the glass, a mask comes off, and three robots follow the mouse](video/preview.gif)](https://veera-siva-abhiram.onrender.com/video/Abhiram-portfolio.mp4)

[Watch the full video](https://veera-siva-abhiram.onrender.com/video/Abhiram-portfolio.mp4) (47 seconds, with sound). It was filmed from the real website. The file is in [`site/video`](site/video).

## How this site is protected

- **Private files are encrypted.** The full resume and the certificates with their ID numbers sit in `site/vault/`. An access code becomes a 256-bit key with Argon2id (64 MB, 3 passes). Each file is sealed with XChaCha20-Poly1305. The lock is written in Rust and runs in the visitor's browser, so the code is never sent anywhere.
- **Strict browser rules.** The Content Security Policy starts from "nothing allowed" and permits only this site's own files. No outside scripts, no trackers, no cookies.
- **Fingerprints.** The browser refuses a script or style sheet that doesn't match its SHA-384 hash.
- **A check before every push** stops secrets, private numbers, photo location data and unencrypted private files.

Found a problem? See [SECURITY.md](SECURITY.md).

Fonts and libraries are listed with their licences in `site/licenses.txt`. Everything else © 2026 Veera Siva Abhiram, all rights reserved.
