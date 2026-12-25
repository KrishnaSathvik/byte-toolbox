import { useMemo, useRef, useState } from 'react';
import { formatJson } from '@/lib/json';
import { highlight } from '@/lib/highlight';
import { Button, Check, Choice, CopyButton, ErrorNote, MAX_SHOWN, OpenFile, Output, Panel, TextInput, count, formatBytes, saveFile } from './shared';

const EXAMPLE = '{"id":9007199254740993,"name":"Ada","tags":["admin","beta"],"address":{"city":"London","zip":null},"active":true}';
const MAX_FILE = 10_000_000;

const STYLES = [
  { value: '2', label: '2 spaces' },
  { value: '4', label: '4 spaces' },
  { value: 'tab', label: 'Tabs' },
  { value: 'min', label: 'Minify' },
] as const;
type Style = (typeof STYLES)[number]['value'];
const INDENT: Record<Style, string> = { '2': '  ', '4': '    ', tab: '\t', min: '' };

export default function JsonFormatter() {
  const [input, setInput] = useState('');
  const [style, setStyle] = useState<Style>('2');
  const [sortKeys, setSortKeys] = useState(false);
  const [fileError, setFileError] = useState('');
  const field = useRef<HTMLTextAreaElement>(null);

  const result = useMemo(() => (input.trim() ? formatJson(input, INDENT[style], sortKeys) : null), [input, style, sortKeys]);
  const output = result?.ok ? result.output : '';

  const change = (value: string) => {
    setFileError('');
    setInput(value);
  };

  const openFile = async (file: File) => {
    if (file.size > MAX_FILE) {
      setFileError(`${file.name} is ${formatBytes(file.size)}. The limit is 10 MB.`);
      return;
    }
    change(await file.text());
  };

  const goToError = (position: number) => {
    const area = field.current;
    if (!area) return;
    area.focus();
    area.setSelectionRange(position, Math.min(position + 1, input.length));
    const line = input.slice(0, position).split('\n').length;
    area.scrollTop = Math.max(0, (line - 4) * parseFloat(getComputedStyle(area).lineHeight));
  };

  return (
    <>
      <div className="options">
        <Choice label="Output style" options={STYLES} value={style} onChange={setStyle} />
        <Check label="Sort keys" checked={sortKeys} onChange={setSortKeys} />
      </div>
      <div className="split">
        <Panel
          title="Your JSON"
          actions={
            <>
              {input ? <Button onClick={() => change('')}>Clear</Button> : <Button onClick={() => change(EXAMPLE)}>Try an example</Button>}
              <OpenFile onFile={openFile} accept=".json,.txt,.geojson,.map,application/json,text/plain" />
            </>
          }
          footer={input ? count(input.length, 'character') : 'Paste, type or drop a file'}
        >
          <TextInput
            label="JSON input"
            inputRef={field}
            value={input}
            onChange={change}
            onFile={openFile}
            invalid={result ? !result.ok : false}
            placeholder='{"paste": "your JSON here"}'
          />
        </Panel>
        <Panel
          title={style === 'min' ? 'Minified' : 'Formatted'}
          actions={
            <>
              <Button disabled={!output} onClick={() => saveFile('formatted.json', output, 'application/json')}>
                Download
              </Button>
              <CopyButton text={output} name="result" />
            </>
          }
          footer={
            result?.ok ? (
              <>
                <strong className="good">Valid JSON</strong> {count(output.length, 'character')}
              </>
            ) : (
              'The result shows up here'
            )
          }
        >
          {fileError ? (
            <ErrorNote>{fileError}</ErrorNote>
          ) : result && !result.ok ? (
            <ErrorNote>
              <p>
                <strong>
                  Line {result.problem.line}, column {result.problem.column}
                </strong>
                <br />
                {result.problem.message}.
              </p>
              <pre className="snippet">
                {result.problem.snippet || ' '}
                {'\n'}
                {' '.repeat(result.problem.caret)}^
              </pre>
              <Button onClick={() => goToError(result.problem.position)}>Go to the error</Button>
            </ErrorNote>
          ) : (
            <>
              {result?.ok && result.unsafeNumber && (
                <p className="note">
                  JavaScript would read {result.unsafeNumber.written} as {result.unsafeNumber.read}. It is kept as written here.
                </p>
              )}
              <Output label="Formatted JSON" text={output}>
                {output && output.length <= MAX_SHOWN ? highlight(output, 'json') : undefined}
              </Output>
            </>
          )}
        </Panel>
      </div>
    </>
  );
}
