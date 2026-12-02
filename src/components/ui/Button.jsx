/**
 * Primary and secondary buttons (48px tall, 6px radius).
 * Disabled buttons stay at 50% opacity and show the reason nearby.
 */

export default function Button({
  variant = 'primary',
  type = 'button',
  disabled,
  children,
  ...props
}) {
  const styles =
    variant === 'primary'
      ? 'bg-primary text-white hover:bg-primary-dark disabled:hover:bg-primary'
      : 'border border-primary bg-white text-primary hover:bg-primary/5';
  return (
    <button
      type={type}
      disabled={disabled}
      className={`h-12 rounded-md px-6 text-base font-medium focus:outline-none focus:ring-2 focus:ring-primary-light focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${styles}`}
      {...props}
    >
      {children}
    </button>
  );
}
