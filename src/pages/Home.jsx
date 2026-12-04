import { Link } from 'react-router-dom';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import QuizRoundedIcon from '@mui/icons-material/QuizRounded';
import PsychologyRoundedIcon from '@mui/icons-material/PsychologyRounded';
import RecordVoiceOverRoundedIcon from '@mui/icons-material/RecordVoiceOverRounded';
import CalendarMonthRoundedIcon from '@mui/icons-material/CalendarMonthRounded';
import TrackChangesRoundedIcon from '@mui/icons-material/TrackChangesRounded';
import PictureAsPdfRoundedIcon from '@mui/icons-material/PictureAsPdfRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import Brand from '../components/ui/Brand';
import useAuthStore from '../store/auth.store';
import './home.scss';

const STEPS = [
  {
    n: '01',
    title: 'Paste the job description',
    body: 'Drop in the role requirements and responsibilities. PrepLy extracts the technical and behavioral signals interviewers look for.',
  },
  {
    n: '02',
    title: 'Add your resume or summary',
    body: 'Upload a PDF resume or summarize your background so every answer outline is grounded in your real projects.',
  },
  {
    n: '03',
    title: 'Follow your 7-day brief',
    body: 'Review targeted questions, interviewer intent, skill gaps, and a day-by-day preparation schedule.',
  },
];

const FEATURES = [
  {
    Icon: QuizRoundedIcon,
    title: 'Role-matched questions',
    body: 'Technical and behavioral questions generated directly from the job post rather than a generic bank.',
  },
  {
    Icon: PsychologyRoundedIcon,
    title: 'Interviewer intent decoded',
    body: 'Understand what each question is actually evaluating so your answers hit the core rubric.',
  },
  {
    Icon: RecordVoiceOverRoundedIcon,
    title: 'Tailored answer outlines',
    body: 'Structured talking points anchored to your own experience and measurable outcomes.',
  },
  {
    Icon: CalendarMonthRoundedIcon,
    title: '7-day preparation roadmap',
    body: 'A concrete daily study and rehearsal plan prioritized around the highest-impact topics.',
  },
  {
    Icon: TrackChangesRoundedIcon,
    title: 'Match score & skill gaps',
    body: 'See how your profile aligns with the role and which areas to strengthen before interview day.',
  },
  {
    Icon: PictureAsPdfRoundedIcon,
    title: 'Tailored resume PDF',
    body: 'Export a clean, role-aligned PDF resume directly from your generated brief.',
  },
];

