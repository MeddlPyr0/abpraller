# Abpraller

Airhockey im Browser für 1 bis 5 Spieler, an einem Gerät oder online.

- 2 Spieler am Rechteck, 3 bis 5 am Drei-, Vier- oder Fünfeck, freie Plätze übernehmen Bots
- 5 Charaktere mit eigener Spezialfähigkeit
- Rang für 1 gegen 1 und für 3 bis 5 Spieler, gespeichert im Browser
- Online per Raumcode: Die Geräte verbinden sich direkt (WebRTC), der Gastgeber rechnet. Zum Verbinden wird der öffentliche PeerJS-Server genutzt.

## Dateien

- `sim.js`: Physik, Regeln, Bots. Werte der Charaktere stehen ganz oben.
- `view.js`: Grafik und Ton
- `app.js`: Menü, Steuerung, Online, Rang

## Lokal starten

    python3 -m http.server 8000

Dann http://localhost:8000 öffnen.
