# Spielhalle

Kleine Spiele im Browser für bis zu 6 Leute, an einem Gerät oder online. Bisher dabei: der klassische Flipper Glockenturm, die Schießbude Ackeralarm, Airhockey (Abpraller) und Pinball für mehrere.

**[Jetzt spielen: meddlpyr0.github.io/abpraller](https://meddlpyr0.github.io/abpraller/)**

[![Abpraller auf dem Neon-Tisch](vorschau.jpg)](https://meddlpyr0.github.io/abpraller/)

Glockenturm (allein):

- Klassischer Flipper mit zwei Rampen, Umläufen, Bumpern, Zielbank und Punktmatrix-Anzeige
- 4 Missionen, Multiball, Jackpots und das Finale um Mitternacht
- Bestenliste im Browser

Ackeralarm (1 bis 9 reihum):

- Mit der Tomatenkanone gegen Gemüsediebe aus dem All, mit Serien, Kuhrettung und versteckten Geheimnissen
- Zieltraining: Raster, Präzision und Verfolgen, mit Trefferquote und Reaktionszeit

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
- `flipper.js`, `flipper-art.js`, `flipper3d.js`, `klassik.js`: Glockenturm (Physik und Regeln, Bemalung, 3D, Bedienung und Ton)
- `acker.js`, `acker-art.js`: Ackeralarm
- `progress.js`: Level, Aufgaben, Freischaltungen
- `view.js`: Grafik und Ton
- `view3d.js`: 3D-Ansicht mit three.js (gebündelt in `lib/three-teil.min.js`, MIT-Lizenz)
- `app.js`: Menü, Steuerung, Online, Rang

## Lokal starten

    python3 -m http.server 8000

Dann http://localhost:8000 öffnen.

## Fremde Dateien

- Geräusche in `lib/snd`: CC0, von [Kenney](https://kenney.nl), OpenGameArt und Freesound, bezogen über das npm-Paket `game-sound-effects`
- Umgebungslicht in `lib/hdri`: CC0, aus dem npm-Paket `@pmndrs/assets`
- Schriften Exo 2, Bungee, Pirata One und Silkscreen: SIL Open Font License, Luckiest Guy: Apache-Lizenz 2.0
- three.js und PeerJS: MIT-Lizenz
