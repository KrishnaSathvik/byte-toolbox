import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { trackToolUsage, trackConversion, trackError } from '@/lib/analytics';
import { Copy, Download, Clock, Calendar, RefreshCw } from 'lucide-react';
import { parseDateInZone } from '@/lib/timezone';

/**
 * Predefined examples for timestamp conversion testing
 */
const examples = [
  {
    name: 'Current Time',
    input: Date.now().toString()
  },
  {
    name: 'Unix Epoch',
    input: '0'
  },
  {
    name: 'Y2K',
    input: '946684800'
  }
];

/**
 * Props for the TimestampConverter component
 */
interface TimestampConverterProps {
  /** Initial value to populate the input field */
  initialValue?: string;
}

/**
 * Available timezone options for display formatting
 */
const timezones = [
  { name: 'UTC', value: 'UTC' },
  { name: 'EST (Eastern)', value: 'America/New_York' },
  { name: 'PST (Pacific)', value: 'America/Los_Angeles' },
  { name: 'GMT (London)', value: 'Europe/London' },
  { name: 'CET (Central Europe)', value: 'Europe/Paris' },
  { name: 'JST (Japan)', value: 'Asia/Tokyo' },
  { name: 'Local Time', value: 'local' }
];

/**
 * Interface for timestamp conversion results
 */
interface ConversionResult {
  timestamp: number;
  milliseconds: number;
  iso: string;
  utc: string;
  local: string;
  relative: string;
  timezone: string;
  /** Label of the selected display timezone, e.g. "JST (Japan)" */
  selectedLabel: string;
  /** The timestamp formatted in the selected display timezone */
  selected: string;
}

/**
 * TimestampConverter - A comprehensive Unix timestamp conversion tool
 * 
 * Features:
 * - Bidirectional conversion between Unix timestamps and human-readable dates
 * - Support for both seconds and milliseconds timestamps
 * - Multiple timezone display options (UTC, EST, PST, local, etc.)
 * - Live current timestamp display with real-time updates
 * - Relative time calculations (e.g., "2 days ago", "in 3 hours")
 * - ISO 8601 date formatting
 * - Copy individual values and download complete results
 * - Intelligent timestamp detection (seconds vs milliseconds)
 * 
 * @example
 * ```tsx
 * // Basic usage - converts timestamps and dates in multiple formats
 * <TimestampConverter />
 * 
 * // The component provides:
 * // - Input toggle: Unix timestamp or date string input
 * // - Timezone selection: Display results in different timezones
 * // - Live current time: Always shows the current Unix timestamp
 * // - Multiple output formats: Unix, ISO, UTC, local, relative
 * ```
 * 
 * Input Format Support:
 * - Unix timestamps in seconds (< 10,000,000,000)
 * - Unix timestamps in milliseconds (>= 10,000,000,000)  
 * - ISO 8601 date strings (2024-01-01T00:00:00Z)
 * - Natural language dates (Jan 1, 2024)
 * - Date constructor compatible strings
 * 
 * Output Formats:
 * - Unix timestamp (seconds and milliseconds)
 * - ISO 8601 standard format
 * - UTC formatted string with timezone
 * - Local time with system timezone
 * - Relative time (human-friendly)
 * 
 * Technical Details:
 * - Uses Intl.DateTimeFormat for locale-aware formatting
 * - Handles timezone conversions accurately
 * - Real-time current timestamp updates every second
 * - Intelligent auto-detection of timestamp format
 * - Proper handling of Unix epoch and Y2038 limits
 * 
 * Timezone Support:
 * - UTC (Coordinated Universal Time)
 * - Major world timezones (EST, PST, GMT, CET, JST)
 * - System local timezone detection
 * - Daylight saving time aware
 * 
 * @returns JSX element containing the complete timestamp converter interface
 */
