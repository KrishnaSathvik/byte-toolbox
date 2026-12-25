import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Base64Tool from './Base64Tool';
import HashGenerator from './HashGenerator';
import JsonFormatter from './JsonFormatter';
import RegexTester from './RegexTester';
import TimestampConverter from './TimestampConverter';
import UuidGenerator from './UuidGenerator';

const type = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const region = (name: string) => screen.getByRole('region', { name });
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));

const writeText = vi.fn(async () => {});
beforeEach(() => {
  writeText.mockClear();
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
});
afterEach(cleanup);

describe('JSON formatter', () => {
  it('formats while typing, and minifies', () => {
    render(<JsonFormatter />);
    type('JSON input', '{"a":[1]}');
    expect(region('Formatted JSON').textContent).toBe('{\n  "a": [\n    1\n  ]\n}');
    fireEvent.click(screen.getByLabelText('Minify'));
    expect(region('Formatted JSON').textContent).toBe('{"a":[1]}');
  });

  it('shows the place of an error and moves the cursor to it', () => {
    render(<JsonFormatter />);
    type('JSON input', '{\n  "a": 1,\n}');
    expect(screen.getByRole('alert')).toHaveTextContent('Line 2, column 9');
    expect(screen.queryByRole('region')).toBeNull();
    press('Go to the error');
    const field = screen.getByLabelText<HTMLTextAreaElement>('JSON input');
    expect(field).toHaveFocus();
    expect(field.value[field.selectionStart]).toBe(',');
  });

  it('copies the result and says so', async () => {
    render(<JsonFormatter />);
    type('JSON input', '[1,2]');
    press('Copy result');
    expect(writeText).toHaveBeenCalledWith('[\n  1,\n  2\n]');
    expect(await screen.findByText('Copied')).toBeInTheDocument();
  });

  it('never runs markup from the input', () => {
    render(<JsonFormatter />);
    type('JSON input', '{"a":"<img src=x onerror=alert(1)>"}');
    expect(document.querySelector('img')).toBeNull();
  });
});

describe('Base64', () => {
  it('encodes and carries the result into decode', () => {
    render(<Base64Tool />);
    type('Text to encode', 'Hello 👋');
    expect(region('Base64 result')).toHaveTextContent('SGVsbG8g8J+Riw==');
    fireEvent.click(screen.getByLabelText('Decode'));
    expect(screen.getByLabelText('Base64 to decode')).toHaveValue('SGVsbG8g8J+Riw==');
    expect(region('Decoded text')).toHaveTextContent('Hello 👋');
  });

  it('drops the unsafe characters when URL-safe is on', () => {
    render(<Base64Tool />);
    type('Text to encode', '>>>???');
    expect(region('Base64 result')).toHaveTextContent('Pj4+Pz8/');
    fireEvent.click(screen.getByLabelText('URL-safe'));
    expect(region('Base64 result')).toHaveTextContent('Pj4-Pz8_');
  });

  it('explains bad input, and offers binary results as a file', () => {
    render(<Base64Tool />);
    fireEvent.click(screen.getByLabelText('Decode'));
    type('Base64 to decode', 'not base64!');
    expect(screen.getByRole('alert')).toHaveTextContent('"!" is not a Base64 character');
    type('Base64 to decode', 'iVBORw==');
    expect(screen.getByText('This decodes to a file, not text')).toBeInTheDocument();
  });
});

describe('Hash generator', () => {
  const ABC = 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad';

  it('starts with the hash of empty input and follows typing', async () => {
    render(<HashGenerator />);
    expect(screen.getByTestId('MD5')).toHaveTextContent('d41d8cd98f00b204e9800998ecf8427e');
    type('Text to hash', 'abc');
    await waitFor(() => expect(screen.getByTestId('SHA-256')).toHaveTextContent(ABC));
    expect(screen.getByTestId('MD5')).toHaveTextContent('900150983cd24fb0d6963f7d28e17f72');
    fireEvent.click(screen.getByLabelText('Upper case'));
    expect(screen.getByTestId('SHA-256')).toHaveTextContent(ABC.toUpperCase());
  });

  it('hashes the bytes of a file, not its text', async () => {
    const { container } = render(<HashGenerator />);
    const file = new File([new Uint8Array([0xff, 0x00, 0x80])], 'photo.bin');
    file.arrayBuffer = async () => new Uint8Array([0xff, 0x00, 0x80]).buffer;
    fireEvent.change(container.querySelector('input[type=file]')!, { target: { files: [file] } });
    await waitFor(() => expect(screen.getByTestId('MD5')).toHaveTextContent('60cdccd4000580a3c394b8ad6ea9b899'));
    expect(screen.getByText('photo.bin')).toBeInTheDocument();
  });

  it('says whether a checksum matches', async () => {
    render(<HashGenerator />);
    type('Text to hash', 'abc');
    await waitFor(() => expect(screen.getByTestId('SHA-256')).toHaveTextContent(ABC));
    type('Compare with a checksum', `${ABC}  file.zip`);
    expect(screen.getByRole('status')).toHaveTextContent('It matches the SHA-256.');
    type('Compare with a checksum', ABC.replace('b', 'c'));
    expect(screen.getByRole('status')).toHaveTextContent('It does not match. This looks like a SHA-256');
  });
});