const Home = () => {
  const user = useAuthStore((state) => state.user);
  const authed = Boolean(user);

  const primaryTo = authed ? '/workspace' : '/register';
  const primaryLabel = authed ? 'Open history' : 'Start preparing';
  const secondaryTo = authed ? '/account' : '/login';
  const secondaryLabel = authed ? 'My account' : 'Sign in';

  return (
    <div className="landing">
      <main>
        <section className="hero-band">
          <div className="hero">
            <div className="hero__copy">
              <span className="hero__pill">
                <span className="hero__pill-dot" aria-hidden="true" />
                Role-specific interview intelligence
              </span>
              <h1>
                Walk in knowing <span>exactly what to say.</span>
              </h1>
              <p className="hero__lede">
                Paste any job description and attach your resume. PrepLy builds a structured brief
                with likely questions, strong answer outlines, and a 7-day study plan.
              </p>
              <div className="hero__actions">
                <Link to={primaryTo} className="btn btn--primary">
                  <span>{primaryLabel}</span>
                  <ArrowForwardRoundedIcon sx={{ fontSize: 18 }} aria-hidden="true" />
                </Link>
                <Link to={secondaryTo} className="btn btn--outline">{secondaryLabel}</Link>
              </div>
              <div className="hero__trust">
                <span><CheckCircleRoundedIcon sx={{ fontSize: 15 }} aria-hidden="true" /> Free starter plan</span>
                <span><CheckCircleRoundedIcon sx={{ fontSize: 15 }} aria-hidden="true" /> No card required</span>
                <span><CheckCircleRoundedIcon sx={{ fontSize: 15 }} aria-hidden="true" /> Resume PDF export</span>
              </div>
            </div>

            <div className="hero__visual" aria-hidden="true">
              <article className="brief-card">
                <header className="brief-card__top">
                  <div className="brief-card__dots">
                    <span /><span /><span />
                  </div>
                  <span className="brief-card__status">Sample Brief</span>
                </header>

                <div className="brief-card__head">
                  <div>
                    <p className="mono">Target role</p>
                    <h2>Senior Frontend Engineer</h2>
                    <p className="brief-card__meta">12 questions · 7-day plan · 3 skill gaps</p>
                  </div>
                  <div className="brief-card__score-box">
                    <span className="brief-card__score-num">92%</span>
                    <span className="brief-card__score-label">Match</span>
                  </div>
                </div>

                <div className="brief-card__bar">
                  <span style={{ width: '92%' }} />
                </div>

                <div className="brief-card__qbox">
                  <p className="brief-card__question-label mono">Technical Question 03</p>
                  <p className="brief-card__question">
                    &ldquo;Tell us about a time you improved performance on a large web app. What did you measure?&rdquo;
                  </p>
                  <div className="brief-card__chips">
                    <span>System Design</span>
                    <span>TypeScript</span>
                    <span>Core Web Vitals</span>
                  </div>
                </div>

                <footer className="brief-card__footer">
                  <span className="mono">Day 01 / Architecture &amp; Profiling</span>
                  <span className="brief-card__ready">Ready</span>
                </footer>
              </article>
            </div>
          </div>
        </section>

        <section className="how" id="how">
          <header className="section-head">
            <p className="eyebrow">Workflow</p>
            <h2>From job post to interview brief in three steps.</h2>
          </header>

          <ol className="steps">
            {STEPS.map((step) => (
              <li className="step-card" key={step.n}>
                <span className="step-card__num mono">{step.n}</span>
                <h3>{step.title}</h3>
                <p>{step.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="inside" id="inside">
          <div className="inside__inner">
            <header className="section-head section-head--center">
              <p className="eyebrow">Inside every brief</p>
              <h2>Everything you need to prepare with structure.</h2>
              <p className="section-head__sub">
                Built around the exact role requirements and your background so you spend time on what actually moves the needle.
              </p>
            </header>

            <div className="features-grid">
              {FEATURES.map((feature) => {
                const FeatureIcon = feature.Icon;
                return (
                  <article className="feature-card" key={feature.title}>
                    <span className="feature-card__icon" aria-hidden="true">
                      <FeatureIcon sx={{ fontSize: 20 }} />
                    </span>
                    <h3>{feature.title}</h3>
                    <p>{feature.body}</p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        <section className="sample" id="sample">
          <div className="sample__question">
            <p className="eyebrow">Sample breakdown</p>
            <blockquote>
              &ldquo;Walk me through how you&apos;d diagnose a page that feels slow for users in one region.&rdquo;
            </blockquote>
            <div className="sample__why">
              <span className="mono">Interviewer intent</span>
              <p>
                Evaluates whether you isolate variables systematically: real-user telemetry first,
                then network/CDN latency versus client rendering bottlenecks.
              </p>
            </div>
          </div>

          <div className="sample__answer">
            <span className="mono">Model answer outline</span>
            <h3>How to structure your response</h3>
            <ol>
              <li><span className="mono">01</span>Start with regional RUM metrics (TTFB, LCP, INP) to confirm where time is spent.</li>
              <li><span className="mono">02</span>Separate edge/CDN cache hit rates and DNS/TLS overhead from JS execution.</li>
              <li><span className="mono">03</span>Close with the exact metric threshold you would monitor after deploying the fix.</li>
            </ol>
            <p className="sample__note">
              Every question in PrepLy pairs interviewer intent with an adaptable answer outline.
            </p>
          </div>
        </section>

        <section className="closing" id="start">
          <div className="closing__card">
            <p className="eyebrow">Get started</p>
            <h2>Your next interview starts with a sharper brief.</h2>
            <p>Paste a job description and get a tailored preparation plan in under a minute.</p>
            <Link to={primaryTo} className="btn btn--primary">
              <span>{primaryLabel}</span>
              <ArrowForwardRoundedIcon sx={{ fontSize: 18 }} aria-hidden="true" />
            </Link>
            <p className="closing__fine">Free starter plan · No card required</p>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <Brand />
        <p>Role-specific interview preparation.</p>
        <p className="mono">© 2026 PrepLy</p>
      </footer>
    </div>
  );
};

export default Home;
