/**
 * Native select, styled to match TextInput.
 */

import { forwardRef } from 'react';

const Select = forwardRef(function Select({ id, error, children, ...props }, ref) {
  return (
    <select
      id={id}
      ref={ref}
      aria-invalid={Boolean(error)}
      aria-describedby={error ? `${id}-hint` : undefined}
      className={`h-11 w-full rounded-md border bg-white px-3 text-base text-gray-800 focus:outline-none focus:ring-2 ${
        error
          ? 'border-error focus:border-error focus:ring-error-light'
          : 'border-gray-300 focus:border-primary-light focus:ring-primary-light'
      }`}
      {...props}
    >
      {children}
    </select>
  );
});

export default Select;
