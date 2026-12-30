# Little Typist

A touch-typing game for young children, in English and Indonesian.

**Play it here: https://ianxcode.github.io/little-typist/**

- Starts with finding the bumps on F and J, then adds a few keys per level, with a test to unlock each one.
- Every key and word has a picture and is spoken in both languages.
- Covers the whole keyboard: letters, Shift, punctuation, numbers, Enter, Backspace, and bonus symbol levels.
- Three mini games (pirate battle, lava tower and goblin defense) that use only the keys the player has learned.
- A parents' report card, behind a small sum.

## Play

Use the link above, or run it on your own computer: open `index.html` in a browser, or serve the folder:

    python3 -m http.server 8791

Progress is saved in the browser on that computer. Use "Save a backup" on the parents' page to keep a copy.

## Adding words

Add lines to `js/words.js`, then make the missing pictures and voice clips:

    uv run --with pillow python tools/art.py plan      # sticker sheets for words without a picture
    python tools/make_voice.py                          # records only the new phrases
