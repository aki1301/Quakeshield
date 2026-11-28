QUAKESHIELD — STRUCTURAL SIMULATION LAB
=======================================

This project keeps the original Cursor-generated files:
- js/physics.js
- js/charts.js
- js/storage.js
- vendor/chart.umd.min.js

The missing website files have been added:
- index.html
- css/style.css
- js/app.js

HOW TO RUN
1. Extract the entire ZIP folder.
2. Open the extracted QuakeShield_completed folder in VS Code.
3. Open index.html in a browser. For best results, use the VS Code Live Server extension and click "Go Live".
4. Internet access is needed for the Google font; Chart.js is bundled locally.

FEATURES
- Adjustable synthetic earthquake intensity, peak ground acceleration, and duration.
- Animated comparison of conventional and base-isolated building models.
- Time-history charts for ground acceleration, displacement, velocity, and absolute acceleration.
- Peak response metrics and locally saved simulation history.
- Responsive dashboard layout.

SCIENTIFIC NOTE
The supplied physics.js implements an illustrative single-degree-of-freedom damped oscillator:
m x'' + c x' + k x = -m a_g(t)
The ground motion is synthetic, and the building models are simplified. Outputs are simulated values, not experimental measurements, engineering design advice, or a certification of real building safety.
