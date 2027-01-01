# How the portfolio was made

Working files for https://veera-siva-abhishek.onrender.com/. The website itself is on the `glass-portfolio` branch.

| Folder | What is in it |
|---|---|
| `launch-video` | The finished launch video (79 seconds, 1080p), the scripts that filmed, scored and edited it, and its voice lines |
| `opening-film` | The 23-second opening film, wide and tall, its Blender scenes, render and edit scripts, sound and voice lines |
| `glass-break` | The timing, voices and soundtrack of the glass break. Its picture is drawn live by `site/js/glass.js` |
| `voices` | The script of everything the robot and the developer say, the recording code, and every line as MP3 |
| `speech-engine` | How the robot's live voice was tuned to match its recorded lines, and checked for clarity |
| `robot`, `objects` | The robot and the objects it holds, as 3D models, with the scripts that build the robot |
| `tests` | The checks that run before each release |
| `release` | The script that prepares the public version |

The scripts were written for one machine and use its folder paths, so change those before running them.

## Credits

- Both voices are computer-made with Kokoro-82M (Apache License 2.0) and reshaped with the WORLD vocoder. Neither is a recording of a real person.
- Made-up answers are spoken by eSpeak NG (GNU GPL 3).
- The person at the desk starts from the MakeHuman base mesh (CC0).
- The website uses Three.js (MIT License).
