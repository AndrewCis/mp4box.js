import { type Sample, TX3GParser } from '../entries/all';

function parse(text: Array<number>, modifiers: Array<number> = []) {
  const data = new Uint8Array([text.length >> 8, text.length & 255, ...text, ...modifiers]);
  return new TX3GParser().parseSample({ data } as Sample);
}

describe('TX3GParser', () => {
  it('reads UTF-8 up to the byte count and leaves modifiers out of the text', () => {
    const text = '¿Qué tal? 日本語 🎬';
    // A highlight box following the text.
    const highlight = [0, 0, 0, 12, 104, 108, 105, 116, 0, 0, 0, 4];
    expect(parse([...new TextEncoder().encode(text)], highlight)).toBe(text);
  });

  it('honours a UTF-16 byte order mark without including it in the text', () => {
    expect(parse([0xfe, 0xff, 0, 0x41, 0x65, 0xe5])).toBe('A日');
    expect(parse([0xff, 0xfe, 0x41, 0, 0xe5, 0x65])).toBe('A日');
  });

  it('reads the byte count and text relative to the sample', () => {
    const data = new Uint8Array([0, 1, 66, 0, 2, 0xc3, 0xa9]).subarray(3);
    expect(new TX3GParser().parseSample({ data } as Sample)).toBe('é');
  });

  it('does not read past a view that ends inside the length or text', () => {
    const data = new Uint8Array([0, 2, 0xc3, 0xa9]);
    const parser = new TX3GParser();
    expect(parser.parseSample({ data: data.subarray(0, 1) } as Sample)).toBeUndefined();
    expect(parser.parseSample({ data: data.subarray(0, 3) } as Sample)).toBeUndefined();
  });

  it('still handles single-byte and empty samples', () => {
    expect(parse([65])).toBe('A');
    expect(parse([])).toBeUndefined();
  });
});