describe('UUID generator', () => {
  const ids = () => within(screen.getByRole('list')).getAllByRole('listitem').map((item) => item.querySelector('code')!.textContent!);

  it('changes the format without changing the IDs', () => {
    render(<UuidGenerator />);
    const before = ids();
    expect(before).toHaveLength(5);
    fireEvent.click(screen.getByLabelText('No hyphens'));
    fireEvent.click(screen.getByLabelText('Upper case'));
    expect(ids()).toEqual(before.map((id) => id.replace(/-/g, '').toUpperCase()));
  });

  it('makes as many as asked, up to the limit', () => {
    render(<UuidGenerator />);
    type('How many', '5000');
    press('Generate');
    expect(ids()).toHaveLength(1000);
    expect(screen.getByLabelText('How many')).toHaveValue(1000);
  });
});

describe('Regex tester', () => {
  it('marks matches and shows groups', () => {
    render(<RegexTester />);
    type('Regular expression', '(?<key>\\w+)=(\\d+)');
    type('Test text', 'a=1 <b>x</b> b=22');
    expect([...document.querySelectorAll('mark')].map((mark) => mark.textContent)).toEqual(['a=1', 'b=22']);
    expect(region('Highlighted matches').textContent).toBe('a=1 <b>x</b> b=22');
    expect(region('Highlighted matches').querySelector('b')).toBeNull();
    expect(screen.getAllByText('key')).toHaveLength(2);
    expect(screen.getByText('2 matches')).toBeInTheDocument();
  });

  it('clears old matches when the pattern breaks', () => {
    render(<RegexTester />);
    type('Test text', 'aaa');
    type('Regular expression', 'a');
    expect(document.querySelectorAll('mark')).toHaveLength(3);
    type('Regular expression', 'a(');
    expect(document.querySelectorAll('mark')).toHaveLength(0);
    expect(screen.getByRole('alert')).toBeInTheDocument();
  });

  it('applies a flag at once', () => {
    render(<RegexTester />);
    type('Test text', 'A a');
    type('Regular expression', 'a');
    expect(document.querySelectorAll('mark')).toHaveLength(1);
    fireEvent.click(screen.getByLabelText('i ignore case'));
    expect(document.querySelectorAll('mark')).toHaveLength(2);
  });
});

describe('Timestamp converter', () => {
  it('converts a timestamp', () => {
    render(<TimestampConverter />);
    type('Timestamp or date', '1700000000');
    expect(screen.getByText('2023-11-14T22:13:20.000Z')).toBeInTheDocument();
    expect(screen.getByText('Read as seconds')).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('Milliseconds'));
    expect(screen.getByText('1970-01-20T16:13:20.000Z')).toBeInTheDocument();
  });

  it('reads a date in the chosen zone and shows that zone', () => {
    render(<TimestampConverter />);
    fireEvent.change(screen.getByLabelText('Time zone'), { target: { value: 'Asia/Tokyo' } });
    type('Timestamp or date', '2023-11-15 07:13:20');
    expect(screen.getByText('1700000000', { selector: 'dd code' })).toBeInTheDocument();
    expect(screen.getByText('Asia/Tokyo', { selector: 'dt' })).toBeInTheDocument();
  });

  it('explains input it cannot read', () => {
    render(<TimestampConverter />);
    type('Timestamp or date', 'banana');
    expect(screen.getByRole('alert')).toHaveTextContent('This does not look like a date');
    type('Timestamp or date', '99999999999999999999');
    expect(screen.getByRole('alert')).toHaveTextContent('outside the range');
  });

  it('keeps the clock running', () => {
    vi.useFakeTimers({ now: 1_700_000_000_000 });
    try {
      render(<TimestampConverter />);
      expect(screen.getByTestId('now')).toHaveTextContent('1700000000');
      act(() => vi.advanceTimersByTime(3000));
      expect(screen.getByTestId('now')).toHaveTextContent('1700000003');
    } finally {
      vi.useRealTimers();
    }
  });
});
