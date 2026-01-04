"use client";

import { useMemo, useState } from "react";

type Tone = "Negative" | "Neutral" | "Direct" | "Warm";
type Risk = "Low" | "Medium" | "High";
type RewriteStyle = "Direct" | "Neutral" | "Warm";

type ToneCheckSignal =
{
  phrase: string;
  why: string;
  severity: number;
};

type ToneCheckResult =
{
  tone: Tone;
  risk: Risk;
  summary: string;
  signals: ToneCheckSignal[];
  rewrites: Record<RewriteStyle, string>;
};

export default function Home()
{
  const [text, setText] = useState("");
  const [context, setContext] = useState("General");
  const [result, setResult] = useState<ToneCheckResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const charCount = useMemo(() => text.length, [text]);

  async function runCheck()
  {
    setError(null);
    setResult(null);
    setIsLoading(true);

    try
    {
      const res = await fetch
      (
        "/api/tonecheck",
        {
          method: "POST",
          headers:
          {
            "Content-Type": "application/json"
          },
          body: JSON.stringify
          (
            {
              text,
              context
            }
          )
        }
      );

      const data = await res.json();

      if (!res.ok)
      {
        setError(data?.detail ?? data?.error ?? "Request failed.");
        return;
      }

      setResult(data as ToneCheckResult);
    }
    catch (e: any)
    {
      setError(String(e?.message ?? e));
    }
    finally
    {
      setIsLoading(false);
    }
  }

  async function copy(textToCopy: string)
  {
    if (!textToCopy)
    {
      return;
    }

    try
    {
      await navigator.clipboard.writeText(textToCopy);
    }
    catch
    {
      const textarea = document.createElement("textarea");
      textarea.value = textToCopy;
      textarea.style.position = "fixed";
      textarea.style.left = "-9999px";
      textarea.style.top = "0";

      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();

      document.execCommand("copy");
      document.body.removeChild(textarea);
    }
  }

  return (
    <main className="tc-page">
      <h1 className="tc-title">
        ToneCheck
      </h1>

      <p className="tc-subtitle">
        UI prototype — AI-backed analysis via /api/tonecheck
      </p>

      <div className="tc-toolbar">
        <label className="tc-label">
          Context
        </label>

        <select
          className="tc-select"
          value={context}
          onChange={(e) => setContext(e.target.value)}
        >
          <option>General</option>
          <option>Email</option>
          <option>Slack / Discord</option>
          <option>Student Feedback</option>
          <option>Relationship</option>
        </select>

        <div className="tc-charcount">
          {charCount} chars
        </div>

        <button
          className="tc-primaryBtn"
          onClick={() => void runCheck()}
          disabled={!text.trim() || isLoading}
          type="button"
        >
          {isLoading ? "Checking..." : "Tone Check"}
        </button>
      </div>

      <textarea
        className="tc-textarea"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Paste the message you’re about to send…"
      />

      {error ? (
        <div className="tc-error">
          <strong>
            Error:
          </strong>
          <div className="tc-errorDetail">
            {error}
          </div>
        </div>
      ) : null}

      <div className="tc-grid">
        <section className="tc-card">
          <h2 className="tc-cardTitle">
            Tone Breakdown
          </h2>

          {!result ? (
            <div className="tc-muted">
              Run a check to see results.
            </div>
          ) : (
            <>
              <div className="tc-row">
                <div>
                  <div className="tc-muted" style={{ fontSize: 12 }}>
                    Tone
                  </div>
                  <strong className={`tc-tone-${result.tone}`}>
                    {result.tone}
                  </strong>
                </div>

                <div>
                  <div className="tc-muted" style={{ fontSize: 12 }}>
                    Risk
                  </div>
                  <strong className={`tc-risk-${result.risk}`}>
                  {result.risk}
                  </strong>
                </div>

                <div className="tc-rightMuted">
                  Context: {context}
                </div>
              </div>

              <p className="tc-summary">
                {result.summary}
              </p>

              <h3 className="tc-sectionTitle">
                Signals
              </h3>

              {result.signals.length === 0 ? (
                <div className="tc-muted">
                  No obvious red flags detected.
                </div>
              ) : (
                <ul className="tc-list">
                  {result.signals.map((s, i) => (
                    <li key={i}>
                      <strong>
                        {s.phrase}
                      </strong>
                      {" "}
                      — {s.why}
                      {" "}
                      <span className="tc-faint">
                        (sev {s.severity}/5)
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </section>

        <section className="tc-card">
          <h2 className="tc-cardTitle">
            Rewrite Suggestions
          </h2>

          {!result ? (
            <div className="tc-muted">
              Run a check to generate rewrites.
            </div>
          ) : (
            (Object.keys(result.rewrites) as RewriteStyle[]).map
            (
              (style) => (
                <div key={style} className="tc-rewriteBlock">
                  <div className="tc-rewriteLabel">
                    {style}
                  </div>

                  <div className="tc-rewriteBox">
                    {result.rewrites[style]}
                  </div>

                  <button
                    className="tc-secondaryBtn"
                    type="button"
                    onClick={() => void copy(result.rewrites[style])}
                  >
                    Copy
                  </button>
                </div>
              )
            )
          )}
        </section>
      </div>
    </main>
  );
}