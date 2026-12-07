# Version 1 release status

The public simulator is live at https://breldt.github.io/CDL-Air-Brake-Simulator/. The tested application commit is `e907e4124b5b22f66601628d98c5ecc86c9e2504`. This checkpoint updates documentation only.

## Inherited work

Phases 1–5 were complete at `f641f5c49413e0e2eb10d14fbb07528148e8ef18`. That checkpoint covers the [Virginia requirements and instructor choices](docs/REQUIREMENTS.md), engine, dashboard, training modes, audio, input handling and offline shell. The previous CI run passed the Node tests and both complete exams. Its responsive layout check failed at 375 × 667.

## Phase 6 complete — December 7, 2026

Corrected the compact portrait layout so the Finish Test button stays visible. At 375 × 667 with the pump-down instruction on screen, its bottom moved from about 731 to 634 CSS pixels. Updated the service-worker cache to v1.0.2.

- Ran all 20 engine and assessment tests successfully. Coverage includes initial state, governor cycling, both valves, ignition-dependent warning, brake applications, stabilization and leakage loss, early release, interruption, automatic valve order, and independent physical and verbal scoring.
- Ran the existing Playwright suite successfully. Full Class A and B exams passed with two simulated touch contacts and manual timer starts. Measured holds were 60.05 and 60.04 seconds respectively. All seven viewport checks, Practice feedback, keyboard interruption, vehicle switch confirmation and offline reload passed.
- [Release verification workflow](https://github.com/BRELDT/CDL-Air-Brake-Simulator/actions/runs/47850924247)

## Phase 7 complete — December 7, 2026

GitHub Pages was already publishing main. The [application deployment](https://github.com/BRELDT/CDL-Air-Brake-Simulator/actions/runs/47850920430) succeeded. A fresh Chromium session opened the public URL without credentials and returned HTTP 200. All 13 application files, including the manifest, icons, service worker and modules, matched the tested files by SHA-256.

Live checks exercised Learn, Practice, Exam, class switching, the controls, deferred Exam errors, the failure report and a complete restart. Web Audio signal checks confirmed engine sound, air discharge, the powered warning and mute. The manifest passed Chromium's installability check, the service worker controlled the repository URL, and the simulator responded to input after an offline reload. The browser reported no console or page errors during the successful production check.

## Physical iPhone acceptance

Still to be tested on hardware: Safari and Home Screen installation, actual speaker output, two fingers on the real screen, rotation and interruption during a hold, and a cold launch in Airplane Mode. See [README](README.md) for installation and controls.

## Mobile feedback update — December 7, 2026

Reserved space for changing Learn instructions to keep the service pedal in place at governor cut-in. The accelerator now handles pointer release at the window, suppresses iOS text selection, and uses pedal state for its pressed position. The powered low-air warning gives a quieter 0.35-second tone at onset. Its lamp remains active while the low-air condition persists. Cache version v1.0.3.

Browser regression checks cover pedal position at the instruction change and return to idle after an accelerator tap across seven viewport sizes. Physical iPhone confirmation is still pending.
