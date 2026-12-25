import type { ComponentType } from 'react';
import Base64Tool from './Base64Tool';
import HashGenerator from './HashGenerator';
import JsonFormatter from './JsonFormatter';
import RegexTester from './RegexTester';
import TimestampConverter from './TimestampConverter';
import UuidGenerator from './UuidGenerator';

/** Every tool at once, for building the pages. The browser loads only the one it needs, from client.tsx. */
export const TOOL_COMPONENTS: Record<string, ComponentType> = {
  '/json-formatter': JsonFormatter,
  '/base64': Base64Tool,
  '/hash': HashGenerator,
  '/uuid': UuidGenerator,
  '/regex': RegexTester,
  '/timestamp': TimestampConverter,
};
