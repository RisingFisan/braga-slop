# Phase 3 · Campo das Hortas and the railway station · 31 December 2026

Remake exploration checks only. The geometry is inferred for gameplay and
unsuitable for navigation, cadastral use or survey measurement. No street
approval changed. The read-only snapshot and original game remain unchanged.

## Road directions

The previous test drove against one-way traffic on the northern approach.
Use the same directed network as the map (`src/world/routes.ts` and
`src/world/access.ts`). Checked the original traffic logic at
`54735f4:src/vehicles/traffic.js` and the snapshot rows in `assets/city.json.gz`.

* Outbound from Praça Municipal via Rua Dom Frei Caetano Brandão (7223),
  Rua Dom Paio Mendes (476), Rua do Visconde de Pindela, Rua Cruz de Pedra
  and Rua Cardoso Avelino to Largo da Estação (5278). The test car needs
  room to turn into Rua Dom Paio Mendes before passing the corner.
* The map routes the return through Rotunda Lions Clube de Braga (5276),
  Rua Andrade Corvo (9405, 15784, 2540), Rua dos Biscaínhos (1441, 11377)
  and the centre (326, 474, 9973, 17526). Test that path directly against
  streamed road surfaces and collision at both sides of each seam.
* The alternative walk leaves Rotunda Estação I via the forecourt and
  Rua Nova da Estação, then follows Rua Andrade Corvo and Campo das Hortas
  to Arco da Porta Nova. Nearby snapshot rows include 21018, 4506, 4390,
  1444, 6913, 5277, 1442, 15784, 2540 and 1441.

## Regression checks

The shared driver in `remake/tools/station-drive.mjs` uses normal key events.
The test checks the steering targets against the GPS path in travel order.
The return drive has mesh and collision coverage. Both browser tests leave
the Ria parked and return on foot. The second test pins Rotunda Estação I
and uses the alternative walk in `remake/tools/station-return.mjs`.

Run from the root after building the remake.

```sh
node --test remake/test/station-drive.test.mjs remake/test/station-exterior.test.mjs
node remake/test/browser/exploration-browser.mjs
node remake/test/browser/station3-browser.mjs
```

The exploration suite uses activity off. The second drive uses Quiet traffic
with cars and pedestrians present. It passes the Rua Dom Paio Mendes turn,
parks at the station and continues on foot to the GPS marker. The walk
back through Campo das Hortas passed with Quiet traffic still on. The
walker can step around vehicles occupying intermediate steering points.
The final destination remains mandatory. The traffic
network now checks for an exit beyond the short links into 16607. On
19590 and other roadside pavements a blocked walker can turn back on the
same side. The scripted driver leaves turning traffic room where Praça
Camilo Castelo Branco (7493) joins Rua Cardoso Avelino (932 and 20610).
A separate Standard traffic probe initially stopped at Rua Cruz de
Pedra (1424). The steering line now includes the intermediate curve of
that street. A repeat Standard drive reached parking. That probe
finished there, before the return walk. The separate Standard delivery through Praça Municipal passed, including
collection, parking, café payment and resuming the saved trip.

## Open evidence

No façade proposals were applied. Before reviewing finishes at Largo da
Estação, the roundabout and Rua Andrade Corvo, check the reference cache,
fetch relevant headings with the project helper and inspect public online
imagery. Exact markings and façade finishes remain unverified.
