import type { ButtonHTMLAttributes } from "react";
import { cx } from "@/lib/cx";
import { Icon, type IconName } from "./icon";
import styles from "./button.module.css";

type Look = { variant?: "primary" | "ghost" | "quiet" | "danger" | "danger-primary"; size?: "sm" | "lg"; block?: boolean; iconOnly?: boolean };

/** Class names for anything that should look like a button, such as a <Link>. */
export function buttonClass({ variant, size, block, iconOnly }: Look = {}, className?: string) {
  const variants = variant === "danger-primary" ? [styles.danger, styles.primary] : [variant && styles[variant]];
  return cx(styles.button, ...variants, size && styles[size], block && styles.block, iconOnly && styles.iconOnly, className);
}

type Props = Omit<Look, "iconOnly"> & { icon?: IconName; iconEnd?: IconName } & ButtonHTMLAttributes<HTMLButtonElement>;

export function Button({ icon, iconEnd, variant, size, block, className, children, type = "button", ...rest }: Props) {
  const iconSize = size === "sm" ? 15 : 17;
  return (
    <button type={type} className={buttonClass({ variant, size, block, iconOnly: !children }, className)} {...rest}>
      {icon && <Icon name={icon} size={iconSize} />}
      {children}
      {iconEnd && <Icon name={iconEnd} size={iconSize} />}
    </button>
  );
}
