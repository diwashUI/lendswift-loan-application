/**
 * Step indicator: "Step X of N", an accent progress bar, and the step
 * titles as buttons. Completed steps are clickable to go back and edit;
 * the current step is highlighted; future steps are shown but not
 * clickable. The title list collapses on small screens.
 */

export default function StepIndicator({ steps, currentIndex, maxReached, onSelect }) {
  const total = steps.length;
  const progress = total > 1 ? (currentIndex / (total - 1)) * 100 : 100;

  return (
    <nav aria-label="Application progress" className="mb-6">
      <p className="text-sm font-medium text-gray-600" aria-live="polite">
        Step {currentIndex + 1} of {total}
      </p>
      <div
        className="mt-2 h-2 overflow-hidden rounded-full bg-gray-200"
        role="progressbar"
        aria-valuenow={currentIndex + 1}
        aria-valuemin={1}
        aria-valuemax={total}
        aria-label={`Step ${currentIndex + 1} of ${total}`}
      >
        <div
          className="h-full rounded-full bg-accent transition-all duration-300"
          style={{ width: `${progress}%` }}
        />
      </div>
      <ol className="mt-3 hidden gap-2 sm:flex">
        {steps.map((step, index) => {
          const isCurrent = index === currentIndex;
          const isReached = index <= maxReached;
          return (
            <li key={step.id} className="flex-1">
              <button
                type="button"
                disabled={!isReached}
                onClick={() => onSelect(index)}
                aria-current={isCurrent ? 'step' : undefined}
                className={`w-full rounded-md border px-2 py-2 text-left text-[13px] leading-tight focus:outline-none focus:ring-2 focus:ring-primary-light ${
                  isCurrent
                    ? 'border-primary bg-primary font-medium text-white'
                    : isReached
                      ? 'border-accent bg-white font-medium text-accent-dark hover:border-accent-dark'
                      : 'cursor-not-allowed border-gray-200 bg-white text-gray-400'
                }`}
              >
                <span className="mr-1" aria-hidden="true">
                  {isReached && !isCurrent ? '✓ ' : ''}
                </span>
                {step.title}
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
