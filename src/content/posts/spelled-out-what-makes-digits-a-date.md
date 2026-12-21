---
title: "Spelled Out: what makes digits a date"
description: "Digits shaped like a date are not yet a date. How normalizer-tr decides when 01.11.1928 is a date, what it does when it cannot tell, and why it does not guess by default."
pubDatetime: 2026-12-17T13:07:28+03:00
tags: [spelled-out, normalizer-tr, text-to-speech, turkish]
ogImage: ./_images/spelled-out-what-makes-digits-a-date/cover.png
cover: ./_images/spelled-out-what-makes-digits-a-date/cover.png
coverAlt: "Spelled Out, part 2: the digits 01.11.1928 above three labels, date?, version? and code?, with the title What makes digits a date"
---

_Part 2: why digits shaped like a date are not yet a date, and what a normalizer should do about it_

Start with the digits alone:

> 01.11.1928

A voice could say them in more than one way, and each is ordinary Turkish. As a Turkish date they are `bir Kasım bin dokuz yüz yirmi sekiz` ("1 November 1928"). Written month-first, as in the United States, they are `on bir Ocak bin dokuz yüz yirmi sekiz` ("11 January 1928"). As a version number or a code read out as written, they are `sıfır bir nokta on bir nokta bin dokuz yüz yirmi sekiz` ("zero one dot eleven dot nineteen twenty-eight"), and nothing about that sounds odd. An open-source speech synthesizer that appears later in this post reads them exactly that way. The digits themselves do not say which one is meant.

