import { useEffect, useMemo, useState } from 'react';
import { parseDateInZone, parseEpoch, type EpochUnit } from '@/lib/timezone';
import { Button, Choice, CopyButton, Panel } from './shared';

const UNITS = [
  { value: 'auto', label: 'Detect' },
  { value: 's', label: 'Seconds' },
  { value: 'ms', label: 'Milliseconds' },
] as const;

const ZONES = [
  'UTC',
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'America/Sao_Paulo',
  'Europe/London',
  'Europe/Berlin',
  'Africa/Lagos',
  'Asia/Dubai',
  'Asia/Kolkata',
  'Asia/Singapore',
  'Asia/Shanghai',
  'Asia/Tokyo',
  'Australia/Sydney',
];

const inZone = (ms: number, timeZone?: string) =>
  new Intl.DateTimeFormat('en-US', {
    timeZone,
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
    timeZoneName: 'short',
  }).format(ms);

const STEPS: [Intl.RelativeTimeFormatUnit, number][] = [
  ['year', 31_557_600],
  ['month', 2_629_800],
  ['day', 86_400],
  ['hour', 3600],
  ['minute', 60],
  ['second', 1],
];

function relative(ms: number, now: number) {
  const seconds = (ms - now) / 1000;
  const [unit, size] = STEPS.find(([, length]) => Math.abs(seconds) >= length) ?? STEPS[5];
  return new Intl.RelativeTimeFormat('en-US', { numeric: 'auto' }).format(Math.trunc(seconds / size), unit);
}

export default function TimestampConverter() {
  const [input, setInput] = useState('');
  const [unit, setUnit] = useState<EpochUnit>('auto');
  const [zone, setZone] = useState('local');
  // Filled in after the page loads, so the built page never shows a stale clock or the build machine's zone.
  const [now, setNow] = useState<number | null>(null);
  const [zones, setZones] = useState(ZONES);

  useEffect(() => {
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1000);
    if (typeof Intl.supportedValuesOf === 'function') {
      setZones([...ZONES, ...Intl.supportedValuesOf('timeZone').filter((name) => !ZONES.includes(name))]);
    }
    return () => clearInterval(timer);
  }, []);

  const parsed = useMemo(() => {
    if (!input.trim()) return null;
    const epoch = parseEpoch(input, unit);
    const ms = epoch ? epoch.ms : parseDateInZone(input, zone);
    if (Number.isNaN(new Date(ms).getTime())) return { error: true as const, epoch };
    return { ms, epoch };
  }, [input, unit, zone]);

  const ms = parsed && 'ms' in parsed ? parsed.ms : null;
  const localZone = now === null ? '' : Intl.DateTimeFormat().resolvedOptions().timeZone;

  const rows =
    ms === null || ms === undefined
      ? []
      : [
          { name: 'Unix seconds', value: String(Math.floor(ms / 1000)) },
          { name: 'Unix milliseconds', value: String(ms) },
          { name: 'ISO 8601', value: new Date(ms).toISOString() },
          { name: 'UTC', value: inZone(ms, 'UTC') },
          { name: `Your time (${localZone})`, value: inZone(ms) },
          ...(zone !== 'local' && zone !== 'UTC' ? [{ name: zone.replace(/_/g, ' '), value: inZone(ms, zone) }] : []),
          ...(now !== null ? [{ name: 'Relative', value: relative(ms, now) }] : []),
        ];

  return (
    <div className="split">
      <Panel
        title="Timestamp or date"
        actions={
          <>
            {input && <Button onClick={() => setInput('')}>Clear</Button>}
            <Button onClick={() => setInput(String(Math.floor(Date.now() / 1000)))}>Use now</Button>
          </>
        }
        footer={
          !parsed ? (
            'Type a number or a date'
          ) : 'error' in parsed ? (
            <span className="bad">Not a date I can read</span>
          ) : parsed.epoch ? (
            `Read as ${parsed.epoch.unit === 's' ? 'seconds' : 'milliseconds'}`
          ) : (
            'Read as a date'
          )
        }
      >
        <div className="stack">
          <input
            className="field big-field"
            aria-label="Timestamp or date"
            aria-invalid={Boolean(parsed && 'error' in parsed) || undefined}
            value={input}
            placeholder="1700000000"
            spellCheck={false}
            autoComplete="off"
            onChange={(event) => setInput(event.target.value)}
          />
          <div className="presets">
            <span>Try</span>
            <Button onClick={() => { setUnit('auto'); setInput('1700000000'); }}>1700000000</Button>
            <Button onClick={() => { setUnit('auto'); setInput('2026-01-15 09:30'); }}>2026-01-15 09:30</Button>
            <Button onClick={() => { setUnit('auto'); setInput('2026-01-15T09:30:00+05:30'); }}>ISO with offset</Button>
          </div>
          <div className="stack-field">
            <span>Read numbers as</span>
            <Choice label="Read numbers as" options={UNITS} value={unit} onChange={setUnit} />
          </div>
          <label className="stack-field">
            <span>Time zone</span>
            <select className="field" value={zone} onChange={(event) => setZone(event.target.value)}>
              <option value="local">Your time zone{localZone && ` (${localZone.replace(/_/g, ' ')})`}</option>
              {zones.map((name) => (
                <option key={name} value={name}>
                  {name.replace(/_/g, ' ')}
                </option>
              ))}
            </select>
          </label>
          <p className="hint">Dates without their own offset are read in this time zone.</p>
        </div>
      </Panel>
      <Panel
        title="Converted"
        footer={
          <span className="clock" aria-live="off">
            Now: <code data-testid="now">{now === null ? '…' : Math.floor(now / 1000)}</code>
          </span>
        }
      >
        {parsed && 'error' in parsed ? (
          <div className="error-note" role="alert">
            <p>
              <strong>{parsed.epoch ? 'That number is outside the range of dates' : 'This does not look like a date'}</strong>
              <br />
              {parsed.epoch ? 'Check whether it is in seconds or milliseconds.' : 'Try 1700000000, 2026-01-15 09:30 or 2026-01-15T09:30:00Z.'}
            </p>
          </div>
        ) : rows.length ? (
          <dl className="rows">
            {rows.map((row) => (
              <div key={row.name} className="row">
                <dt>{row.name}</dt>
                <dd>
                  <code>{row.value}</code>
                  <CopyButton text={row.value} name={row.name} />
                </dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="empty">The date shows up here in seconds, milliseconds, ISO 8601, UTC and your own time.</p>
        )}
      </Panel>
    </div>
  );
}
