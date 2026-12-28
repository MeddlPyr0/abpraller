# Spielhalle

Kleine Spiele im Browser für bis zu 6 Leute, an einem Gerät oder online. Bisher dabei: Airhockey (Abpraller) und Pinball.

**[Jetzt spielen: meddlpyr0.github.io/abpraller](https://meddlpyr0.github.io/abpraller/)**

[![Abpraller auf dem Neon-Tisch](vorschau.jpg)](https://meddlpyr0.github.io/abpraller/)

Airhockey:

- 2 Spieler am Rechteck, 3 bis 6 am Drei- bis Sechseck, freie Plätze übernehmen Bots
- Standard-Modus und Party-Modus mit 13 angesagten Events (Liste oben in `sim.js`)
- 5 Pucks und 6 Tische, die sich verschieden spielen, darunter eine gotische Kathedrale
- 8 Charaktere mit eigener Spezialfähigkeit

Pinball:

- Ein Tisch für alle, jeder verteidigt mit zwei Flippern sein Loch
- Versus, Party mit Events oder Koop gegen den Boss in der Mitte
- 5 Lampen einsammeln gibt Multiball

Für alle Spiele:

- Level und Rang, gespeichert im Browser
- Online per Raumcode: Die Geräte verbinden sich direkt (WebRTC), der Gastgeber rechnet. Zum Verbinden wird der öffentliche PeerJS-Server genutzt.

## Dateien

- `sim.js`: Physik, Regeln, Bots. Werte der Charaktere stehen ganz oben.
- `pin.js`: Pinball, baut auf `sim.js` auf
- `progress.js`: Level, Aufgaben, Freischaltungen
- `view.js`: Grafik und Ton
- `view3d.js`: 3D-Ansicht mit three.js (gebündelt in `lib/three-teil.min.js`, MIT-Lizenz)
- `app.js`: Menü, Steuerung, Online, Rang

## Lokal starten

    python3 -m http.server 8000

Dann http://localhost:8000 öffnen.
