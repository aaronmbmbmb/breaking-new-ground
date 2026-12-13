"""Breaking New Ground. Run from the repository root with Python 3.12."""

import json
from pathlib import Path
import numpy as np
import pandas as pd
from scipy import stats
from sklearn.linear_model import LogisticRegression, LinearRegression
from sklearn.ensemble import RandomForestRegressor
from sklearn.model_selection import KFold, cross_val_predict
from sklearn.metrics import brier_score_loss, roc_auc_score

# Transcribed treatment means from Tables 2–4, Inchebron et al. (2012).
field = pd.DataFrame(
    dict(
        moisture_db=np.repeat(["16-18", "19-22", "23-25"], 3),
        depth_cm=[10, 15, 20] * 3,
        slip_pct=[8.5, 18.41, 24.7, 11.94, 20.75, 28.81, 15.28, 25.7, 34.9],
        rolling_table2=[0.98, 0.95, 0.91, 1.51, 1.55, 1.52, 1.68, 1.67, 1.68],
        eff_pct=[49, 47, 45, 46, 44, 42, 44, 41, 37],
    )
)
field.to_csv("observed.csv", index=False)
# Published blocked ANOVA using rounded mean squares, not reconstructed observations.
for label, ms, df in [
    ("moisture", 149.1, 2),
    ("depth", 697, 2),
    ("interaction", 3.1, 4),
]:
    print(label, "F", ms / 0.138, "p", stats.f.sf(ms / 0.138, df, 16))
rng = np.random.default_rng(141)
n = 10000
u = lambda a, b: rng.uniform(a, b, n)
sand, silt, clay = rng.dirichlet([1, 1, 1], n).T
rho = u(0.93, 1.8)
sat = u(0, 1)
water = sat * (1 - rho / 2.65)
slope = u(0, 30)
mass = u(100, 2000)
psi = u(5, 40)
speed = u(0.5, 15)
# Hypothetical strength, lognormal heterogeneity. Brixius force balance.
ci = (
    700
    * (rho / 1.35) ** 2
    * (1 - 0.62 * sand * (1 - sat))
    * (1 - (0.83 + 0.15 * clay) * sat**2)
    * np.exp(rng.normal(0, 0.24, n))
)
a = np.deg2rad(slope)
B = (
    ci
    * 1000
    * 0.22
    * 0.76
    / (mass * 9.81 * np.cos(a) / 4)
    * (1 + 5 * (0.32 - 0.005 * psi))
    / (1 + 3 * 0.22 / 0.76)
)
demand = 0.09 + np.tan(a)


def margin(s):
    return (
        0.88 * (1 - np.exp(-0.1 * B)) * (1 - np.exp(-7.5 * s))
        - 1 / B
        - 0.5 * s / np.sqrt(B)
        - demand
    )


stall = margin(0.4) < 0
lo = np.zeros(n)
hi = np.full(n, 0.4)
for _ in range(24):
    mid = (hi + lo) / 2
    lo, hi = np.where(margin(mid) < 0, mid, lo), np.where(margin(mid) < 0, hi, mid)
