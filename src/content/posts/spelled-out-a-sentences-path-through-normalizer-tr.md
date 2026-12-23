---
title: "Spelled Out: a sentence's path through normalizer-tr"
description: "One SMS line, the same six digits twice: a code read digit by digit and an amount read as a number. How normalizer-tr checks, maps and scans the text, lets one reader own each span, applies the caller's policy and reports where every spoken word came from."
pubDatetime: 2026-12-23T14:54:51+03:00
tags: [spelled-out, normalizer-tr, text-to-speech, turkish]
ogImage: ./_images/spelled-out-a-sentences-path-through-normalizer-tr/cover.png
cover: ./_images/spelled-out-a-sentences-path-through-normalizer-tr/cover.png
coverAlt: "Spelled Out, part 4: the line Kodunuz 482915, tutarınız 482915 TL. with the first 482915 underlined as code and 482915 TL underlined as amount, above the title A sentence's path through normalizer-tr"
---
_Part 4: how one sentence moves through the library, and how it decides who reads each span_

A Turkish bank or shop can send a message like this one:

> Kodunuz 482915, tutarınız 482915 TL.

"Your code is 482915, your amount is 482915 lira." The same six digits appear twice, and a listener expects them read two ways. The code is said one digit at a time, `dört sekiz iki dokuz bir beş` ("four eight two nine one five"), so it can be typed back. The amount is said as a number, `dört yüz seksen iki bin dokuz yüz on beş Türk lirası` ("four hundred eighty-two thousand nine hundred fifteen Turkish lira"). `normalizer-tr` 0.11.0 reads the line exactly that way.

Read every number as a plain number instead, and the code becomes an amount too. These are both versions spoken by EMA Lightning 1.1.2, the Turkish voice `normalizer-tr` was built for:

<figure>
  <audio controls preload="none" src="/audio/spelled-out-a-sentences-path-through-normalizer-tr/sms-line-cardinal.mp3"></audio>
  <figcaption>Every number read as a plain number: the model receives "kodunuz dört yüz seksen iki bin dokuz yüz on beş, tutarınız dört yüz seksen iki bin dokuz yüz on beş türk lirası."</figcaption>
</figure>

<figure>
  <audio controls preload="none" src="/audio/spelled-out-a-sentences-path-through-normalizer-tr/sms-line-normalized.mp3"></audio>
  <figcaption>normalizer-tr: the model receives "kodunuz dört sekiz iki dokuz bir beş, tutarınız dört yüz seksen iki bin dokuz yüz on beş türk lirası."</figcaption>
</figure>

