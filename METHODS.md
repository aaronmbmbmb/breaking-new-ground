# Evidence, equations and validation

## Field evidence

[Karimi Inchebron, Mousavi Seyedi and Tabatabaekoloor (2012), Performance evaluation of a light tractor during plowing at different levels of depth and soil moisture content, International Research Journal of Applied and Basic Sciences 3(3), 626–631](https://scispace.com/pdf/performance-evaluation-of-a-light-tractor-during-plowing-at-2x2f4r3q69.pdf). Tables 2–4 provide the nine means transcribed in observed.csv. Table 1 gives rounded mean squares for a randomized complete block experiment with three blocks and 16 error degrees of freedom. At 15 cm the increase from 18.41 to 25.70 is **7.29 percentage points**. For interaction, F(4,16) = 3.1/0.138 ≈ 22.46. The notebook calculates approximate upper-tail probabilities from those published summaries. Treating the nine means as 27 raw passes would be invalid.

The tractor pulled a moldboard plow on silty clay. Its gravimetric water bands cannot be substituted directly for the rover's volumetric inputs. Data are used for context only. The study did not compare textures. No claim of experimental validation is made. A public [tractor CAN dataset](https://data.mendeley.com/datasets/bbjtjrsxvx/3) was also considered. Machine telemetry alone does not establish matching soil state and stall labels for this rover.

## Soil and vehicle assumptions

[USDA NRCS bulk density guidance](https://www.nrcs.usda.gov/sites/default/files/2022-10/Soil%20Bulk%20Density%20Moisture%20Aeration.pdf) gives mineral porosity φ = 1 − ρ/2.65 for bulk density ρ in g/cm³. Saturation t = θ/φ for volumetric water fraction θ. Density 0.93–1.80 corresponds to approximately 32.1–64.9% porosity. The lab caps θ at the smaller of 60% and φ. The random experiment samples the full pore interval, including values above the lab cap. Texture fractions S, I and C sum to one. The two unchanged fractions split the remainder proportionally, with rounding to integer percentages.

The [USDA ARS study of moisture and cone index](https://www.ars.usda.gov/ARSUserFiles/50701000/cswq-0008-143155.pdf) motivates measuring resistance with water and texture. The following strength law is an explicit scenario assumption, not a fitted USDA relationship.

    CI (kPa) = 700 (ρ/1.35)² [1 − 0.62 S (1 − t)] [1 − (0.83 + 0.15 C)t²] exp(ε)

The dry-sand penalty declines as water increases. Near saturation the clay term dominates. Coefficients express that hypothesis. The browser uses ε = 0 and the Monte Carlo uses ε ~ Normal(0, 0.24²). This is why deterministic movement and the estimated probability of stopping can coexist.

Control bounds for slope (0–30°), payload-inclusive mass (100–2,000 kg), drive speed (0–15 km/h) and inflation (5–40 psi) are requested exploratory stress tests. No single tire, battery, motor or chassis is established as capable of every combination. The empirical equations are extrapolated outside tractor use. In particular high slip, high slopes and very low estimated resistance are uncertain. No actual tire-load rating or rollover envelope is implied.

## Force balance and telemetry

[Zoz and Grisso, Traction and Tractor Performance, ASAE Distinguished Lecture 27, equations 14–16](https://elibrary.asabe.org/data/pdf/6/ttp2003/Lecture27.pdf) summarize Brixius' agricultural tire equations. Here all four driven tires share the normal load equally. Diameter d = 0.76 m, width b = 0.22 m, gravity 9.81 m/s². For weight m g on uphill slope a, N = m g cos(a). The assumed fractional deflection δ/h = 0.32 − 0.005 psi is a simplified pressure proxy.

    B = 1000 CI b d / (N/4) × (1 + 5δ/h) / (1 + 3b/d)
    G = 0.88 [1 − exp(−0.1B)] [1 − exp(−7.5s)] + 0.04
    R = 0.04 + 1/B + 0.5s/√B
    D = 0.09 + tan(a)

B is dimensionless mobility, G gross traction ratio, R motion resistance ratio, and D combines a hypothetical 9% drawbar demand and grade. If G − R falls below D at s = 0.40 the simulated drive spins in place (s = 1). Otherwise 24 bisections locate the first balance point in [0,0.4]. The cutoff is a deliberate rule. Any feasible point below the threshold followed by insufficient margin at 40% still counts as a failure under this rule.

For commanded rim speed k in km/h, wheel angular speed is k/(3.6 × 0.38) and ground speed v = k(1 − s). Zero command sets slip, travel, tractive efficiency and rolling force to zero. There is no negative command or transient braking model. At zero speed the displayed risk answers what would happen under a positive drive command. Battery demand includes a 120 W auxiliary draw and assumes 85% drivetrain efficiency.

    power kW = 0.12 + G N k / (3.6 × 850)
    rolling force N = R × N
    traction efficiency = D (1 − s) / G when moving
    effective field factor = 0.85 × 0.90 × (1 − s) when commanded
    ideal coverage acres/h = 2 v / 4.04686
    illustrative sinkage m = min(0.23, 0.58 / B^0.83)

The field factor is a normalized speed and availability proxy with assumed 90% utilization. It is distinct from ideal 2 m swath coverage. The motion model ignores acceleration, motor limits, steering losses, lateral sliding and drainage. Terrain appearance, tire tracks, suspension travel, stress bulb, soil particles, sinkage and debris are visual approximations. The orchard angle is attenuated for framing. Apparent grain size is not an actual particle scale.

## Statistics

Seed 141. For 10,000 independent draws sample Dirichlet(1,1,1) texture, then independent uniform density, saturation, slope, mass, pressure and speed within the stated bounds, except minimum speed 0.5 km/h. Speed in this quasi-static model affects consumption and progress, not traction balance.

Five shuffled folds (seed 42) keep each scenario out of its own prediction. No response-derived inputs, realized strength noise, stall labels or power enter the predictors. There are no repeated real vehicle passes in the fit. Calibration by risk band appears in the notebook. For the positive-speed stop label use L2 logistic regression, C = 100. The exported coefficient vector multiplies

    [1, t, t², t⁴, C t², S(1−t), log(ρ), log(m/1000), a_deg/30, psi/40].

Apply the sigmoid to obtain the conditional stall score. Live slip uses the force solver. Two regressors approximate only mobile slip percentage using θ, C, angle/30, mass/1000, θC, sand, density, pressure/40 and t². Silt is the reference fraction. Compare ordinary least squares and a 70-tree random forest with minimum leaf size 5. R², MAE and RMSE pool held-out predictions. Adjusted R² and t intervals use the full linear fit with residual variance SSE/(n−k) where k includes the intercept. At the mean design vector x use h = xᵀ(XᵀX)⁻¹x and standard errors √(variance × h) for the mean and √(variance × (1+h)) for one prediction. The mean feature vector need not represent a physically attainable soil. Nonlinearity, selection of moving cases and heteroscedasticity undermine nominal interval coverage.

The descriptive two-way decomposition uses the same 10,000 nuisance draws at each texture and saturation level. For 3 × 3 cell means in percentage points, compute 3 times the sum of squared marginal deviations for each main effect and the sum of squared departures from additivity for interaction. The paired scenarios do not create independent experimental replications. No synthetic significance testing is performed.

## Routing and engineering context

Each 31 × 31 grid uses deterministic moisture and slope patches from physics.js. Elevation is schematic. Dijkstra search on eight neighbors excludes stalled destinations. For edge length L in meters, charge L for distance, L × kW/v for Wh, or L × (risk + 0.00001) for cumulative exposure. The reported risk divides unregularized exposure by distance. Neither the mean nor the sum is a probability of any failure along the trip. Time is 3.6 L/v seconds. Turning, footprint clearance, correlated hazards, diagonal corner clearance and route uncertainty are omitted.

[Bonsai Amiga](https://bonsairobotics.ai/news/amiga-flex/) motivates a modular vehicle. [Bonsai Intelligence](https://bonsairobotics.ai/intelligence/) motivates job-level telemetry. [Bonsai World](https://bonsairobotics.ai/news/bonsai-robotics-unveils-bonsai-world-to-accelerate-physical-ai-across-rugged-environments/) motivates simulated stress tests. This project uses known grid inputs and handcrafted graphics. It does not reproduce machine perception, satellite reconstruction, proprietary software or the commercial systems' capabilities.
