"use client";

/**
 * A submit button that asks "Are you sure?" first. Use inside a server-action
 * <form> for destructive one-click actions (e.g. removing a payment record).
 */
export function ConfirmSubmit({
  message,
  className,
  children,
}: {
  message: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="submit"
      className={className}
      onClick={(e) => {
        if (!window.confirm(message)) e.preventDefault();
      }}
    >
      {children}
    </button>
  );
}
