# Changelog

## 2026-12-14

• Spellenkluis: uw spelfiches uit Google Drive (map Carlo) staan nu in Dextra. Open een spel en tik op "📄 Lees de spelfiche" om de volledige fiche te lezen, zonder Drive te openen.
• Gekoppeld: Homo Universalis, Één-tegen-allen (met de volledige opdrachtenlijst), Strijd der rijken (bij het 4-teamsspel) en Ruige spelen (ook bij Dikke Berta en Krokodillengevecht).
• Nieuw in de kluis, met fiche: Ruige spelen, Waterspelletjes en Avondsluiting met glowsticks. Ze worden één keer toegevoegd; verwijdert u er een, dan komt die niet terug.
• Kaartjes met een fiche tonen "📄 fiche". De zoekbalk zoekt ook in de tekst van de fiches.
• Onderaan elke fiche: knop om het origineel in Drive te openen.

## 2026-12-11

• Dextra leest nu PDF's, ook volledige boeken. Stuur de PDF mee in de chat en vraag wat u nodig hebt, bijvoorbeeld "haal alle formules eruit".
• Bij een PDF kunt u in het bijlagevakje kiezen welke pagina's (van, tot). Leeg betekent het hele bestand. Dit zijn PDF-pagina's, niet de nummers die in het boek gedrukt staan.
• Een lange PDF wordt in stukjes van 5 pagina's gelezen. Per pagina moet Dextra antwoorden, ook als er niets op staat. Vergeet hij een pagina, dan vraagt de app het opnieuw.
• Elk stukje wordt daarna een tweede keer nagekeken: ontbrekende formules worden toegevoegd, verkeerd overgenomen formules verbeterd en verzonnen formules geschrapt.
• Lukt een pagina echt niet, dan staat ze met naam in het resultaat ("niet gelezen: pagina ..."). Er wordt niets stil overgeslagen.
• Stuurt u ook uw eigen lijst mee (foto, Word, tekst of getypt in het bericht), dan krijgt elke formule uit het boek een oordeel: juist, ontbreekt of anders. Formules in uw lijst die niet in het boek staan, worden ook gemeld.
• Formules worden als echte wiskunde getoond (KaTeX), ook in gewone antwoorden.
• Word-bestanden (.docx) en lange tekstbestanden (tot 60.000 tekens) worden nu gelezen. Andere bestandstypes geven een duidelijke melding.
• Tijdens het lezen ziet u de voortgang en een Stop-knop. Het scherm blijft aan. Als Gemini niet bereikbaar is (bv. daglimiet), stopt Dextra en zegt welke pagina's nog ontbreken.
• Achter de schermen: nieuw eindpunt /api/doc (altijd JSON, langer nadenken), 12 nieuwe tests voor het opdelen, samenvoegen en nakijken.

## 2026-12-10f

• Geld is nu versleuteld: uw geldoverzicht gaat alleen nog versleuteld naar de server (AES-GCM met een sleutel uit uw wachtwoordzin). De server en Cloudflare kunnen het niet lezen.
• De eerste keer dat u Geld opent, kiest u een wachtwoordzin. Uw bestaande gegevens blijven behouden en worden meteen versleuteld.
• Op elk ander toestel (bv. uw iPhone) geeft u de wachtwoordzin één keer in. Het toestel onthoudt daarna de sleutel, niet de wachtwoordzin. Tot dan staat Geld daar op slot.
• In Instellingen, onder "Geld beveiligen": ziet u of de versleuteling aan staat en kunt u de wachtwoordzin wijzigen. Let op: vergeet u de wachtwoordzin, dan is uw geldoverzicht weg.
• Dextra krijgt in de chat nog steeds een samenvatting van uw budget, berekend op uw toestel.

## 2026-12-10e

