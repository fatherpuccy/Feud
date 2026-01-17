import React, { forwardRef } from "react";

const cx = (...classes) => classes.filter(Boolean).join(" ");

const variants = {
  primary: "bg-orange-500 text-white hover:bg-orange-600",
  secondary: "bg-white text-gray-900 border border-gray-200 hover:bg-gray-100",
  ghost: "bg-transparent text-gray-900 hover:bg-gray-50",
};

const sizes = {
  md: "h-10 px-4 py-2",
  sm: "h-8 px-3 text-sm",
  lg: "h-11 px-8",
  icon: "h-10 w-10 p-0",
};

export const Button = forwardRef(
  ({ className = "", variant = "primary", size = "md", asChild = false, children, ...props }, ref) => {
    const classes = cx(
      "inline-flex items-center justify-center rounded-md font-semibold transition focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500 disabled:opacity-50 disabled:pointer-events-none",
      variants[variant] ?? variants.primary,
      sizes[size] ?? sizes.md,
      className
    );

    if (asChild && React.isValidElement(children)) {
      return React.cloneElement(children, {
        ref,
        className: cx(classes, children.props.className),
        ...props,
      });
    }

    return (
      <button ref={ref} className={classes} {...props}>
        {children}
      </button>
    );
  }
);

Button.displayName = "Button";

export default Button;
