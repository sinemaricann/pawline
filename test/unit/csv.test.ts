import { describe, expect, it } from 'vitest';
import { toCsv } from '../../apps/web/src/lib/csv';

describe('toCsv', () => {
  it('separates cells with semicolons and rows with CRLF', () => {
    expect(toCsv(['A', 'B'], [['x', 'y']])).toBe('A;B\r\nx;y');
  });

  it('quotes separators, quotes and line breaks', () => {
    expect(toCsv(['A'], [['a;b'], ['say "hi"'], ['line\nbreak']])).toBe(
      'A\r\n"a;b"\r\n"say ""hi"""\r\n"line\nbreak"',
    );
  });

  it('writes numbers with a decimal comma and leaves missing values empty', () => {
    expect(toCsv(['A', 'B', 'C'], [[1234.5, null, undefined]])).toBe('A;B;C\r\n1234,5;;');
  });
});
