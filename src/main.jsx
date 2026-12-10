import React, { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { DistortionWave } from "distortion-waves";
import { ChevronLeftIcon } from "lucide-react";
import { useAnalytics } from "./analytics";
import { Button } from "./ui/button";
import { Frame, FramePanel } from "./ui/frame";
import "./style.css";

const messages = {
  question: "Do u wanna be my nigga?",
  decline: "Are u sure?🥲🥲",
  declined: "U made me upset b*tch😒",
  confirm: "Yay, ma nigga!😍",
};

function Message({ choice }) {
  return (
    <Frame className="invite-frame">
      <FramePanel className="surface">
        <h1>{messages[choice]}</h1>
      </FramePanel>
    </Frame>
  );
}

function Stats({ totals, unavailable }) {
  if (unavailable && !totals) return <p className="stats">Stats unavailable</p>;

  return (
    <dl className="stats" aria-label="Site activity">
      <div><dt>Visitors</dt><dd>{totals?.visitors ?? "—"}</dd></div>
      <div><dt>Confirms</dt><dd>{totals?.confirms ?? "—"}</dd></div>
      <div><dt>Declines</dt><dd>{totals?.declines ?? "—"}</dd></div>
    </dl>
  );
}

function Invite() {
  const wave = useRef(null);
  const { totals, unavailable, track } = useAnalytics();
  const [{ from, to }, setAnswer] = useState({ from: "question", to: "question" });
  const isDeclining = to === "decline" || to === "declined";

  function playAnswer(choice, source) {
    // Commit the new view and palette before the wave captures the card.
    flushSync(() => {
      setAnswer({ from: to, to: choice });
    });
    wave.current?.play({ source });
  }

  function showAnswer(choice) {
    wave.current?.reset();
    setAnswer({ from: choice, to: choice });
  }

  function confirm(event) {
    if (isDeclining) {
      showAnswer("question");
    } else {
      void track("confirm");
      playAnswer("confirm", event.currentTarget);
    }
  }

  function decline(event) {
    if (isDeclining) {
      playAnswer("declined", event.currentTarget);
    } else {
      void track("decline");
      showAnswer("decline");
    }
  }

  return (
    <div className="site">
      <main className="stage">
        <div className="invite">
          <DistortionWave
            className="wave-card"
            ref={wave}
            type="vertical"
            palette={isDeclining ? "#ff263d" : "colorful"}
            revealedContent={<Message choice={to} />}
            style={{ width: "100%", borderRadius: 28, overflow: "hidden" }}
            overlay={
              <div className="actions" data-declining={isDeclining} role="group" aria-label="Your answer">
                <Button
                  size="xl"
                  type="button"
                  className="confirm"
                  aria-label={isDeclining ? "Back" : "Confirm"}
                  aria-pressed={isDeclining ? undefined : to === "confirm"}
                  onClick={confirm}
                >
                  <span className="label" aria-hidden="true">Confirm</span>
                  <ChevronLeftIcon className="label alternate arrow" aria-hidden="true" />
                </Button>
                <Button
                  variant="destructive"
                  size="xl"
                  type="button"
                  className="decline"
                  aria-label={isDeclining ? "Yes, im sure" : "Decline"}
                  onClick={decline}
                >
                  <span className="label" aria-hidden="true">Decline</span>
                  <span className="label alternate" aria-hidden="true">Yes, im sure</span>
                </Button>
              </div>
            }
          >
            <Message choice={from} />
          </DistortionWave>
          <Stats totals={totals} unavailable={unavailable} />
        </div>
      </main>
      <footer className="wordmark" aria-label="LiiLKing">
        <svg viewBox="0 -12 1000 178" preserveAspectRatio="none" aria-hidden="true">
          <text x="0" y="124" textLength="1000" lengthAdjust="spacingAndGlyphs">LiiLKing</text>
        </svg>
      </footer>
    </div>
  );
}

createRoot(document.getElementById("root")).render(<Invite />);
