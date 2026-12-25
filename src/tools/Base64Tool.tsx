import { useMemo, useState } from 'react';
import { base64ToBytes, bytesToBase64, bytesToText, textToBase64 } from '@/lib/base64';
import { Button, Check, Choice, CopyButton, ErrorNote, OpenFile, Output, Panel, TextInput, count, formatBytes, saveFile, useLatest } from './shared';

const MAX_FILE = 10_000_000;
const MODES = [
  { value: 'encode', label: 'Encode' },
  { value: 'decode', label: 'Decode' },
] as const;
type Mode = (typeof MODES)[number]['value'];

type Result = { text: string } | { bytes: Uint8Array } | { error: string } | null;

export default function Base64Tool() {
  const [mode, setMode] = useState<Mode>('encode');
  const [urlSafe, setUrlSafe] = useState(false);
  const [input, setInput] = useState('');
  const [file, setFile] = useState<{ name: string; bytes: Uint8Array } | null>(null);
  const [fileError, setFileError] = useState('');
  const latest = useLatest();

  const result = useMemo<Result>(() => {
    if (mode === 'encode') {
      if (file) return { text: bytesToBase64(file.bytes, urlSafe) };
      return input ? { text: textToBase64(input, urlSafe) } : null;
    }
    if (!input.trim()) return null;
    try {
      const bytes = base64ToBytes(input);
      const text = bytesToText(bytes);
      return text === null ? { bytes } : { text };
    } catch (error) {
      return { error: (error as Error).message };
    }
  }, [mode, input, file, urlSafe]);

  const output = result && 'text' in result ? result.text : '';

  const change = (value: string) => {
    latest();
    setFile(null);
    setFileError('');
    setInput(value);
  };

  // Switching direction carries the result over, so encode then decode round-trips.
  const switchMode = (next: Mode) => {
    if (next === mode) return;
    change(output || (file ? '' : input));
    setMode(next);
  };

  const openFile = async (picked: File) => {
    const isLatest = latest();
    if (picked.size > MAX_FILE) {
      setFileError(`${picked.name} is ${formatBytes(picked.size)}. The limit is 10 MB.`);
      return;
    }
    setFileError('');
    if (mode === 'decode') {
      const text = await picked.text();
      if (isLatest()) change(text);
      return;
    }
    const bytes = new Uint8Array(await picked.arrayBuffer());
    if (!isLatest()) return;
    setInput('');
    setFile({ name: picked.name, bytes });
  };

  const encoding = mode === 'encode';

  return (
    <>
      <div className="options">
        <Choice label="Direction" options={MODES} value={mode} onChange={switchMode} />
        {encoding ? (
          <Check label="URL-safe" checked={urlSafe} onChange={setUrlSafe} />
        ) : (
          <p className="hint">Reads standard and URL-safe, with or without padding</p>
        )}
      </div>
      <div className="split">
        <Panel
          title={encoding ? 'Text or file' : 'Base64'}
          actions={
            <>
              {input || file ? (
                <Button onClick={() => change('')}>Clear</Button>
              ) : (
                <Button onClick={() => change(encoding ? 'Hello, 世界 👋' : 'SGVsbG8sIOS4lueVjCDwn5GL')}>Try an example</Button>
              )}
              <OpenFile onFile={openFile} />
            </>
          }
          footer={
            fileError ? (
              <span className="bad">{fileError}</span>
            ) : file ? (
              formatBytes(file.bytes.length)
            ) : input ? (
              count(input.length, 'character')
            ) : (
              'Paste, type or drop a file'
            )
          }
        >
          {file ? (
            <div className="file-card">
              <strong>{file.name}</strong>
              <span>{formatBytes(file.bytes.length)}, read on your device</span>
            </div>
          ) : (
            <TextInput
              label={encoding ? 'Text to encode' : 'Base64 to decode'}
              value={input}
              onChange={change}
              onFile={openFile}
              invalid={Boolean(result && 'error' in result)}
              placeholder={encoding ? 'Hello, world' : 'SGVsbG8sIHdvcmxk'}
            />
          )}
        </Panel>
        <Panel
          title={encoding ? 'Base64' : 'Decoded'}
          actions={
            <>
              <Button disabled={!output} onClick={() => saveFile(encoding ? 'encoded.txt' : 'decoded.txt', output)}>
                Download
              </Button>
              <CopyButton text={output} name="result" />
            </>
          }
          footer={output ? count(output.length, 'character') : 'The result shows up here'}
        >
          {result && 'error' in result ? (
            <ErrorNote>
              <p>
                <strong>This is not valid Base64</strong>
                <br />
                {result.error}
              </p>
            </ErrorNote>
          ) : result && 'bytes' in result ? (
            <div className="file-card">
              <strong>This decodes to a file, not text</strong>
              <span>{formatBytes(result.bytes.length)} of binary data</span>
              <Button primary onClick={() => saveFile('decoded.bin', result.bytes, 'application/octet-stream')}>
                Download the file
              </Button>
            </div>
          ) : (
            <Output label={encoding ? 'Base64 result' : 'Decoded text'} text={output} />
          )}
        </Panel>
      </div>
    </>
  );
}
