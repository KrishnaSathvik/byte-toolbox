import { runRegex, type RegexJob } from '@/lib/regex';

self.onmessage = (event: MessageEvent<RegexJob>) => {
  self.postMessage({ id: event.data.id, result: runRegex(event.data) });
};
