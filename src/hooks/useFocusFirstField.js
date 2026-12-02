/**
 * Focus the first input of a step when it mounts, per the design doc:
 * focus moves to the first input on step change.
 */

import { useEffect, useRef } from 'react';

export function useFocusFirstField() {
  const containerRef = useRef(null);

  useEffect(() => {
    const firstField = containerRef.current?.querySelector(
      'input, select, textarea',
    );
    firstField?.focus();
  }, []);

  return containerRef;
}
