import React, { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { DistortionWave } from "distortion-waves";
import "./style.css";

const messages = {
  question: "Do u wanna be my nigga?",
  decline: "Are u sure?🥲🥲",
  declined: "U made me upset b*tch😒",
  confirm: "Yay, ma nigga!😍",
};

function Message({ choice }) {
  return (
    <div className="surface">
      <h1>{messages[choice]}</h1>
    </div>
  );
}

function Invite() {
  const wave = useRef(null);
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
      playAnswer("confirm", event.currentTarget);
    }
  }

  function decline(event) {
    if (isDeclining) {
      playAnswer("declined", event.currentTarget);
    } else {
      showAnswer("decline");
    }
  }

  return (
    <main className="stage">
      <DistortionWave
        ref={wave}
        type="vertical"
        palette={isDeclining ? "#ff263d" : "colorful"}
        revealedContent={<Message choice={to} />}
        style={{ width: "min(100%, 570px)", borderRadius: 28, overflow: "hidden" }}
        overlay={
          <div className="actions" data-declining={isDeclining} role="group" aria-label="Your answer">
            <button
              type="button"
              className="confirm"
              aria-label={isDeclining ? "Back" : "Confirm"}
              aria-pressed={isDeclining ? undefined : to === "confirm"}
              onClick={confirm}
            >
              <span className="label" aria-hidden="true">Confirm</span>
              <svg className="label alternate arrow" viewBox="0 0 24 24" aria-hidden="true">
                <path d="m15 5-7 7 7 7" />
              </svg>
            </button>
            <button
              type="button"
              className="decline"
              aria-label={isDeclining ? "Yes, im sure" : "Decline"}
              onClick={decline}
            >
              <span className="label" aria-hidden="true">Decline</span>
              <span className="label alternate" aria-hidden="true">Yes, im sure</span>
            </button>
          </div>
        }
      >
        <Message choice={from} />
      </DistortionWave>
    </main>
  );
}

createRoot(document.getElementById("root")).render(<Invite />);
