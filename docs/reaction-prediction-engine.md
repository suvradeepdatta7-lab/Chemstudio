# ChemStudio reaction prediction engine

## Architecture

ChemStudio uses a hybrid design rather than claiming that a finite set of rules can
predict every organic reaction.

1. **Ketcher + RDKit**: draw, parse, sanitize and validate molecular structures.
2. **Transformer inference**: an optional separately hosted RXN-Sandbox worker
   proposes forward products from dot-separated reactant/reagent SMILES.
3. **RDKit post-processing**: reject invalid products, canonicalize SMILES, calculate
   formula and molecular weight, and render an SVG structure.
4. **RXNMapper (optional)**: atom-map a *known complete reaction* for correspondence
   analysis. RXNMapper is not a forward product predictor and does not itself produce
   a chemically justified curved-arrow mechanism.
5. **Mechanism knowledge base**: curated, source-backed elementary steps are attached
   only when a matching validated mechanism is available. Do not infer arrows merely
   from a product prediction.

## Transformer deployment

The RXN-Sandbox project is a separate Docker Compose/Celery model stack and requires
Docker, Git LFS, model files, and approximately 8 GB RAM (16 GB recommended for some
tasks). It must not be installed into the Vercel API function. See
https://github.com/rxn4chemistry/rxn-sandbox for the current setup and its model/data
terms. Review the repository's OpenMDW-1.1 license and model/data terms before any
public or commercial deployment; do not assume MIT licensing for the model weights.

Expose a small authenticated HTTP adapter in front of the worker. Configure:

- `CHEMSTUDIO_RXN_PREDICTOR_URL`: full adapter endpoint URL
- `CHEMSTUDIO_RXN_PREDICTOR_NAME`: optional provider label

### Adapter contract

Request:

```json
{"reactants":"CCO.O","topn":3,"conditions":"aqueous acid, heat"}
```

Response:

```json
{"predictions":[
  {"product_smiles":"CC=O","score":0.82},
  {"product_smiles":"CC(O)O","score":0.31}
]}
```

The example is only a schema illustration, not a claim about an actual prediction.
The adapter must pass the reactant string to RXN-Sandbox's forward-prediction worker
and return its product candidates. Protect it with authentication, request limits,
and network controls. Never expose an unauthenticated model worker to the public web.

## Local atom mapping

Install `backend/requirements-ml.txt` in a separate ML environment to use RXNMapper.
RXNMapper takes a complete reaction SMILES (`reactants>>products`) and adds atom
correspondence labels. It is not a product predictor. Keep this optional because it
pulls a transformer runtime and model weights and is not suitable for the Vercel
serverless dependency bundle.

## Scientific limitations

- Transformer predictions reflect their training distribution and may omit unusual
  reagents, catalysts, protecting groups, work-ups or reaction conditions.
- The RXN-Sandbox prediction models described by the upstream project were trained
  using 2025Q2 Pistachio data; check upstream terms and provenance before use.
- Text conditions are passed to the adapter, but the model may not actually condition
  on them. The response reports whether the adapter claims conditions were used.
- Model scores are not calibrated probabilities unless the provider explicitly
  documents calibration.
- A product prediction is not a mechanism. Curved-arrow mechanisms require independent
  mechanistic rules/evidence and atom correspondence.
- Predictions are research/education aids, not experimental instructions or guarantees.
