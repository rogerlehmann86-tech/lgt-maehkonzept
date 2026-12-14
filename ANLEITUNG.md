# LGT Mähkonzept

Mit Node.js, npm und Python 3 im Projektordner ausführen.

    npm install --ignore-scripts
    npm run build

Danach index.html in Edge oder Chrome öffnen. Das Paket enthält keine Kundenprojekte. Die Bilder sind als Base64 hinterlegt. Titelbild von Garten Hohmann (Husqvarna-Automower-580-EPOS-1-scaled.png), Logo von LGT. Die separate lokale Demo hat zusätzlich einen Luftbildausschnitt von swisstopo. Ohne Luftbild zeigt die Anwendung den GPS-Plan.

## Arbeiten mit der Anwendung

- Über «+ Auftrag» Husqvarna-JSON und ERP-Offerte importieren. Nummer kontrollieren.
- Unter «Stationen» die Angaben für die Bauherrschaft erfassen. Neue Station im Plan anklicken. Fahrwege bei Änderungen von Hand anpassen.
- Unter «Präsentation» optionale Serviceleistungen mit Preis, Menge, Abrechnungszeitraum und MwSt.-Angabe erfassen. Die Offerte bleibt preislich unverändert. Das bekannte ERP-Logo wird nur im Dossier ausgetauscht.
- Über «Sichern» regelmässig eine lokale Kopie erstellen. Diese enthält die gesamte Offerte. Keine Kundendateien ins Repository hochladen.
- Im Bereich «Dateien» Quellen ersetzen und anschliessend Klärungen neu bestätigen.

## Supabase

schema.sql einmalig im vorgesehenen Projekt anwenden. Die Tabelle trennt die Aufträge nach Benutzerkonto. Nur Projekt-URL und veröffentlichbaren Schlüssel in cloud.js hinterlegen. Keine administrativen Schlüssel verwenden. Benutzer über Supabase Auth verwalten. Im Dialog «Supabase» lassen sich Aufträge manuell hochladen und laden. Lokale Browserdaten bleiben nach dem Abmelden erhalten. Nur auf eigenen geschützten Geräten einsetzen.

## Titelbilder

Die Migration titelbilder.sql ist im Werbetool-Projekt bereits angewendet. Aktive LGT-Benutzer verwalten unter «Bilder» den gemeinsamen Bestand. Die Zuordnung sucht nach Modell oder Artikelnummer und danach nach Kategorie. Bei gleicher Eignung gilt der neueste Eintrag. Die mitgelieferten Motive bleiben als Reserve. Unter «Präsentation» lässt sich mit «Automatisch» die Auswahl aktualisieren. Individuelle Bilder und Ausschnitt gehören zum Auftrag. Änderungen mit «Supabase · Laden / Speichern» sichern. Der PDF-Export verwendet eine Bildkopie. Beim Ersatz der JSON werden automatische Titelbilder neu ermittelt und Luftbilder zur Vermeidung eines falschen Standorts zurückgesetzt.

Der Titelbildabruf ausserhalb des lokal vorhandenen Kartenausschnitts lädt Schweizer SWISSIMAGE-Kacheln von swisstopo. Dabei werden nur die Kachelkoordinaten angefordert. Bildquellen der zusätzlichen Motive: Robotic Mowing Australia (430X_Nera.webp) und Husqvarna (cv-240081.webp).