• Achter de schermen: het rekenwerk van de studieplanner, het geld, de kledingtip en de stand (serieus, coach, sarcastisch) staat nu apart in één bestand (logic.js). Voor u verandert er niets.
• Automatische tests (42 stuks) controleren dat rekenwerk: sessies voor het examen en in volgorde, volledige herhaling de dag ervoor, doorschuiven van gemiste sessies, dagcapaciteit en "krap", het weekbudget en de overdracht, de drie spaartempo's, de kledingtip bij kou, warmte, regen en wind, en de ochtend- en avondbriefing.
• Bij elke push naar GitHub draaien die tests vanzelf.

## 2026-12-10d

• Achter de schermen: de app is opgesplitst in losse bestanden (opmaak in /css, code per onderdeel in /js: basis, chat, agenda, mail, kluis, taken, weer en kledingtip, widgets, studieplanner, geld, instellingen, meldingen en opstarten). Voor u ziet en werkt alles hetzelfde.
• De service worker bewaart nu een kopie van de app-bestanden. Hij haalt altijd eerst de nieuwste versie op, dus na een update krijgt de iPhone meteen de nieuwe code. Zonder internet opent de app met de laatst bewaarde versie.

## 2026-12-10c

• Kledingtip: Dextra combineert de temperatuur (en gevoelstemperatuur) bij vertrek en terugkomst met regen en wind. Staat in het weervak, in de ochtend- en avondbriefing en in de pushmeldingen. Vertrektijd komt uit de agenda, anders uit Instellingen (standaard 07:30 en 16:30). In Instellingen kiest u fiets, bus of te voet; op de fiets raadt hij bij regen regenkledij aan.
• Studieplanner (nieuw vak Studeren): examen, datum en leerstof ingeven, of een afspraak uit de agenda kiezen. Dextra verdeelt de delen over de dagen ervoor, met een tussentijdse herhaling en een volledige herhaling de dag voor het examen. Houdt rekening met andere examens, schooldagen (90 min) en vrije dagen (180 min). Gemiste sessies schuiven elke dag vanzelf door; "Vandaag lukt niet" verschuift alles van vandaag. Werkt ook via de chat ("plan wiskunde, H1 tot H5, examen op 16 december" en "ik heb H2 gestudeerd"). Examens in de planner zetten de stand automatisch op Serieus.
• Geld (nieuw vak): stappenplan met inkomen, vaste kosten en spaardoel. Dextra rekent drie spaartempo's uit met wat er per week overblijft om uit te geven, en zegt of dat haalbaar is. Daarna: weekbudget met wat er nog over is en hoeveel per dag, uitgaven per categorie, spaardoelen met "op schema" of "achter", te veel uitgegeven vorige week gaat er deels af, wat overblijft kan opzij. Uitgaven ingeven kan ook in de chat ("12 euro aan de cinema"). Knop "Vraag advies aan Dextra" voor persoonlijk budgetadvies.

## 2026-12-10b

• Nauwkeuriger: Dextra gebruikt eerst Gemini 3.5 Flash (in plaats van Flash-Lite) en denkt iets langer na voor hij antwoordt. Lukt Flash niet (bv. daglimiet), dan valt hij 10 minuten terug op Flash-Lite.
• De app nummert de afspraken zelf en geeft per afspraak de weekdag en het aantal dagen tot vandaag mee. Dextra hoeft dus niet meer zelf te tellen of te rekenen.
• Nieuwe regel: juistheid gaat voor humor. Een grap mag geen getal of feit bevatten dat niet gecontroleerd is. Bij een verbetering kijkt hij opnieuw na in plaats van gewoon gelijk te geven.

## 2026-12-10a

• Dextra ziet nu ook de afspraken en examens van de afgelopen 4 weken, niet alleen die van vandaag en later. Vragen over wat al voorbij is kan hij dus beantwoorden.

## 2026-12-08g

• Vloeiender openen en sluiten van schermen (instellingen, mail, agenda...): de animatie bouwt de pagina niet meer bij elk beeldje opnieuw op.

## 2026-12-08f

• Ochtendbriefing: bij de eerste keer openen tussen 6 en 10 uur groot op het scherm in een vak; na Gelezen krimpt ze naar het briefingvak. Eén keer per dag, gesynct tussen toestellen.
• Avondbriefing: tussen 20 en 22 uur compact onder de groet.
• Mailfilters en de keuze iCloud/Gmail worden nu ook gesynct tussen toestellen.

