---
title: "Spelled Out: endings that follow the spoken word"
description: "A Turkish ending fits a word as it is said, not as it is spelled. How normalizer-tr checks the ending a writer chose and builds the one the voice says, from Google'a to 650 TL'den."
pubDatetime: 2026-12-21T16:52:02+03:00
tags: [spelled-out, normalizer-tr, text-to-speech, turkish]
ogImage: ./_images/spelled-out-endings-that-follow-the-spoken-word/cover.png
cover: ./_images/spelled-out-endings-that-follow-the-spoken-word/cover.png
coverAlt: "Spelled Out, part 3: Google'a, iPhone'um and ChatGPT'ye, each with an arrow to how it is said in Turkish, gugıla, ayfonum and çet ci pi tiye, with the title Endings that follow the spoken word"
---
_Part 3: why a Turkish ending follows a word as it is said, not as it is spelled_

In October 2026, an issue \[1\] reported that brand names with endings came out letter by letter when `normalizer-tr` was used as the text front end of EMA Lightning, the Turkish voice it was built for. `iPhone'umdan` ("from my iPhone") was read `i pe he o ne e kesme u me de a ne`: every letter said by its Turkish name, the apostrophe said aloud as `kesme`, and the ending spelled out after it. As the report put it, that sounds worse in TTS than leaving the word alone.

`normalizer-tr` now reads it `ayfonumdan`. A Turkish ending is written to fit the word in front of it as that word is said, and with a brand name, what is said is not what is spelled:

| Written | Said |
|---|---|
| `Google'a` ("to Google") | `gugıla` |
| `iPhone'um` ("my iPhone") | `ayfonum` |
| `ChatGPT'ye` ("to ChatGPT") | `çet ci pi tiye` |

Here is one line with all three, spoken by EMA Lightning 1.1.2, first with `normalizer-tr` switched off so that the voice receives the spelling, then as `normalizer-tr` 0.11.0 reads it:

> iPhone'umdan Google'a baktım, ChatGPT'ye de sordum.

"I looked it up on Google from my iPhone, and asked ChatGPT too."

<figure>
  <audio controls preload="none" src="/audio/spelled-out-endings-that-follow-the-spoken-word/brand-line-written.mp3"></audio>
  <figcaption>Without normalizer-tr: the model receives "iphone'umdan google'a baktım, chatgpt'ye de sordum."</figcaption>
</figure>

<figure>
  <audio controls preload="none" src="/audio/spelled-out-endings-that-follow-the-spoken-word/brand-line-normalized.mp3"></audio>
  <figcaption>normalizer-tr: the model receives "ayfonumdan gugıla baktım, çet ci pi tiye de sordum."</figcaption>
</figure>

Fitting every ending to the spoken word is the subject of this post: the sound rules an ending follows, a lexicon entry with two stems, endings that are generated and compared rather than parsed, and the cost of keeping that grammar small. The last section is about what happens when the writer gets the ending wrong.

## How Turkish picks an ending

Two sounds of the word in front decide a Turkish ending, and the spelling rules of the Turkish Language Association \[2, 3, 4\] name the rule for each. The vowel follows the last vowel, by vowel harmony: `büyük ünlü uyumu` for front and back, `küçük ünlü uyumu` for rounding. The consonant follows the last sound, by consonant assimilation (`ünsüz uyumu`, which schools also teach as `ünsüz benzeşmesi`): it becomes `t` after `f`, `s`, `t`, `k`, `ç`, `ş`, `h` or `p`, the sounds Turkish students learn as the phrase `Fıstıkçı Şahap`. And when the word ends in a vowel and the ending starts with one, a `y` goes between them.

The names in the opening follow these rules by sound, not by letter. `Google` ends in `e` on paper, but a Turkish speaker says `gugıl`, and its back vowel `ı` asks for `-a`. The `e` of `iPhone` is silent, so the ending follows the `o` of `fon`, a back, rounded vowel, and becomes `-um`. `ChatGPT` ends in a consonant letter, but its last sound is the vowel of `ti`, so the ending is `-ye`.

Numbers follow the same rules, and for a number written in digits, the word that decides is the last word of the number as it is said. The ending for "in" has four forms:

| Written | Last word said | Ending |
|---|---|---|
| `1919'da` ("in 1919") | `dokuz` ("nine") | `-da` |
| `1920'de` ("in 1920") | `yirmi` ("twenty") | `-de` |
| `1940'ta` ("in 1940") | `kırk` ("forty") | `-ta` |
| `1923'te` ("in 1923") | `üç` ("three") | `-te` |

