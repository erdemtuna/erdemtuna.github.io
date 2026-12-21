---
title: "Spelled Out: from written Turkish to spoken words"
description: "What a text normalizer does, why Turkish needs its own, and how normalizer-tr started as the text front end for a Turkish voice that reads only letters."
pubDatetime: 2026-12-14T16:27:00+03:00
tags: [spelled-out, normalizer-tr, text-to-speech, turkish]
ogImage: ./_images/spelled-out-from-written-turkish-to-spoken-words/cover.png
cover: ./_images/spelled-out-from-written-turkish-to-spoken-words/cover.png
coverAlt: "Spelled Out, part 1: 1923'te written in digits above its spoken form, bin dokuz yüz yirmi üçte, with the title From written Turkish to spoken words"
---

_Part 1: what happens to written Turkish before a voice model can say it_

A text-to-speech (TTS) system turns written text into audio. Most of what we write can be read aloud as it stands, but not all of it. Numbers, prices, dates, times and abbreviations are written for the eye, and a voice has to say them as words. The part of a TTS system that does this is called a text normalizer.

This is the first post in Spelled Out, a series about [`normalizer-tr`](https://github.com/erdemtuna/normalizer-tr), a text normalizer I maintain for Turkish. Before getting to the library, I want to explain what a text normalizer does, why Turkish needs one of its own, and where `normalizer-tr` fits.

## What a text normalizer does

Sproat and his colleagues \[1\] named the problem in 2001, in a paper that later work still builds on. Real text, they wrote, contains non-standard words: numbers, abbreviations, dates, currency amounts and acronyms. A dictionary usually does not list them, and ordinary letter-to-sound rules do not give their pronunciation. They are also more likely than ordinary words to be ambiguous. Text normalization replaces each of them with the words a speaker would say in that context.

Most systems do this in two steps. The first step finds the tokens that need work and decides what kind of thing each one is: a currency amount, a time, a plain number. These kinds are usually called semiotic classes. The second step writes each token out as words.

![A table with three columns: Written, Class and Spoken. £5 is classified as money and read as "five pounds", with the currency read after the amount. 3:00pm is a time read as "three p m". 1,000 is a cardinal read as "one thousand". 1/4 is highlighted as "date or fraction?" and can be read as "January fourth" or "one quarter", depending on context.](./_images/spelled-out-from-written-turkish-to-spoken-words/inline-1.png)

_English examples of the two steps. Some tokens cannot be classified without the rest of the sentence._

Ebden and Sproat \[2\] describe Kestrel, the text normalizer in Google's TTS system at the time of their 2015 paper, which keeps the two steps separate and implements both as compiled grammars. Zhang and his colleagues \[3\] describe NeMo, NVIDIA's open-source toolkit, which uses the same two steps.

The second step is not always a word-for-word substitution. As Sproat and Jaitly \[4\] point out, `£5` is written with the currency first but said with it last. Bakhturina and her colleagues \[5\] use `1/4` as an example of a token that can be one quarter or the fourth of January, depending on the sentence.

It is tempting today to hand this step to a large language model, or to the voice model itself, but the question is older than LLMs. Sproat and Jaitly \[4\] trained neural networks on a large corpus of written text aligned with its spoken form. The models reached high overall accuracy, but some of their errors "would convey completely the wrong message if such a system were deployed in a speech application." A small grammar-based filter removed many of those errors. In later work, Bakhturina and her colleagues \[5\] let a grammar list the valid readings and a language model choose among them, so the grammar rules out unrecoverable errors while the model resolves context.

One note on the term. In natural language processing, the same term also covers cleaning up noisy text, such as turning social media spellings into standard words. In this series, normalization always means the TTS sense: rewriting written forms as spoken ones. Speech recognition has the opposite task, inverse text normalization, which turns "three p m" back into `3:00pm`. NeMo was first built for that direction \[3\].

## What makes Turkish different

The two steps carry over to any language, but the rules do not. To show what they look like for Turkish, the rest of this post follows one short text: the opening of an imagined museum audio guide. It gives a guide code, three milestones of the early Turkish Republic, the ticket prices and the date the new Turkish alphabet was adopted:

> Rehber kodu 1923. Atatürk 19 Mayıs 1919'da Samsun'a çıktı. TBMM 23 Nisan 1920'de açıldı. Cumhuriyet 29 Ekim 1923'te ilan edildi. Müze bileti 650 TL'dir; öğrenci bileti 650 TL'den 325 TL'ye iner. Yeni Türk alfabesi 01.11.1928'de kabul edildi.

The dates are real; the guide code and the ticket prices are not. Every reading in this post comes from `normalizer-tr` 0.10.0. A few pieces of the guide show what a voice has to say instead of the written form:

| Written            | Spoken Turkish               | Meaning                            |
| ------------------ | ---------------------------- | ---------------------------------- |
| `Rehber kodu 1923` | Rehber kodu bir dokuz iki üç | guide code one nine two three      |
| `1923'te`          | bin dokuz yüz yirmi üçte     | in nineteen twenty-three           |
| `TBMM`             | te be me me                  | Grand National Assembly of Türkiye |
| `650 TL'dir`       | altı yüz elli Türk lirasıdır | is six hundred fifty Turkish lira  |

The same four digits are read in two ways. After `kodu` ("code"), `1923` is an identifier, so it is read one digit at a time. With the ending `'te` ("in"), it is a year. `TBMM` is an initialism that Turkish speakers say letter by letter, using the Turkish names of the letters. `TL` stands for `Türk lirası`, and the ending `'dir` ("is") moves to the spoken word.

Two things make Turkish harder than this table suggests. The first is that Turkish puts much of its grammar into word endings, and a number written in digits takes them too. The guide writes `1919'da` and `1920'de`. Both endings mean "in", but each one has to match the year as it is said: `on dokuz` takes `-da`, and `yirmi` takes `-de`. So a normalizer cannot spell out the year and keep the ending as written. It has to fit the ending to the new last word: `bin dokuz yüz on dokuzda`, `bin dokuz yüz yirmide`. Part 3 of this series is about these endings.

The second is that some written forms have more than one reading, as `1/4` does in English. The guide gives the date the new alphabet was adopted as `01.11.1928`. A Turkish reader sees 1 November 1928. In the month-first order used in the United States, the same digits are 11 January. `normalizer-tr` does not guess silently here. By default, it leaves the date as written and reports it as ambiguous. [Part 2](/posts/spelled-out-what-makes-digits-a-date/) covers what a caller can do with a span like this: keep it as written, reject the text, or let the library choose a reading and record that it did.

## How `normalizer-tr` started

My friend [Canberk Aslan](https://www.linkedin.com/in/canberk-the-programmer/) asked me to support the voice of [EMA Lightning](https://github.com/canberk7/ema-lightning), the Turkish TTS model he was building. That request is how `normalizer-tr` started.

I could have adapted an existing rule set. Instead, I built one around what EMA Lightning needed: a library that runs in the same process as a small offline model, that works the same from Rust, Python and the browser, and that reports what it could not read rather than guessing. Writing it in Rust gave one core for all three. Most of the code was written with AI agents; the architecture, the reading rules and the decisions about what not to guess were mine. I described that way of working in an [earlier post](https://erdemtuna.dev/posts/how-my-ai-assisted-development-practice-evolved/).

EMA Lightning \[6\] is a small Turkish TTS model that runs offline on a GPU or CPU. As of December 2026, its model on Hugging Face \[7\] had more than 200,000 downloads, and the GitHub repository \[6\] had passed 300 stars.

EMA Lightning reads letters, not digits. Its text documentation \[8\] describes the steps every call goes through before the model sees the text. Control characters are cleaned up first. `normalizer-tr` then writes numbers, dates, times, money, units, abbreviations and symbols as spoken Turkish. An alphabet step lowercases the text, simplifies punctuation and drops anything the model cannot read. Finally, the text is split into short pieces for audio synthesis.

![EMA Lightning's text steps from left to right: Clean, Normalize (highlighted, normalizer-tr), Alphabet, Split and Voice model. Below the Normalize step, the input "Cumhuriyet 29 Ekim 1923'te ilan edildi." becomes "Cumhuriyet yirmi dokuz Ekim bin dokuz yüz yirmi üçte ilan edildi."](./_images/spelled-out-from-written-turkish-to-spoken-words/inline-2.png)

_EMA Lightning's text steps, with one line of the guide passing through `normalizer-tr`._

Without normalization, the digits in `29 Ekim 1923'te` would be dropped at the alphabet step, before the model saw the text. With it, the alphabet step receives `yirmi dokuz Ekim bin dokuz yüz yirmi üçte` ("on 29 October 1923"), and only lowercases it.

That position sets the requirements for the library. It has to understand the notation rather than pass it along, because no later step will. Normalization itself is deterministic: the same input always produces the same text, without a speech model or a remote service involved. Decimal and money values are handled exactly rather than as floating-point numbers, and every piece of the output carries the byte range of the original text it came from. A later post in this series is about keeping the Rust core and its Python and WebAssembly packages in agreement.

## Trying it

The [playground](https://erdemtuna.dev/normalizer-tr/) is the quickest way to try this. It runs the same engine locally in the browser and shows which part of the original text produced each part of the spoken output.

![The normalizer-tr playground with the full audio guide as input. All three policies read every line up to the ticket prices, from "Rehber kodu bir dokuz iki üç" to "üç yüz yirmi beş Türk lirasına iner". Preserve keeps 01.11.1928'de as written and reports an ambiguous reading, Reject returns no output, and Fallback reads it as "bir Kasım bin dokuz yüz yirmi sekizde".](./_images/spelled-out-from-written-turkish-to-spoken-words/inline-3.png)

_The audio guide in the playground. Under the default policy, only the last date stays as written._

To use it from Python:

```python
from normalizer_tr import Normalizer

normalizer = Normalizer()
result = normalizer.normalize("Cumhuriyet 29 Ekim 1923'te ilan edildi.")
print(result.normalized_text)
# Cumhuriyet yirmi dokuz Ekim bin dokuz yüz yirmi üçte ilan edildi.
```

It is also available as a Rust crate and an npm package. The [README](https://github.com/erdemtuna/normalizer-tr) lists the supported formats and installation details.

## References

1. R. Sproat, A. W. Black, S. Chen, S. Kumar, M. Ostendorf and C. Richards, "Normalization of non-standard words," _Computer Speech & Language_, vol. 15, no. 3, pp. 287–333, 2001. [PDF](https://www.cs.columbia.edu/~julia/papers/sproatetal01.pdf)
2. P. Ebden and R. Sproat, "The Kestrel TTS text normalization system," _Natural Language Engineering_, vol. 21, no. 3, 2015. [Cambridge Core](https://www.cambridge.org/core/journals/natural-language-engineering/article/abs/kestrel-tts-text-normalization-system/F0C18A3F596B75D83B75C479E23795DA)
3. Y. Zhang, E. Bakhturina, K. Gorman and B. Ginsburg, "NeMo Inverse Text Normalization: From Development to Production," Interspeech 2021, arXiv:2104.05055. [arXiv](https://arxiv.org/abs/2104.05055)
4. R. Sproat and N. Jaitly, "RNN Approaches to Text Normalization: A Challenge," arXiv:1611.00068, 2016. [arXiv](https://arxiv.org/abs/1611.00068)
5. E. Bakhturina, Y. Zhang and B. Ginsburg, "Shallow Fusion of Weighted Finite-State Transducer and Language Model for Text Normalization," Interspeech 2022, doi: [10.21437/Interspeech.2022-11074](https://doi.org/10.21437/Interspeech.2022-11074)
6. EMA Lightning, README. [github.com/canberk7/ema-lightning](https://github.com/canberk7/ema-lightning)
7. EMA Lightning, model on Hugging Face. [huggingface.co/canberkkkkkk/ema-lightning](https://huggingface.co/canberkkkkkk/ema-lightning)
8. EMA Lightning, "Text." [github.com/canberk7/ema-lightning/blob/main/docs/text.md](https://github.com/canberk7/ema-lightning/blob/main/docs/text.md)
