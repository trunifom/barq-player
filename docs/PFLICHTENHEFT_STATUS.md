# Pflichtenheft & Aufgabenheft – BarQPlayer

Quelle der Anforderungen: [`Barcode_Lager_App_Dokumentation.md`](Barcode_Lager_App_Dokumentation.md) (Kap. 9, 16, 17, 19, 20, 23) und [`../AGENTS.md`](../AGENTS.md).
Status-Werte: **Offen** / **In Arbeit** / **Umgesetzt**. Commit-Nummern laufen fortlaufend (`#001`, …); Hashes sind echte Kurz-Hashes (`git log`), Ledger-Commits werden nicht gezählt.

## 1. Fortschrittstabelle

| Aufgaben-ID | Modul/Funktion | Status | Datum | Uhrzeit | Commit-Nr. & Hash | Dateien | Tests |
|---|---|---|---|---|---|---|---|
| M0-01 | Git-Setup, Branch `main`, Remote `origin` (kein Push) | Umgesetzt | 2026-11-24 | 21:01:58 | #001 `ee07e2c` | – | – |
| M0-02 | Dependencies (bwip-js, dexie, zxing-wasm, barcode-detector, vite, vite-plugin-pwa, vitest, jsdom, fake-indexeddb) | Umgesetzt | 2026-11-24 | 21:01:58 | #001 `ee07e2c` | `package.json`, `package-lock.json` | Smoke |
| M0-03 | Lokales WASM `public/wasm/zxing_reader.wasm` (`npm run copy:wasm`) | Umgesetzt | 2026-11-24 | 21:01:58 | #001 `ee07e2c` | `public/wasm/zxing_reader.wasm` | Smoke |
| M0-04 | Vitest-Konfiguration, TS-Typen | Umgesetzt | 2026-11-24 | 21:01:58 | #001 `ee07e2c` | `vitest.config.ts`, `tsconfig.json`, `src/vite-env.d.ts` | Smoke |
| M0-05 | Dokumentations-Grundstruktur (4 Säulen) | Umgesetzt | 2026-11-24 | 21:01:58 | #001 `ee07e2c` | `docs/*.md`, `README.md` | – |
| F-01a | Format-Typen EAN-13/EAN-8/QR/Code 128/UPC-A als `string` | Umgesetzt | 2026-11-24 | 21:09:57 | #002 `054851a` | `src/domain/types.ts` | types (kompiliert) |
| F-01b | Capture: Kamera-Decode EAN-13/EAN-8/Text-QR | Umgesetzt | 2026-11-24 | 22:35:29 | #007 `3c79ea9` | `adapters/camera`, `adapters/decoder`, `application/capture-service.ts` | `camera-adapter.test.ts`, `decoder-adapter.test.ts`, `decoder-real.test.ts`, `capture-service.test.ts`, `duplicate-filter.test.ts`, `detection.test.ts` (UI in M6); UI: `scanner.test.ts` |
| F-02 | Bildimport (File/Blob, Multi-Code) | Umgesetzt | 2026-11-24 | 22:35:29 | #007 `3c79ea9` | `adapters/decoder` | `decoder-adapter.test.ts`, `decoder-real.test.ts`, `capture-service.test.ts` (Foto-Import-UI in M6); UI: `scanner.test.ts` |
| F-03a | Manuelle Eingabe + Bulk-Parser (zeilenweise Fehler) | Umgesetzt | 2026-11-24 | 21:09:57 | #002 `054851a` | `src/domain/bulk-parser.ts` | `bulk-parser.test.ts` (24) |
| F-03b | Eingabe-UI | Umgesetzt | 2026-11-24 | 22:35:29 | #007 `3c79ea9` | `src/ui/screens/` | `scanner.test.ts`, `validate-code-value.test.ts` |
| F-04 | Sammlungen anlegen/benennen/bearbeiten | Umgesetzt | 2026-11-24 | 21:44:10 | #004 `0e03130` | `application/collection-service.ts` | `collection-service.test.ts` |
| F-05 | Reihenfolge & Mengen persistent | Umgesetzt | 2026-11-24 | 21:44:10 | #004 `0e03130` | `adapters/persistence/db.ts` | `collection-service.test.ts`, `persistence.test.ts` |
| F-06 | Einzelsymbol-Generator (bwip-js SVG) | Umgesetzt | 2026-11-24 | 21:51:17 | #005 `fb59b88` | `adapters/renderer/barcode-renderer.ts` | `barcode-renderer.test.ts` (inkl. Decode-Roundtrip), `barcode-renderer-dom.test.ts` |
| F-07 | Manueller Player | Umgesetzt | 2026-11-24 | 22:35:29 | #007 `3c79ea9` | `domain/playback-machine.ts`, UI | `playback-machine.test.ts` (Domain; UI in M6); UI: `player.test.ts`, `bootstrap.test.ts`, `playback-controller.test.ts` |
| F-08 | Zeitgesteuerter Player (Anzeige-/Leerzeit) | Umgesetzt | 2026-11-24 | 21:18:03 | #003 `ed64ae2` | `domain/playback-machine.ts` | `playback-machine.test.ts` |
| F-09 | Startverzögerung, Pause, sofortiges Ausblenden | Umgesetzt | 2026-11-24 | 21:18:03 | #003 `ed64ae2` | `domain/playback-machine.ts` | `playback-machine.test.ts` |
| F-10 | Unklarer Übergabebereich dokumentieren | Umgesetzt | 2026-11-24 | 21:18:03 | #003 `ed64ae2` | `domain/playback-machine.ts` | `playback-machine.test.ts` |
| F-11a | GS1-Modulo-10 (EAN-13/EAN-8/UPC-A) | Umgesetzt | 2026-11-24 | 21:09:57 | #002 `054851a` | `src/domain/checksum.ts` | `checksum.test.ts` |
| F-11b | Prüfziffer bei Generation berechnen | Umgesetzt | 2026-11-24 | 21:09:57 | #002 `054851a` | `src/domain/sequence.ts` | `sequence.test.ts` |
| F-12 | Präfix-/Feldvorlagen (Start, Ende, Schritt, Überlauf-Stopp) | Umgesetzt | 2026-11-24 | 21:09:57 | #002 `054851a` | `src/domain/sequence.ts` | `sequence.test.ts` |
| F-13 | JSON-Sicherung & geprüftes Restore | Umgesetzt | 2026-11-24 | 21:44:10 | #004 `0e03130` | `application/backup-service.ts` | `backup-schema.test.ts`, `backup-service.test.ts` |
| F-14 | Offline-Start (SW, Precache inkl. WASM) | Umgesetzt | 2026-11-24 | 22:54:53 | #008 `51bcd32` | `vite.config.ts`, `src/offline/` | `production-build.test.ts` (Precache inkl. WASM), `offline-update.test.ts` |
| F-15 | Anzeige nie als „gebucht“ ausgeben | Umgesetzt | 2026-11-24 | 22:35:29 | #007 `3c79ea9` | `domain/playback-machine.ts`, UI | `playback-machine.test.ts` (Domain; UI in M6); UI: `player.test.ts` |
| S-01 | CSV-Import/-Export (führende Nullen, Formel-Injection-Schutz) | Umgesetzt | 2026-11-24 | 21:44:10 | #004 `0e03130` | `application/backup-service.ts` | `csv.test.ts`, `csv-items.test.ts`, `backup-service.test.ts` |
| S-02 | Artikelstamm-Abgleich (`catalogStatus/Source/CheckedAt`) | Umgesetzt | 2026-11-24 | 21:44:10 | #004 `0e03130` | `application/collection-service.ts` | `collection-service.test.ts`, `backup-service.test.ts` |
| S-03 | Scannerprofile + 20er-Kalibrierung | Umgesetzt | 2026-11-24 | 22:35:29 | #007 `3c79ea9` | UI Einstellungen | `calibration.test.ts`, `player.test.ts`, `settings.test.ts` |
| S-04 | Kleinstapel-Modus | Umgesetzt | 2026-11-24 | 21:18:03 | #003 `ed64ae2` | `domain/playback-machine.ts` | `playback-machine.test.ts` |
| S-05 | Smart-Interleaver | Umgesetzt | 2026-11-24 | 21:18:03 | #003 `ed64ae2` | `src/domain/interleaver.ts` | `interleaver.test.ts` |
| S-06 | Lift-to-Pause-Sensor (nur pausieren) | Umgesetzt | 2026-11-24 | 22:54:53 | #008 `51bcd32` | `adapters/sensors/lift-detector.ts` | `lift-detection.test.ts`, `lift-detector.test.ts`, `lift-and-update.test.ts` |
| S-07 | Sitzungsbericht & Sitzungsprotokolle (Anzeige, Ereignisliste, CSV-Export, Bereinigen, Auto-Pruning auf 50 Läufe) | Umgesetzt | 2026-12-01 | 12:35:11 | #017 `8d7310e` | `application/session-service.ts`, `ui/screens/{player,settings}.ts` | `player.test.ts`, `settings.test.ts`, `playback-controller.test.ts` |
| Q-01 | `AppError`-Hierarchie, Fehlercodes, ErrorLogger | Umgesetzt | 2026-11-24 | 21:09:57 | #002 `054851a` | `src/domain/errors.ts` | `errors.test.ts` |
| Q-02 | Globale Fehlerabsicherung (`error`, `unhandledrejection`) → Blank | Umgesetzt | 2026-11-24 | 22:35:29 | #007 `3c79ea9` | `src/app/lifecycle.ts` | `lifecycle.test.ts`, `bootstrap.test.ts` |
| Q-03 | Rendering-Regeln (#000/#FFF, crispEdges, Ruhezonen, ganzzahlig, 90°-Drehung) | Umgesetzt | 2026-11-24 | 21:51:17 | #005 `fb59b88` | renderer | `render-layout.test.ts`, `barcode-renderer.test.ts` |
| Q-04 | `strict`, kein `any`, TSDoc an allen Exporten | Umgesetzt | 2026-11-24 | 22:54:53 | #008 `51bcd32` | alle | `quality.test.ts` (TSDoc an allen Exports, kein `any`) |
| Q-05 | `navigator.storage.persist()` + Speicheranzeige | Umgesetzt | 2026-11-24 | 21:44:10 | #004 `0e03130` | `persistence/db.ts` | `persistence.test.ts` |
| Q-06 | Update-Policy: kein Reload in aktiver Sitzung | Umgesetzt | 2026-11-24 | 22:54:53 | #008 `51bcd32` | `src/offline/` | `offline-update.test.ts`, `lift-and-update.test.ts`, `production-build.test.ts` |
| Q-07 | PWA-Icons + Manifest | Umgesetzt | 2026-11-24 | 22:54:53 | #008 `51bcd32` | `public/icons/` | `production-build.test.ts` (Manifest, Icons) |
| F-16 | Zusatzangaben je Code: Wort, Nutzen, Satz, Tags (optional, streng geprüft) | Umgesetzt | 2026-11-25 | 08:36:18 | #009 `ee17d5f` | `domain/item-meta.ts`, `application/collection-service.ts`, `ui/components/{meta-fields,item-editor}.ts`, `ui/screens/{collections,scanner}.ts` | `item-meta.test.ts`, `meta-share-import.test.ts`, `meta-share.test.ts` |
| F-17 | Ablaufdatum: Markierung „ABGELAUFEN“, Warnung 7 Tage, Fader überspringt abgelaufene Codes | Umgesetzt | 2026-11-25 | 08:36:18 | #009 `ee17d5f` | `domain/expiry.ts`, `application/playback-service.ts`, `ui/components/badges.ts`, `ui/screens/{collections,player}.ts` | `expiry.test.ts`, `meta-share-import.test.ts`, `meta-share.test.ts` |
| F-18 | Teilen von Sammlungen: Datei (Web Share/Download), Link ohne Server, Textliste, CSV | Umgesetzt | 2026-11-25 | 08:36:18 | #009 `ee17d5f` | `domain/share-format.ts`, `adapters/share/*`, `ui/components/share-actions.ts` | `share-format.test.ts`, `link-codec.test.ts`, `share-adapter.test.ts`, `meta-share.test.ts` |
| F-19 | Vollständiger Import: geteilte Sammlung, Backup, CSV, Liste, Link (zweistufig, additiv) | Umgesetzt | 2026-11-25 | 08:36:18 | #009 `ee17d5f` | `application/import-service.ts`, `ui/components/import-dialog.ts`, `domain/csv-items.ts` | `meta-share-import.test.ts`, `csv-items.test.ts`, `meta-share.test.ts` |
| F-20 | Suchen und Filtern (Text, Tag, nur abgelaufene), Ablaufdatum für viele Codes setzen | Umgesetzt | 2026-11-25 | 08:36:18 | #009 `ee17d5f` | `ui/screens/collections.ts`, `domain/item-meta.ts`, `application/collection-service.ts` | `item-meta.test.ts`, `meta-share-import.test.ts`, `meta-share.test.ts` |
| Q-08 | Alltagsbetrieb: GitHub-Pages-Deployment mit Tests als Gate, Installationsknopf, Backup-Erinnerung | Umgesetzt | 2026-11-25 | 08:36:18 | #009 `ee17d5f` | `.github/workflows/pages.yml`, `offline/install-prompt.ts`, `application/settings-store.ts`, `ui/screens/settings.ts` | `install-prompt.test.ts`, `meta-share.test.ts` |
| F-21 | Gemeinsame Bibliothek: Sammlungen mit Wort, Nutzen, Satz, Tags und Ablaufdatum mit der App veröffentlichen, auf jedem Gerät übernehmen und aktualisieren (ohne Neuerfassung) | Umgesetzt | 2026-11-25 | 08:55:38 | #010 `aa738b3` | `domain/library.ts`, `application/library-service.ts`, `application/collection-service.ts`, `ui/screens/collections.ts`, `app/bootstrap.ts` | `library.test.ts`, `library-service.test.ts`, `ui/library.test.ts` |
| F-22 | Lokale Änderungen an Bibliotheks-Sammlungen erkennen, nie automatisch überschreiben; „Von Bibliothek lösen“ | Umgesetzt | 2026-11-25 | 08:55:38 | #010 `aa738b3` | `domain/library.ts`, `application/collection-service.ts`, `ui/screens/collections.ts` | `library.test.ts`, `library-service.test.ts`, `ui/library.test.ts` |
| Q-09 | Bibliotheks-Gate vor Veröffentlichung (jede Datei streng geprüft), Index-Skript, netzwerkbevorzugter Laufzeitcache statt Precache | Umgesetzt | 2026-11-25 | 08:55:38 | #010 `aa738b3` | `scripts/library-index.mjs`, `vite.config.ts`, `public/library/` | `tests/build/library.test.ts`, `production-build.test.ts` |
| F-23 | Kamera-Zoom (Hardware, digitaler Rückfall, Schieber, Voreinstellungen, Zwei-Finger-Geste) und Kamera-Bedienfeld (Auflösung, Fokus, Belichtung) | Umgesetzt | 2026-11-25 | 09:26:59 | #011 `972cf70` | `domain/camera-controls.ts`, `adapters/camera/camera-adapter.ts`, `ui/components/camera-controls.ts`, `ui/screens/scanner.ts` | `camera-controls.test.ts`, `camera-and-fader-setup.test.ts` |
| F-24 | Kleine Codes: hochauflösendes Foto (ImageCapture) und Kamera-App-Aufnahme, Auswertung wie Foto-Import | Umgesetzt | 2026-11-25 | 09:26:59 | #011 `972cf70` | `adapters/camera/camera-adapter.ts`, `ui/screens/scanner.ts` | `camera-controls.test.ts`, `camera-and-fader-setup.test.ts` |
| F-25 | Fader: Auswahl der abzuspielenden Codes (Häkchen, Tag-Filter, Suche, Alle/Keine/Gefilterte) | Umgesetzt | 2026-11-25 | 09:26:59 | #011 `972cf70` | `application/playback-service.ts`, `ui/screens/player.ts` | `playback-selection.test.ts`, `camera-and-fader-setup.test.ts` |
| F-26 | Fader: Zeiten pro Lauf anpassbar, als Profil speicherbar, im Sitzungsprotokoll festgehalten | Umgesetzt | 2026-11-25 | 09:26:59 | #011 `972cf70` | `ui/screens/player.ts`, `application/playback-service.ts`, `domain/backup-schema.ts` | `playback-selection.test.ts`, `camera-and-fader-setup.test.ts` |
| F-27 | GS1-AI- und RCN-Erkennung (GTIN, MHD, Charge, Seriennummer, Instore-Präfixe 20–29) sowie Zielrahmen-Bildausschnitt (`reticleOnly`) | Umgesetzt | 2026-12-01 | 12:10:40 | #015 `25cd49d` | `domain/gs1-ai.ts`, `domain/camera-controls.ts`, `ui/components/camera-controls.ts`, `ui/screens/scanner.ts` | `gs1-ai.test.ts`, `camera-controls.test.ts`, `scanner.test.ts` |
| F-28 | Einzelcode-Vollbildvorschau (`▣`), Mengen-Direkteingabe, Rückgängig beim Entfernen, Sammlungen duplizieren und Fokus-stabile Suche | Umgesetzt | 2026-12-01 | 12:24:50 | #016 `749724c` | `ui/components/{code-preview-dialog,notifier}.ts`, `application/collection-service.ts`, `ui/screens/collections.ts` | `collection-service.test.ts`, `collections.test.ts`, `components.test.ts` |
| F-29 | UPC-A-Einzelcode-Generator inkl. ausdrücklicher GS1-Prüfzifferberechnung (11→12 Ziffern) | Umgesetzt | 2026-12-01 | 12:24:50 | #016 `749724c` | `domain/symbology.ts`, `ui/screens/generator.ts` | `symbology.test.ts`, `generator.test.ts` |
| F-30 | Fader: akustische und haptische Statussignale bei verdecktem Display (`cue`), Resize-Schutz und Standardprofile-Wiederherstellung | Umgesetzt | 2026-12-01 | 12:35:11 | #017 `8d7310e` | `adapters/feedback/feedback-adapter.ts`, `ui/screens/{player,settings}.ts`, `ui/components/dialog.ts` | `feedback-adapter.test.ts`, `player.test.ts`, `settings.test.ts`, `components.test.ts` |
| Q-10 | Sicherheits- und Domain-Härtung: Sprungprotokoll per Indexmenge (`displayedUnconfirmed`), 90°-Drehung bei breiten Codes, tiefgehende Backup-Validierung, CI-Bibliotheksindex, gepinnte WASM-Pakete | Umgesetzt | 2026-12-01 | 11:52:58 | #013 `05960c3` | `domain/{playback-machine,render-layout,backup-schema,share-format,symbology}.ts`, `.github/workflows/pages.yml`, `package.json` | `playback-machine.test.ts`, `render-layout.test.ts`, `backup-schema.test.ts`, `quality.test.ts` |
| Q-11 | UI- und Bundle-Optimierung: Vendor-Chunk-Splitting (`bwip`, `dexie`), zustandsabhängiges Toast-Stacking im Fader, Update-Banner, SVG-Navigationssymbole und responsives Mobile-Tabellenlayout | Umgesetzt | 2026-12-01 | 12:41:01 | #018 `09320d9` | `vite.config.ts`, `app/bootstrap.ts`, `ui/styles/main.css` | `bootstrap.test.ts`, `quality.test.ts`, `production-build.test.ts` |

## 2. Meilensteinplan

M0 Setup · M1 Errors/Typen/Checksum/Sequenz/Bulk · M2 Interleaver/Playback-Machine · M3 Persistenz/Backup · M4 Renderer · M5 Kamera/Decoder/Capture · M6 UI · M7 Offline-Härtung/Lift/Abnahme.

## 3. Umsetzungsprotokoll (Changelog)

### #001 – `ee07e2c` – 2026-11-24 21:01:58
`chore(init)`: Projekt-Setup, Dependencies, lokales WASM, Doku-Grundstruktur (M0-01 … M0-05).
Geänderte Dateien: gesamtes Projektgerüst, `package.json`/`package-lock.json`, `vitest.config.ts`, `tsconfig.json`, `src/vite-env.d.ts`, `public/wasm/zxing_reader.wasm`, `tests/unit/smoke.test.ts`, vier Doku-Dateien.
Tests: 1/1 grün, `npm run build` fehlerfrei (PWA-Precache 7 Einträge inkl. WASM).


### #002 – `054851a` – 2026-11-24 21:09:57
`feat(domain)`: Error-Framework, GS1-Prüfziffern, Sequenz-Engine, Bulk-Parser (F-01a, F-03a, F-11a, F-11b, F-12, Q-01).
Dateien: `src/domain/{errors,types,checksum,sequence,bulk-parser}.ts`, `tests/unit/{errors,checksum,sequence,bulk-parser}.test.ts`, Doku.
Tests: 98/98 grün (5 Dateien), `npm run build` fehlerfrei.

### #003 – `ed64ae2` – 2026-11-24 21:18:03
`feat(domain)`: Smart-Interleaver und Fader-Zustandsmaschine (F-08, F-09, F-10, S-04, S-05 umgesetzt; F-07 und F-15 Domain-Teil, UI folgt in M6).
Dateien: `src/domain/{interleaver,playback-machine}.ts`, `tests/unit/{interleaver,playback-machine}.test.ts`, Doku.
Tests: 172/172 grün (7 Dateien, +74), `npm run build` fehlerfrei.

### #004 – `0e03130` – 2026-11-24 21:44:10
`feat(persistence)`: Dexie-Schema v1, Sammlungs-/Session-/Backup-Service, Artikelstamm, JSON-Backup (atomar, vorvalidiert), CSV mit Formelschutz (F-04, F-05, F-13, S-01, S-02, Q-05).
Dateien: `src/adapters/persistence/db.ts`, `src/application/{collection,backup,session}-service.ts`, `src/domain/{csv,csv-items,backup-schema,profiles}.ts`, `tests/unit/{csv,csv-items,backup-schema}.test.ts`, `tests/integration/*`, `tests/setup.ts`, Doku, `.gitattributes`.
Tests: 326/326 grün (13 Dateien, +154), `npm run build` fehlerfrei.

### #005 – `fb59b88` – 2026-11-24 21:51:17
`feat(renderer)`: Barcode-/QR-Renderer mit ganzzahligen Modulen, Ruhezonen, 90°-Drehung und Lookahead-Cache (F-06, Q-03).
Dateien: `src/domain/render-layout.ts`, `src/adapters/renderer/barcode-renderer.ts`, `src/domain/errors.ts`, `tests/unit/{render-layout,barcode-renderer,barcode-renderer-dom}.test.ts`, `tests/helpers/decode.ts`, Doku.
Tests: 408/408 grün (16 Dateien, +82), `npm run build` fehlerfrei. Hinweis: zxing meldet UPC-A als `UPCA` mit 13-stelligem Text (für M5 vermerkt).

### #006 – `73935fa` – 2026-11-24 22:03:55
`feat(capture)`: Kamera-Adapter, Hybrid-Decoder mit lokalem zxing-wasm, Feedback-Adapter, Capture-Service, Bildimport (F-01b, F-02: Adapter/Service umgesetzt, UI folgt in M6).
Dateien: `src/adapters/{camera,decoder,feedback}/*`, `src/application/capture-service.ts`, `src/domain/{detection,duplicate-filter,qr-content}.ts`, `vite.config.ts` (`base: './'`), Tests (+126), Doku.
Tests: 534/534 grün (27 Dateien), `npm run build` fehlerfrei, WASM im Precache.

### #007 – `3c79ea9` – 2026-11-24 22:35:29
`feat(ui)`: Mobile-First-Oberfläche (Scanner, Sammlungen, Generator, Fader, Einstellungen), Router mit Guard, globale Fehler-/Hintergrund-Absicherung, 20er-Kalibrierung, Wiedergabe-Controller (F-01b, F-02, F-03b, F-07, F-15, S-03, S-07, Q-02 umgesetzt).
Dateien: `src/app/*`, `src/ui/{components,screens,styles}/*`, `src/application/{playback-service,settings-store}.ts`, `src/adapters/wakelock/wake-lock.ts`, `src/domain/{calibration,playback-entries}.ts`, `tests/ui/*`, Doku.
Tests: 761/761 grün (41 Dateien, +227), `npm run build` ohne Warnungen.

### #008 – `51bcd32` – 2026-11-24 22:54:53
`feat(offline)`: Offline-Härtung, Update-Policy, PWA-Icons/Manifest, Lift-to-Pause, Endabnahme-Tests (F-14, S-06, Q-04, Q-06, Q-07 umgesetzt).
Dateien: `src/offline/{update-policy,service-worker}.ts`, `src/ui/components/update-banner.ts`, `src/domain/lift-detection.ts`, `src/adapters/sensors/lift-detector.ts`, `public/icons/*.svg`, `public/manifest.webmanifest`, `index.html`, `src/app/{container,bootstrap}.ts`, `src/ui/screens/{player,settings}.ts`, `tests/{build,ui,unit}/*`, Doku.
Tests: 849/849 grün (47 Dateien, +88), `npm run build` ohne Warnungen (15 Precache-Einträge inkl. `wasm/zxing_reader.wasm`).

### #009 – `ee17d5f` – 2026-11-25 08:36:18
`feat(alltag)`: Alltagstauglichkeit, Version 0.2.0 (F-16 … F-20, Q-08 umgesetzt). Anforderungsänderung des Auftraggebers: im Alltag auf dem Smartphone nutzbar; Import, Export, Speichern und Laden vollumfänglich; Scannen, manuelle Eingabe, Laden und Importieren; Teilen mit anderen Personen; Codes nach einem Datum als ungültig markieren; Wort, Nutzen, Satz, Tag und Ablaufdatum je Code.
Dateien: `src/domain/{expiry,item-meta,share-format}.ts`, `src/adapters/share/{link-codec,share-adapter}.ts`, `src/application/{import-service,collection-service,backup-service,playback-service,settings-store}.ts`, `src/offline/install-prompt.ts`, `src/ui/components/{meta-fields,item-editor,share-actions,import-dialog,badges,dialog}.ts`, `src/ui/screens/{collections,scanner,player,settings}.ts`, `src/domain/{types,backup-schema,csv-items}.ts`, `.github/workflows/pages.yml`, `src/app/{container,version}.ts`, Doku.
Entscheidungen: ADR-44 … ADR-50 (Zusatzangaben additiv ohne Schema-Sprung, Ablaufdatum markiert nur, Austauschformat je Sammlung, Teilen mit Rückfällen, zweistufiger Import, Pages mit Tests als Gate, lokale Backup-Erinnerung).
Gefunden und behoben durch Tests: unbehandelte Ablehnung beim Entpacken beschädigter Links (Link-Codec).
Tests: 978/978 grün (55 Dateien, +129), `npm run build` ohne Warnungen.

### #010 – `aa738b3` – 2026-11-25 08:55:38
`feat(bibliothek)`: Gemeinsame Bibliothek, Version 0.3.0 (F-21, F-22, Q-09 umgesetzt). Anforderungsänderung des Auftraggebers: Codes nicht jedes Mal neu erfassen; Sammlungen über die Web-Adresse der App mit anderen teilen, inklusive Wort, Nutzen, Tags, Notiz und Ablaufdatum.
Dateien: `src/domain/library.ts`, `src/application/library-service.ts`, `src/application/collection-service.ts`, `src/domain/{types,backup-schema,errors}.ts`, `src/ui/screens/{collections,scanner}.ts`, `src/app/{bootstrap,container,version}.ts`, `scripts/library-index.mjs`, `public/library/index.json`, `vite.config.ts`, `package.json`, `tests/{unit,integration,ui,build}/*`, Doku.
Entscheidungen: ADR-51 … ADR-53 (Dateien im Repository statt Schreibzugriff auf GitHub aus der App wegen AGENTS.md Regel 1 und Token-Sicherheit; netzwerkbevorzugter Cache statt Precache; Fingerabdruck-Aktualisierung ohne automatisches Überschreiben).
Hinweis an den Auftraggeber: Das Beispiel `2345678765432` hat eine falsche GS1-Prüfziffer (richtig: `2345678765430`); die App lehnt es ab und korrigiert nie selbst (Regel 4).
Tests: 1028/1028 grün (59 Dateien, +50), `npm run build` ohne Warnungen.

### #011 – `972cf70` – 2026-11-25 09:26:59
`feat(kamera)`: Kamera-Zoom und Kamera-Einstellungen, Fader mit Codeauswahl und Zeiten pro Lauf, Version 0.4.0 (F-23 … F-26 umgesetzt). Anforderungsänderung des Auftraggebers: Strichcodes im Lager sind für die Handykamera zu klein; Nahaufnahmen werden unscharf und verrauscht.
Dateien: `src/domain/camera-controls.ts`, `src/adapters/camera/camera-adapter.ts`, `src/ui/components/camera-controls.ts`, `src/ui/screens/{scanner,player}.ts`, `src/application/{playback-service,settings-store}.ts`, `src/domain/{types,backup-schema}.ts`, `src/ui/styles/main.css`, `src/app/version.ts`, `tests/{unit,integration,ui}/*`, Doku.
Entscheidungen: ADR-54 … ADR-56 (Regler nur bei Unterstützung und ehrlicher digitaler Zoom; Standardauflösung 1920×1080 und hochauflösendes Foto; Zeiten pro Lauf mit Protokoll).
Offen (nur am Gerät prüfbar): Welche Regler (Hardware-Zoom, Fokus, Belichtung, `ImageCapture`) ein konkretes Handy und die jeweilige Chrome-Version anbieten; Wirkung auf die Erkennungsrate kleiner Codes.
Tests: 1082/1082 grün (62 Dateien, +54), `npm run build` ohne Warnungen.

### #012 – `fdfa5e6` – 2026-12-01 11:41:39
`fix(ci,build)`: Bibliotheksindex vor Tests im CI-Workflow erzeugen (B-01), `zxing-wasm`/`barcode-detector` exakt pinnen + `postinstall`-WASM-Sync, Maskable-Icon-Finder-Cutouts ergänzen, 0-Byte-Platzhalter `audio-beep-detector.ts` entfernen und durch Qualitätsregel verbieten.
Dateien: `.github/workflows/pages.yml`, `package.json`, `package-lock.json`, `public/icons/icon-maskable.svg`, `tests/unit/quality.test.ts`.
Tests: 1083/1083 grün (62 Dateien), `npm run build` ohne Warnungen.

### #013 – `05960c3` – 2026-12-01 11:52:58
`fix(domain)`: Symbologie-Metadaten in `src/domain/symbology.ts` zentralisieren (`ui/components/` ↛ `ui/screens/`), 90°-Drehung breiter 1D-Codes bei `!plain.fits && turned.fits` reparieren (B-02), Fader-Sprungprotokoll über exakte Indexmenge `displayedUnconfirmed` absichern (B-03) und Backup-/Share-Validierung tiefgehend härten (B-04, Q-10).
Dateien: `src/domain/{symbology,render-layout,playback-machine,backup-schema,share-format}.ts`, `src/adapters/renderer/barcode-renderer.ts`, `src/ui/components/import-dialog.ts`, `src/ui/screens/{scanner,collections,generator}.ts`, `tests/unit/*`.
Tests: 1093/1093 grün (63 Dateien, +10), `npm run build` ohne Warnungen.

### #014 – `770d682` – 2026-12-01 12:01:51
`refactor(application,app)`: Service-Instanzen per Konstruktor-DI teilen, Bibliotheksprüfung parallelisieren (`LIBRARY_CHECK_CONCURRENCY = 5`), `PlaybackController` gegen ungültige `startIndex`-Werte und Doppelstarts härten (B-07), `Router.replaceUrl` für wiederholte Import-Links einführen (B-09), `SessionService` um CSV-Export/Löschen/Auto-Pruning erweitern und `bwip-js`/`dexie` in eigene Precache-Chunks trennen.
Dateien: `src/application/{backup,import,library,playback,session}-service.ts`, `src/app/{container,routes,bootstrap}.ts`, `src/ui/screens/collections.ts`, `vite.config.ts`, `tests/integration/playback-controller.test.ts`, `tests/unit/routes.test.ts`.
Tests: 1097/1097 grün (63 Dateien, +4), `npm run build` ohne Warnungen (17 Precache-Einträge).

### #015 – `25cd49d` – 2026-12-01 12:10:40
`feat(scanner)`: GS1-AI- und RCN-Erkennung (`src/domain/gs1-ai.ts`) mit Ein-Klick-Metadatenübernahme, optionaler Zielrahmen-Bildausschnitt (`reticleOnly` / `reticleCrop`), „Zuletzt erfasst“ direkt unter der Kamera und Invalidierung veralteter Bulk-Prüfungen (B-06, F-27).
Dateien: `src/domain/{gs1-ai,camera-controls}.ts`, `src/application/settings-store.ts`, `src/ui/components/camera-controls.ts`, `src/ui/screens/scanner.ts`, `tests/unit/{gs1-ai,camera-controls}.test.ts`, `tests/ui/scanner.test.ts`.
Tests: 1106/1106 grün (64 Dateien, +9), `npm run build` ohne Warnungen.

### #016 – `749724c` – 2026-12-01 12:24:50
`feat(collections,generator)`: Fokus-stabile In-Memory-Suche (B-08), Einzelcode-Vollbildvorschau (`code-preview-dialog.ts`), Mengen-Direkteingabe, Rückgängig-Aktion beim Entfernen (`NoticeAction` + `restoreItem`), Sammlungen duplizieren (`duplicateCollection`), Standardprofile-Reset und UPC-A-Einzelcode-Generator inkl. GS1-Prüfzifferberechnung (F-28, F-29).
Dateien: `src/ui/components/{code-preview-dialog,notifier}.ts`, `src/application/collection-service.ts`, `src/ui/screens/{collections,generator}.ts`, `tests/integration/collection-service.test.ts`, `tests/ui/{collections,generator,components}.test.ts`.
Tests: 1113/1113 grün (64 Dateien, +7), `npm run build` ohne Warnungen.

### #017 – `8d7310e` – 2026-12-01 12:35:11
`feat(player,settings)`: Fader-Startbutton-Freigabe bei `begin()`-Fehler (B-07), Audio-/Lift-Entsperrung aus der Startgeste, Resize-Überwachung mit `sym.fits`-Schutz, akustische/haptische Zustandssignale (`cue`), Dialog-Fokusfalle (`Tab`/`Shift+Tab`), Deduplizierung von Profilformularen (B-10) und Sitzungsprotokolle mit Ereignisdialog, CSV-Export und Bereinigen (S-07, F-30).
Dateien: `src/ui/components/dialog.ts`, `src/adapters/feedback/feedback-adapter.ts`, `src/ui/screens/{player,settings}.ts`, `tests/unit/feedback-adapter.test.ts`, `tests/ui/{components,player,settings}.test.ts`.
Tests: 1119/1119 grün (64 Dateien, +6), `npm run build` ohne Warnungen.

### #018 – `09320d9` – 2026-12-01 12:41:01
`style(ui)`: Zustandsabhängiges Toast-Stacking im Fader (`z-index: 80`, in `SHOWING`/`BLANKING` ausgeblendet, B-05), gestaltetes `.update-banner` (B-11), Inline-SVG-Navigationssymbole und responsives Mobile-Kartenlayout für Sammlungs-Tabellen (Q-11).
Dateien: `src/app/bootstrap.ts`, `src/ui/styles/main.css`, `tests/ui/bootstrap.test.ts`, `tests/unit/quality.test.ts`.
Tests: 1119/1119 grün (64 Dateien), `npm run build` ohne Warnungen.

### #019 – `6995337` – 2026-12-01 12:49:21
`chore(release),docs`: Version 0.5.0 (`package.json`, `package-lock.json`, `src/app/version.ts`), Klarstellung des historischen Zusatzdokuments gegenüber der Single Source of Truth sowie Aktualisierung von `SOFTWARE_DOKUMENTATION.md` (inkl. ADR-57 … ADR-63), `USER_GUIDE.md` und `README.md`.
Dateien: `package.json`, `package-lock.json`, `src/app/version.ts`, `README.md`, `docs/{SOFTWARE_DOKUMENTATION,USER_GUIDE,barcode_lager_app_spezifikation_dokumentation}.md`.
Tests: 1119/1119 grün (64 Dateien), `npm run build` ohne Warnungen.

## 4. Endabnahme (Meilenstein 7)

- Alle Muss-Anforderungen F-01 … F-15 sowie S-01 … S-07 und Q-01 … Q-07 sind „Umgesetzt“ (siehe Tabelle).
- Quality Gate: `npm test` 849/849, `npm run build` 0 Fehler / 0 Warnungen.
- Offene fachliche Punkte außerhalb der Software (Spezifikation Kap. 2, 25 Phase 0): Scanner-/Kassenmodelle, Stellenbedeutung von `2063701…`, reale Anzeige-/Leerzeiten (20er-Kalibrierung an der Hardware), Hardwaretests von Lift-to-Pause. Rückkanal (Frontkamera/Mikrofon/Kassenschnittstelle) ist laut Spezifikation 9.3 nicht Teil von Version 1.

## 5. Stand nach Qualitäts-Audit & Erweiterungen (Version 0.5.0)

- Zusätzlich umgesetzt: F-16 … F-20 und Q-08 (Version 0.2.0), F-21, F-22 und Q-09 (Version 0.3.0, gemeinsame Bibliothek), F-23 … F-26 (Version 0.4.0, Kamera und Fader) sowie F-27 … F-30, Q-10, Q-11 und erweiterter S-07 (Version 0.5.0, GS1-/RCN-Erkennung, Zielrahmen-Scan, Einzelcode-Vorschau, Undo/Duplizieren, UPC-A-Generator, Sitzungsprotokolle, Fader-Signale, Domain-/UI-Härtung). Quality Gate: `npm test` 1119/1119 (64 Testdateien inkl. `production-build.test.ts`), `npm run build` 0 Fehler / 0 Warnungen.
- Noch am echten Gerät zu prüfen (nicht automatisiert testbar): Web-Share-Dialog mit Dateien auf dem Zielgerät (Chrome Android erlaubt je nach Version nur `.txt`; die App weicht automatisch aus), Installation über GitHub Pages, reale Kamera-/Scanner-Kalibrierung an der Kassenhardware.
- Einmalig nötig (außerhalb des Codes): GitHub-Repository → Settings → Pages → Source „GitHub Actions“; danach veröffentlicht jeder Push auf `main` die App nach bestandenen Tests.
