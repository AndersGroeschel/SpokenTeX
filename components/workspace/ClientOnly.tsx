'use client';
import { useSyncExternalStore } from 'react';
import Workspace from './Workspace';

const noop = () => () => {};

// The workspace reads localStorage and the Web Speech API on first render, so it only renders in the browser.
export default function ClientWorkspace() {
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  return mounted ? <Workspace /> : null;
}
