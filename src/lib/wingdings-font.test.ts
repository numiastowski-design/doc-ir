import { describe, expect, it } from "vitest";

import { isWingdingsFont, WINGDINGS_FONT_TABLE, wingdingsFontText } from "./wingdings-font";

describe("a glyph written in the Wingdings font becomes the character it draws (12/12/2026)", () => {
  it("🔴 the square and the round bullets of 47-GrandSoissons, read as the letters « n » and « l »", () => {
    // FAILS WITH: the module does not exist.
    expect(wingdingsFontText("n")).toBe("◼");
    // N4384 gives U+26AB, an emoji by default in a browser: the round bullet is U+25CF (written bias).
    expect(wingdingsFontText("l")).toBe("\u25CF");
  });

  it("the same codes reached as private-use points U+F06E and U+F06C", () => {
    expect(wingdingsFontText("")).toBe("\u25FC\u25CF");
  });

  it("the space stays a space, and a code with no entry (0x7F) is left as it is", () => {
    expect(wingdingsFontText(" \u007F")).toBe(" \u007F");
  });

  it("a code above 0x7E reached through a text encoding is left as it is (MacRoman 0xA7 is « ß »), its private-use point is not", () => {
    expect(wingdingsFontText("\u00DF\u00A7")).toBe("\u00DF\u00A7");
    expect(wingdingsFontText("\uF0A7")).toBe("\u25AA");
  });

  it("🔴 the table covers the 221 codes N4384 maps, and never gives a private-use point", () => {
    expect(WINGDINGS_FONT_TABLE.size).toBe(221);
    for (const char of WINGDINGS_FONT_TABLE.values())
      for (const unit of char) expect(unit.codePointAt(0)! < 0xe000 || unit.codePointAt(0)! > 0xf8ff).toBe(true);
  });

  it("🔴 the font is Wingdings by its name only: subset prefix, style suffix and the truncated « Wing » allowed", () => {
    for (const name of ["Wingdings", "Wingdings-Regular", "ABCDEF+Wingdings", "Wing", "wingdings,Bold"])
      expect(isWingdingsFont(name)).toBe(true);
    for (const name of [undefined, "Wingdings2", "Wingdings 3", "Wingate", "Webdings", "Arial", "SomeWingdingsLike"])
      expect(isWingdingsFont(name)).toBe(false);
  });
});
