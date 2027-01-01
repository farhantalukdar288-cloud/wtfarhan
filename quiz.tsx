import { MouseEvent, PointerEvent, useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

type Question = {
  text: string;
  options: string[];
  answer: string;
  right: string[];
  wrong: string;
  runaway?: string; // this option runs away from the visitor
};

const QUESTIONS: Question[] = [
  {
    text: 'Am I crack?',
    options: ['Yes', 'No'],
    answer: 'Yes',
    right: ['Correct! You know me too well.', 'Finally, someone who gets it.'],
    wrong: 'Wrong! I’m 100% crack, certified.',
    runaway: 'No',
  },
  {
    text: 'It’s always about that one. Who is it?',
    options: ['F', 'E', 'T', 'S', 'M', 'A'],
    answer: 'E',
    right: ['Correct.'],
    wrong: 'Not that one.',
  },
  {
    text: 'Am I a good person?',
    options: ['Yes', 'No'],
    answer: 'Yes',
    right: ['Thanks, cuh!'],
    wrong:
      'Oh hell nah! I’m really a very well-made person. Don’t judge a book by its cover.',
  },
];

const SCORE_LINES = [
  'Who are you?',
  'Do you even know me?',
  'Pretty close, cuh.',
  'Okay, you really know me!',
];

const MAX_DODGES = 5;

export default function Quiz() {
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [picked, setPicked] = useState('');
  const [reply, setReply] = useState('');
  const [dodges, setDodges] = useState(0);
  const [spot, setSpot] = useState<{ left: number; top: number } | null>(null);

  const question = QUESTIONS[index];
  const finished = index >= QUESTIONS.length;

  function runAway(button: HTMLButtonElement) {
    const box = button.getBoundingClientRect();
    const maxLeft = Math.max(16, window.innerWidth - box.width - 16);
    const maxTop = Math.max(90, window.innerHeight - box.height - 90);
    // Try a few random spots and keep the one farthest from the current spot.
    let best = { left: 16, top: 90 };
    let bestDistance = -1;
    for (let i = 0; i < 6; i++) {
      const left = 16 + Math.random() * (maxLeft - 16);
      const top = 90 + Math.random() * (maxTop - 90);
      const distance = Math.hypot(left - box.left, top - box.top);
      if (distance > bestDistance) {
        best = { left, top };
        bestDistance = distance;
      }
    }
    setSpot(best);
    setDodges((count) => count + 1);
  }

  function choose(option: string, event: MouseEvent<HTMLButtonElement>) {
    if (picked) return;
    if (option === question.runaway && dodges < MAX_DODGES) {
      runAway(event.currentTarget);
      return;
    }
    const correct = option === question.answer;
    setPicked(option);
    setSpot(null);
    setReply(
      correct
        ? question.right[Math.floor(Math.random() * question.right.length)]
        : question.wrong
    );
    if (correct) setScore((value) => value + 1);
  }

  function hover(option: string, event: PointerEvent<HTMLButtonElement>) {
    if (event.pointerType !== 'mouse' || picked) return;
    if (option === question.runaway && dodges < MAX_DODGES) runAway(event.currentTarget);
  }

  function next() {
    setIndex(index + 1);
    setPicked('');
    setReply('');
    setDodges(0);
    setSpot(null);
  }

  function restart() {
    setIndex(0);
    setScore(0);
    setPicked('');
    setReply('');
    setDodges(0);
    setSpot(null);
  }

  return (
    <>
      <Head>
        <title>3 Shots — FARHAN</title>
        <meta name="description" content="Three questions about Farhan." />
      </Head>

      <main className="site">
        <div style={{ paddingTop: '28px' }}>
          <Link href="/" className="back-link" style={{ marginBottom: 0 }}>
            <ArrowLeft size={16} /> Back
          </Link>
        </div>

        <section className="quiz">
          <span className="quiz-kicker">
            {finished ? 'RESULT' : `SHOT ${index + 1} OF ${QUESTIONS.length}`}
          </span>
          <h1>
            3 <em>Shots</em>
          </h1>

          <div className="quiz-card">
            {finished ? (
              <>
                <strong className="quiz-score">
                  {score}/{QUESTIONS.length}
                </strong>
                <p>{SCORE_LINES[score]}</p>
                <button type="button" className="quiz-next" onClick={restart}>
                  Try again
                </button>
              </>
            ) : (
              <>
                <h2>{question.text}</h2>
                <div
                  className={question.options.length > 2 ? 'quiz-options six' : 'quiz-options'}
                >
                  {question.options.map((option) => {
                    const runningAway = option === question.runaway && spot !== null;
                    let state = '';
                    if (picked && option === question.answer) state = ' is-right';
                    else if (picked === option) state = ' is-wrong';
                    return (
                      <div className="quiz-slot" key={`${index}-${option}`}>
                        <button
                          type="button"
                          className={`quiz-option${state}${runningAway ? ' is-running' : ''}`}
                          style={runningAway ? spot : undefined}
                          onClick={(event) => choose(option, event)}
                          onPointerEnter={(event) => hover(option, event)}
                          disabled={Boolean(picked)}
                        >
                          {option}
                        </button>
                      </div>
                    );
                  })}
                </div>
                {picked && (
                  <>
                    <p aria-live="polite">{reply}</p>
                    <button type="button" className="quiz-next" onClick={next}>
                      {index + 1 === QUESTIONS.length ? 'See score' : 'Next'}
                    </button>
                  </>
                )}
              </>
            )}
          </div>
        </section>

        <footer>
          <span>© 2026 FARHAN</span>
          <span>Made for my world.</span>
        </footer>
      </main>

      <style jsx global>{`
        .quiz {
          flex: 1;
          width: 100%;
          max-width: 520px;
          margin: 0 auto;
          padding: 44px 0 70px;
          text-align: center;
        }
        .quiz-kicker {
          color: #b7e578;
          font-size: 11px;
          font-weight: 800;
          letter-spacing: 2.4px;
        }
        .quiz h1 {
          margin: 12px 0 28px;
          font-size: clamp(44px, 12vw, 72px);
          letter-spacing: -3px;
        }
        .quiz h1 em {
          font-style: normal;
          color: #b7e578;
        }
        .quiz-card {
          padding: 28px 20px;
          border: 1px solid #2b2d3b;
          border-radius: 24px;
          background: #13141b;
        }
        .quiz-card h2 {
          margin: 0 0 24px;
          font-size: 24px;
          line-height: 1.35;
        }
        .quiz-card p {
          margin: 22px 0 16px;
          line-height: 1.6;
        }
        .quiz-options {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px;
        }
        .quiz-options.six {
          grid-template-columns: repeat(3, 1fr);
        }
        .quiz-slot {
          min-height: 54px;
        }
        .quiz-option {
          width: 100%;
          height: 54px;
          border: 1px solid #2c2e3c;
          border-radius: 16px;
          background: #090a0e;
          color: #f3f1ec;
          font-size: 17px;
          font-weight: 800;
          cursor: pointer;
        }
        .quiz-option.is-running {
          position: fixed;
          width: 130px;
          z-index: 45;
          transition: left 0.3s ease, top 0.3s ease;
        }
        .quiz-option.is-right {
          border-color: #b7e578;
          color: #b7e578;
        }
        .quiz-option.is-wrong {
          border-color: #f87171;
          color: #f87171;
        }
        .quiz-option:disabled {
          cursor: default;
        }
        .quiz-score {
          font-size: 64px;
          color: #b7e578;
        }
        .quiz-next {
          padding: 12px 26px;
          border: 0;
          border-radius: 999px;
          background: #b7e578;
          color: #10120c;
          font-weight: 800;
          cursor: pointer;
        }
      `}</style>
    </>
  );
}
