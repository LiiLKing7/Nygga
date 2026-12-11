import { createContext, useContext, useLayoutEffect, useRef } from "react";
import { createGlass } from "./vendor/liquid-glass/liquid-glass.js";

export const GlassEnabled = createContext(true);

export function GlassButton({ children, className, ...props }) {
  const lens = useRef(null);
  const glassEnabled = useContext(GlassEnabled);

  useLayoutEffect(() => {
    if (!glassEnabled) return;
    const glass = createGlass(lens.current, {
      fit: true,
      radius: 999,
      mode: "backdrop",
      fallback: "none",
      refraction: 52,
      bezel: 0.65,
      curvature: 2.5,
      blur: 0,
      specular: 0,
      chroma: 0.08,
    });
    return () => glass.destroy();
  }, [glassEnabled]);

  return (
    <button type="button" className={`glass-button ${className}`} data-glass={glassEnabled} {...props}>
      {glassEnabled && <span ref={lens} className="glass-button-lens" aria-hidden="true" />}
      <span className="glass-button-content">{children}</span>
    </button>
  );
}