s = np.where(stall, 1, hi)
resistance = mass * 9.81 * np.cos(a) * (0.04 + 1 / B + 0.5 * s / np.sqrt(B))
power = 0.88 * (1 - np.exp(-0.1 * B)) * (1 - np.exp(-7.5 * s)) + 0.04
kw = 0.12 + power * mass * 9.81 * np.cos(a) * speed / 3.6 / 850
D = pd.DataFrame(
    dict(
        water_pct=water * 100,
        sand_pct=sand * 100,
        silt_pct=silt * 100,
        clay_pct=clay * 100,
        density=rho,
        saturation=sat,
        slope_deg=slope,
        mass_kg=mass,
        psi=psi,
        command_kmh=speed,
        cone_kPa=ci,
        slip_pct=100 * s,
        stall=stall.astype(int),
        resistance_N=resistance,
        power_kW=kw,
    )
)
# Independent random field draws. No derived outcomes in model inputs.
X = pd.DataFrame(
    dict(
        water=water,
        clay=clay,
        slope=slope / 30,
        mass=mass / 1000,
        wet_clay=water * clay,
        sand=sand,
        rho=rho,
        pressure=psi / 40,
        saturation2=sat**2,
    )
)
Z = np.c_[
    sat,
    sat**2,
    sat**4,
    clay * sat**2,
    sand * (1 - sat),
    np.log(rho),
    np.log(mass / 1000),
    slope / 30,
    psi / 40,
]
cv = KFold(5, shuffle=True, random_state=42)
p = cross_val_predict(
    LogisticRegression(C=100, max_iter=2000), Z, stall, cv=cv, method="predict_proba"
)[:, 1]
logit = LogisticRegression(C=100, max_iter=2000).fit(Z, stall)
out = dict(
    beta=[*logit.intercept_, *logit.coef_[0]],
    auc=roc_auc_score(stall, p),
    brier=brier_score_loss(stall, p),
    rate=stall.mean(),
    hist=np.histogram(s * 100, bins=20, range=(0, 100))[0].tolist(),
)
D["risk_oof"] = p
# Conditional regression for mobile cases only.
M = X[~stall]
y = 100 * s[~stall]
for name, est in [
    ("ols", LinearRegression()),
    (
        "forest",
        RandomForestRegressor(
            n_estimators=70, min_samples_leaf=5, random_state=9, n_jobs=3
        ),
    ),
]:
    pred = cross_val_predict(est, M, y, cv=cv)
    D.loc[~stall, name + "_oof"] = pred
    err = y - pred
    out[name] = [
        np.mean(err**2) ** 0.5,
        abs(err).mean(),
        1 - err.var() / y.var() - (err.mean() ** 2) / y.var(),
    ]
    est.fit(M, y)
    if name == "forest":
        out["importance"] = dict(zip(M.columns, est.feature_importances_))
    else:
        A = np.c_[np.ones(len(y)), M]
        N, k = A.shape
        e = y - est.predict(M)
        v = e @ e / (N - k)
        inv = np.linalg.inv(A.T @ A)
        out["adj"] = 1 - v / y.var(ddof=1)
        t = stats.t.ppf(0.975, N - k)
        half = t * np.sqrt(v * inv.diagonal())
        b = np.r_[est.intercept_, est.coef_]
        pd.DataFrame(
            dict(term=["constant", *M.columns], estimate=b, low=b - half, high=b + half)
        ).to_csv("coefficients.csv", index=False)
        x = A.mean(0)
        h = x @ inv @ x
        out.update(
            mean=x @ b,
            ci=t * np.sqrt(v * h),
            pi=t * np.sqrt(v * (1 + h)),
            skew=stats.skew(e),
            corr=stats.spearmanr(abs(e), est.predict(M)).statistic,
        )
D.to_csv("scenarios.csv", index=False, float_format="%.7g")
# Balanced two-factor decomposition at fixed nuisance inputs, paired by common draw.
grid = np.array(
    [
        [
            100
            * np.where(
                (
                    b0 := B
                    * (1 - 0.62 * S * (1 - w))
                    * (1 - (0.83 + 0.15 * C) * w * w)
                    / (
                        (1 - 0.62 * sand * (1 - sat))
                        * (1 - (0.83 + 0.15 * clay) * sat**2)
                    )
                )
                > 0,
                0.88 * (1 - np.exp(-0.1 * b0)) * (1 - np.exp(-3))
                - 1 / b0
                - 0.2 / np.sqrt(b0)
                < demand,
                False,
            ).mean()
            for w in [0.2, 0.55, 0.9]
        ]
        for S, C in [(0.9, 0.05), (0.4, 0.2), (0.2, 0.65)]
    ]
)
out["grid"] = grid.tolist()
g = grid.mean()
r = grid.mean(1, keepdims=True) - g
c = grid.mean(0) - g
out["ss"] = [3 * (r * r).sum(), 3 * (c * c).sum(), ((grid - g - r - c) ** 2).sum()]
Path("results.js").write_text("const stats=" + json.dumps(out) + ";")
print(out)
