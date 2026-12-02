/**
 * Text input: 44px tall, 1px border, 6px radius, 16px font.
 * Red border + aria-invalid when there is an error; the error id is
 * wired up by the Field wrapper via aria-describedby.
 */

import { forwardRef } from 'react';

const TextInput = forwardRef(function TextInput(
  { id, error, describedBy, ...props },
  ref,
) {
  return (
    <input
      id={id}
      ref={ref}
      aria-invalid={Boolean(error)}
      aria-describedby={error || describedBy ? `${id}-hint` : undefined}
      className={`h-11 w-full rounded-md border bg-white px-3 text-base text-gray-800 placeholder:text-gray-400 focus:outline-none focus:ring-2 ${
        error
          ? 'border-error focus:border-error focus:ring-error-light'
          : 'border-gray-300 focus:border-primary-light focus:ring-primary-light'
      }`}
      {...props}
    />
  );
});

export default TextInput;
