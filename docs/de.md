# DATS 24 électricité

Dynamischer Stromvertrag: der Stundenpreis Ihres DATS-24-Vertrags in Gladys.

## Installation

Öffnen Sie in Gladys **Integrationen** und den Store für externe Integrationen, suchen Sie **DATS 24 électricité** und klicken Sie auf **Installieren**. Die Integration ist für Belgien gedacht.

## Woher die Preise kommen

DATS 24 veröffentlicht keine offene API für den dynamischen Vertrag. Die Integration liest die Preise des **belgischen Day-Ahead-Marktes** vom kostenlosen Dienst [Energy-Charts](https://api.energy-charts.info/) (Cloud, ohne Konto und Schlüssel) und fügt die Konditionen Ihres Vertrags hinzu. Das Ergebnis ist eine **Schätzung** Ihres Gesamtpreises, nicht Ihre Rechnung.

## Konfiguration

Öffnen Sie den Tab **Konfiguration**, geben Sie die Konditionen Ihres Vertrags ein und nutzen Sie dann **Preisdienst testen**.

- **Lieferantenmarge** (ct/kWh, ohne MwSt.): der Aufschlag auf den Spotpreis, siehe Vertrag.
- **Netzkosten und Abgaben** (ct/kWh, ohne MwSt.): siehe Rechnung.
- **MwSt.** (%): standardmäßig 6.
- **Günstig unter / Teuer ab** (ct/kWh, inkl. MwSt.): die Grenzen der Preisniveaus.

## Gerät

Fügen Sie das im Tab Erkennung gefundene Gerät **DATS 24 dynamic price** hinzu. Es zeigt den **aktuellen** und den **nächsten Preis** in EUR/kWh, jede Minute aktualisiert, mit Verlauf.

## Szenen und Dashboards

- **Auslöser – Preisniveau geändert**: wird ausgelöst, wenn der Preis günstig, normal oder teuer wird. Filter auf das neue Niveau; Variablen: neues und vorheriges Niveau, Preis, nächster Preis.
- **Aktion – Preise aktualisieren**: liest den Markt neu; liefert Preis und Niveau.
- **Aktion – Günstigste Stunden finden**: findet die günstigsten 1 bis 24 aufeinanderfolgenden Stunden in den bekannten Preisen (die von morgen erscheinen am frühen Nachmittag); liefert, ob gefunden, den Beginn (ISO-Datum), die Minuten bis dahin und den Durchschnittspreis. Praktisch für Heizung oder Ladegerät.
- **Widget – Strompreis**: aktueller Preis, Niveau, nächster Preis, günstigste Stunde, Kurve der nächsten 24 Stunden und Aktualisierungsknopf.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-dats-24-electricite/issues).
