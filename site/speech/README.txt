This folder holds eSpeak NG, the open-source speech engine behind the robot's made-up answers.

Licence: GNU General Public License, version 3 (COPYING.txt).
Engine source code: https://github.com/espeak-ng/espeak-ng
Browser version and how to build it: https://github.com/echogarden-project/espeak-ng-emscripten (version 0.3.5)

espeak.js    the engine. Only its list of data files was changed.
core.json    the sounds, the list of languages, and the English dictionary (gzip, base64)
words/       one dictionary for each other language, loaded only when it is needed

The robot's tone is added afterwards by ../js/throat.js, which is not part of eSpeak NG.
