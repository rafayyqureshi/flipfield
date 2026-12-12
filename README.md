# Flipfield
 
**Find the tipping point.** Drop a probe on a trained model. See the nearest move that flips its vote and where the other models disagree.

[Live demo](https://flipfield-rafay.netlify.app/) · [Technical notes](GUIDE.md) · [Release notes](RELEASE.md)

![Flipfield workspace](preview.webp)

## Try it

Move the probe inside a ring, then lock the X axis and compare the proposed move.

## Approach

Search runs on a bounded 71 by 71 lattice, with a second refinement near the winning sample. Nearest means the best tested point by Euclidean distance, not a guaranteed continuous optimum. Predictions are model scores and imply no causality.

The companion **Train models** view lets you explore a second workflow. Train three classifiers on a shared split and compare their decision boundaries, errors and ROC curves.

## Run locally

Serve the static directory with Python 3 and open [localhost](http://127.0.0.1:8000/).

    python -m http.server 8000 --bind 127.0.0.1 --directory web

Run the 8 checks with Node.js 22 or newer.

    npm test

## Layout

- `web/core.js` implements the new experiment, with interaction and rendering in `web/tool.js`.
- `web/lab.html` contains the companion workspace.
- `tests/` includes automated numerical and behavior checks.
- `GUIDE.md` documents the method, limitations and data.

Inputs are processed locally. No hosted API, secret or package installation is required for the demo. See the bundled notices for font, icon and data credits.

Part of Rafay Qureshi’s studio. Built with AI assistance.
