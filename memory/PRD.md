# Evidencia kontroly MDP — PRD

## Cieľ
Mobilná aplikácia pre slovenských príslušníkov (polícia/colníci) na evidenciu kontroly motorových dopravných prostriedkov (MDP) v teréne, ktorá na konci služby vygeneruje PDF výkaz a umožní ho zdieľať na služobný email.

## Hlavný flow
1. **Úvodná obrazovka** — voľba dátumu, denná/nočná zmena, mená príslušníkov (default 2, možnosť pridať ďalšieho do 6). Tlačidlo "Začať službu". Zoznam predchádzajúcich služieb.
2. **Obrazovka služby** — sumár (dátum, zmena, príslušníci, počet miest/záznamov). Zoznam miest kontroly. Tlačidlo "Pridať miesto" (modal). Tlačidlo "Vygenerovať a zdieľať PDF".
3. **Obrazovka miesta kontroly** — zoznam kontrolovaných vozidiel. Tlačidlo "Pridať záznam".
4. **Formulár záznamu** — EČV (uppercase), Typ MDP (Osobné auto / Dodávka / Kamión / Autobus), meno+priezvisko vodiča, čas začiatok/koniec (tlačidlo "Teraz"), rozsah kontroly (free text), výsledok (Negatívne / Daňové porušenie / Colné porušenie / Bloková pokuta — farebné), kto zastavil + kto kontroloval (výber zo zoznamu príslušníkov).
5. **PDF výstup** — hlavička s dátumom, zmenou a príslušníkmi; tabuľka záznamov rozdelená podľa miesta kontroly; pätka s podpisovými miestami a poznámkou „podpis a pečiatka" pre každého príslušníka. Zdieľané cez native share (email).

## Backend (FastAPI + MongoDB)
Modely: `Shift`, `Place`, `VehicleRecord` (UUID id, žiadne ObjectId v response).

Endpointy (všetky pod `/api`):
- `POST /shifts`, `GET /shifts`, `GET /shifts/{id}` (s nested places/records), `DELETE /shifts/{id}` (kaskáda)
- `POST /shifts/{id}/places`, `GET /places/{id}`, `DELETE /places/{id}` (kaskáda)
- `POST /places/{id}/records`, `DELETE /records/{id}`

## Frontend (Expo Router, Slovak UI, brutalist design)
- Routes: `app/index.tsx`, `app/shift/[id].tsx`, `app/place/[id].tsx`, `app/record/new.tsx`
- Design: Archetype "Swiss / High-contrast" — ostré okraje (border 2px, žiadne rounded), veľké touch zóny (56–72px), monospace dáta, vysoký kontrast, slate-900 + blue-800 + emerald/red/amber pre výsledky.
- PDF generovanie cez `expo-print` (HTML template, A4 landscape), zdieľanie cez `expo-sharing`.

## Bez autentifikácie
Aplikácia je single-user / per-zariadenie. Žiadne prihlasovanie.

## Smart business enhancement
Predchádzajúce služby sa zobrazujú na úvodnej obrazovke — používateľ sa môže kedykoľvek vrátiť k staršej službe, doplniť záznamy alebo znova exportovať PDF (napr. ak treba duplikát výkazu na neskôr).
