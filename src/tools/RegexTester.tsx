import { useEffect, useRef, useState, type ReactNode } from 'react';
import { MAX_MATCHES, runRegex, type RegexMatch, type RegexResult } from '@/lib/regex';
import { Button, Panel, TextInput, count } from './shared';

const TIME_LIMIT = 1000;

const FLAGS = [
  { flag: 'g', label: 'all matches' },
  { flag: 'i', label: 'ignore case' },
  { flag: 'm', label: '^ and $ per line' },
  { flag: 's', label: '. matches newlines' },
  { flag: 'u', label: 'unicode' },
  { flag: 'y', label: 'sticky' },
];

const PATTERNS = [
  { name: 'Dates', pattern: '(?<year>\\d{4})-(?<month>\\d{2})-(?<day>\\d{2})', flags: 'g', text: 'Released 2026-03-14, patched 2026-04-02.\nNot a date: 2026-3-1' },
  { name: 'Email', pattern: '[\\w.+-]+@[\\w-]+(?:\\.[\\w-]+)+', flags: 'g', text: 'Write to help@example.com or ada.l+news@mail.example.org.\nNot an address: ada@localhost' },
  { name: 'URL', pattern: 'https?:\\/\\/[^\\s"<>)]+', flags: 'g', text: 'Docs: https://example.com/docs?page=2 and http://localhost:3000' },
  { name: 'IPv4', pattern: '\\b(?:(?:25[0-5]|2[0-4]\\d|1?\\d?\\d)(?:\\.|\\b)){4}(?<!\\.)', flags: 'g', text: '10.0.0.1 allowed, 192.168.1.254 allowed, 999.1.1.1 rejected' },
  { name: 'Hex color', pattern: '#(?:[0-9a-f]{3}|[0-9a-f]{6})\\b', flags: 'gi', text: 'color: #0A4DFF; background: #fff; border: #12345;' },
  { name: 'UUID', pattern: '\\b[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\\b', flags: 'gi', text: 'order 3f2b8c1e-9a47-4d06-b5e1-7c0d2f6a8b94 shipped' },
];

/** Runs each job in a worker that is thrown away if it overruns, so a slow pattern cannot freeze the page. */
function useRegex(pattern: string, flags: string, text: string) {
  // The text is kept with its result: highlighting new text with old positions would mark the wrong letters.
  const [done, setDone] = useState<{ result: RegexResult; text: string } | null>(null);
  const worker = useRef<Worker | null>(null);
  const job = useRef(0);

  useEffect(() => () => worker.current?.terminate(), []);

  useEffect(() => {
    const id = ++job.current;
    const setResult = (result: RegexResult) => setDone({ result, text });
    if (!pattern) {
      setDone(null);
      return;
    }
    if (typeof Worker === 'undefined') {
      setResult(runRegex({ pattern, flags, text }));
      return;
    }
    worker.current ??= new Worker(new URL('./regex.worker.ts', import.meta.url), { type: 'module' });
    const current = worker.current;
    let waiting = true;
    const finish = () => {
      waiting = false;
      clearTimeout(timer);
      current.removeEventListener('message', receive);
    };
    const giveUp = () => {
      if (!waiting) return;
      finish();
      current.terminate();
      worker.current = null;
    };
    const receive = (event: MessageEvent<{ id: number; result: RegexResult }>) => {
      if (event.data.id !== id) return;
      finish();
      setResult(event.data.result);
    };
    current.addEventListener('message', receive);
    const timer = setTimeout(() => {
      giveUp();
      setResult({ status: 'timeout' });
    }, TIME_LIMIT);
    current.postMessage({ id, pattern, flags, text });
    // If the input changes first, drop the unfinished job so the next one does not queue behind it.
    return giveUp;
  }, [pattern, flags, text]);

  return done;
}