export const TimestampConverter = ({ initialValue = '' }: TimestampConverterProps = {}) => {
  const [input, setInput] = useState(initialValue);
  const [inputType, setInputType] = useState<'timestamp' | 'date'>('timestamp');
  const [selectedTimezone, setSelectedTimezone] = useState('UTC');

  // Update input when initialValue prop changes
  useEffect(() => {
    if (initialValue) {
      setInput(initialValue);
      // Pick the matching input mode so date examples aren't parsed as numbers
      setInputType(/^-?\d+(\.\d+)?$/.test(initialValue.trim()) ? 'timestamp' : 'date');
      setResult(null);
      setError('');
    }
  }, [initialValue]);
  const [currentTime, setCurrentTime] = useState(Date.now());
  const [result, setResult] = useState<ConversionResult | null>(null);
  const [error, setError] = useState('');
  const { toast } = useToast();

  // Update current time every second
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(Date.now());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  /**
   * Formats a timestamp for display in a specific timezone
   * 
   * @param timestamp - Unix timestamp in milliseconds
   * @param timezone - IANA timezone identifier or 'local'
   * @returns Formatted date string with timezone information
   * @throws {Error} When timestamp is invalid
   */
  const formatTimestamp = useCallback((timestamp: number, timezone: string) => {
    const date = new Date(timestamp);
    
    if (isNaN(date.getTime())) {
      throw new Error('Invalid timestamp');
    }

    const options: Intl.DateTimeFormatOptions = {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      timeZoneName: 'short',
      timeZone: timezone === 'local' ? undefined : timezone
    };

    return new Intl.DateTimeFormat('en-US', options).format(date);
  }, []);

  /**
   * Calculates relative time difference in human-readable format
   * 
   * @param timestamp - Unix timestamp to compare against current time
   * @returns Human-readable relative time string (e.g., "2 days ago", "in 3 hours")
   */
  const getRelativeTime = useCallback((timestamp: number) => {
    const now = Date.now();
    const diff = Math.abs(now - timestamp);
    const seconds = Math.floor(diff / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);
    const years = Math.floor(days / 365);

    const isPast = timestamp < now;
    const prefix = isPast ? '' : 'in ';
    const suffix = isPast ? ' ago' : '';

    if (seconds < 60) return `${prefix}${seconds} second${seconds !== 1 ? 's' : ''}${suffix}`;
    if (minutes < 60) return `${prefix}${minutes} minute${minutes !== 1 ? 's' : ''}${suffix}`;
    if (hours < 24) return `${prefix}${hours} hour${hours !== 1 ? 's' : ''}${suffix}`;
    if (days < 365) return `${prefix}${days} day${days !== 1 ? 's' : ''}${suffix}`;
    return `${prefix}${years} year${years !== 1 ? 's' : ''}${suffix}`;
  }, []);

  /**
   * Converts the input into every output format.
   * Offset-less date strings are read as wall-clock time in the selected timezone.
   * @throws {Error} When the input cannot be parsed
   */
  const computeResult = useCallback((value: string, type: 'timestamp' | 'date', zone: string): ConversionResult => {
    let timestamp: number;

    if (type === 'timestamp') {
      const num = Number(value.trim());
      if (!value.trim() || isNaN(num)) {
        throw new Error('Invalid timestamp format');
      }
      // Handle seconds vs milliseconds
      timestamp = Math.abs(num) < 10000000000 ? num * 1000 : num;
    } else {
      timestamp = parseDateInZone(value, zone);
      if (isNaN(timestamp)) {
        throw new Error('Invalid date format');
      }
    }

    const tz = zone === 'local' ? Intl.DateTimeFormat().resolvedOptions().timeZone : zone;
    const label = timezones.find((t) => t.value === zone)?.name ?? zone;

    return {
      timestamp: Math.floor(timestamp / 1000),
      milliseconds: timestamp,
      iso: new Date(timestamp).toISOString(),
      utc: formatTimestamp(timestamp, 'UTC'),
      local: formatTimestamp(timestamp, 'local'),
      relative: getRelativeTime(timestamp),
      timezone: tz,
      selectedLabel: label,
      selected: formatTimestamp(timestamp, zone),
    };
  }, [formatTimestamp, getRelativeTime]);

  const convertTimestamp = useCallback(() => {
    if (!input.trim()) {
      trackError('missing_input', 'Input is required', 'Timestamp Converter');
      toast({
        title: 'Input Required',
        description: 'Please enter a timestamp or date',
        variant: 'destructive',
      });
      return;
    }

    try {
      const conversionResult = computeResult(input, inputType, selectedTimezone);

      setResult(conversionResult);
      setError('');

      trackToolUsage('Timestamp Converter', 'convert_timestamp', {
        input_type: inputType,
        input_length: input.length,
        timezone: selectedTimezone,
        timestamp_value: conversionResult.milliseconds
      });
      trackConversion('timestamp_converted', 'Timestamp Converter');

      toast({
        title: 'Conversion Successful',
        description: 'Timestamp converted successfully',
      });
    } catch (err) {
      trackError('timestamp_conversion_failed', err instanceof Error ? err.message : 'Conversion failed', 'Timestamp Converter');

      setError(err instanceof Error ? err.message : 'Conversion failed');
      setResult(null);

      toast({
        title: 'Conversion Failed',
        description: err instanceof Error ? err.message : 'Invalid input',
        variant: 'destructive',
      });
    }
  }, [input, inputType, selectedTimezone, computeResult, toast]);

  /** Switching timezone recomputes an existing result rather than leaving it stale. */
  const handleTimezoneChange = (zone: string) => {
    setSelectedTimezone(zone);
    if (!result) return;
    try {
      setResult(computeResult(input, inputType, zone));
      setError('');
    } catch (err) {
      setResult(null);
      setError(err instanceof Error ? err.message : 'Conversion failed');
    }
  };

  /** Switching input mode starts fresh: input, result and error belong to the old mode. */
  const handleInputTypeChange = (type: 'timestamp' | 'date') => {
    if (type === inputType) return;
    setInputType(type);
    setInput('');
    setResult(null);
    setError('');
  };

  const copyValue = async (value: string, label: string) => {
    await navigator.clipboard.writeText(value);
    trackToolUsage('Timestamp Converter', 'copy_value', {
      value_type: label,
      value_length: value.length
    });
    toast({
      title: 'Copied!',
      description: `${label} copied to clipboard`,
    });
  };

  const downloadResult = () => {
    if (!result) return;

    const content = [
      `Timestamp Conversion Results`,
      `Generated: ${new Date().toISOString()}`,
      ``,
      `Unix Timestamp (seconds): ${result.timestamp}`,
      `Unix Timestamp (milliseconds): ${result.milliseconds}`,
      `ISO 8601: ${result.iso}`,
      `UTC: ${result.utc}`,
      `Local Time: ${result.local}`,
      `${result.selectedLabel}: ${result.selected}`,
      `Relative: ${result.relative}`,
      `Timezone: ${result.timezone}`
    ].join('\n');

    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `timestamp_conversion_${Date.now()}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    // Track download
    trackToolUsage('Timestamp Converter', 'download_result', {
      file_name: a.download,
      input_type: inputType,
      timezone: selectedTimezone
    });
    
    toast({
      title: 'Downloaded!',
      description: 'Results saved to your device',
    });
  };

  const useCurrentTime = () => {
    setInput(Math.floor(currentTime / 1000).toString());
    setInputType('timestamp');
    setResult(null);
    setError('');
    trackToolUsage('Timestamp Converter', 'use_current_time');
  };

  const handleClear = () => {
    setInput('');
    setResult(null);
    setError('');
    trackToolUsage('Timestamp Converter', 'clear_all');
  };

  const handleFillExample = (exampleInput: string) => {
    setInput(exampleInput);
    setInputType('timestamp');
    setResult(null);
    setError('');
    trackToolUsage('Timestamp Converter', 'fill_example', {
      example_length: exampleInput.length
    });
  };

  return (
    <div className="w-full tool-workspace">
        <div className="m-4 sm:m-5 p-4 bg-secondary/30 border border-border rounded-lg">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="font-medium text-primary mb-1">Current Unix Timestamp</h3>
              <div className="font-mono text-lg text-foreground">
                {Math.floor(currentTime / 1000)}
              </div>
              <div className="text-sm text-muted-foreground">
                {new Date(currentTime).toISOString()}
              </div>
            </div>
            <Button onClick={useCurrentTime} variant="outline" size="sm">
              Use Current
            </Button>
          </div>
        </div>

        {/* Input Section */}
        <div className="space-y-4 mb-6 p-4 sm:p-6">
          {/* Input Type Toggle */}
          <div className="flex items-center bg-secondary rounded-lg p-1">
            <button
              onClick={() => handleInputTypeChange('timestamp')}
              className={`flex-1 py-2 text-sm font-medium rounded-md transition-colors ${
                inputType === 'timestamp' 
                  ? 'bg-primary text-primary-foreground' 
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Unix Timestamp
            </button>
            <button
              onClick={() => handleInputTypeChange('date')}
              className={`flex-1 py-2 text-sm font-medium rounded-md transition-colors ${
                inputType === 'date' 
                  ? 'bg-primary text-primary-foreground' 
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Date String
            </button>
          </div>

          {/* Input Field */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-foreground">
              {inputType === 'timestamp' ? 'Unix Timestamp' : 'Date String'}
            </label>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                inputType === 'timestamp' 
                  ? 'Seconds (10 digits) or milliseconds (13 digits) — auto-detected' 
                  : 'e.g. 2024-01-01 13:45:00, Jan 1, 2024, or 2024-01-01T13:45:00Z'
              }
              className="w-full px-4 py-2 bg-input border border-border rounded-lg font-mono text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
            {inputType === 'timestamp' && (
              <p className="text-xs text-muted-foreground">
                Auto-detect: values under 10,000,000,000 are treated as seconds; longer values as milliseconds.
              </p>
            )}
            {inputType === 'date' && (
              <p className="text-xs text-muted-foreground">
                Dates without an offset (no Z, +09:00, UTC or GMT) are read in the selected timezone below.
              </p>
            )}
          </div>

          {/* Timezone Selection */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-foreground">
              Timezone
            </label>
            <select
              value={selectedTimezone}
              onChange={(e) => handleTimezoneChange(e.target.value)}
              className="w-full px-4 py-2 bg-input border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
            >
              {timezones.map((tz) => (
                <option key={tz.value} value={tz.value}>
                  {tz.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Controls */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 p-4 sm:p-6">
          <div className="flex items-center gap-2">
            <Button onClick={convertTimestamp} className="flex items-center gap-2">
              <RefreshCw className="w-4 h-4" />
              Convert
            </Button>
            <Button onClick={handleClear} variant="outline">
              Clear
            </Button>
          </div>
          
          {result && (
            <Button onClick={downloadResult} variant="outline" size="sm" className="flex items-center gap-2">
              <Download className="w-4 h-4" />
              Download
            </Button>
          )}
        </div>

        {/* Error Display */}
        {error && (
          <div className="mb-6 p-4 sm:p-6 bg-destructive/10 border border-destructive/20 rounded-lg mx-4 sm:mx-6">
            <div className="flex items-center gap-2 text-destructive">
              <Clock className="w-4 h-4" />
              <span className="font-medium">{`Error: ${error}`}</span>
            </div>
          </div>
        )}

        {/* Results */}
        {result && (
          <div className="p-4 sm:p-5 border-t border-border">
            <h3 className="font-medium text-foreground mb-4">Conversion results</h3>
            
            <div className="dev-result-card mb-4 p-4 border-primary/20 bg-primary/5">
              <div className="text-xs font-mono uppercase tracking-wide text-primary mb-2">Primary output</div>
              <div className="font-mono text-lg text-foreground break-all">{result.iso}</div>
              <div className="text-sm text-muted-foreground mt-1">
                {result.timestamp}s · {result.milliseconds}ms
              </div>
            </div>

            <div className="grid gap-3">
              {[
                { label: 'Unix Timestamp (seconds)', value: result.timestamp.toString(), icon: Clock },
                { label: 'Unix Timestamp (milliseconds)', value: result.milliseconds.toString(), icon: Clock },
                { label: 'ISO 8601', value: result.iso, icon: Calendar },
                { label: 'UTC Time', value: result.utc, icon: Calendar },
                { label: 'Local Time', value: result.local, icon: Calendar },
                // Selected zone row (skipped when it would duplicate the UTC or Local row)
                ...(result.selectedLabel === 'UTC' || result.selectedLabel === 'Local Time'
                  ? []
                  : [{ label: result.selectedLabel, value: result.selected, icon: Calendar }]),
                { label: 'Relative Time', value: result.relative, icon: Clock }
              ].map((item, index) => (
                <div key={index} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 bg-card border border-border rounded-lg gap-3">
                  <div className="flex items-center gap-3">
                    <item.icon className="w-4 h-4 text-muted-foreground" />
                    <div className="min-w-0 flex-1">
                      <div className="font-medium text-foreground">{item.label}</div>
                      <div className="font-mono text-sm text-muted-foreground break-all">{item.value}</div>
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => copyValue(item.value, item.label)}
                    className="self-start sm:self-center"
                  >
                    <Copy className="w-4 h-4" />
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="p-4 sm:p-5 border-t border-border">
          <h4 className="font-medium text-foreground text-sm mb-2">Time format notes</h4>
          <div className="text-sm text-muted-foreground space-y-1">
            <p>Store UTC, display local time intentionally.</p>
            <p>Unix epoch counts from 1970-01-01 00:00:00 UTC.</p>
            <p>10-digit timestamps are seconds; 13-digit values are milliseconds.</p>
          </div>
        </div>
    </div>
  );
};