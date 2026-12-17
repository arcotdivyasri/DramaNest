import { useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Compass, Sparkles, ShieldCheck, CheckCircle2, AlertCircle, Send } from "lucide-react";
import { submitFeedback, type FeedbackSubmissionResult } from "@/lib/companion.functions";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About — DramaNest" },
      {
        name: "description",
        content:
          "Learn about DramaNest, its verified 50-title catalogue, the AI Drama Companion, and send feedback.",
      },
    ],
  }),
  component: AboutPage,
});

function AboutPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [topic, setTopic] = useState("Catalogue Suggestion");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<FeedbackSubmissionResult | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (name.trim().length < 2) {
      setErrorMsg("Please enter your name (at least 2 characters).");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setErrorMsg("Please enter a valid email address.");
      return;
    }
    if (message.trim().length < 10) {
      setErrorMsg("Please write at least 10 characters in your feedback message.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await submitFeedback({
        data: {
          name: name.trim(),
          email: email.trim(),
          topic,
          message: message.trim(),
        },
      });
      setSubmitted(res);
      setName("");
      setEmail("");
      setMessage("");
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : "Could not submit feedback.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      {/* Header */}
      <section className="max-w-3xl">
        <p className="text-xs font-semibold tracking-wider text-soft-pink">About DramaNest</p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-soft-white sm:text-4xl">
          Discover dramas. Explore stories. Ask AI.
        </h1>
        <p className="mt-4 text-base leading-relaxed text-soft-white/85">
          DramaNest is a focused, distraction-free discovery companion built for Korean, Chinese,
          and global drama fans. Instead of bloated accounts, watchlists, or broken streaming links,
          DramaNest pairs a verified 50-title catalogue with an AI Drama Companion that speaks both
          English and typed Tenglish.
        </p>
      </section>

      {/* Main Features */}
      <section className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-3">
        <div className="rounded-2xl border border-lavender/20 bg-deep-purple/45 p-6">
          <Compass className="h-6 w-6 text-lavender" />
          <h2 className="mt-4 font-display text-lg font-bold text-soft-white">
            50 Verified Titles
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Curates 50 verified Korean, Chinese, and international titles—including{" "}
            <span className="text-soft-white/90">Queen of Tears</span>,{" "}
            <span className="text-soft-white/90">Hidden Love</span>, and{" "}
            <span className="text-soft-white/90">Descendants of the Sun</span>—with spoiler-safe
            synopses, cast credits, and platform availability.
          </p>
        </div>

        <div className="rounded-2xl border border-lavender/20 bg-deep-purple/45 p-6">
          <Sparkles className="h-6 w-6 text-soft-pink" />
          <h2 className="mt-4 font-display text-lg font-bold text-soft-white">
            AI Drama Companion
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Powered by Gemini AI for actor filmographies, birth dates and ages, natural English and
            typed Tenglish chat, and PNG/JPG/JPEG poster vision analysis.
          </p>
        </div>

        <div className="rounded-2xl border border-lavender/20 bg-deep-purple/45 p-6">
          <ShieldCheck className="h-6 w-6 text-lavender" />
          <h2 className="mt-4 font-display text-lg font-bold text-soft-white">
            Spoiler-Safe &amp; Honest
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Never spoils endings unless you ask, displays verified Indian streaming platform names
            without dead links, and keeps everything open with zero logins required.
          </p>
        </div>
      </section>

      {/* How to Use DramaNest */}
      <section className="mt-12 rounded-2xl border border-lavender/20 bg-deep-purple/35 p-6 sm:p-8">
        <h2 className="font-display text-2xl font-bold text-soft-white">How to Use DramaNest</h2>
        <div className="mt-5 grid grid-cols-1 gap-6 sm:grid-cols-2">
          <div>
            <h3 className="font-display text-sm font-semibold text-lavender">
              01. Browse Home &amp; Explore
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              Start on{" "}
              <Link to="/" className="text-soft-white underline hover:text-soft-pink">
                Home
              </Link>{" "}
              for the featured spotlight and trending picks, or open{" "}
              <Link to="/explore" className="text-soft-white underline hover:text-soft-pink">
                Explore
              </Link>{" "}
              to search by title or actor and filter across 9 story categories, countries,
              languages, years, and episode lengths.
            </p>
          </div>
          <div>
            <h3 className="font-display text-sm font-semibold text-lavender">
              02. Inspect Any Poster Modal
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              Tap any poster card to open its animated details modal—complete with alternate titles,
              cast list, episode format, spoiler-free synopsis, and verified Indian platforms.
            </p>
          </div>
          <div>
            <h3 className="font-display text-sm font-semibold text-lavender">
              03. Ask the AI Drama Companion
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              Head to{" "}
              <Link to="/companion" className="text-soft-white underline hover:text-soft-pink">
                AI Companion
              </Link>{" "}
              to ask for mood picks, scene or ending explanations, actor bios, or complete external
              filmographies in English or typed Tenglish.
            </p>
          </div>
          <div>
            <h3 className="font-display text-sm font-semibold text-lavender">
              04. Upload Drama Posters &amp; Scenes
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              Attach a PNG, JPG, or JPEG drama poster or screenshot in the composer for instant AI
              vision recognition and spoiler-safe scene context.
            </p>
          </div>
        </div>
      </section>

      {/* Feedback / Contact Section */}
      <section className="mt-12 rounded-2xl border border-lavender/25 bg-deep-purple/50 p-6 sm:p-8">
        <h2 className="font-display text-2xl font-bold text-soft-white">Send Feedback</h2>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Spot a detail to refine or want to suggest a future catalogue pick? Send us a note below.
        </p>

        {submitted ? (
          <div className="mt-6 rounded-xl border border-lavender/35 bg-midnight/80 p-5">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-soft-pink" />
              <div>
                <h3 className="font-display text-base font-semibold text-soft-white">
                  Thank you — feedback recorded
                </h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  {submitted.summary} Reference ID:{" "}
                  <span className="font-mono text-lavender">{submitted.referenceId}</span>
                </p>
                <button
                  type="button"
                  onClick={() => setSubmitted(null)}
                  className="mt-4 inline-flex min-h-[40px] items-center rounded-xl border border-lavender/30 bg-deep-purple px-4 py-2 text-xs font-semibold text-soft-white hover:bg-lavender hover:text-midnight transition-colors"
                >
                  Send Another Note
                </button>
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {errorMsg && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-xl border border-destructive/45 bg-destructive/15 px-4 py-3 text-sm text-soft-white"
              >
                <AlertCircle className="h-4 w-4 shrink-0 text-soft-pink" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="feedback-name"
                  className="block text-xs font-medium text-soft-white mb-1.5"
                >
                  Your Name
                </label>
                <input
                  id="feedback-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Divya"
                  className="h-11 w-full rounded-xl border border-lavender/25 bg-midnight/85 px-3.5 text-sm text-soft-white placeholder:text-muted-foreground focus:border-lavender focus:outline-none focus:ring-2 focus:ring-lavender/40"
                />
              </div>

              <div>
                <label
                  htmlFor="feedback-email"
                  className="block text-xs font-medium text-soft-white mb-1.5"
                >
                  Email Address
                </label>
                <input
                  id="feedback-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="h-11 w-full rounded-xl border border-lavender/25 bg-midnight/85 px-3.5 text-sm text-soft-white placeholder:text-muted-foreground focus:border-lavender focus:outline-none focus:ring-2 focus:ring-lavender/40"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="feedback-topic"
                className="block text-xs font-medium text-soft-white mb-1.5"
              >
                Topic
              </label>
              <select
                id="feedback-topic"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="h-11 w-full rounded-xl border border-lavender/25 bg-midnight/85 px-3.5 text-sm text-soft-white focus:border-lavender focus:outline-none"
              >
                <option value="Catalogue Suggestion">Catalogue Suggestion</option>
                <option value="Streaming Platform Update">Streaming Platform Update</option>
                <option value="AI Drama Companion Feedback">AI Drama Companion Feedback</option>
                <option value="General Feedback">General Feedback</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="feedback-message"
                className="block text-xs font-medium text-soft-white mb-1.5"
              >
                Message
              </label>
              <textarea
                id="feedback-message"
                required
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Share your thoughts, drama correction, or feature feedback..."
                className="w-full rounded-xl border border-lavender/25 bg-midnight/85 p-3.5 text-sm text-soft-white placeholder:text-muted-foreground focus:border-lavender focus:outline-none focus:ring-2 focus:ring-lavender/40"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-lavender px-6 py-2.5 text-sm font-semibold text-midnight transition-colors hover:bg-soft-pink disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              <span>{submitting ? "Sending..." : "Submit Feedback"}</span>
            </button>
          </form>
        )}
      </section>
    </div>
  );
}
