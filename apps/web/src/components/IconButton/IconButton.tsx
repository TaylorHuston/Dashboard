import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import styles from "./IconButton.module.css";

export interface IconButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "aria-label"> {
  label: string;
  children: ReactNode;
  size?: "toolbar" | "touch";
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { children, className, label, size = "toolbar", title, type = "button", ...props },
  ref,
) {
  const classes = [styles.button, styles[size], className].filter(Boolean).join(" ");

  return (
    <button
      {...props}
      ref={ref}
      aria-label={label}
      className={classes}
      title={title ?? label}
      type={type}
    >
      {children}
    </button>
  );
});
