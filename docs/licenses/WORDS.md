# BarDrop English rhyme list

The files src/english.json and public/english-rhymes.csv contain the same selection. Each English word occurs once. The second CSV column gives a representative word from the same group. The CSV is sorted by group, then generally by length. The first group starts with cat, mat, sat, rat and hat.

## Sources and changes

- [CMU Pronouncing Dictionary](https://github.com/cmusphinx/cmudict), distributed with the cmudict 1.1.3 Python package. See [CMU terms](CMUdict.txt). The list uses the first listed pronunciation. Each key starts at the final vowel that has primary or secondary stress. It contains all remaining phonemes without stress numbers.
- [word-list 4.1.0](https://github.com/sindresorhus/word-list) by Sindre Sorhus. See [MIT terms](word-list.txt). Only entries that also occur in this spelling list were considered.
- [wordfreq 3.1.1](https://github.com/rspeer/wordfreq) by Robyn Speer supplied the English frequency filter. See [Speer 2022](https://doi.org/10.5281/zenodo.7199437). The threshold was 3.1 on the Zipf scale. The app includes no numeric frequency records.

The selection keeps alphabetic words with 3 to 14 letters. A basic exclusion filter removes some explicit terms. Groups with only one remaining word were removed. The list can still include names, abbreviations, inflections and sensitive words. Accent and stress can affect rhyme quality.

The compilation is shared under [Creative Commons Attribution-ShareAlike 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Retain the source credits and notices. This covers the word data only.

The wordfreq data credits include [Google Books Ngram Viewer](https://books.google.com/ngrams), the [Leeds Internet Corpus](http://corpus.leeds.ac.uk/list.html), [Wikipedia](https://www.wikipedia.org/), [ParaCrawl](https://paracrawl.eu), [OPUS OpenSubtitles](https://opus.nlpl.eu/OpenSubtitles.php), [OpenSubtitles](https://www.opensubtitles.org/) and the freely available [SUBTLEX lists](http://crr.ugent.be/programs-data/subtitle-frequencies) by Marc Brysbaert and colleagues.