The earlier posts each looked at one decision: whether digits are a date, and which ending a word takes. This one follows the whole line through the library. The [first post](https://erdemtuna.dev/posts/spelled-out-from-written-turkish-to-spoken-words/) described text normalization as two steps: classify each token, then say it. Two terms come up throughout this post. The caller is the program that hands text to `normalizer-tr` and gets the spoken text back, such as EMA Lightning. A reader is the library's own code for one kind of written notation, such as codes, amounts, phone numbers or dates: it looks at a stretch of text and decides whether it is that kind. The library has a reader for each kind of notation it can say, and they do the classifying. One call to `normalize` runs through the function `pipeline::run` \[1\], in eight stages:

![The line "Kodunuz 482915, tutarınız 482915 TL." above eight numbered stages. 1 Check: size and hint limits; empty input and forbidden controls. 2 Map: recognize on an NFC copy; report the caller's byte positions. 3 Scan: tokens; digit runs, phone-like runs and address fields. 4 Detect, highlighted: readers in a fixed order find a span by shape and nearby words; 482915 goes to the identifier reader and 482915 TL to the quantity reader. 5 Validate: check the value and its written ending; the result is a value or a finding. A bracket marks Detect and Validate as one reader call. 6 Resolve: the policy decides what happens to findings (part 2). 7 Say: values become words, with their spoken endings (part 3). 8 Build: spoken text, segments with source ranges and rules, issues.](./_images/spelled-out-a-sentences-path-through-normalizer-tr/inline-1.png)

_One call, eight stages. Detect and Validate happen in the same reader call. Part 2 looked inside Resolve, and part 3 inside Validate and Say._

The sections below follow the opening line through these stages in order. Where the line does not show what a stage does, a second short example does. The last section compares this design with a weighted grammar.

## Before any reader looks

The call starts by checking what it was given. A voice often reads text nobody checked first, such as messages, web pages and user input, so every call has a fixed ceiling on the time and memory it can use. The input may be at most 32 KiB of UTF-8 with at most 256 hints, a call may record at most 4096 candidate spans, and the result may take at most 512 KiB \[2\]. The result has its own limit because spoken text is longer than written text. Under fallback, the 8 bytes of `Google'e` become the 22 bytes of `ge o o ge le e kesme e`, and a 32 KiB input made of that word repeated stops with a limit error instead of growing. Longer text is sent in pieces: EMA Lightning's text front end \[3\] sends at most 8 KiB at a time.

Empty input and control characters are rejected. The Unicode bidirectional controls, such as U+202E, make text display in a different order from the one it is stored in, and a voice reads the stored order, so the listener would hear something other than what the screen shows. `Kodunuz 482915.` with U+202E at the end returns the error `invalid_input`. A caller can also cancel a call or give it a deadline. Every loop checks for both, and the call stops at the next step.

Next, the text is put into one form. The same Turkish letter can be stored in more than one way. `Ş` can be one character, or `S` followed by a separate combining cedilla, and the two look identical on screen. A program that compares the bytes, however, would see two different words, and the cue `Şifreniz` ("your password") would match in one text but not in the other. So the readers never see the caller's text directly. They work on a copy in Unicode normalization form C (NFC), where both spellings become the single character `Ş`, and `Şifreniz 482915.` is read with the code digit by digit either way. The positions in the result still refer to the caller's own text \[4\], so each caller can find the code in what it sent:

![Two callers send Şifreniz 482915. In caller A's text, Ş is one character of 2 bytes, followed by ifreniz and a space (8 bytes), the code 482915 (6 bytes) and a period (1 byte). In caller B's text, S (1 byte) is followed by a combining cedilla (2 bytes), then the same 8, 6 and 1 bytes. The readers see one NFC copy, Şifreniz 482915., the same for both, and find the code in it. Each result points into that caller's own bytes: 482915 is at bytes 10 to 16 for caller A and at bytes 11 to 17 for caller B.](./_images/spelled-out-a-sentences-path-through-normalizer-tr/inline-2.png)

_The readers work on one form of the text. The result points into each caller's own bytes._

Last, before any reader is asked, the scanner splits the text into tokens. For each token, it also records where a run of digits or phone-like groups starting there ends \[5\]:

```rust
pub(super) struct Token<'a> {
    pub(super) range: SourceRange,
    pub(super) text: &'a str,
    pub(super) number_run_end: usize,
    pub(super) phone_run_end: usize,
    pub(super) digit_end: usize,
    // ...
}
```

These ends are computed once. A reader that needs to know where a run stops looks it up instead of walking the run again, so a long line of numbers is not rescanned for every token in it. The same pass marks phone-like runs and address fields before any reader is asked. An address field found here also limits how far a reader may look ahead from an earlier token \[6\], so no reader can reach into the address.

## One owner per span

Detection walks the tokens from left to right \[6\]. At each token, an address field or a hint that starts there is taken first. A hint is a range the caller marks with the kind it should be read as, such as a date or a phone number. Otherwise the readers are asked in a fixed order, and the first one that recognizes something takes the span. Recognizing is two steps in one call: the reader detects a span by its shape and the words around it, then validates what it found. An abridged version of the order \[7\]:

```rust
// products first, then whole electronic addresses, approved names and abbreviations
let priority = electronic::whole(ctx, index)
    .or_else(|| pronunciation::read(ctx, index))
    .or_else(|| lexical::read(ctx, index))
    .or_else(|| electronic::contextual(ctx, index));
// then temporal ranges, identifiers, numbers, quantities and phone-like runs
```

![The opening line as seven token boxes: Kodunuz, 482915, comma, tutarınız, 482915, TL, period. A cursor moves under them from left to right. Grey hops move one token where no reader takes it: Kodunuz, the comma, tutarınız and the period. Red hops jump past a taken span: the identifier reader takes the first 482915, and the quantity reader takes 482915 and TL together. A legend explains that the cursor jumps past a taken span, so no reader sees those tokens again.](./_images/spelled-out-a-sentences-path-through-normalizer-tr/inline-3.png)

_The opening line, token by token. Two readers take spans; the cursor never returns to them._

Taking a span moves the cursor past its end, so whatever a reader took is not offered to the next reader, and no span is read twice. In the opening line, the identifier reader takes the first `482915`, and the quantity reader takes `482915 TL` as one span, number and currency together.

No reader takes `Kodunuz` or `tutarınız`. Most of a line is ordinary words, and they are copied to the output exactly as written, with the same letters, case, spaces and punctuation: `Ankara'dan selamlar.` ("Greetings from Ankara.") comes back unchanged, as one verbatim segment. `normalizer-tr` rewrites only what a reader recognizes: numbers and other notation, and the names and abbreviations in its catalogs. Making the rest readable for a particular voice is left to that voice. EMA Lightning follows normalization with an alphabet step of its own, described in [part 2](https://erdemtuna.dev/posts/spelled-out-what-makes-digits-a-date/), that lowercases the text and drops characters its model cannot read, which is why the audio captions above are in lower case. A word can still change how its neighbor is read without being changed itself: `Kodunuz` makes the number after it a code and stays `Kodunuz`, and written `KODUNUZ` it does the same.

Because the first reader to recognize a span keeps it, the order of the readers is part of the behavior. The contributor guide \[8\] records the cases where it matters, such as processing IBANs before telephone candidates, and some spans are owned as a whole or not at all. In `Bizi 0532 123 45 67 numarasından arayın.` ("Call us on 0532 123 45 67."), the phone number is one segment, not four numbers, and `TR33 0006 1005 1978 6457 8413 26` is one IBAN, read group by group.

A span that is detected but fails validation keeps its owner too. A comment in the readers' source code \[7\] states it in one line: "A matched invalid span seals its source." `0532 123 45 678`, with one digit too many, is still one phone span, reported as an invalid expression under preserve and read digit by digit under fallback. An IBAN carries two check digits, `33` above, computed from the rest of the number with a standard formula (the remainder after a division by 97), so that a mistyped digit can be caught. Change the last digit of that IBAN to `27`, and the span is still one IBAN, but it is reported as unsettled, not read out as if it were a valid account number. In both cases, the number readers that come later in the order never see the groups.

## When digits are a code

The first `482915` is taken by the identifier reader \[9\]. It reads a number one digit at a time only when a reviewed cue word stands in front of it:

```rust
/// A cued identifier code can be this short (`PIN 1234`, `Kod 12345`).
const MIN_DIGITS: usize = 4;
/// A cue may sit this many tokens in front of the number.
const CUE_WINDOW: usize = 3;

fn cue_precedes(ctx: &Context<'_>, index: usize) -> bool {
    // walks back at most CUE_WINDOW tokens (abridged)
        if lexicon::QUANTITY_CUES.contains(&key.as_str()) {
            return false;
        }
        if lexicon::IDENTIFIER_CUES.contains(&key.as_str()) {
            return true;
        }
    // ...
}
```

Here, detecting means finding the cue word. The reader looks back at most three tokens, and a quantity word met on the way, such as `tutar` ("amount") or `ücretiniz` ("your fee"), ends the search before an identifier word can. Validating means counting the digits: a code is 4 to 32 digits in one piece, or three to eight groups of four digits, where the last group may be shorter.

![Three cases for the identifier reader. First: Kodunuz 482915; an arrow looks back from the number to Kodunuz, an identifier word within three tokens; the rule is digits.identifier and the reading is dört sekiz iki dokuz bir beş. Second: Kimlik ücretiniz 250000; the arrow looks back and meets ücretiniz first, a quantity word, so the search ends; the rule is number and the reading is iki yüz elli bin. Third: Kodunuz 250000 TL; 250000 and TL are bracketed together as money, so the identifier reader steps aside; the rule is quantity and the reading is iki yüz elli bin Türk lirası.](./_images/spelled-out-a-sentences-path-through-normalizer-tr/inline-4.png)

_What the identifier reader decides for three numbers after a cue word._

The cue word in front of the first `482915`, `Kodunuz` ("your code"), is on the identifier list, so the number becomes `dört sekiz iki dokuz bir beş`. The second `482915` never gets that far. `482915 TL` is a money span, and before the identifier reader accepts a number, it asks whether a quantity reader would take the same span and steps aside if it would.

The rule came from an issue \[10\] that listed numbers that people write as identifiers but the library read as amounts. `Kargo takip numaranız 7340 1129 58` ("Your parcel tracking number is 7340 1129 58") was read as `yedi bin üç yüz kırk bin yüz yirmi dokuz elli sekiz`, which, as the issue put it, sounds like 73401129. Its pull request \[11\] added the cue list and the digit reading, and it is now read `yedi üç dört sıfır bir bir iki dokuz beş sekiz`.

The list got shorter during review. The issue proposed broad words such as `kart` ("card"), `müşteri` ("customer") and `başvuru` ("application"), and the list in the normalization reference \[12\] now has only explicit field names: `numara` ("number"), `kod` ("code"), `pin`, `şifre` ("password"), `kimlik` ("identity"), `referans`, `iban` and a few more. A generic word such as `başvuru` can stand next to an explicit field but does not make a code on its own. `Başvuru 20261114` is read as a number, `yirmi milyon iki yüz altmış bir bin yüz on dört`, while `Başvuru numaranız 20261114` ("Your application number is 20261114") is read digit by digit.

A review of that pull request \[13\] found the opposite mistake: `Kimlik ücretiniz 250000` ("Your identity card fee is 250000") was read digit by digit, because `kimlik` stood within three words. The fix \[14\] made a short list of quantity forms, such as `ücretiniz`, win over a nearby cue, and the line is read `Kimlik ücretiniz iki yüz elli bin`.

Each of these is a reviewed entry in a closed list, not a guess from the surrounding sentence. A number with no listed word in front of it keeps its number reading, and the list grows one reviewed word at a time.

## What the caller gets back

Nothing is decided when the values are said. The identifier reader returned a sequence of digits and the quantity reader an amount, so the code is said one digit at a time and the amount as a number, with the word tables that [part 3](https://erdemtuna.dev/posts/spelled-out-endings-that-follow-the-spoken-word/) used for endings. The last stage then assembles the result. For the opening line, `normalizer-tr` returns five segments, each with the range of the original input it came from and the rule that produced it:

| Source | Bytes | Rule | Spoken |
|---|---|---|---|
| `Kodunuz ` | 0–8 | `source.verbatim` | `Kodunuz ` |
| `482915` | 8–14 | `digits.identifier` | `dört sekiz iki dokuz bir beş` |
| `, tutarınız ` | 14–28 | `source.verbatim` | `, tutarınız ` |
| `482915 TL` | 28–37 | `quantity` | `dört yüz seksen iki bin dokuz yüz on beş Türk lirası` |
| `.` | 37–38 | `source.verbatim` | `.` |

Every byte of the input belongs to exactly one segment \[1\]. The ordinary words between the read spans become verbatim segments, so joining the spoken text of the segments gives the line the voice receives. The ranges count bytes, not characters: `, tutarınız ` is twelve characters but fourteen bytes, because `ı` takes two. A caller can highlight the code in the message while it is spoken, or line up each segment with its stretch of audio.

Both spans in that line were settled. A reader returns a reading, and a reading is either a settled value or a finding that records why a span could not be settled. What happens to findings is the one choice the caller makes, by passing one of the three policies from [part 2](https://erdemtuna.dev/posts/spelled-out-what-makes-digits-a-date/) with the call. EMA Lightning's front end \[3\] passes fallback:

```python
POLICY = "fallback"
# ...
return self.normalizer.normalize(text, ambiguity_policy=POLICY).normalized_text
```

Inside the library, that choice is used in exactly one place, after every span has been read. The whole step is one match \[15\]:

```rust
pub(crate) fn select(reading: &Reading, policy: AmbiguityPolicy) -> Selected<'_> {
    match reading {
        Reading::Resolved(value) => Selected::Primary(value),
        Reading::Unresolved(finding) => match policy {
            AmbiguityPolicy::Preserve | AmbiguityPolicy::Reject => Selected::Preserved(finding),
            AmbiguityPolicy::Fallback => Selected::Fallback(finding),
        },
    }
}
```

A value passes through untouched, and only a finding depends on the policy. A reader never knows which policy the caller chose. A bank message with a due date shows what that means:

> Kodunuz 482915, son ödeme 25.12.2026.

"Your code is 482915, due 25.12.2026." The code is a value. The date is not: as part 2 showed, digits shaped like a date need a cue word, and `son ödeme` ("due") is not one of them. The same line under the three policies, with what each call returns in the comments:

```rust
let line = "Kodunuz 482915, son ödeme 25.12.2026.";
// The code is a value. The date, bytes 27..37, is a finding: no cue word in front of it.
let options = |policy| NormalizeOptions::default().with_ambiguity_policy(policy);

normalizer.normalize(line, &options(AmbiguityPolicy::Preserve));
// Ok: "Kodunuz dört sekiz iki dokuz bir beş, son ödeme 25.12.2026."
// The date is a source.unresolved segment, kept as written, with an Ambiguous issue
// at 27..37. complete() is false.

normalizer.normalize(line, &options(AmbiguityPolicy::Reject));
// Err(Unresolved([Issue { range: 27..37, category: Ambiguous, .. }]))
// The result is assembled only if no issue was recorded, so the caller gets the issue instead.

normalizer.normalize(line, &options(AmbiguityPolicy::Fallback));
// Ok: "Kodunuz dört sekiz iki dokuz bir beş, son ödeme yirmi beş Aralık iki bin yirmi altı."
// The date is a source.fallback segment, and a FallbackDiagnostic at 27..37 records the
// assumption: PreferredDate. complete() is true.
```

The code in the message is read the same way under every policy, and only the date changes. Add the cue `tarihi` ("date") after `son ödeme`, and the date becomes a value as well: all three policies then return the same line, with the date as a `date.gregorian` segment read `yirmi beş Aralık iki bin yirmi altı`. The policy decides what the library does with the spans it could not settle. It never changes a span it did settle.

## Ordered readers and weighted paths

Every normalizer has to answer the question this post kept coming back to: when a span could be read as more than one kind, which reading wins? In `normalizer-tr`, the answer is the order of the readers and the cue words in front of the span. NeMo Text Processing \[16\], NVIDIA's normalizer that appeared in parts 2 and 3, answers it with weights. Its English tagger \[17\] does not ask its classes one after another. It joins all of them into one weighted grammar, and each class carries a number that makes its reading cheaper or costlier than the others:

```python
classify = (
    pynutil.add_weight(whitelist_graph, 1.01)
    | pynutil.add_weight(time_graph, 1.1)
    | pynutil.add_weight(date_graph, 1.09)
    | pynutil.add_weight(cardinal_graph, 1.1)
    | pynutil.add_weight(telephone_graph, 1.1)
    | pynutil.add_weight(serial_graph, 1.12)  # should be higher than the rest of the classes
    # ...
)
```

Every class that can match a token offers its reading with a cost, and the normalizer \[18\] keeps the cheapest one. The weights are fixed numbers, and none of them looks at the words around the token. The same sentence in English and in Turkish shows what that means:

![Two cards. NeMo 1.2.0, English: "Ankara's population is 482915, your code is 482915." After "population" and after "your code", the number is tagged cardinal and spoken "four eight two nine one five". normalizer-tr 0.11.0, Turkish: "Ankara'nın nüfusu 482915, kodunuz 482915." ("Ankara's population is 482915, your code is 482915."). After "nüfusu" (population), the reading is number, spoken "dört yüz seksen iki bin dokuz yüz on beş" (four hundred eighty-two thousand nine hundred fifteen). After "kodunuz" (your code), it is digits.identifier, spoken "dört sekiz iki dokuz bir beş" (four eight two nine one five).](./_images/spelled-out-a-sentences-path-through-normalizer-tr/inline-5.png)

_NeMo's class depends on the digits alone. normalizer-tr's depends on the word in front of them._

NeMo gives both numbers the same class and the same words, so the population is read like a code. A four-digit number is read the same way in both places too, but as a year: `Your code is 1234, the population became 1234.` becomes `twelve thirty four` twice. `normalizer-tr` reads `Kodunuz 1234, nüfus 1234 oldu.` ("Your code is 1234, the population became 1234.") as `bir iki üç dört` and `bin iki yüz otuz dört`: a code, then a number.

`normalizer-tr` fixes the order in code instead of in weights, and lets the word in front of a number change its reading when that word is on a reviewed list. The cost is that the order has to be maintained by hand. A new reader needs a place in the chain, a rule for what it may not take from the readers around it, and tests that prove it does not take it. The repository's own guide \[8\] lists those boundaries reader by reader, and the shared test fixtures fix the expected result of each one. What the design gives in return is that every decision can be traced: the segment says which rule read the span, and the reader order in the source shows why that reader got there first.

Weighted grammars have their own answer to the problem. As the [first post](https://erdemtuna.dev/posts/spelled-out-from-written-turkish-to-spoken-words/) described, Bakhturina and her colleagues \[19\] let the grammar list its candidate readings and a language model choose among them. `normalizer-tr` keeps the choice in reviewed rules and reports what they cannot settle, and the next post is about what it means to promise those readings across releases.

## References

1. `normalizer-tr` source, `src/pipeline.rs`. [github.com/erdemtuna/normalizer-tr/blob/main/src/pipeline.rs](https://github.com/erdemtuna/normalizer-tr/blob/main/src/pipeline.rs)
2. `normalizer-tr`, "Normalization reference: hints, coordinates and errors." [github.com/erdemtuna/normalizer-tr/blob/main/docs/normalization.md](https://github.com/erdemtuna/normalizer-tr/blob/main/docs/normalization.md#hints-coordinates-and-errors)
3. EMA Lightning source, `src/ema_lightning/frontend.py`. [github.com/canberk7/ema-lightning/blob/main/src/ema_lightning/frontend.py](https://github.com/canberk7/ema-lightning/blob/main/src/ema_lightning/frontend.py)
4. `normalizer-tr` source, `src/source_map.rs`. [github.com/erdemtuna/normalizer-tr/blob/main/src/source_map.rs](https://github.com/erdemtuna/normalizer-tr/blob/main/src/source_map.rs)
5. `normalizer-tr` source, `src/classify/scan/mod.rs`. [github.com/erdemtuna/normalizer-tr/blob/main/src/classify/scan/mod.rs](https://github.com/erdemtuna/normalizer-tr/blob/main/src/classify/scan/mod.rs)
6. `normalizer-tr` source, `src/classify/mod.rs`. [github.com/erdemtuna/normalizer-tr/blob/main/src/classify/mod.rs](https://github.com/erdemtuna/normalizer-tr/blob/main/src/classify/mod.rs)
7. `normalizer-tr` source, `src/classify/readers/mod.rs`. [github.com/erdemtuna/normalizer-tr/blob/main/src/classify/readers/mod.rs](https://github.com/erdemtuna/normalizer-tr/blob/main/src/classify/readers/mod.rs)
8. `normalizer-tr`, "Contributing: code layout." [github.com/erdemtuna/normalizer-tr/blob/main/CONTRIBUTING.md](https://github.com/erdemtuna/normalizer-tr/blob/main/CONTRIBUTING.md#code-layout)
9. `normalizer-tr` source, `src/classify/readers/identifiers/digits.rs`. [github.com/erdemtuna/normalizer-tr/blob/main/src/classify/readers/identifiers/digits.rs](https://github.com/erdemtuna/normalizer-tr/blob/main/src/classify/readers/identifiers/digits.rs)
10. `normalizer-tr`, "Read identifier digits one by one," issue #77, 2026. [github.com/erdemtuna/normalizer-tr/issues/77](https://github.com/erdemtuna/normalizer-tr/issues/77)
11. `normalizer-tr`, "feat(identifiers): read identifier digits one by one," pull request #78, 2026. [github.com/erdemtuna/normalizer-tr/pull/78](https://github.com/erdemtuna/normalizer-tr/pull/78)
12. `normalizer-tr`, "Normalization reference: identifier digits." [github.com/erdemtuna/normalizer-tr/blob/main/docs/normalization.md](https://github.com/erdemtuna/normalizer-tr/blob/main/docs/normalization.md#identifier-digits)
13. `normalizer-tr`, "Preserve quantity readings after inflected fee, amount and count words," issue #88, 2026. [github.com/erdemtuna/normalizer-tr/issues/88](https://github.com/erdemtuna/normalizer-tr/issues/88)
14. `normalizer-tr`, "Preserve cardinal readings after inflected quantity cues," pull request #90, 2026. [github.com/erdemtuna/normalizer-tr/pull/90](https://github.com/erdemtuna/normalizer-tr/pull/90)
15. `normalizer-tr` source, `src/resolution/mod.rs`. [github.com/erdemtuna/normalizer-tr/blob/main/src/resolution/mod.rs](https://github.com/erdemtuna/normalizer-tr/blob/main/src/resolution/mod.rs)
16. NVIDIA, "NeMo Text Processing," version 1.2.0. [github.com/NVIDIA/NeMo-text-processing](https://github.com/NVIDIA/NeMo-text-processing)
17. NeMo Text Processing, English tagger, `en/taggers/tokenize_and_classify.py`, r1.2.0. [GitHub](https://github.com/NVIDIA/NeMo-text-processing/blob/r1.2.0/nemo_text_processing/text_normalization/en/taggers/tokenize_and_classify.py)
18. NeMo Text Processing, `text_normalization/normalize.py`, r1.2.0. [GitHub](https://github.com/NVIDIA/NeMo-text-processing/blob/r1.2.0/nemo_text_processing/text_normalization/normalize.py)
19. E. Bakhturina, Y. Zhang and B. Ginsburg, "Shallow Fusion of Weighted Finite-State Transducer and Language Model for Text Normalization," Interspeech 2022, doi: [10.21437/Interspeech.2022-11074](https://doi.org/10.21437/Interspeech.2022-11074)
