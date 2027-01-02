# Strona Nivert i Nivertype

Statyczna strona aplikacji, po angielsku i polsku. Nie ma kroku budowania:
GitHub Pages serwuje pliki prosto z gałęzi `main`.

- `index.html` — strona główna: tylko perełki i kilka zdań o projekcie
- `funkcje.html` — pełna lista funkcji w czterech grupach
- `instalacja.html` — instrukcja krok po kroku i pytania
- `style.css`, `lang.js`, `motion.js` — wspólne dla wszystkich stron
- `scenes.js` — żywe sceny: balon przed zegarem, pulpit do przestawiania i poprawiana wiadomość
- `404.html` — strona błędu
- `glass.js` — żywe szkło na górze; pogoda na karcie liczy się jak w Nivert (`WeatherGlass.kt`), więc zmiany tam przenoś też tutaj
- `img/` — zrzuty ekranu aplikacji
- `fonts/` — Inter, licencja w `fonts/OFL.txt`

Po każdej zmianie w Nivert lub Nivertype sprawdź, czy strona nadal mówi prawdę:
teksty, zrzuty ekranu i pytania na dole.

## Motyw

Jasny i ciemny, domyślnie jak w telefonie. Kolory są tylko w zmiennych na górze `style.css`, także te w krajobrazach.

## Co gdzie trafia

1. Nowa funkcja trafia do `funkcje.html`, jednym krótkim wierszem w swojej grupie.
2. Na stronie głównej jest najwyżej pięć perełek: trzy Nivert i dwie Nivertype. Nowa wchodzi tylko za starą, a stara zostaje na liście.
3. Poprawki błędów nie trafiają na stronę.
4. Każdy tekst jest po angielsku i po polsku, neutralnie i bez pierwszej osoby.
5. Nagłówek perełki mówi, co się czuje, a nie jak to działa. Każda perełka ma własną scenę, a nie kolejny telefon na tym samym tle.
