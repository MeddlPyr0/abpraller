# Abpraller

Airhockey im Browser für 1 bis 5 Spieler, an einem Gerät oder online.

**[Jetzt spielen: meddlpyr0.github.io/abpraller](https://meddlpyr0.github.io/abpraller/)**

[![Abpraller auf dem Neon-Tisch](vorschau.jpg)](https://meddlpyr0.github.io/abpraller/)

- 2 Spieler am Rechteck, 3 bis 5 am Drei-, Vier- oder Fünfeck, freie Plätze übernehmen Bots
- Standard-Modus und Party-Modus mit 13 angesagten Events (Liste oben in `sim.js`)
- 5 Pucks und 5 Tische, die sich verschieden spielen
- 8 Charaktere mit eigener Spezialfähigkeit
- Rang für 1 gegen 1 und für 3 bis 5 Spieler, gespeichert im Browser
- Online per Raumcode: Die Geräte verbinden sich direkt (WebRTC), der Gastgeber rechnet. Zum Verbinden wird der öffentliche PeerJS-Server genutzt.

## Dateien

- `sim.js`: Physik, Regeln, Bots. Werte der Charaktere stehen ganz oben.
- `progress.js`: Level, Aufgaben, Freischaltungen
- `view.js`: Grafik und Ton
- `view3d.js`: 3D-Ansicht mit three.js (gebündelt in `lib/three-teil.min.js`, MIT-Lizenz)
- `app.js`: Menü, Steuerung, Online, Rang

## Lokal starten

    python3 -m http.server 8000

Dann http://localhost:8000 öffnen.