## 2026-12-08e

• Mail: schakelaar Alles / iCloud / Gmail met aantal ongelezen per account; het mailvak op het voorblad volgt de keuze.

## 2026-12-08d

• Mailfilters: in het Mail-scherm zelf namen of adressen toevoegen om te negeren of een ster te geven (bv. 2dehands). Werkt op een deel van de naam of het adres.

## 2026-12-08b

• Mail-agent: leest iCloud en Gmail via IMAP, alleen lezen (mails blijven ongelezen). Mailvak op het voorblad, volledige mails in het Mail-scherm, knop Vraag Dextra om samen te vatten.
• Belangrijke en genegeerde afzenders, mail in de briefing en in de context van de chat.
• Koppelen via Cloudflare-secrets ICLOUD_USER/ICLOUD_PASS en GMAIL_USER/GMAIL_PASS (app-wachtwoorden).

## 2026-12-07

• Dextra is nu een volwaardige assistent: beantwoordt ook algemene vragen uit eigen kennis, niet enkel weer, nieuws en app-info.
• Web zoeken via Google Search (Gemini 2.5, gratis niveau) wanneer actuele info nodig is, met bronnen onder het antwoord.
• Lukt zoeken niet (bv. daglimiet), dan antwoordt Dextra uit eigen kennis en meldt dat eerlijk.

## v1 (27 november 2026)
• Dextra-pagina met chat, nieuws, taken, mail (nog niet gekoppeld), agenda, weer en klok
• Weer-agent: weerbericht en vijfdaagse van Buienradar, neerslag per 5 minuten voor Mol, Geel en Hulshout
• Nieuws-agent: NOS Economie en VRT NWS (gefilterd op economie), altijd met bronlink
• Chat via de Claude API, beveiligd met een PIN
• Opslag over toestellen heen via Workers KV

## 29 november 2026
• Nieuws-agent haalt elke dag om 06:00 (Belgische tijd) artikels op en laat een samenvatting en drie moeilijke woorden maken
• Beginscherm toont het nieuws van vandaag met links
• Nieuws: per artikel een samenvatting van 3 tot 4 zinnen en 3 economische begrippen met uitleg, gebaseerd op de volledige artikeltekst

## 30 november 2026 (b)
• Geheugentab: Dextra stelt voor wat hij onthoudt, u bevestigt, en kan items aanpassen of verwijderen
• Bevestigingsstap voor agenda-items, weekritmes, geheugen en verwijderen
• Deadline watcher: taken krijgen een vervaldatum, toetsen en examens uit de agenda tellen mee, kaart "Let op" op de hoofdpagina
• Ideeënvak en weekendvak "Wat liet u liggen?" op de hoofdpagina
• Belgische schoolvakanties en feestdagen in de agenda, concert op 17 april 2027, vakantiemodus en vakantiestart
• Chatbeheer: app opent in het gesprek van vandaag, berichten verwijderen, antwoorden op een deel van een bericht, chats bewaren met een ster
• Zoekbalk bovenaan over chats, taken, agenda, geheugen, ideeën, spelkluis en nieuws
• Persoonlijkheidsstanden: sarcastisch, serieus en coach, met automatische omschakeling bij toetsen en examens
• Spelideeënkluis met zoeken, spelfiche inlezen en combineren tot een nieuw spel
• Heads-ups op de telefoon via Web Push, met schakelaar per soort, maximaal 3 per dag en stille uren
• Versiecontrole in Instellingen

## 2 december 2026
• Nieuwe chat staat nu rechtsboven de chatbalk op de Dextra-pagina, de losse knop in het menu is weg
• Geheugen zit nu in Instellingen en is geen tab meer
• Weer-agent vergelijkt Buienradar (radar), Open-Meteo (5 modellen) en MET Norway: weer per uur, regenvensters met exacte uren en hoeveel bronnen het eens zijn
• Dextra gebruikt amai en allez niet meer

