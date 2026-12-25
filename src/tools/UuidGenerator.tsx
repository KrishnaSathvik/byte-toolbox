import { useEffect, useState } from 'react';
import { MAX_UUIDS, clampCount, uuidV4 } from '@/lib/uuid';
import { Button, Check, CopyButton, Panel, count, saveFile } from './shared';

export default function UuidGenerator() {
  // Made after the page loads: a UUID baked into the page would be the same for everyone.
  const [ids, setIds] = useState<string[]>([]);
  const [amount, setAmount] = useState('5');
  const [upper, setUpper] = useState(false);
  const [plain, setPlain] = useState(false);

  const generate = (wanted = clampCount(Number(amount))) => {
    setAmount(String(wanted));
    setIds(Array.from({ length: wanted }, uuidV4));
  };
  useEffect(() => setIds(Array.from({ length: 5 }, uuidV4)), []);

  const shown = ids.map((id) => {
    const value = plain ? id.replace(/-/g, '') : id;
    return upper ? value.toUpperCase() : value;
  });

  return (
    <>
      <form
        className="options"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          generate();
        }}
      >
        <label className="inline-field">
          <span>How many</span>
          <input
            className="field"
            type="number"
            inputMode="numeric"
            min={1}
            max={MAX_UUIDS}
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
          />
        </label>
        <button type="submit" className="btn btn-primary">
          Generate
        </button>
        <Check label="Upper case" checked={upper} onChange={setUpper} />
        <Check label="No hyphens" checked={plain} onChange={setPlain} />
      </form>
      <Panel
        title="Version 4 UUIDs"
        actions={
          <>
            <Button disabled={!ids.length} onClick={() => saveFile('uuids.txt', `${shown.join('\n')}\n`)}>
              Download
            </Button>
            <CopyButton text={shown.join('\n')} label="Copy all" />
          </>
        }
        footer={`${count(ids.length, 'UUID')}. You can make up to ${MAX_UUIDS.toLocaleString('en-US')} at a time.`}
      >
        <ol className="uuid-list">
          {shown.map((id, i) => (
            <li key={ids[i]}>
              <code>{id}</code>
              <CopyButton text={id} name={`UUID ${i + 1}`} />
            </li>
          ))}
        </ol>
      </Panel>
    </>
  );
}
