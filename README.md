# Czytnik starych archiwów GG (nieoficjalny)

Nieoficjalna przeglądarka starych rozmów z **Gadu-Gadu 6 i 7** (plik `archives.dat`). Wskazujesz folder, a czytnik pokazuje
wszystkie rozmowy z wyszukiwarką oraz statystyki, kalendarz urodzin wyłapanych z życzeń, ulubione słowa, emotki,
muzykę i linki, które sobie wysyłaliście, galerię obrazków i grę „Kto to napisał?”.

**Wszystko działa na Twoim komputerze. Czytnik nie łączy się z internetem i nigdzie nie wysyła Twoich wiadomości.**

## Jak używać

1. Pobierz plik **`czytnik-gg.html`** ze strony [Releases](../../releases/latest) (albo z głównego folderu repozytorium).
2. Kliknij go dwukrotnie — otworzy się w przeglądarce (Chrome, Edge, Firefox). Nic nie trzeba instalować.
3. Kliknij **Wybierz folder** i wskaż folder Gadu-Gadu albo kopię starego dysku. Czytnik sam znajdzie pliki `archives.dat`.
   Możesz też wybrać sam plik albo przeciągnąć folder na okno.

Odczyt trwa kilka sekund (archiwum z 400 tys. wiadomości: ok. 4 s).

### Gdzie jest archiwum?

GG 6 i GG 7 zapisywały historię w pliku `archives.dat`, w podfolderze nazwanym numerem GG, np.
`Gadu-Gadu\1234567\archives.dat`. Folder Gadu-Gadu bywał w `C:\Program Files\Gadu-Gadu` albo w danych
użytkownika Windows (`Dane aplikacji` / `AppData`). Najprościej wskazać cały folder Gadu-Gadu lub kopię starego dysku.

Nowsze wersje (GG 8 i późniejsze) zapisywały historię w innym formacie — tych czytnik nie obsługuje.

### Udostępnianie jednej rozmowy

Przycisk ze strzałką w nagłówku rozmowy zapisuje **cały czytnik z samą tą rozmową w środku** (z obrazkami) — jeden plik
`czytnik-gg_<numer GG>.html`. Odbiorca klika go dwukrotnie i od razu widzi rozmowę; nie potrzebuje czytnika ani żadnego innego pliku.
To nie jest archiwum Gadu-Gadu — program GG go nie odczyta.

Rozmowa we dwoje jest zapisywana **z punktu widzenia rozmówcy**: to on jest w pliku „Ty” (wiadomości po prawej),
a Ty jesteś jego rozmówcą. Konferencje i SMS-y zostają tak, jak je widzisz.

Plik nie zawiera innych rozmów ani nazw nadanych kontaktom. Treść nie jest szyfrowana — przekazuj go tylko osobie, która może tę rozmowę czytać.

### Nazwy kontaktów

Archiwum zawiera tylko numery GG. Nazwy nadajesz w czytniku (ołówek w nagłówku rozmowy) — zapamiętuje je
Twoja przeglądarka, a przycisk „Pobierz kontakty.txt” zapisze je do pliku. Jeśli obok `archives.dat` leży plik
`kontakty.txt` z liniami `numer=nazwa` (albo eksport listy kontaktów GG), czytnik wczyta go automatycznie.

## Prywatność — i jak ją sprawdzić

- Czytnik to jeden plik HTML. Archiwum czyta przeglądarka, w pamięci Twojego komputera. Nie ma serwera, konta, statystyk odwiedzin ani zewnętrznych czcionek czy skryptów.
- Na początku pliku jest reguła bezpieczeństwa przeglądarki (Content Security Policy), która **zabrania stronie jakichkolwiek połączeń z siecią** (`connect-src 'none'`, `default-src 'none'`). Nawet gdyby w kodzie był błąd, przeglądarka i tak by takie połączenie zablokowała.
- Sprawdzenie: wyłącz internet i otwórz plik — działa tak samo. Albo otwórz narzędzia deweloperskie (F12), kartę **Sieć / Network**, i otwórz archiwum: nie pojawi się żadne zapytanie do internetu.
- Plik `archives.dat` jest tylko czytany, nic w nim nie jest zmieniane.
- Internet jest używany wyłącznie wtedy, gdy **sam klikniesz** link z dawnej rozmowy (albo przycisk „Archiwum”, który otwiera kopię strony w archive.org) — otwiera się on w nowej karcie.
- W pamięci przeglądarki (localStorage) zapisywane są tylko: nadane przez Ciebie nazwy kontaktów, motyw jasny/ciemny i rekord w grze. Treść rozmów nie jest nigdzie zapisywana.

## Dla programistów

```
src/index.html, src/style.css   strona i wygląd (Material Design 3)
src/silnik/                     odczyt archives.dat, eksport rozmowy i analizy — czysty JavaScript, bez dostępu do strony
src/start/                      ekran startowy: wybór folderu, postęp, błędy
src/js/                         widoki aplikacji, uruchamiane po wczytaniu archiwum
build.py                        skleja wszystko w jeden plik czytnik-gg.html
```

Po zmianach w `src/` uruchom `python build.py` (Python 3, bez dodatkowych pakietów) i otwórz `czytnik-gg.html`.

Format `archives.dat` (nagłówek `RC03`) opisany jest w komentarzu na początku `src/silnik/10-archiwum.js`.

Nie wrzucaj do repozytorium własnych archiwów ani list kontaktów — `.gitignore` blokuje typowe nazwy tych plików.

## Zastrzeżenia

- **Projekt nieoficjalny.** Nie jest związany z właścicielem marki Gadu-Gadu, nie jest przez niego wspierany ani zatwierdzony.
  „Gadu-Gadu” i „GG” to oznaczenia należące do ich właściciela; tutaj służą wyłącznie do wskazania, z jakimi plikami program współpracuje.
  Projekt nie używa logo ani grafik Gadu-Gadu i nie zawiera żadnego kodu programu Gadu-Gadu.
- **Format pliku** został odczytany na podstawie samych plików z historią rozmów, wyłącznie po to, by użytkownik mógł otworzyć własne dane.
- **Bez gwarancji.** Program jest darmowy i udostępniony „tak jak jest”. Autor nie odpowiada za jakiekolwiek szkody wynikające z jego używania
  (pełna treść w [LICENSE](LICENSE)). Program jedynie czyta pliki — mimo to przed użyciem warto mieć kopię archiwum.
- **Dane osobowe.** Program nie przesyła ani nie przechowuje danych poza komputerem użytkownika, więc autor nie przetwarza niczyich danych.
  Archiwum zawiera także wiadomości innych osób — otwieraj tylko własne archiwum i nie publikuj cudzych wiadomości bez ich zgody.
  Za to, co robisz z treścią swojego archiwum, odpowiadasz Ty.

Jeśli jesteś właścicielem praw i masz zastrzeżenia do projektu, załóż zgłoszenie (Issues) — odpowiem i wprowadzę zmiany.

## Licencja

[MIT](LICENSE). W skrócie: możesz za darmo używać, kopiować i zmieniać ten program (także komercyjnie), pod warunkiem zachowania
informacji o licencji. Program jest udostępniony bez żadnych gwarancji, a autor nie ponosi odpowiedzialności za skutki jego używania.
Wiążąca jest angielska treść w pliku LICENSE.
