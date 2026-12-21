"""Make the Chinese heading web font (src/fonts/case-heading-tc-<weight>.woff).

The source fonts are far too large for a web page (about 16 MB per weight), so the site ships a subset that
holds only the characters found in the Chinese pages and the shared includes. Run this again whenever Chinese
headings gain characters; a character missing from the subset falls through to Noto Sans TC.

    python tools/subset-heading-font.py <source .otf/.ttf> <weight name, e.g. bold>

The source font is not kept in this repository. The current one is GenSenRounded2 TW
(https://github.com/ButTaiwan/gensen-font, SIL OFL 1.1; licence in src/fonts/). The subset is saved under its
own family name, "Case Heading TC", which is the name css/i18n.css uses.

Needs fontTools (pip install fonttools). Output is WOFF; with the brotli module installed, change FLAVOR to
"woff2" (and the file name and format() in css/i18n.css) for a smaller file.
"""
import glob
import io
import os
import sys

from fontTools import subset
from fontTools.ttLib import TTFont

FAMILY = "Case Heading TC"
FLAVOR = "woff"
SITE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "src")
SOURCES = ("pages/zh/*.njk", "_includes/*.njk")
EXTRA = "，。、；：？！「」『』（）《》〈〉—–…·％＋－／～“”‘’"


def main():
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    source, weight = sys.argv[1], sys.argv[2].lower()

    chars = set(map(chr, range(0x20, 0x7F))) | set(EXTRA)
    for pattern in SOURCES:
        for path in glob.glob(os.path.join(SITE, pattern)):
            chars |= set(io.open(path, encoding="utf-8").read())

    font = TTFont(source)
    cmap = font.getBestCmap()
    unicodes = sorted(ord(c) for c in chars if ord(c) in cmap)
    missing = sorted(c for c in chars if ord(c) > 0x20 and ord(c) not in cmap)

    options = subset.Options()
    options.flavor = FLAVOR
    options.layout_features = ["kern", "locl", "liga", "ccmp", "mark", "mkmk", "palt"]
    options.name_IDs = [0, 1, 2, 3, 4, 6, 13, 14]   # keeps the copyright and licence entries
    options.name_languages = [0x409]
    options.notdef_outline = True
    options.desubroutinize = True
    options.hinting = False
    subsetter = subset.Subsetter(options)
    subsetter.populate(unicodes=unicodes)
    subsetter.subset(font)

    # A subset is a modified copy, so it carries its own name (SIL OFL 1.1, reserved font names).
    original = font["name"].getDebugName(4) or os.path.basename(source)
    label = weight.capitalize()
    postscript = FAMILY.replace(" ", "") + "-" + label
    for record in font["name"].names:
        if record.nameID == 1:
            record.string = FAMILY
        elif record.nameID == 3:
            record.string = "%s %s; subset of %s" % (FAMILY, label, original)
        elif record.nameID == 4:
            record.string = "%s %s" % (FAMILY, label)
        elif record.nameID == 6:
            record.string = postscript
    if "CFF " in font:
        cff = font["CFF "].cff
        cff.fontNames = [postscript]
        top = cff.topDictIndex[0]
        for key in ("FullName", "FamilyName"):
            if hasattr(top, key):
                setattr(top, key, FAMILY)

    out = os.path.join(SITE, "fonts", "case-heading-tc-%s.%s" % (weight, FLAVOR))
    os.makedirs(os.path.dirname(out), exist_ok=True)
    font.flavor = FLAVOR
    font.save(out)
    print("%s: %d characters, %d glyphs, %d bytes" % (os.path.relpath(out, SITE), len(unicodes), font["maxp"].numGlyphs, os.path.getsize(out)))
    if missing:
        print("not in the source font (%d): %s" % (len(missing), " ".join("U+%04X" % ord(c) for c in missing)))


if __name__ == "__main__":
    main()
