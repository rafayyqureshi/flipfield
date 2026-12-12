# Flipfield

Search runs on a bounded 71 by 71 lattice, with a second refinement near the winning sample. Nearest means the best tested point by Euclidean distance, not a guaranteed continuous optimum. Predictions are model scores and imply no causality.

## Lab companion

Open [Train models](web/lab.html) for the separate ModelArena workspace. The following notes refer to that companion.

## Experiment

Choose a synthetic XOR, ring or linear dataset, or import a plain numeric CSV. The final column must contain 0 and 1 with at least ten rows per class. Use 40–2,000 rows and 2–12 features. The holdout is stratified by class with a deterministic split seed.

The three estimators are implemented from first principles in JavaScript.

- Batch logistic regression uses L2 shrinkage on non-intercept weights.
- The decision tree searches feature thresholds with weighted Gini impurity, enforces leaf size and smooths its probabilities.
- Euclidean k-nearest neighbors maintains a sorted shortlist during a linear scan.

The training set supplies standardization parameters, including a fallback scale for constant columns. The decision map fixes unplotted variables at training means. Each test point is scored on all features. Select a coordinate to populate the row scorer. The ROC plot groups tied probabilities, and the white marker follows the selected threshold. The exported metrics include the split settings, Brier score, AUC and confusion counts.

Repeated tuning on this holdout makes it a validation set. For deployment, freeze the pipeline and evaluate on fresh data. The exact neighbor scan is intentionally bounded for interactive use. Tests check split membership, determinism, constant features, confusion counts and nonlinear behavior. [Reading on data leakage](https://scikit-learn.org/stable/common_pitfalls.html)
