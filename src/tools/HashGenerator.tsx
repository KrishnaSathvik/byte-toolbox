import { useEffect, useState } from 'react';
import { ALGORITHMS, EMPTY_DIGESTS, algorithmForLength, hashBytes, readChecksum, type Digests } from '@/lib/hash';
import { Button, Check, CopyButton, OpenFile, Panel, TextInput, formatBytes, useLatest } from './shared';

const MAX_FILE = 100_000_000;

export default function HashGenerator() {
  const [input, setInput] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [digests, setDigests] = useState<Digests | null>(EMPTY_DIGESTS);
  const [size, setSize] = useState(0);
  const [upper, setUpper] = useState(false);
  const [expected, setExpected] = useState('');
  const [error, setError] = useState('');
  const latest = useLatest();

  useEffect(() => {
    const isLatest = latest();
    // Clear the old file's hashes at once so they are never read as the new file's.
    if (file) setDigests(null);
    (async () => {
      try {
        const bytes = file ? new Uint8Array(await file.arrayBuffer()) : new TextEncoder().encode(input);
        const next = await hashBytes(bytes);
        if (!isLatest()) return;
        setSize(bytes.length);
        setDigests(next);
        setError('');
      } catch {
        if (isLatest()) setError('Your browser could not read this. Try again, or use a smaller file.');
      }
    })();
  }, [input, file, latest]);

  const change = (value: string) => {
    setFile(null);
    setError('');
    setInput(value);
  };

  const openFile = (picked: File) => {
    if (picked.size > MAX_FILE) {
      setError(`${picked.name} is ${formatBytes(picked.size)}. The limit is 100 MB.`);
      return;
    }
    setInput('');
    setFile(picked);
  };

  const checksum = readChecksum(expected);
  const match = checksum && digests ? ALGORITHMS.find((name) => digests[name] === checksum) : undefined;
  const guess = algorithmForLength(checksum.length);
  const isHex = /^[0-9a-f]*$/.test(checksum);

  return (
    <div className="split">
      <Panel
        title="Text or file"
        actions={
          <>
            {input || file ? (
              <Button onClick={() => change('')}>Clear</Button>
            ) : (
              <Button onClick={() => change('The quick brown fox jumps over the lazy dog')}>Try an example</Button>
            )}
            <OpenFile onFile={openFile} />
          </>
        }
        footer={
          error ? (
            <span className="bad">{error}</span>
          ) : !digests ? (
            'Working…'
          ) : size ? (
            `Hashing ${formatBytes(size)}`
          ) : (
            'Nothing entered yet, so these are the hashes of empty input'
          )
        }
      >
        {file ? (
          <div className="file-card">
            <strong>{file.name}</strong>
            <span>{formatBytes(file.size)}, read on your device</span>
          </div>
        ) : (
          <TextInput label="Text to hash" value={input} onChange={change} onFile={openFile} placeholder="Type, paste or drop a file" />
        )}
      </Panel>
      <Panel title="Hashes" actions={<Check label="Upper case" checked={upper} onChange={setUpper} />}>
        <dl className="rows">
          {ALGORITHMS.map((name) => {
            const value = digests ? (upper ? digests[name].toUpperCase() : digests[name]) : '';
            return (
              <div key={name} className="row" data-match={match === name || undefined}>
                <dt>
                  {name}
                  {match === name && <span className="tag">Matches</span>}
                </dt>
                <dd>
                  <code data-testid={name}>{value || 'Working…'}</code>
                  <CopyButton text={value} name={name} />
                </dd>
              </div>
            );
          })}
        </dl>
        <div className="compare">
          <label htmlFor="expected">Compare with a checksum</label>
          <input
            id="expected"
            className="field"
            value={expected}
            spellCheck={false}
            autoComplete="off"
            autoCapitalize="off"
            placeholder="Paste the published checksum"
            onChange={(event) => setExpected(event.target.value)}
          />
          <p role="status">
            {!checksum || !digests ? (
              ''
            ) : match ? (
              <span className="good">It matches the {match}.</span>
            ) : !isHex ? (
              <span className="bad">A checksum only has the digits 0 to 9 and the letters a to f.</span>
            ) : guess ? (
              <span className="bad">It does not match. This looks like a {guess}, and yours is different.</span>
            ) : (
              <span className="bad">It does not match. A checksum here has 32, 40, 64 or 128 characters, and this has {checksum.length}.</span>
            )}
          </p>
        </div>
      </Panel>
    </div>
  );
}
