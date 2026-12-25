import { useCallback, useEffect, useId, useRef, useState, type ReactNode, type Ref } from 'react';

/** Longer results are cut on screen, because the browser stalls laying them out. Copy and Download get all of it. */
export const MAX_SHOWN = 100_000;

export const formatBytes = (bytes: number) => {
  if (bytes < 1000) return `${bytes} ${bytes === 1 ? 'byte' : 'bytes'}`;
  if (bytes < 1_000_000) return `${(bytes / 1000).toFixed(1)} KB`;
  return `${(bytes / 1_000_000).toFixed(1)} MB`;
};

export const count = (n: number, word: string, plural = `${word}s`) => `${n.toLocaleString('en-US')} ${n === 1 ? word : plural}`;

export function Button({
  children,
  primary,
  ...rest
}: { primary?: boolean } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" className={primary ? 'btn btn-primary' : 'btn'} {...rest}>
      {children}
    </button>
  );
}

export function CopyButton({ text, label = 'Copy', name }: { text: string; label?: string; name?: string }) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle');
  const timer = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setState('copied');
    } catch {
      setState('failed');
    }
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setState('idle'), 1600);
  };

  return (
    <button
      type="button"
      className="btn btn-copy"
      data-state={state}
      disabled={!text}
      onClick={copy}
      aria-label={name && state === 'idle' ? `${label} ${name}` : undefined}
    >
      <span aria-live="polite">{state === 'copied' ? 'Copied' : state === 'failed' ? 'Copy blocked' : label}</span>
    </button>
  );
}

export function saveFile(name: string, data: string | Uint8Array, type = 'text/plain') {
  const url = URL.createObjectURL(new Blob([data as BlobPart], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** A row of options where exactly one is on. */
export function Choice<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  const name = useId();
  return (
    <fieldset className="choice">
      <legend className="sr-only">{label}</legend>
      {options.map((option) => (
        <label key={option.value}>
          <input
            type="radio"
            name={name}
            value={option.value}
            checked={option.value === value}
            onChange={() => onChange(option.value)}
          />
          <span>{option.label}</span>
        </label>
      ))}
    </fieldset>
  );
}

export function Check({ label, checked, onChange }: { label: string; checked: boolean; onChange: (on: boolean) => void }) {
  return (
    <label className="check">
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
      <span>{label}</span>
    </label>
  );
}

export function Panel({
  title,
  actions,
  footer,
  children,
}: {
  title: ReactNode;
  actions?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="panel">
      <div className="panel-bar">
        <h2 className="panel-title">{title}</h2>
        {actions && <div className="panel-actions">{actions}</div>}
      </div>
      <div className="panel-body">{children}</div>
      {footer && (
        <div className="panel-foot" aria-live="polite">
          {footer}
        </div>
      )}
    </section>
  );
}

export function OpenFile({ onFile, accept, label = 'Open file' }: { onFile: (file: File) => void; accept?: string; label?: string }) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <Button onClick={() => input.current?.click()}>{label}</Button>
      <input
        ref={input}
        type="file"
        hidden
        accept={accept}
        aria-label={label}
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (file) onFile(file);
        }}
      />
    </>
  );
}

/** Handlers that let an element take a dropped file, plus whether one is being held over it. */
export function useFileDrop(onFile: (file: File) => void) {
  const [over, setOver] = useState(false);
  return {
    'data-over': over || undefined,
    onDragOver: (event: React.DragEvent) => {
      if (!event.dataTransfer.types.includes('Files')) return;
      event.preventDefault();
      setOver(true);
    },
    onDragLeave: () => setOver(false),
    onDrop: (event: React.DragEvent) => {
      setOver(false);
      const file = event.dataTransfer.files[0];
      if (!file) return;
      event.preventDefault();
      onFile(file);
    },
  };
}

export function TextInput({
  label,
  value,
  onChange,
  placeholder,
  onFile,
  inputRef,
  invalid,
  wrap = true,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  onFile?: (file: File) => void;
  inputRef?: Ref<HTMLTextAreaElement>;
  invalid?: boolean;
  wrap?: boolean;
}) {
  const drop = useFileDrop(onFile ?? (() => {}));
  return (
    <textarea
      ref={inputRef}
      className="field code-area"
      aria-label={label}
      aria-invalid={invalid || undefined}
      value={value}
      placeholder={placeholder}
      wrap={wrap ? 'soft' : 'off'}
      spellCheck={false}
      autoCapitalize="off"
      autoComplete="off"
      autoCorrect="off"
      onChange={(event) => onChange(event.target.value)}
      {...(onFile ? drop : {})}
    />
  );
}

export function Output({ label, text, children }: { label: string; text: string; children?: ReactNode }) {
  return (
    <pre className="code-area output" role="region" aria-label={label} tabIndex={0}>
      {children ?? text.slice(0, MAX_SHOWN)}
      {!children && text.length > MAX_SHOWN && (
        <span className="cut">
          {'\n\n'}Showing the first {MAX_SHOWN.toLocaleString('en-US')} characters. Copy and Download include all of it.
        </span>
      )}
    </pre>
  );
}

export function ErrorNote({ children }: { children: ReactNode }) {
  return (
    <div className="error-note" role="alert">
      {children}
    </div>
  );
}

/** Runs a job per change and ignores answers that arrive after a newer change. */
export function useLatest() {
  const run = useRef(0);
  return useCallback(() => {
    const mine = ++run.current;
    return () => mine === run.current;
  }, []);
}