`1920` and `1940` end in the same digit and take different endings, because they end in different words.

The ending can also change the word it attaches to. `4'ü` ("the four", as an object) is read `dördü`, not `dörtü`, because the final `t` of `dört` softens before a vowel (`ünsüz yumuşaması`), while one-syllable words such as `at` ("horse") usually keep it, as the Turkish Language Association \[5\] notes. Nothing in the digits says which kind of word `4` becomes, so that fact has to come from somewhere other than the written text.

## Two stems in one lexicon entry

A brand name has one reading, and the writer and the voice share it. An abbreviation can have two. `TL`, the Turkish lira, is said by its letters, `te le`, or in full, `Türk lirası`, and both are ordinary Turkish. For `normalizer-tr`, I chose the full form, because it is more explicit for a listener.

That choice has a cost. The museum audio guide from the [first post](https://erdemtuna.dev/posts/spelled-out-from-written-turkish-to-spoken-words/) has a price line, `Öğrenci bileti 650 TL'den 325 TL'ye iner.` ("The student ticket drops from 650 lira to 325 lira."), and its writer fitted the endings `'den` ("from") and `'ye` ("to") to `te le`. Say `Türk lirası` and keep the endings as written, and the voice receives `Türk lirası'den`, which no Turkish speaker says. `normalizer-tr` reads the line as `Öğrenci bileti altı yüz elli Türk lirasından üç yüz yirmi beş Türk lirasına iner.` Both endings changed shape, and each gained an `n` that is not in the written text, because `lirası` already ends in an ending of its own:

<figure>
  <audio controls preload="none" src="/audio/spelled-out-endings-that-follow-the-spoken-word/ticket-line-naive.mp3"></audio>
  <figcaption>Endings left as written: the model receives "öğrenci bileti altı yüz elli türk lirası'den üç yüz yirmi beş türk lirası'ye iner."</figcaption>
</figure>

<figure>
  <audio controls preload="none" src="/audio/spelled-out-endings-that-follow-the-spoken-word/ticket-line-normalized.mp3"></audio>
  <figcaption>normalizer-tr: the model receives "öğrenci bileti altı yüz elli türk lirasından üç yüz yirmi beş türk lirasına iner."</figcaption>
</figure>

The writer is not wrong. Turkish spelling rules prescribe exactly `TL'den`: for an abbreviation written in capitals, the Turkish Language Association \[6\] bases the ending on how its last letter is read, with `TL'nin` among its examples. The voice, however, says `lirası`, whose back vowel would take `-dan`.

So `TL` needs two stems. The written ending is checked against one, and the spoken ending is built on the other. In `normalizer-tr`'s lexicon \[7\], a currency is a `Lexeme` with exactly these fields, abridged here:

```rust
struct Lexeme {
    output: &'static str, // what the voice says
    source: Word,         // the stem the written ending must fit
    target: Word,         // the stem the spoken ending attaches to
}

// TL
Lexeme::distinct(
    "Türk lirası",
    Word::new("le", FrontFlat, Vowel),
    Word::new("lirası", BackFlat, Possessive),
)
```

`₺` uses the same output and target but a different source, `lira`, because a reader says the symbol as a word. Units written in lower case, such as `km`, use one `Word` for both, since their ending follows the full word. The results follow from the two fields:

| Written | Checked against | Read as |
|---|---|---|
| `650 TL'den` | `le` | `altı yüz elli Türk lirasından` |
| `650 ₺'dan` | `lira` | `altı yüz elli Türk lirasından` |
| `650 TL'dan` | `le` | not read: invalid expression |
| `650 TL'si` | `le` | `altı yüz elli Türk lirası` |

`TL'dan` is rejected even though `-dan` is the ending `lirasından` ends with, because the check runs on the source stem. `TL'si` ("its 650 lira") shows the other direction: the written `'si` is valid on `te le`, and on the target stem it merges into the possessive ending `lirası` already has, so nothing is added in speech.

## Generate, then compare

Every word the library can say carries the facts its endings depend on: its vowel class and the kind of sound it ends with. The numerals are declared like this \[7\]:

```rust
Word::new("dört", FrontRound, Softens),
Word::new("kırk", BackFlat, Voiceless),
Word::new("yirmi", FrontFlat, Vowel),
```

To check a written ending, the library does not parse it with a pattern. It generates the ending that the source stem allows for each candidate stage, plural, possession, case, the relative `-ki` and the copula, and strips the generated parts off the written tail. An analysis is valid only when the parts consume the whole tail. The same description then generates the spoken ending on the target stem, softening the stem first when a vowel follows.

The spoken output is never read back. The normalization reference \[8\] states it directly: "Emitted text is never reparsed to infer suffixes." Reading it back would not work. The spelling `dört` does not say that its `t` softens, any more than `at` says that it does not, and the spelling `lirası` does not say that it already carries an ending. The description has to travel with the word from the moment the word is chosen.

Generation can find more than one analysis that fits. `1990'ları` can be the plural plus the accusative, or the plural plus a possessive, and `iPhone'u` can be the accusative or the third-person possessive. The analyses differ in grammar but not in sound: `bin dokuz yüz doksanları`, `ayfonu`. The comparison with the written tail cannot choose between them, so a second comparison runs on sound. The selection code \[7\] gives a plain case ending precedence, then visits every remaining analysis and compares what each would say:

```rust
// Existing successful cases are a specified precedence, not enumeration order.
if let Some(case) = case_inflection(source, suffix) {
    return Ok(Self::case(case));
}
Self::analyses(source, suffix, |form| {
    if selected.is_some_and(|old: Self| {
        !old.realization(target).same_speech(form.realization(target))
    }) {
        ambiguous = true;
    } else {
        selected.get_or_insert(form);
    }
});
```

If every analysis says the same thing, the library returns that reading without choosing a grammatical meaning, and the normalization reference \[8\] documents this for `iPhone'u`. If two analyses would say different things, the span is reported as ambiguous, the same category as the undecided dates in [part 2](https://erdemtuna.dev/posts/spelled-out-what-makes-digits-a-date/). If none fits, it is an invalid expression. For a voice, a grammatical ambiguity only matters when it changes what the listener hears.

## Why the grammar stays small

The ending grammar started with the report from the opening, not with numbers. Besides `iPhone'umdan`, the same issue \[1\] listed `Instagram'a` as rejected, because the library chose the ending by an English-like pronunciation of the name, while, as the report noted, most Turkish writers choose it by `instagram`.

The principle behind both complaints is ordinary Turkish spelling practice: the ending follows the reading, as it does for `TL`. For foreign names written in the Latin alphabet, the language columnist Attila Aşut \[9\] gives the same guidance: `Albert Camus` is said `Alber Kamü`, so its ending is written `Camus'nün`, not `Camus'un`. What no rule settles is how a brand is said in Turkish, and writers do not all say it the same way. So the library's name catalog fixes one reviewed reading per name, documented as a Turkish-readable text alias rather than an official pronunciation \[10\], and checks endings against it. `Instagram'a` and `WhatsApp'tan` are read as `instagrama` and `vatsaptan`. `Instagram'e` and `WhatsApp'ten` are reported, not misread, because they were written for a pronunciation the catalog does not use.

The fix \[11\] added the bounded grammar for those names and made it accept the readings, instead of teaching fallback to repair rejected ones. The obvious alternative was a general Turkish morphological analyzer, such as Zemberek \[12\], a Java toolkit, or TRmorph \[13\], a finite-state analyzer. That option went into a separate research issue \[14\], which lists what an analyzer would have to show before it could become a dependency: licenses that allow its dictionaries and models to be redistributed, offline operation, a Rust integration on the platforms the library supports, latency and memory on malformed suffix-heavy input, and analyses that keep the library's exact source ranges and merge readings that sound the same. The issue is still open.

The question here is also narrower than the one an analyzer answers. An analyzer is built around a dictionary of written stems: it finds the stem and endings of a written word, and some, like TRmorph, can also generate a word from them. In `1923'te` and `650 TL'den`, the stem is not written as a word at all, and in `iPhone'um` it is written but not as it is said. The library already knows it, because it has just read the digits or looked the label or name up in its own lexicon, and it knows both the source and the target stem.

All that is left open is the tail after the apostrophe, and that is a small question. Each stage occurs at most once and in a fixed order, so there are at most 2 × 7 × 6 × 2 × 2 combinations to try, and a tail longer than the longest possible chain, 19 bytes, is rejected before any matching starts. The pull request that introduced the grammar \[11\] describes the matching as working on borrowed suffix fragments of the written text, so a malformed tail costs a bounded number of prefix comparisons, however long it is. A grammar that small can be reviewed line by line and pinned down with regression cases.

The grammar has grown one reviewed stage at a time:

| Release | Added | Example |
|---|---|---|
| 0.5.0 | case endings on approved names | `ChatGPT'ye` → `çet ci pi tiye` |
| 0.6.0 | plural, all six possessives and case on approved names \[11\] | `iPhone'umdan` → `ayfonumdan` |
| 0.7.0 | the same chain, plus `-ki` and the copula, on numbers, percentages and quantities \[15\] | `2026'dakidir` → `iki bin yirmi altıdakidir` |
| 0.9.0 | a single `-lik` on counts, quantities and currencies \[16\] | `100 TL'lik` → `yüz Türk liralık` |

The open issues mark where it stops. Each one names a kind of text the grammar does not reach yet, scoped by what the ending attaches to:

| Not read yet | The ending attaches to | Issue |
|---|---|---|
| `1990'lı yıllarda` | a year, with a derivational ending | \[17\] |
| `14:30'dan` | a clock time | \[18\] |
| `0532 123 45 67'yi` | a phone number | \[19\] |
| `ornek@site.com'a` | an email address | \[20\] |

The issues share one rule. The ending is separated only after the whole thing it attaches to has been validated, so a phone ending waits until the whole phone number is owned, and an email ending until the address is known to be an address. A wrong ending is rejected, not repaired. Until a stage exists, each of these is reported like any other unread span: the default policy keeps it as written, and fallback reads it literally, as `bin dokuz yüz doksan kesme lı yıllarda`.

## Wrong endings, here and elsewhere

When the writer gets the ending wrong, as in `1923'de` for `1923'te` or `Google'e` for `Google'a`, `normalizer-tr` does not fix it. Under the default policy, it leaves the span as written and reports an invalid expression. Under fallback, it reads the span literally and records that it did: `1923'de` becomes `bin dokuz yüz yirmi üç kesme de`, with `kesme` ("apostrophe") said aloud, and `Google'e` is spelled letter by letter, `ge o o ge le e kesme e`. That is the same kind of output the report in the opening complained about, but it is now reserved for endings the spoken word does not allow. Silently changing `de` to `te` would sound better, but the audio would then say something the text does not, and `normalizer-tr` does not do that under any policy.

eSpeak NG \[21\], the open-source speech synthesizer from part 2, makes no such distinction. It reads Turkish endings as separate syllables, so `1923'te` and `1923'de` come out alike, as `bin dokuz yüz yirmi üç te` and `bin dokuz yüz yirmi üç de`. It does not change stems either: `4'ü` becomes `dört ö`. It reads `TL` by its letters, so `650 TL'den` becomes `altı yüz elli te le den`, the other valid reading. NeMo Text Processing \[22\], NVIDIA's normalizer from part 2, applies the same kind of check in one corner of English. Its ordinal grammar \[23\] accepts `st` only after a final `1` that is not part of `11`, and so on for `nd`, `rd` and `th`, so `21st` is read `twenty first` and `21th` is read `twenty one th`, with the ending left over as letters.

Some numbers take no ending at all. The museum audio guide opens with `Rehber kodu 1923` ("guide code 1923"), and `normalizer-tr` reads it as `Rehber kodu bir dokuz iki üç`, one digit at a time. That `1923` is not a year, and the word `kodu` ("code") in front of it is what says so. The [next post](https://erdemtuna.dev/posts/spelled-out-a-sentences-path-through-normalizer-tr/) is about that decision: how the library tells whose number a run of digits is, and what happens when two neighbors claim it.

## References

1. `normalizer-tr`, "Brand pronunciations: possessive/plural suffixes and spelling-harmony suffixes are spelled out letter by letter under `fallback`," issue #4, 2026. [github.com/erdemtuna/normalizer-tr/issues/4](https://github.com/erdemtuna/normalizer-tr/issues/4)
2. Türk Dil Kurumu, "Büyük Ünlü Uyumu," Yazım Kuralları. [tdk.gov.tr](https://tdk.gov.tr/icerik/yazim-kurallari/buyuk-unlu-uyumu/)
3. Türk Dil Kurumu, "Küçük Ünlü Uyumu," Yazım Kuralları. [tdk.gov.tr](https://tdk.gov.tr/icerik/yazim-kurallari/kucuk-unlu-uyumu/)
4. Türk Dil Kurumu, "Ünsüz Uyumu," Yazım Kuralları. [tdk.gov.tr](https://tdk.gov.tr/icerik/yazim-kurallari/unsuz-uyumu/)
5. Türk Dil Kurumu, "Ünsüzlerin Nitelikleri," Yazım Kuralları. [tdk.gov.tr](https://tdk.gov.tr/icerik/yazim-kurallari/unsuzlerin-nitelikleri/)
6. Türk Dil Kurumu, "Kısaltmalar," Yazım Kuralları. [tdk.gov.tr](https://tdk.gov.tr/icerik/yazim-kurallari/kisaltmalar/)
7. `normalizer-tr` source: `src/domain/lexicon.rs`, `src/numerals.rs` and `src/morphology/`. [github.com/erdemtuna/normalizer-tr/tree/main/src](https://github.com/erdemtuna/normalizer-tr/tree/main/src)
8. `normalizer-tr`, "Normalization reference." [github.com/erdemtuna/normalizer-tr/blob/main/docs/normalization.md](https://github.com/erdemtuna/normalizer-tr/blob/main/docs/normalization.md#exact-numbers-and-morphology)
9. A. Aşut, "Yabancı özel adlara getirilen ekler," BirGün, 17 January 2026. [birgun.net](https://www.birgun.net/makale/yabanci-ozel-adlara-getirilen-ekler-684833)
10. `normalizer-tr`, "Normalization reference: approved foreign names." [github.com/erdemtuna/normalizer-tr/blob/main/docs/normalization.md](https://github.com/erdemtuna/normalizer-tr/blob/main/docs/normalization.md#approved-foreign-names)
11. `normalizer-tr`, "Support nominal suffix chains for approved foreign names," pull request #6, 2026. [github.com/erdemtuna/normalizer-tr/pull/6](https://github.com/erdemtuna/normalizer-tr/pull/6)
12. Zemberek NLP, "NLP tools for Turkish." [github.com/ahmetaa/zemberek-nlp](https://github.com/ahmetaa/zemberek-nlp)
13. Ç. Çöltekin, "TRmorph: a finite-state morphological analyzer for Turkish." [github.com/coltekin/TRmorph](https://github.com/coltekin/TRmorph)
14. `normalizer-tr`, "Evaluate general-purpose Turkish morphology dependencies for future normalization coverage," issue #5. [github.com/erdemtuna/normalizer-tr/issues/5](https://github.com/erdemtuna/normalizer-tr/issues/5)
15. `normalizer-tr`, "Expand bounded morphology, temporal notation and address fields," pull request #7, 2026. [github.com/erdemtuna/normalizer-tr/pull/7](https://github.com/erdemtuna/normalizer-tr/pull/7)
16. `normalizer-tr`, "Support -lik on numbers and quantities," issue #21. [github.com/erdemtuna/normalizer-tr/issues/21](https://github.com/erdemtuna/normalizer-tr/issues/21)
17. `normalizer-tr`, "Sayıdan sonraki -li/-lı eki okunmuyor: 1990'lı → 'kesme lı'," issue #82. [github.com/erdemtuna/normalizer-tr/issues/82](https://github.com/erdemtuna/normalizer-tr/issues/82)
18. `normalizer-tr`, "Handle case endings on clocks," issue #20. [github.com/erdemtuna/normalizer-tr/issues/20](https://github.com/erdemtuna/normalizer-tr/issues/20)
19. `normalizer-tr`, "Investigate phone and IBAN suffixes," issue #22. [github.com/erdemtuna/normalizer-tr/issues/22](https://github.com/erdemtuna/normalizer-tr/issues/22)
20. `normalizer-tr`, "Handle suffixes on emails and domains," issue #23. [github.com/erdemtuna/normalizer-tr/issues/23](https://github.com/erdemtuna/normalizer-tr/issues/23)
21. eSpeak NG, version 1.51. [github.com/espeak-ng/espeak-ng](https://github.com/espeak-ng/espeak-ng)
22. NVIDIA, "NeMo Text Processing," version 1.2.0. [github.com/NVIDIA/NeMo-text-processing](https://github.com/NVIDIA/NeMo-text-processing)
23. NeMo Text Processing, English ordinal grammar, `en/taggers/ordinal.py`, r1.2.0. [GitHub](https://github.com/NVIDIA/NeMo-text-processing/blob/r1.2.0/nemo_text_processing/text_normalization/en/taggers/ordinal.py)