## 3 december 2026
• Geheugenknop in Instellingen die een apart paneel opent, met de herinneringen gegroepeerd per categorie: Persoonlijk, Mensen, School en examens, Muziek en band, Projecten en ideeën, Voorkeuren en Overig
• In dat paneel: zoeken, toevoegen met categorie (of Auto), aanpassen, verwijderen en verplaatsen naar een andere categorie
• Woordenboek in Instellingen opent nu ook als apart paneel, gegroepeerd in Vakken, Mondelinge examens en Overig, met zoeken, toevoegen, aanpassen, verplaatsen en verwijderen
• De witte schuifbalk onder het weer per uur is weg: pijltjes en slepen vervangen hem. Alle andere schuifbalken hebben nu de kleuren van het thema
• Meldingen: de tekst reist nu versleuteld mee in de push zelf, de app herstelt een verlopen abonnement vanzelf en de testknop toont wat de pushdienst antwoordt
• Ochtendbriefing als melding (weer, agenda, toets of examen, taken) op een tijd naar keuze, standaard 07:00. Tikken op de melding opent de app bij de briefing. Knop "Briefing nu als melding" om het te testen

## 4 december 2026
• Meldingen worden nu altijd met hoge prioriteit verstuurd, zodat de iPhone ze meteen toont en niet pas wanneer de app opent
• De server controleert om de 5 minuten (voorheen 30), dus een melding komt op het uur dat bij het tijdvenster hoort
• Een verlopen abonnement wordt door de service worker zelf hersteld, zonder dat de app open hoeft
• Een melding telt pas als de pushdienst ze aannam, anders probeert de server het 5 minuten later opnieuw
• Ochtendbriefing standaard 06:30 (u staat om 06:20 op), "Al wakker?" standaard rond 06:35 op schooldagen
• Nieuw: avondbriefing om 20:00 (morgen op de agenda, toets of examen, weer van morgen, taken). Instelbaar
• Nieuw: regenmelding als het droog is en de regen binnen 45 minuten begint (Buienradar, per 5 minuten). Schooldagen 06:30 tot 08:00 en 15:45 tot 18:00, vrije dagen 09:00 tot 20:30. Maximaal 2 per dag, 3 uur tussenruimte
• Maximum aantal meldingen per dag standaard 5 en instelbaar (3, 4, 5, 6 of 8)
• Minimaal 20 minuten tussen twee gewone meldingen, zodat ze niet tegelijk binnenkomen
• Instellingen: knop Controle toont wanneer de server voor het laatst keek en wat de pushdienst antwoordde, en een knop Avondbriefing nu
• Vrijdagcheck-up: op vrijdag tussen 17:30 en 20:00 de lijst met ideeën om te kiezen wat Claude dit weekend mag bouwen (niet in vakanties). Zaterdag volgt de gewone herinnering
• Verlopen deadlines krijgen een eigen tekst ("had al af moeten zijn")


## 8 december 2026
• Volledig nieuwe interface: geen tabbladen meer, alles staat op één voorblad met widgets in iPhone-stijl
• Kalenderwidget links en mailwidget rechts van de chatbalk; tik op een widget en die vergroot vloeiend tot het volledige scherm
• Tandwiel rechtsboven voor de instellingen, vergrootglas om te zoeken, klokje voor vorige chats, weerknop met de temperatuur
• Kalender zoals op de iPhone: maandoverzicht, tik op een dag om in te zoomen op een tijdlijn per uur, tik op een activiteit om details te zien en pas dan te verwijderen (met ongedaan maken); nieuwe activiteiten ook wekelijks herhalen
• Onder de chat: spellenkluis, taken en een raster met briefing, Let op, weer, nieuws, ideeën, wereldklok, en in vakanties of weekends een vakantie- en "wat liet u liggen"-widget
• Spellenkluis met zoeken, tags, spel toevoegen of bewerken, spelfiche inlezen en spellen combineren met Dextra
• Chat kan vergroot worden tot volledig scherm
