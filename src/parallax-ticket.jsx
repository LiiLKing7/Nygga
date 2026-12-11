import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { BorderBeam } from "border-beam";
import { ArrowLeftIcon, ArrowUpRightIcon, AtSignIcon, CameraIcon, SendIcon } from "lucide-react";
import { GlassEnabled } from "./glass-button";
import { Frame, FramePanel } from "./ui/frame";

const tilt = 14;
const depth = 12;

function spring(value, stiffness, damping) {
  return { value, target: value, velocity: 0, stiffness, damping };
}

function step(spring, dt) {
  const acceleration = spring.stiffness * (spring.target - spring.value) - spring.damping * spring.velocity;
  spring.velocity += acceleration * dt;
  spring.value += spring.velocity * dt;
}

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

const links = [
  { name: "Instagram", handle: "@sarvarumrzaqov", href: "https://www.instagram.com/sarvarumrzaqov/", Icon: CameraIcon },
  { name: "Telegram", handle: "@SarvarUmrzaqov", href: "https://t.me/SarvarUmrzaqov", Icon: SendIcon },
];

export function ParallaxTicket({ children, footer, waveActive }) {
  const stage = useRef(null);
  const ticket = useRef(null);
  const frontButton = useRef(null);
  const backButton = useRef(null);
  const motion = useRef(null);
  const [flipped, setFlipped] = useState(false);
  const [turning, setTurning] = useState(false);

  useEffect(() => {
    const node = ticket.current;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const pitch = spring(0, 220, 18);
    const yaw = spring(0, 220, 18);
    const flip = spring(0, 170, 15);
    const lift = spring(1, 300, 18);
    const plane = spring(1, 220, 18);
    const springs = [pitch, yaw, flip, lift, plane];
    let pointer = null;
    let flipPending = false;
    let elapsed = 0;
    let previous = performance.now();

    motion.current = {
      point(x, y) { pointer = { x, y }; },
      leave() { pointer = null; },
      press() { lift.target = 0.97; },
      release() { lift.target = 1; },
      flip(showBack) {
        flipPending = true;
        flip.target = showBack ? 180 : 0;
        flip.stiffness = showBack ? 170 : 950;
        flip.damping = showBack ? 15 : 56;
        flip.velocity = 0;
        lift.velocity += 1.5;
      },
    };
    const release = motion.current.release;
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);

    function animate(now) {
      const dt = Math.min((now - previous) / 1000, 1 / 30);
      previous = now;

      const reduced = reducedMotion.matches;
      const flat = node.parentElement.dataset.waveActive === "true";
      elapsed += dt;
      pitch.target = reduced ? 0 : pointer ? -pointer.y * tilt : Math.sin(elapsed * 0.9) * 4;
      yaw.target = reduced ? 0 : pointer ? pointer.x * tilt : Math.cos(elapsed * 0.7) * 7;
      plane.target = flat ? 0 : 1;
      if (flat) {
        plane.value = 0;
        plane.velocity = 0;
      }

      if (reduced) {
        for (const item of springs) {
          item.value = item.target;
          item.velocity = 0;
        }
        lift.value = 1;
      } else {
        for (let substep = 0; substep < 4; substep += 1) {
          for (const item of springs) step(item, dt / 4);
        }
        if (flipPending && Math.abs(flip.target - flip.value) < 1 && Math.abs(flip.velocity) < 18) {
          flip.value = flip.target;
          flip.velocity = 0;
        }
      }

      const x = yaw.value / tilt;
      const y = -pitch.value / tilt;
      node.style.setProperty("--ticket-pitch", `${pitch.value * plane.value}deg`);
      node.style.setProperty("--ticket-yaw", `${yaw.value * plane.value}deg`);
      node.style.setProperty("--ticket-flip", `${flip.value}deg`);
      node.style.setProperty("--ticket-scale", 1 + (lift.value - 1) * plane.value);
      node.style.setProperty("--depth-x", `${x * depth}px`);
      node.style.setProperty("--depth-y", `${y * depth}px`);
      if (flipPending && flip.value === flip.target) {
        flipPending = false;
        setTurning(false);
        (flip.target === 180 ? backButton : frontButton).current?.focus({ preventScroll: true });
      }
      frame = requestAnimationFrame(animate);
    }

    let frame = requestAnimationFrame(animate);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", release);
      motion.current = null;
    };
  }, []);

  function toggle() {
    if (turning || !motion.current) return;
    const showBack = !flipped;
    // Release backdrop filters before starting the 3D transform.
    flushSync(() => {
      setTurning(true);
      setFlipped(showBack);
    });
    motion.current.flip(showBack);
  }

  function move(event) {
    if (event.pointerType === "touch") return;
    const bounds = stage.current.getBoundingClientRect();
    const x = clamp((event.clientX - bounds.left) / bounds.width * 2 - 1, -1, 1);
    const y = clamp((event.clientY - bounds.top) / bounds.height * 2 - 1, -1, 1);
    motion.current?.point(x, y);
  }

  return (
    <div
      className="ticket-stage"
      data-wave-active={waveActive}
      data-turning={turning}
      ref={stage}
      onPointerMove={move}
      onPointerLeave={() => motion.current?.leave()}
      onPointerDown={() => motion.current?.press()}
      onClick={(event) => {
        if (event.target.closest(".surface, .social-panel") && !event.target.closest("button, a")) toggle();
      }}
    >
      <div className="ticket" ref={ticket}>
        <Frame className="invite ticket-face" inert={flipped}>
          <GlassEnabled.Provider value={!flipped && !turning}>
            <FramePanel className="invite-panel">
              {children}
              <button type="button" ref={frontButton} className="ticket-toggle socials-toggle" onClick={toggle}>
                <span className="socials-toggle-content">
                  <AtSignIcon aria-hidden="true" />
                  Socials
                </span>
              </button>
            </FramePanel>
          </GlassEnabled.Provider>
          {footer}
        </Frame>
        <Frame className="invite ticket-face ticket-back" inert={!flipped}>
          <GlassEnabled.Provider value={false}>
            <BorderBeam
              className="panel-beam-back"
              size="md"
              colorVariant="mono"
              strength={0.9}
              glowSize={1.45}
              borderRadius={20}
              theme="dark"
              active={flipped && !turning}
            >
              <FramePanel className="invite-panel social-panel">
              <button type="button" ref={backButton} className="ticket-toggle" onClick={toggle}>
                <ArrowLeftIcon aria-hidden="true" />
                Back to invite
              </button>
              <div className="social-content">
                <h2>LiiL.NYG</h2>
                <nav className="social-links" aria-label="LiiL.NYG social profiles">
                  {links.map(({ name, handle, href, Icon }) => (
                    <a className="social-link" key={name} href={href} target="_blank" rel="noopener noreferrer">
                      <span className="social-icon"><Icon aria-hidden="true" /></span>
                      <span className="social-label"><strong>{name}</strong><span>{handle}</span></span>
                      <ArrowUpRightIcon className="social-arrow" aria-hidden="true" />
                    </a>
                  ))}
                </nav>
              </div>
              </FramePanel>
            </BorderBeam>
          </GlassEnabled.Provider>
        </Frame>
      </div>
    </div>
  );
}
