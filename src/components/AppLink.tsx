import { forwardRef } from "react";
import type { AnchorHTMLAttributes } from "react";
import { Link } from "react-router-dom";

/**
 * Adapter for Astryx's LinkProvider: Astryx passes `href`, React Router wants `to`.
 */
export const AppLink = forwardRef<
  HTMLAnchorElement,
  AnchorHTMLAttributes<HTMLAnchorElement>
>(function AppLink({ href, children, ...rest }, ref) {
  return (
    <Link ref={ref} to={href ?? "/"} {...rest}>
      {children}
    </Link>
  );
});
