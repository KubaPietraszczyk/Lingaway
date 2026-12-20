import React from "react";

export type M3ButtonVariant = "filled" | "tonal" | "outlined" | "text" | "fab";
export type M3ButtonSize = "sm" | "md" | "lg";

interface M3ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: M3ButtonVariant;
  size?: M3ButtonSize;
  fullWidth?: boolean;
}

const variantStyles: Record<M3ButtonVariant, string> = {
  filled:
    "bg-primary text-on-primary shadow-sm rounded-full disabled:bg-surface-container-highest disabled:text-on-surface-variant disabled:shadow-none",
  tonal:
    "bg-secondary-container text-on-secondary-container rounded-full disabled:bg-surface-container-highest disabled:text-on-surface-variant",
  outlined:
    "bg-transparent border border-outline text-primary rounded-full disabled:border-outline-variant disabled:text-on-surface-variant",
  text: "bg-transparent text-primary rounded-full disabled:text-on-surface-variant",
  fab: "bg-primary-container text-on-primary-container shadow-md rounded-2xl disabled:bg-surface-container-highest disabled:text-on-surface-variant disabled:shadow-none",
};

const sizeStyles: Record<M3ButtonSize, string> = {
  sm: "min-h-9 px-4 text-xs font-medium gap-1.5",
  md: "min-h-10 px-6 text-sm font-medium gap-2",
  lg: "min-h-12 px-7 text-sm font-semibold gap-2.5",
};

export const M3Button = React.forwardRef<HTMLButtonElement, M3ButtonProps>(
  (
    {
      variant = "filled",
      size = "md",
      fullWidth = false,
      className = "",
      type = "button",
      children,
      ...props
    },
    ref
  ) => {
    return (
      <button
        ref={ref}
        type={type}
        className={`m3-state-layer inline-flex items-center justify-center cursor-pointer select-none transition-transform duration-150 active:scale-[0.98] disabled:opacity-75 disabled:pointer-events-none ${variantStyles[variant]} ${sizeStyles[size]} ${
          fullWidth ? "w-full" : ""
        } ${className}`}
        {...props}
      >
        {children}
      </button>
    );
  }
);

M3Button.displayName = "M3Button";
