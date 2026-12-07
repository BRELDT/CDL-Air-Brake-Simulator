# CDL Air Brake Simulator

[Open the public simulator](https://breldt.github.io/CDL-Air-Brake-Simulator/)

A free, independent Virginia modernized air brake inspection trainer. Choose Learn for guided practice, Practice for individual sections, or Exam for an unprompted four-part demonstration. Switch Class A/B before a session to change vehicle. An in-progress class change clears the session after confirmation.

## Operate the cab

Tap the service pedal to fan air. Keep it pressed for a full application. With one finger on the brake, touch Start timer with another after pressure settles. Desktop keyboard users can focus a pedal, hold Space or Enter, and press T with the other hand. All full sessions begin at 125 PSI with ignition off and parking controls out. The accelerated compressor saves waiting during buildup. The leakage minute is real. Use Explain to Examiner for each of the four parts, then select Finish Test. A scored procedural error remains in the result for that attempt. Restart or select section practice for a fresh attempt.

## Install on iPhone

Open the website in Safari. Tap Share, Add to Home Screen, then Add. If prompted, enable Open as Web App. Allow the first online load to finish. Open it once while connected before testing offline. An updated version takes over when all tabs and standalone windows using the previous version close.

## Run and verify

Serve the parent directory with Python: `python -m http.server 8000`. Open `http://localhost:8000/CDL-Air-Brake-Simulator/`. ES modules and the service worker require a web server. HTTPS or localhost enables installation/offline support.

- Engine and scoring: `node --test tests/*.test.mjs`.
- Browser suite: install Python Playwright, set CHROMIUM to a Chromium/Chrome executable, and run `python tests/browser.py`. It serves an isolated local instance and exercises two real one-minute holds, touch interaction, seven viewports and offline reload.
- GitHub Actions runs the same suite on relevant changes and manual dispatch. The deployed site itself has zero runtime dependencies.

## Project files

[Official scoring reference](docs/REQUIREMENTS.md) · [Testing and release status](PROJECT_STATUS.md)

`js/config.mjs` contains vehicle specifications and examination limits. `engine.mjs` advances independent vehicle state from elapsed seconds. `training.mjs` evaluates physical evidence and verbal selections separately. The dashboard uses native HTML, SVG and Web Audio. Session data stays in memory. The service worker uses a project-scoped, versioned offline cache. Bump the cache version in sw.js when changing a shell asset. Pages publishes main from the repository root.

Independent training material. Real vehicles must be tested to the applicable manufacturer specifications and current official examination requirements.
