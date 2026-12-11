import React, { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { DistortionWave } from "distortion-waves";
import { ChevronLeftIcon, CircleCheckIcon, CircleXIcon, UsersIcon } from "lucide-react";
import siteLogo from "./assets/liil-nyg-logo-transparent.png";
import { useAnalytics } from "./analytics";
import { GlassButton } from "./glass-button";
import GradientASCII from "./gradient-ascii/GradientASCII";
import { ParallaxTicket } from "./parallax-ticket";
import { FrameFooter } from "./ui/frame";
import "./style.css";

const messages = {
  question: "Do u wanna be my nigga?",
  decline: "Are u sure?🥲🥲",
  confirm: "Yay, ma nigga!😍",
};

const roasts = [
  "U made me upset b*tch😒",
  "Stop it, loutaber. 🙄",
  "That button is not a drum. 🥁",
  "Bro, it said Decline, not Replay. 🔁",
  "Still here? The exit is behind you. 🚪",
  "Even the button needs a break. 😮‍💨",
  "You just unlocked another bad decision. 🏆",
  "At this point, we’re basically friends. 🤝",
];

const waveStyle = {
  aberration: 0.45,
  gatherGlow: 0,
  hairlineOpacity: 0,
  particleCount: 0,
  rimStrength: 0,
};

const asciiPalettes = {
  neutral: ["#252525", "#434343", "#858585"],
  green: ["#112e24", "#236a49", "#73d69c"],
  rose: ["#302027", "#754651", "#e297a1"],
  red: ["#37191e", "#8f2738", "#ff5a66"],
};

function Message({ choice }) {
  return (
    <div className="surface">
      <h1>{typeof choice === "number" ? roasts[choice] : messages[choice]}</h1>
    </div>
  );
}

function Stats({ totals, unavailable }) {
  return (
    <FrameFooter className="stats-footer">
      <dl className="stats" aria-label={unavailable && !totals ? "Stats unavailable" : "Site activity"}>
        <div>
          <dt><UsersIcon aria-hidden="true" /> Visitors</dt>
          <dd>{totals?.visitors ?? "—"}</dd>
        </div>
        <div>
          <dt><CircleCheckIcon aria-hidden="true" /> Confirms</dt>
          <dd>{totals?.confirms ?? "—"}</dd>
        </div>
        <div>
          <dt><CircleXIcon aria-hidden="true" /> Declines</dt>
          <dd>{totals?.declines ?? "—"}</dd>
        </div>
      </dl>
    </FrameFooter>
  );
}

function Invite() {
  const wave = useRef(null);
  const { totals, unavailable, track } = useAnalytics();
  const [{ from, to }, setAnswer] = useState({ from: "question", to: "question" });
  const [waveActive, setWaveActive] = useState(false);
  const [hoverTone, setHoverTone] = useState(null);
  const isDeclining = to === "decline" || typeof to === "number";
  const tone = isDeclining ? "red" : hoverTone ?? (to === "confirm" ? "green" : "neutral");

  function previewTone(event, nextTone) {
    if (event.pointerType !== "touch") setHoverTone(nextTone);
  }

  function playAnswer(choice, source) {
    // Commit the new view and palette before the wave captures the card.
    flushSync(() => {
      setAnswer({ from: to, to: choice });
      setWaveActive(true);
    });
    if (wave.current) wave.current.play({ source });
    else setWaveActive(false);
  }

  function showAnswer(choice) {
    wave.current?.reset();
    setWaveActive(false);
    setAnswer({ from: choice, to: choice });
  }

  function confirm(event) {
    if (isDeclining) {
      setHoverTone(null);
      showAnswer("question");
    } else {
      void track("confirm");
      playAnswer("confirm", event.currentTarget);
    }
  }

  function decline(event) {
    if (isDeclining) {
      const next = typeof to === "number" ? (to + 1) % roasts.length : 0;
      playAnswer(next, event.currentTarget);
    } else {
      void track("decline");
      showAnswer("decline");
    }
  }

  return (
    <div className="site">
      <main className="stage">
        <ParallaxTicket
          waveActive={waveActive}
          footer={<Stats totals={totals} unavailable={unavailable} />}
        >
          <DistortionWave
            ref={wave}
            type="vertical"
            waveStyle={waveStyle}
            live={false}
            onFinish={() => setWaveActive(false)}
            palette={isDeclining ? "#ff263d" : "colorful"}
            revealedContent={<Message choice={to} />}
            style={{ borderRadius: "inherit", overflow: "hidden" }}
            overlay={
              <>
                <GradientASCII
                  className="invite-ascii"
                  aria-hidden="true"
                  colors={asciiPalettes[tone]}
                  shape="rise"
                  characters=" =+xX0S8#@"
                  cellSize={15}
                  density={0.8}
                  dpr={1}
                  speed={0.42}
                  glow={0}
                  mouseInteraction={false}
                  clickEffect="none"
                  intro={false}
                />
                <div className="actions" data-declining={isDeclining} role="group" aria-label="Your answer">
                  <GlassButton
                    className="confirm"
                    aria-label={isDeclining ? "Back" : "Confirm"}
                    aria-pressed={isDeclining ? undefined : to === "confirm"}
                    onPointerEnter={(event) => previewTone(event, "green")}
                    onPointerLeave={() => setHoverTone(null)}
                    onClick={confirm}
                  >
                    <span className="label" aria-hidden="true">Confirm</span>
                    <ChevronLeftIcon className="label alternate arrow" aria-hidden="true" />
                  </GlassButton>
                  <GlassButton
                    className="decline"
                    aria-label={isDeclining ? "Yes, im sure" : "Decline"}
                    onPointerEnter={(event) => previewTone(event, "rose")}
                    onPointerLeave={() => setHoverTone(null)}
                    onClick={decline}
                  >
                    <span className="label" aria-hidden="true">Decline</span>
                    <span className="label alternate" aria-hidden="true">Yes, im sure</span>
                  </GlassButton>
                </div>
              </>
            }
          >
            <Message choice={from} />
          </DistortionWave>
        </ParallaxTicket>
      </main>
      <footer className="wordmark">
        <span className="wordmark-brand"><img src={siteLogo} alt="" />LiiL.NYG</span>
      </footer>
    </div>
  );
}

createRoot(document.getElementById("root")).render(<Invite />);
