import { render, act } from '@testing-library/react';
import { screen, fireEvent } from '@testing-library/dom';
import { describe, it, expect, vi } from 'vitest';
import { BrowserRouter } from 'react-router-dom';
import { JsonFormatter } from '../JsonFormatter';
import { Base64Encoder } from '../Base64Encoder';
import { HashGenerator } from '../HashGenerator';
import { RegexTester } from '../RegexTester';
import { TimestampConverter } from '../TimestampConverter';

vi.mock('@/components/ui/monaco-editor', () => ({
  MonacoEditor: ({
    value,
    onChange,
    readOnly,
  }: {
    value: string;
    onChange?: (value: string | undefined) => void;
    readOnly?: boolean;
  }) => (
    <textarea
      aria-label={readOnly ? 'output' : 'editor'}
      value={value}
      readOnly={readOnly}
      onChange={(event) => onChange?.(event.target.value)}
    />
  ),
}));

const renderWithRouter = (component: React.ReactElement) =>
  render(<BrowserRouter>{component}</BrowserRouter>);

describe('Hash Generator', () => {
  it('hashes empty input (SHA-256 of "")', () => {
    renderWithRouter(<HashGenerator />);
    fireEvent.click(screen.getByRole('button', { name: /generate hash/i }));
    expect(
      screen.getByText('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855')
    ).toBeInTheDocument();
  });

  it('recomputes when the algorithm changes instead of relabeling old output', () => {
    renderWithRouter(<HashGenerator initialValue="hello" />);
    fireEvent.click(screen.getByRole('button', { name: /generate hash/i }));
    fireEvent.click(screen.getByRole('button', { name: /SHA-512/ }));
    expect(screen.getByText('SHA-512 Hash')).toBeInTheDocument();
    expect(screen.getByRole('code').textContent).toHaveLength(128);
  });
});

describe('Base64 Encoder', () => {
  it('clears output and status when switching mode', () => {
    renderWithRouter(<Base64Encoder initialValue="hello world" />);
    const encodeButtons = screen.getAllByRole('button', { name: /^encode$/i });
    fireEvent.click(encodeButtons[encodeButtons.length - 1]);
    expect(screen.getByText(/Encoded successfully/i)).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole('button', { name: /^decode$/i })[0]);
    expect(screen.queryByText(/Decoded successfully/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Encoded successfully/i)).not.toBeInTheDocument();
  });

  it('renders the error with a space after the colon', () => {
    renderWithRouter(<Base64Encoder initialValue="%%%" />);
    fireEvent.click(screen.getAllByRole('button', { name: /^decode$/i })[0]);
    const decodeButtons = screen.getAllByRole('button', { name: /^decode$/i });
    fireEvent.click(decodeButtons[decodeButtons.length - 1]);
    expect(screen.getByText('Error: Invalid Base64 string')).toBeInTheDocument();
  });
});

describe('JSON Formatter', () => {
  it('does not keep the "Minified JSON" heading over an empty output after an error', () => {
    renderWithRouter(<JsonFormatter initialValue='{"a":1}' />);
    fireEvent.click(screen.getByRole('button', { name: /minify/i }));
    expect(screen.getByText('Minified JSON')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('editor'), { target: { value: '{"a":1,}' } });
    fireEvent.click(screen.getByRole('button', { name: /format/i }));
    expect(screen.queryByText('Minified JSON')).not.toBeInTheDocument();
    expect(screen.getByText('Invalid JSON')).toBeInTheDocument();
  });

  it('validates while editing', () => {
    vi.useFakeTimers();
    try {
      renderWithRouter(<JsonFormatter />);
      fireEvent.change(screen.getByLabelText('editor'), { target: { value: '{"a":' } });
      act(() => {
        vi.advanceTimersByTime(300);
      });
      expect(screen.getByText('Invalid JSON')).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('Regex Tester', () => {
  it('clears stale results when the text changes and lists the s flag', () => {
    renderWithRouter(<RegexTester initialValue="a.b" />);
    expect(screen.getByText(/dotAll/)).toBeInTheDocument();
    fireEvent.change(screen.getByDisplayValue('gm'), { target: { value: 'gs' } });
    fireEvent.change(screen.getByLabelText('editor'), { target: { value: 'a\nb' } });
    fireEvent.click(screen.getByRole('button', { name: /test regex/i }));
    expect(screen.getByText('1 match found')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('editor'), { target: { value: 'zzz' } });
    expect(screen.queryByText('1 match found')).not.toBeInTheDocument();
    expect(screen.queryByText('Match details')).not.toBeInTheDocument();
  });

  it('does not inject test text as HTML', () => {
    renderWithRouter(<RegexTester initialValue="img" />);
    fireEvent.change(screen.getByLabelText('editor'), { target: { value: '<img src=x onerror=alert(1)>' } });
    fireEvent.click(screen.getByRole('button', { name: /test regex/i }));
    expect(document.querySelector('img')).toBeNull();
  });
});

describe('Timestamp Converter', () => {
  const selectZone = (zone: string) =>
    fireEvent.change(screen.getByRole('combobox'), { target: { value: zone } });

  it('shows a row for the selected timezone', () => {
    renderWithRouter(<TimestampConverter initialValue="1700000000" />);
    selectZone('Asia/Tokyo');
    fireEvent.click(screen.getByRole('button', { name: /convert/i }));
    expect(screen.getByText('JST (Japan)', { selector: 'div' })).toBeInTheDocument();
    expect(screen.getByText(/^11\/15\/2023, 07:13:20/)).toBeInTheDocument();
  });

  it('parses offset-less dates in the selected timezone', () => {
    renderWithRouter(<TimestampConverter />);
    fireEvent.click(screen.getByRole('button', { name: 'Date String' }));
    selectZone('Asia/Tokyo');
    fireEvent.change(screen.getByRole('textbox'), { target: { value: '2023-11-15 07:13:20' } });
    fireEvent.click(screen.getByRole('button', { name: /convert/i }));
    expect(screen.getByText('1700000000s · 1700000000000ms')).toBeInTheDocument();
  });

  it('clears input, result and error when switching mode', () => {
    renderWithRouter(<TimestampConverter />);
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'abc' } });
    fireEvent.click(screen.getByRole('button', { name: /convert/i }));
    expect(screen.getByText(/Error: Invalid timestamp format/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Date String' }));
    expect(screen.queryByText(/Error:/)).not.toBeInTheDocument();
    expect(screen.getByRole('textbox')).toHaveValue('');
  });
});

describe('Timestamp Converter examples', () => {
  it('switches to Date String mode for a date example', () => {
    renderWithRouter(<TimestampConverter initialValue="2023-10-18T12:34:56Z" />);
    expect(screen.getByText('Date String', { selector: 'label' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /convert/i }));
    expect(screen.getByText('1697632496s · 1697632496000ms')).toBeInTheDocument();
  });
});