They come from the last line of the museum audio guide in the [first post](https://erdemtuna.dev/posts/spelled-out-from-written-turkish-to-spoken-words/), the one line `normalizer-tr` did not read:

> Yeni Türk alfabesi 01.11.1928'de kabul edildi.

"The new Turkish alphabet was adopted on 01.11.1928." Before reading on, paste the line into the [playground](https://erdemtuna.dev/normalizer-tr/) and see what each policy does with it.

## A date, or something shaped like one

With the sentence around them, the digits are plainly a date: `bir Kasım bin dokuz yüz yirmi sekizde` ("on 1 November 1928"), the day the alphabet law was adopted. The month-first reading is still a real calendar date, so the natural guess is that the normalizer stops because it cannot tell the two orders apart.

That guess is wrong. `normalizer-tr` reads a dotted date day-first, as Turkish writes it, and never considers the month-first reading. Digits that can only be one date show what does stop it:

> 13.11.1928'de

There is no thirteenth month, so these digits can only mean 13 November 1928. `normalizer-tr` still does not read them. It leaves them as written, just like `01.11.1928'de`, and reports the same issue for both: the expression "requires an explicit supported cue or hint".

What the library is missing, then, is not the order of the date but evidence that the digits are a date at all. Three numbers between two dots have the shape of a date, and a shape is all the text gives. A version number, a section number or a product code can have the same shape. `Sürüm 1.11.1928` ("Version 1.11.1928") is contrived, but nothing in the digits says it is not a version.

A person reading the guide does not have this problem. They know it is a museum guide, they know 1928 is the year of the alphabet reform, and they read the line as a date without noticing that they decided anything. A normalizer receives only the text. It has to find its evidence there or receive it from the caller.

## What counts as evidence

For `normalizer-tr`, evidence is anything that says the digits are a date. Most often it is a word in the text. The library keeps a short, closed list of such words, called cues. With one of them next to the guide's date, the date is read under every policy:

| Written                                                  | Read as                                              |
| -------------------------------------------------------- | ---------------------------------------------------- |
| `01.11.1928 tarihinde` ("on the date 01.11.1928")        | `bir Kasım bin dokuz yüz yirmi sekiz tarihinde`      |
| `01.11.1928 tarihine` ("to the date 01.11.1928")         | `bir Kasım bin dokuz yüz yirmi sekiz tarihine`       |
| `Kuruluş tarihi 01.11.1928` ("Founding date 01.11.1928") | `Kuruluş tarihi bir Kasım bin dokuz yüz yirmi sekiz` |
| `Tarih: 01.11.1928` ("Date: 01.11.1928")                 | `Tarih: bir Kasım bin dokuz yüz yirmi sekiz`         |

A cue has to be on the list and stand right next to the date, so the library does not accept these lines, even though a person would read each one as a date:

| Written                                                                 | Why `normalizer-tr` does not accept it            |
| ----------------------------------------------------------------------- | ------------------------------------------------- |
| `Kuruluş tarihi olarak 01.11.1928` ("as the founding date, 01.11.1928") | Another word sits between `tarihi` and the date.  |
| `01.11.1928 tarihli` ("dated 01.11.1928")                               | `tarihli` is not on its list.                     |
| `01.11.1928 günü` ("on the day 01.11.1928")                             | `günü` is not on its list.                        |
| `01.11.1928 Perşembe` ("01.11.1928, Thursday")                          | A weekday is not on its list, even a correct one. |

These misses are the price of a closed list. Each cue on the list is a reviewed promise: when it stands next to these digits, the digits are a date. A looser rule, such as "any date-like word near a date-like shape", would read all eight lines. It would also read the next line that only looks like a date, and that mistake would not show in the text. It would be a date in the audio that nobody wrote.

Sometimes the way a date is written is evidence enough. A slashed date that starts with a four-digit year, `1928/11/01'de`, is read with no word next to it. A slashed date that starts with the day, `11/01/1928`, is not, because the United States writes its month-first dates with the same slash. Here the two orders really do collide.

The evidence can also come from outside the text. A caller that knows a field holds a date can mark that span with a hint, without changing the text, and the guide's last line is then read as a date under every policy. Speech markup has used the same idea for a long time. SSML, the W3C markup language for speech synthesis, wraps such text in a `say-as` element: `<say-as interpret-as="date" format="dmy">01.11.1928</say-as>`. Burnett and his colleagues \[1\], in the W3C note that defines these values, use `1/2/2004` to show why the order has to be given: without it, the date could be the first of February or the second of January.

## Three ways to handle an undecided span

When neither the text nor the caller supplies evidence, the span stays undecided, and the caller chooses what happens next. `normalizer-tr` offers three policies.

**Preserve**, the default, keeps the span as written. The result is marked incomplete, and an issue records what is unresolved and where it sits in the original text.

**Reject** returns no text at all. A caller who would rather stop than say anything uncertain gets an error for the whole input.

**Fallback** says something anyway. Here it reads the date in the day-first order it is written in and records that reading as an assumption. The result is complete, and the assumption is listed separately from the readings that needed none.

![The guide's last line, "Yeni Türk alfabesi 01.11.1928'de kabul edildi.", under three policies. Preserve, the default, keeps the line as written; complete is false and there is an ambiguous issue. Reject returns no text and an error for the unresolved span. Fallback reads "Yeni Türk alfabesi bir Kasım bin dokuz yüz yirmi sekizde kabul edildi."; complete is true and the assumption is recorded as a preferred date. A note says that with a cue (01.11.1928 tarihinde) or a date hint, all three read the date.](./_images/spelled-out-what-makes-digits-a-date/inline-1.png)

_The same line under the three policies. A cue or a hint removes the difference._

In Python, the three outcomes look like this:

```python
from normalizer_tr import Hint, Normalizer

normalizer = Normalizer()
line = "Yeni Türk alfabesi 01.11.1928'de kabul edildi."

result = normalizer.normalize(line)
print(result.complete)                   # False
print(result.issues[0].category)         # ambiguous

result = normalizer.normalize(line, ambiguity_policy="fallback")
print(result.normalized_text)
# Yeni Türk alfabesi bir Kasım bin dokuz yüz yirmi sekizde kabul edildi.
print(result.fallbacks[0].strategy)      # preferred_date

result = normalizer.normalize(line, hints=(Hint(20, 33, "date"),))
print(result.complete, result.fallbacks) # True ()
```

The hint covers bytes 20 to 33 of the original text, the date and its ending. With it, the reading is no longer an assumption, so nothing is recorded in `fallbacks`.

## What a voice does with each answer

Which policy is right depends on what reads the result next. EMA Lightning, the Turkish TTS model `normalizer-tr` was built for, reads letters, not digits. Its text documentation \[2\] describes the steps between the caller's text and the model: normalization first, then an alphabet step that drops anything the model cannot read. These two clips are the guide's last line spoken by EMA Lightning 1.1.2 with `normalizer-tr` 0.11.0, first under preserve and then under fallback.

<figure>
  <audio controls preload="none" src="/audio/spelled-out-what-makes-digits-a-date/guide-line-preserve.mp3"></audio>
  <figcaption>Preserve: the model receives "yeni türk alfabesi . . 'de kabul edildi."</figcaption>
</figure>

<figure>
  <audio controls preload="none" src="/audio/spelled-out-what-makes-digits-a-date/guide-line-fallback.mp3"></audio>
  <figcaption>Fallback: the model receives "yeni türk alfabesi bir kasım bin dokuz yüz yirmi sekizde kabul edildi."</figcaption>
</figure>

The first clip does not only lose the date. The alphabet step drops the digits but keeps the dots and the ending `'de`, and the model says the ending as a word. In Turkish, `de` after a noun means "too", so the line the listener hears is `yeni Türk alfabesi de kabul edildi` ("the new Turkish alphabet was adopted too"). Under preserve, the library said nothing wrong, and the voice still did.

## How other systems answer

`normalizer-tr` asks for evidence before it reads a date. Other systems do not, and their answers are easy to observe. I ran the guide's last line through two open-source projects. NeMo Text Processing \[3\] is NVIDIA's text normalizer, and I used version 1.2.0 in the deterministic mode it provides for TTS. It has no Turkish grammar, so I used a German translation of the line, since German writes dates in the same dotted day-first form, and an English one. eSpeak NG \[4\] is a long-running open-source speech synthesizer that supports Turkish, so version 1.51 read the original line.

| Written                                                       | System             | Spoken                                                                                                                                                                                |
| ------------------------------------------------------------- | ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Das neue türkische Alphabet wurde am 01.11.1928 angenommen.` | NeMo, German       | `... am erster november neunzehn acht und zwanzig angenommen.` ("... adopted on 1 November 1928")                                                                                     |
| `The new Turkish alphabet was adopted on 01.11.1928.`         | NeMo, English      | `... on january eleventh nineteen twenty eight.`                                                                                                                                      |
| `13/11/1928`                                                  | NeMo, English      | `the thirteenth of november nineteen twenty eight`                                                                                                                                    |
| `Version 1.11.1928`                                           | NeMo, German       | `Version erster november neunzehn acht und zwanzig` ("Version 1 November 1928")                                                                                                       |
| `Version 1.11.1928`                                           | NeMo, English      | `Version january eleventh nineteen twenty eight`                                                                                                                                      |
| `Yeni Türk alfabesi 01.11.1928'de kabul edildi.`              | eSpeak NG, Turkish | `yeni Türk alfabesi sıfır bir nokta on bir nokta bin dokuz yüz yirmi sekiz de kabul edildi` ("the new Turkish alphabet zero one dot eleven dot nineteen twenty-eight de was adopted") |

_eSpeak NG prints phonemes; the last row is their Turkish spelling._

The month-first reading from the start of this post is not hypothetical. NeMo's English grammar reads the same digits as 11 January. Its date grammar \[5\] reads a numeric date month-first and switches to day-first only when the first number cannot be a month, which is why `13/11/1928` becomes the thirteenth of November. The German grammar \[6\] reads dotted dates day-first only. Neither needs a cue, both read the version number as a date, and both return only the spoken text. Nothing in the output says that a reading was chosen. A deterministic normalizer that must always return one string has little room for anything else, and that contract is close to fallback's, without the record of the assumption.

eSpeak NG goes the other way, and it is the synthesizer behind the third reading at the start of this post. It reads every dotted number in Turkish as digits and dots, `sıfır bir nokta on bir nokta`. It does the same with `01.11.1928 tarihinde`, where the cue leaves no doubt. It never says a wrong date, and it never says a right one either.

Both systems settle the question in the grammar, once, for every caller. `normalizer-tr` settles it per span, from evidence in the text or from the caller, and says so when it cannot.

## Where the choice belongs

Separating the readings a text allows from the choice among them is an older idea than this library. Sproat and Jaitly \[7\] trained neural networks to normalize text and found that some of their errors "would convey completely the wrong message if such a system were deployed in a speech application." Bakhturina and her colleagues \[8\] later let a grammar list the valid readings of a span and a language model choose among them, so that the grammar rules out what they call unrecoverable errors while the model resolves the context. NeMo's grammars have a mode for this: when they are not deterministic, they return several candidate readings instead of one \[5\].

`normalizer-tr` keeps the same separation, but the caller makes the choice. The library finds the readings the text supports. When the text supports a reading only if some fact outside it is true, such as "these digits are a date", the library reports that and leaves the decision to whoever knows the fact. A hint supplies the fact. Fallback says the caller will accept the library's preferred assumption.

## Saying something anyway

Fallback was not the first policy meant to give the voice words in every case. [Canberk Aslan](https://www.linkedin.com/in/canberk-the-programmer/) \[9\], who built EMA Lightning, proposed one before it: a policy called Forced. Forced spoke every unresolved span by trying a fixed order of guesses: digits, time, date, ranges, ratio, fraction, telephone, IBAN, money, cardinal, Roman numeral, ordinal and address, and then a literal reading. The result kept the issues and the incomplete status that preserve would report, but the voice had words to say.

The fallback policy that shipped took a different route. As the fallback documentation \[10\] notes, it incorporates parts of Canberk's contribution. The difference is in what decides the reading. In Forced, the reading depends on which kind of thing the span is guessed to be first, so the same span could change its reading if the order of guesses changed. In fallback, the written form decides. Fallback prefers a clear format when the source has one, reads the source as written when it does not, and never repairs what it reads. The dates in this post show each step:

| Written         | Fallback reads                                                     | Recorded as                |
| --------------- | ------------------------------------------------------------------ | -------------------------- |
| `13.11.1928'de` | `on üç Kasım bin dokuz yüz yirmi sekizde`                          | preferred date             |
| `32.11.1928`    | `otuz iki Kasım bin dokuz yüz yirmi sekiz`                         | surface date, invalid form |
| `01.13.1928'de` | `sıfır bir nokta on üç nokta bin dokuz yüz yirmi sekiz kesme de`   | literal, invalid form      |
| `01.11.28'de`   | `sıfır bir nokta on bir nokta yirmi sekiz kesme de`                | literal, invalid form      |
| `11/01/1928`    | `on bir eğik çizgi sıfır bir eğik çizgi bin dokuz yüz yirmi sekiz` | literal                    |

`32.11.1928` has no 32nd day. Fallback reads exactly what is written, `otuz iki Kasım bin dokuz yüz yirmi sekiz` ("the thirty-second of November 1928"), records that it read an invalid date by its surface form, and does not move it to a valid day. `01.13.1928` has no 13th month, and fallback does not invent a month name for it. It reads the digits and the punctuation: `nokta` is "dot", `kesme` is "apostrophe" and `eğik çizgi` is "slash". A two-digit year is not given a century. The slashed day-first date is read character by character, for the reason given earlier. When even a literal reading has no words for a character, fallback reads its Unicode code point.

The status differs from Forced too. Fallback marks the result complete and lists each assumption in `fallbacks`, with the strategy, the reason and the span of the original text it covers. A caller can count those records, log them, or refuse a result that has any.

## Why preserve is the default

The assumptions are recorded, but the voice still says them. Under fallback, `Sürüm 1.11.1928` is read `Sürüm bir Kasım bin dokuz yüz yirmi sekiz` ("Version 1 November 1928"), with a preferred-date record next to it. The record is correct about what happened. It does not make the version number a date.

So neither policy guarantees the right audio. Under preserve, the guide's line comes out as "the alphabet was adopted too". Under fallback, a version number can become a date. The difference is who made the decision and whether it is visible afterwards.

Which of those mistakes is acceptable depends on facts the library never sees. Whoever wrote the museum guide knows that `01.11.1928` is a date and can say so with a hint, and then no policy has to guess. A caller that would rather say nothing than say something uncertain can choose reject. EMA Lightning made the opposite choice and turns fallback on. Its text documentation \[2\] gives the reason: its model cannot read digits, so anything preserve keeps as written is lost, as the first clip showed.

Each of these callers knows something about its text that `normalizer-tr` does not. If the library guessed by default, it would make that choice for every caller, including the ones that knew better. So I made preserve the default: it says nothing it is not sure of, and it hands the unresolved span, and its place in the text, to the caller who can settle it.

One detail in the fallback reading went past without comment. The written `'de` did not stay as it was: it became part of `sekizde`, joined to the last word the voice says. In Turkish that ending has to fit the spoken word, not the digits. `1929'da` is read `bin dokuz yüz yirmi dokuzda`, but `1929'de`, with an ending that does not fit, is not read at all. The [next post](https://erdemtuna.dev/posts/spelled-out-endings-that-follow-the-spoken-word/) is about those endings.

## References

1. D. C. Burnett, P. Baggia, J. Barnett, A. Buyle, E. Eide and L. Van Tichelen, "SSML 1.0 say-as attribute values," W3C Working Group Note, 2005. [w3.org/TR/ssml-sayas](https://www.w3.org/TR/ssml-sayas/)
2. EMA Lightning, "Text." [github.com/canberk7/ema-lightning/blob/main/docs/text.md](https://github.com/canberk7/ema-lightning/blob/main/docs/text.md)
3. NVIDIA, "NeMo Text Processing," version 1.2.0. [github.com/NVIDIA/NeMo-text-processing](https://github.com/NVIDIA/NeMo-text-processing)
4. eSpeak NG, version 1.51. [github.com/espeak-ng/espeak-ng](https://github.com/espeak-ng/espeak-ng)
5. NeMo Text Processing, English date grammar, `en/taggers/date.py`, r1.2.0. [GitHub](https://github.com/NVIDIA/NeMo-text-processing/blob/r1.2.0/nemo_text_processing/text_normalization/en/taggers/date.py)
6. NeMo Text Processing, German date grammar, `de/taggers/date.py`, r1.2.0. [GitHub](https://github.com/NVIDIA/NeMo-text-processing/blob/r1.2.0/nemo_text_processing/text_normalization/de/taggers/date.py)
7. R. Sproat and N. Jaitly, "RNN Approaches to Text Normalization: A Challenge," arXiv:1611.00068, 2016. [arXiv](https://arxiv.org/abs/1611.00068)
8. E. Bakhturina, Y. Zhang and B. Ginsburg, "Shallow Fusion of Weighted Finite-State Transducer and Language Model for Text Normalization," Interspeech 2022, doi: [10.21437/Interspeech.2022-11074](https://doi.org/10.21437/Interspeech.2022-11074)
9. C. Aslan, "Add the Forced ambiguity policy and a shared abbreviation lexicon," `normalizer-tr` pull request #1, 2026. [github.com/erdemtuna/normalizer-tr/pull/1](https://github.com/erdemtuna/normalizer-tr/pull/1)
10. `normalizer-tr`, "Fallback policy." [github.com/erdemtuna/normalizer-tr/blob/main/docs/fallback.md](https://github.com/erdemtuna/normalizer-tr/blob/main/docs/fallback.md)
