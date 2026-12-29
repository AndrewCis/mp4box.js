import { VTTin4Parser } from '../entries/all';

function box(type: string, payload: Array<number>) {
  const size = payload.length + 8;
  return [0, 0, size >> 8, size & 255, ...new TextEncoder().encode(type), ...payload];
}

function cue(text: string) {
  return box('vttc', box('payl', [...new TextEncoder().encode(text)]));
}

describe('VTTin4Parser', () => {
  const parser = new VTTin4Parser();
  const timing = '00:00:01.000 --> 00:00:02.500\r\n';

  it('separates simultaneous cues without adding a trailing separator', () => {
    const data = new Uint8Array([...cue('A\nB'), ...cue('C')]);
    expect(parser.getText(1, 2.5, data)).toBe(timing + 'A\nB\r\n\r\n' + timing + 'C');
  });

  it('keeps cues from adjacent samples out of the selected byte range', () => {
    const first = cue('previous');
    const second = cue('selected');
    const data = new Uint8Array([...first, ...second, ...cue('next')]);
    const sample = data.subarray(first.length, first.length + second.length);
    expect(parser.getText(1, 2.5, sample)).toBe(timing + 'selected');
  });

  it('stops at the end of a view that only contains part of the next cue', () => {
    const first = cue('complete');
    const data = new Uint8Array([...first, ...cue('outside')]);
    const sample = data.subarray(0, first.length + 4);
    expect(parser.getText(1, 2.5, sample)).toBe(timing + 'complete');
  });

  it('decodes the cue payload as UTF-8', () => {
    const data = new Uint8Array(cue('¡Sí! 雨'));
    expect(parser.getText(1, 2.5, data)).toBe(timing + '¡Sí! 雨');
  });

  it('returns an empty string for an empty cue sample', () => {
    expect(parser.getText(1, 2.5, new Uint8Array(box('vtte', [])))).toBe('');
  });
});