function markMatches(text: string, matches: RegexMatch[]): ReactNode {
  const nodes: ReactNode[] = [];
  let last = 0;
  matches.forEach((match, i) => {
    if (match.index > last) nodes.push(text.slice(last, match.index));
    nodes.push(<mark key={i}>{match.text}</mark>);
    last = match.index + match.text.length;
  });
  nodes.push(text.slice(last));
  return nodes;
}

export default function RegexTester() {
  const [pattern, setPattern] = useState('');
  const [flags, setFlags] = useState('g');
  const [text, setText] = useState('');
  const done = useRegex(pattern, flags, text);
  const result = done?.result;
  const matches = result?.status === 'ok' ? result.matches : [];

  const toggle = (flag: string) =>
    setFlags((now) => FLAGS.map((f) => f.flag).filter((f) => (f === flag ? !now.includes(f) : now.includes(f))).join(''));

  const summary = !pattern
    ? 'Enter a pattern to start'
    : result?.status === 'timeout'
      ? 'Stopped after one second'
      : result?.status === 'invalid'
        ? 'The pattern has an error'
        : result?.status === 'ok'
          ? result.capped
            ? `Showing the first ${MAX_MATCHES.toLocaleString('en-US')} matches`
            : matches.length
              ? count(matches.length, 'match', 'matches')
              : 'No matches'
          : 'Working…';

  return (
    <>
      <div className="regex-bar" data-invalid={result?.status === 'invalid' || undefined}>
        <span aria-hidden="true">/</span>
        <input
          className="field"
          aria-label="Regular expression"
          value={pattern}
          placeholder="\d{4}-\d{2}"
          spellCheck={false}
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          onChange={(event) => setPattern(event.target.value)}
        />
        <span aria-hidden="true">/{flags}</span>
      </div>
      {result?.status === 'invalid' && (
        <p className="bad regex-error" role="alert">
          {result.message}
        </p>
      )}
      {result?.status === 'timeout' && (
        <p className="bad regex-error" role="alert">
          This pattern took too long and was stopped. Look for a repeat inside a repeat, like (a+)+.
        </p>
      )}
      <fieldset className="flags">
        <legend className="sr-only">Flags</legend>
        {FLAGS.map(({ flag, label }) => (
          <label key={flag}>
            <input type="checkbox" checked={flags.includes(flag)} onChange={() => toggle(flag)} />
            <span>
              <code>{flag}</code> {label}
            </span>
          </label>
        ))}
      </fieldset>
      <div className="presets">
        <span>Start from</span>
        {PATTERNS.map((preset) => (
          <Button
            key={preset.name}
            onClick={() => {
              setPattern(preset.pattern);
              setFlags(preset.flags);
              setText(preset.text);
            }}
          >
            {preset.name}
          </Button>
        ))}
      </div>
      <div className="split">
        <Panel
          title="Test text"
          actions={text || pattern ? <Button onClick={() => { setText(''); setPattern(''); }}>Clear</Button> : undefined}
          footer={text ? count(text.length, 'character') : 'Type or paste the text to search'}
        >
          <TextInput label="Test text" value={text} onChange={setText} placeholder="Text to search" />
        </Panel>
        <Panel title="Matches" footer={summary}>
          <pre className="code-area output marked" role="region" aria-label="Highlighted matches" tabIndex={0}>
            {done ? markMatches(done.text, matches) : text}
          </pre>
          {matches.length > 0 && (
            <ol className="matches">
              {matches.map((match, i) => (
                <li key={i}>
                  <div>
                    <code>{match.text || '(empty match)'}</code>
                    <span>at {match.index}</span>
                  </div>
                  {match.groups.length > 0 && (
                    <dl>
                      {match.groups.map((group) => (
                        <div key={group.name}>
                          <dt>{group.name}</dt>
                          <dd>{group.text === undefined ? <em>no match</em> : <code>{group.text || '(empty)'}</code>}</dd>
                        </div>
                      ))}
                    </dl>
                  )}
                </li>
              ))}
            </ol>
          )}
        </Panel>
      </div>
    </>
  );
}
