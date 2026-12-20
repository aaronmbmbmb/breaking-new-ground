# Breaking New Ground

## Project summary

Breaking New Ground explores how soil moisture, texture, and density affect agricultural rover mobility. A browser-based 3D WebGL simulation combines terrain and vehicle modeling with a reproducible Python statistical study of 10,000 synthetic field scenarios. Interactive experiments compare wheel slip, energy consumption, and route-planning trade-offs, while a Jupyter notebook evaluates ordinary least squares and random forest predictions. The project illustrates how environmental data can inform autonomous equipment design and field-aware operational decisions.

**Technologies:** Python, Jupyter, JavaScript, Three.js, WebGL, statistical modeling, and Dijkstra pathfinding.

**Scope:** Independent educational simulation; results are modeled rather than commercial vehicle performance measurements.

**Modeling Autonomous Agricultural Robot Performance Across Variable Soil Conditions**

An interactive WebGL study of a fictional four-wheel orchard rover. The motivating question is how a change in soil water alters the tradeoff between a short route and a route with lower exposure to traction loss.

## Start here

Open `index.html` in a recent desktop browser with WebGL enabled. All graphics, model parameters and scripts are local. If local file restrictions apply, run `python -m http.server 8000` in this folder and visit [localhost](http://localhost:8000/). No build step is required. The separate BreakingNewGround.html combines the web files for offline use.

Scroll to move the camera through each scene. The foreground text, headings and 3D environment travel at different rates. Turn on Reduce motion under Settings to disable parallax. Use **Chapters** to jump between experiments. Drag the scene horizontally to orbit and use the zoom buttons. Under settings, choose Low for lower resolution without dynamic shadows. Reduced motion starts paused and suppresses camera drift. Play starts the simulation. The clock advances in simulation seconds with long frames capped at 80 ms. Pause freezes simulated time while allowing changes to the inputs.

1. Start with the default loam. Switch to Tires and compare the wheel rim with the ground.
2. Increase bulk density in the cutaway. Porosity falls and water is capped at the available pore volume.
3. In the race, add water and restart to compare a fresh run. The lanes use fixed sand/silt/clay percentages of 90/5/5, 40/40/20 and 20/15/65. The same applied volumetric fraction can correspond to different matric potentials in nature. There is no infiltration model here.
4. Rotate the response surface. Click to change water and clay. The steep wall is a stall rule. It is not a measured discontinuity. The displayed mesh interpolates a 55 × 55 grid. The marker uses the exact solver.
5. Inspect the histogram and prediction errors. This fixed reference experiment does not change when you edit a slider.
6. Replay all three routes. Changes to mass or moisture regenerate the field. Reduce either if all paths are blocked.
7. In the field lab, choose a preset or edit the sliders. Reset restores the original loam, vehicle, camera, race and log. CSV exports about one row per simulated second plus the current sample. The background lab rover accumulates travel and energy throughout all chapters. Race and route totals are separate.
8. Compare the matched texture experiment.
9. Inspect actual tractor means and their source.

## Findings

Of 10,000 synthetic fields, 1,052 failed the specified force threshold. This is a property of the chosen sampling distributions. Among the other 8,948 cases, held-out forest MAE was 1.28 percentage points versus 2.18 for ordinary least squares. The synthetic terrain favors different routes under different objectives.

| Default route | Distance (m) | Time (s) | Energy (Wh) | Mean modeled risk |
|---|---:|---:|---:|---:|
| Shortest | 28.00 | 18.09 | 29.72 | 3.015% |
| Energy | 30.49 | 19.16 | 28.34 | 0.0211% |
| Risk exposure | 34.63 | 21.61 | 29.48 | 0.00024% |

The lowest-energy path saves about 4.6% versus the shortest path in this constructed example. Sensitivity to soil strength and calibration should be evaluated before drawing any operational conclusion.

## Reproduce the study

Use Python 3.12 in this directory.

```bash
python -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python model.py
jupyter lab Analysis.ipynb
```

The notebook includes executed outputs. Run all cells after changing the generator. Run `python build.py` to regenerate the standalone file in the parent directory. Model runs replace the generated CSVs and results.js. Some explanatory prose describes the original seed and must be reviewed if you change the experiment.

| Files | Role |
|---|---|
| index.html, style.css, app.js | Nine chapters, live controls, telemetry, export and statistical summaries |
| scene.js | Original procedural Three.js rover, orchard, section, surface, route and race |
| physics.js | Steady motion, risk inference and Dijkstra search |
| model.py, results.js | Seeded Python experiment and browser coefficients |
| observed.csv | Nine transcribed published means, dry-basis moisture bands, depth in cm, slip and efficiency percentages. rolling_table2 preserves the reported scale without a unit conversion. No individual trials are reconstructed. |
| scenarios.csv | Synthetic draws, true simulated stop indicator and held-out probabilities. Missing regression predictions denote stalled cases. |
| coefficients.csv | Linear fit and model-based 95% coefficient intervals |
| Analysis.ipynb | Reproducible analysis, plots and diagnostic checks |
| three.js, LICENSE-three.txt | Vendored Three.js r160, MIT license |

Optional verification with Node and Python. Run `node test_model.js`. Install Playwright with `python -m pip install playwright`, run `python -m playwright install chromium`, then `python test_browser.py`. You may supply an installed browser through the CHROME environment variable. The automated test visits all chapters, checks constraints, clicks route and report controls, tests playback and checks a CSV download.

## Publish on GitHub Pages

Create a repository such as breaking-new-ground-agricultural-robotics. Copy the contents of this directory to its top level, including index.html and the Three.js license. Commit and push to main. Under **Settings → Pages → Build and deployment**, choose **Deploy from a branch**, select **main** and **/(root)**, and save. Open the published address listed in Pages after the deployment succeeds. See [GitHub's publishing guide](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site). No external backend or API keys are required.

## Methods and limitations

See [METHODS.md](METHODS.md) for equations and references. This is an independent portfolio study inspired by the modular Amiga, Bonsai Intelligence and Bonsai World. The robot design, simulation and virtual field are original. There are no proprietary company measurements or company affiliations. The model does not establish safe slope limits or predict a commercial vehicle's performance.
