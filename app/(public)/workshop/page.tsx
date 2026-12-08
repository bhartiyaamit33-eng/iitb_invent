import Image from "next/image";
import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { PageHero } from "@/components/site/PageHero";
import { SiteShell } from "@/components/site/SiteShell";
import { getSiteChrome } from "@/lib/site-chrome";
import { submitHrefFor } from "@/lib/landing";
import { breadcrumbJsonLd, graphJsonLd, organizationJsonLd, pageMetadata } from "@/lib/seo";
import { CONFERENCE_EMAIL, EVENT_DATES, TECHNICAL_COMMITTEE, ORGANIZING_COMMITTEE } from "@/lib/site-content";

export const dynamic = "force-dynamic";
export const metadata = pageMetadata({
  title: "Pre-conference workshops",
  description: "Two workshops at IITB INV.ENT on 30 January 2027: paper development and teaching entrepreneurship in the age of AI.",
  path: "/workshop",
});

const workshops = [
  {
    id: "research-paper-development",
    kicker: "Workshop 1 · Paper Development Workshop",
    title: "Finding the Paper at the Interface: Strategy, Competitiveness and Entrepreneurship",
    shortTitle: "Paper Development Workshop: Finding the Paper at the Interface",
    time: "10:00 – 12:30",
    ledBy: "Prof. K. S. Momaya and Prof. Snehal Awate",
    affiliation: "SJM School of Management, IIT Bombay",
    intro: [
      "Some of the most interesting research questions in entrepreneurship do not sit neatly inside the field. They sit at its edges: where a startup's choices become a question of strategy, where a founder's ambition meets a country's competitiveness, where an emerging-market venture has to compete across borders from day one. India and other emerging economies are full of these phenomena. Few of them have yet been turned into theory.",
      "This workshop is about finding those questions and turning them into papers that reviewers and editors take seriously. Two senior scholars bring complementary views: one has built the field of competitiveness and edits a journal in it, and the other publishes in the leading strategy and international business journals and reviews for them. Together they will show how a strong paper is spotted, framed, written and defended.",
    ],
    topicsHeading: "What we will cover",
    topics: [
      ["Contexts that create high-impact leaders and firms", "What emerging-economy settings reveal about strategy and entrepreneurship that the established literature has missed."],
      ["Spotting phenomena at the interface", "Practical ways to find puzzles where entrepreneurship meets strategy, competitiveness and international business, and to judge whether a puzzle can carry new theory."],
      ["From phenomenon to contribution", "How to state what your paper adds in one sentence a reviewer will accept."],
      ["Writing for your audience", "Picking the right journal and conversation, and shaping the paper for that reader."],
      ["Handling reviews", "Reading a decision letter for what it really asks, and writing a response that moves a paper forward."],
      ["Publishing opportunities", "Including the JGBC special issue on technology start-ups."],
      ["Building a research career", "Choosing projects, collaborators and outlets in the early years."],
    ],
    session: [
      ["Why interfaces matter (Prof. Momaya)", "Where competitiveness, strategy and entrepreneurship meet, and why emerging-economy contexts are rich ground for new theory."],
      ["From puzzle to paper (Prof. Awate)", "How strong strategy and international business papers frame a problem, position a contribution and survive review, with examples from published work."],
      ["Paper clinic roundtables", "Participants work in small groups on their own research ideas, with the facilitators moving between tables. Each idea is tested with the questions a reviewer asks in the first five minutes."],
      ["Reviews, revisions and research careers", "An open conversation on handling reviews, choosing journals and managing an early research career, including the special-issue opportunity."],
      ["Commitments", "Each participant leaves with a next step for their paper."],
    ],
    outcomes: [
      "A sharper research question and a one-line contribution statement for your current project",
      "A short list of target journals and the conversation each one is having",
      "A playbook for reading decision letters and writing responses to reviewers",
      "Direct feedback from two experienced editors and reviewers, and new contacts among peers working on similar questions",
    ],
    audience: "PhD scholars, post-doctoral researchers and early-career faculty working on entrepreneurship, innovation, strategy, international business or competitiveness, especially in emerging economies. Researchers without a paper at the conference are just as welcome. Senior faculty who mentor doctoral students will find it useful too.",
    preparation: 'Bring a one-page "paper on a page" for a project you are working on: the phenomenon, the research question, the gap, your data or setting, the contribution you hope to make, and a target journal. You will use it in the roundtables. If you don\'t have a paper yet, bring an idea. That works too.',
    facilitators: [
      {
        teamName: "Prof. Kirankumar Momaya",
        name: "Prof. K. S. Momaya",
        role: "Professor of Innovation and Competitiveness · IIT Bombay",
        bio: ["Prof. K. S. Momaya is Professor of Innovation and Competitiveness at IIT Bombay. His research focuses on competitiveness and its interfaces with entrepreneurship, innovation and international business strategy. He has helped build competitiveness as a field of study, mentoring more than a dozen PhDs and designing innovative courses on competitiveness at the IITs. He is Editor-in-Chief of JGBC, a leading journal on competitiveness and international business strategy from Asia, and serves on the editorial advisory boards of JFSM and JAMR. He earned his PhD in competitiveness from the University of Toronto and has served on the boards of SINE (IIT Bombay's incubator) and IAMOT."],
      },
      {
        teamName: "Prof. Snehal Awate",
        name: "Prof. Snehal Awate",
        role: "Associate Professor of Strategy and International Business · SJMSOM",
        bio: ["Prof. Snehal Awate is Associate Professor of Strategy and International Business at the SJM School of Management, IIT Bombay. Her research sits at the intersection of strategic management and international business. She studies how firms manage knowledge, using network analysis. Her work has appeared in the Strategic Management Journal, Journal of International Business Studies, Global Strategy Journal, Journal of Economic Geography, Journal of International Management and California Management Review. She serves on the editorial review boards of the Journal of International Business Studies, Journal of International Business Policy and Global Strategy Journal. She received her PhD in Strategic Management from the Fox School of Business, Temple University. Before joining IIT Bombay, she spent about seven years at the Indian School of Business. At SJMSOM she teaches Corporate Strategy and International Business."],
      },
    ],
  },
  {
    id: "teaching-entrepreneurship",
    kicker: "Workshop 2 · Teaching Entrepreneurship",
    title: "Teaching Entrepreneurship in the Age of AI: New Methods for a New Classroom",
    shortTitle: "Teaching Entrepreneurship in the Age of AI: New Methods for a New Classroom",
    time: "14:00 – 16:30",
    ledBy: "Prof. Sankalp Pratap",
    affiliation: "Desai Sethi School of Entrepreneurship, IIT Bombay",
    intro: [
      "A student can now produce a polished business plan, a market sizing and a pitch deck in an afternoon, with AI doing most of the work. So what are we teaching, and how do we know it was learned?",
      "Entrepreneurship educators everywhere are wrestling with this. The old assignments are easy to automate. The old lectures compete with tools that answer any question instantly. Yet the things that make entrepreneurs succeed matter more than ever: judgment under uncertainty, real evidence from real customers, the nerve to act, and the honesty to change course. Those are still hard to fake.",
      "This workshop is a working session for people who teach entrepreneurship, or want to. We will look at the methods that work in classrooms now, try some of them, and redesign a piece of your own teaching before you leave the room.",
    ],
    topicsHeading: "What we will explore",
    topics: [
      ["What has changed, and what hasn't", "Which parts of the entrepreneurial process AI makes cheap, and which skills become scarce and worth teaching."],
      ["Methods that work now", "Experiential and action-based approaches: venture sprints, live customer discovery, effectual decision-making exercises, studio and venture-building formats, live company projects, and AI-assisted simulations and pitch practice."],
      ["AI as a teaching partner", "Using AI as a sparring partner, a simulated customer or investor, or a research assistant, without letting it do the learning for the student."],
      ["Assessment AI can't fake", "Evidence-based assignments, process portfolios, oral defences, reflection, and grading the quality of decisions rather than the polish of documents."],
      ["Teaching across disciplines", "Bringing entrepreneurship to engineers, scientists and other non-business students, and to large classes."],
      ["From course to company", "Connecting the classroom to incubators, pre-incubation programmes and the wider ecosystem, so learning can turn into ventures."],
    ],
    session: [
      ["The provocation", "A live demonstration: what AI can produce from a single venture idea in a few minutes, and what it can't. What is left to teach?"],
      ["Methods showcase", "A tour of teaching methods that work in the AI era, with examples from IIT Bombay classrooms and programmes."],
      ["Design studio (hands-on)", "In small groups, participants redesign one session, assignment or assessment from their own course, using a simple design canvas."],
      ["Gallery walk and peer critique", "Groups share their redesigns, borrow ideas and stress-test each other's plans."],
      ["Open discussion", "Shared challenges: large classes, AI-use policies, assessment, institutional support. Then next steps."],
    ],
    outcomes: [
      "A redesigned session, assignment or assessment you can use next semester",
      "A set of teaching methods and exercises for the AI era, ready to adapt",
      "Practical ideas for assessment and AI-use guidelines for your course",
      "A network of educators facing the same questions, to keep exchanging with after the conference",
    ],
    audience: "Faculty and instructors who teach entrepreneurship, innovation or design thinking, in any discipline. Also programme designers, incubator and accelerator managers who run training for founders, PhD scholars who expect to teach, and practitioners who mentor student ventures. No prior experience with AI tools is needed.",
    preparation: null,
    facilitators: [
      {
        teamName: "Prof. Sankalp Pratap",
        name: "Prof. Sankalp Pratap",
        role: "Faculty · Desai Sethi School of Entrepreneurship, IIT Bombay",
        bio: [
          "Sankalp received his PhD and MBA from IIM Calcutta and a BTech from Marine Engineering & Research Institute Kolkata, punctuated with over a decade of corporate world experience across operations, marketing, strategy, management consulting and talent management. Such work streams afforded him the opportunity to work in different regions of India as also parts of the globe.",
          "Subsequent to his doctorate in Strategic Management, he transitioned to academia wherein he served IIM Tiruchirappalli and IIT Jodhpur for over 7 years before joining DSSE IIT Bombay. Sankalp's primary research stream focuses on the evolving entrepreneurship ecosystem in India, including entrepreneurship support organizations with particular interest in DeepTech venture development which leverages fundamental R&D being carried out by faculty members and doctoral students in technology institutes in the country. His research interest also spans entrepreneurship education for undergraduate students, corporate executives and those involved in the indigenous craft economy.",
          "Engaging ethnographically with contexts of interest, Sankalp has published in the Strategic Management Journal and Organization among others, has presented papers in multiple editions of EGOS and is an active writer of case studies for classroom teaching.",
          "Sankalp likes walking across cities he visits, a habit he picked up during his merchant navy stint at the beginning of his career and captures his experiences as short stories for children.",
          "At this time, Sankalp is open to guiding both doctoral and post-doc candidates in areas like entrepreneurship support organizations, university entrepreneurship and deep-tech venture creation.",
        ],
      },
    ],
  },
];

const team = [...TECHNICAL_COMMITTEE, ...ORGANIZING_COMMITTEE];

function WorkshopDetails({ workshop }: { workshop: (typeof workshops)[number] }) {
  return (
    <section id={workshop.id} className="site-section is-rule is-tight" style={{ scrollMarginTop: 100 }} aria-labelledby={workshop.id + "-heading"}>
      <div className="site-shell">
        <p className="site-kicker is-blue">{workshop.kicker}</p>
        <h2 id={workshop.id + "-heading"}>{workshop.title}</h2>
        <p className="site-kicker">Saturday, 30 January 2027 · {workshop.time} IST · DSSE executive classroom</p>
        <p className="lead"><strong>Led by {workshop.ledBy}</strong><br />{workshop.affiliation}</p>
        <ul className="team-grid" style={{ marginBottom: 32 }}>
          {workshop.facilitators.map(person => {
            const member = team.find(m => m.name === person.teamName);
            return (
              <li key={person.name}>
                <a href={"#" + workshop.id + "-" + person.teamName.split(" ").at(-1)?.toLowerCase()} className="team-card block">
                  <div className="team-photo">
                    {member?.photo ? <Image src={member.photo} alt={person.name} fill sizes="(max-width: 640px) 46vw, (max-width: 900px) 30vw, 18vw" className="team-portrait" style={{ objectPosition: member.focus }} /> : <span className="team-initials" aria-hidden="true">{person.name.split(" ").at(-1)?.slice(0, 2).toUpperCase()}</span>}
                  </div>
                  <h3>{person.name}</h3>
                  <p>{person.role}</p>
                </a>
              </li>
            );
          })}
        </ul>
        {workshop.intro.map(paragraph => <p key={paragraph} className="lead" style={{ maxWidth: "76ch" }}>{paragraph}</p>)}

        <div className="days-grid" style={{ marginTop: 36 }}>
          <article className="day-col">
            <h3>{workshop.topicsHeading}</h3>
            <ul>{workshop.topics.map(([title, detail]) => <li key={title}><span><strong>{title}.</strong> {detail}</span></li>)}</ul>
          </article>
          <article className="day-col">
            <h3>How the session runs</h3>
            <ol className="site-steps" style={{ listStyle: "none", padding: 0 }}>
              {workshop.session.map(([title, detail], index) => <li key={title}><span className="n">{String(index + 1).padStart(2, "0")}</span><div><h3>{title}</h3><p>{detail}</p></div></li>)}
            </ol>
          </article>
        </div>
        <div className="days-grid" style={{ marginTop: 36 }}>
          <article className="day-col">
            <h3>You will leave with</h3>
            <ul>{workshop.outcomes.map(outcome => <li key={outcome}>{outcome}</li>)}</ul>
          </article>
          <article className="day-col">
            <h3>Who should attend</h3>
            <p className="lead" style={{ marginTop: 12 }}>{workshop.audience}</p>
            {workshop.preparation && <div className="site-callout"><strong>Come prepared (optional, recommended)</strong><p>{workshop.preparation}</p></div>}
          </article>
        </div>

        <div style={{ marginTop: 48 }}>
          <p className="site-kicker is-blue">Faculty</p>
          <h3 className="team-subhead">{workshop.facilitators.length > 1 ? "About the facilitators" : "About the facilitator"}</h3>
          {workshop.facilitators.map(person => (
            <article key={person.name} id={workshop.id + "-" + person.teamName.split(" ").at(-1)?.toLowerCase()} style={{ borderTop: "1px solid var(--rule)", marginTop: 20, paddingTop: 20, scrollMarginTop: 100 }}>
              <h3 className="team-subhead" style={{ marginTop: 0 }}>{person.name}</h3>
              <p className="site-kicker">{person.role}</p>
              {person.bio.map(paragraph => <p key={paragraph} className="lead" style={{ maxWidth: "76ch" }}>{paragraph}</p>)}
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export default async function WorkshopPage() {
  const { signedInName } = await getSiteChrome();
  const submitHref = submitHrefFor(Boolean(signedInName));

  return (
    <SiteShell crumbs={[{ href: "/workshop", label: "Workshop" }]}>
      <JsonLd data={graphJsonLd(organizationJsonLd(), breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Workshop", path: "/workshop" }]))} />
      <PageHero
        kicker="Pre-conference · 30 January"
        title="Workshops."
        lede="Conferences are good at presenting finished work. Workshops are where the work gets better. On 30 January, INV.ENT opens with two hands-on workshops led by scholars and educators who have spent careers on these questions. One is about writing research that gets read. The other is about teaching entrepreneurship in a world where every student has AI."
        meta={["Pre-conference day · 30 January 2027", `Conference · ${EVENT_DATES}`, "Venue · IIT Bombay"]}
      >
        <div className="cta-row" style={{ justifyContent: "flex-start" }}>
          <Link className="site-btn" href={submitHref} data-testid="workshop-submit-cta">Register as an attendee →</Link>
          <Link className="site-btn site-btn-ghost" href="/programme">See the programme</Link>
        </div>
      </PageHero>
      <section className="site-section is-tight" aria-labelledby="confirmed-workshops">
        <div className="site-shell">
          <p className="site-kicker">Saturday, 30 January 2027</p>
          <h2 id="confirmed-workshops">Two workshops. One day.</h2>
          <p className="lead" style={{ maxWidth: "76ch" }}>Both workshops are open to every registered participant, whether you are presenting a paper, a poster, or simply attending. They are included in your registration. There is no separate fee. Seats are limited to keep the rooms interactive, so reserve yours on your conference dashboard after registering.</p>
          <div className="days-grid">
            {workshops.map(workshop => <article className="day-col" key={workshop.id}>
              <p className="site-kicker is-blue">{workshop.kicker}</p>
              <p className="date">{workshop.time}</p>
              <h3>{workshop.shortTitle}</h3>
              <p className="lead" style={{ marginTop: 12 }}>{workshop.ledBy}</p>
              <a href={"#" + workshop.id} style={{ color: "var(--blue)", textDecoration: "underline" }}>Workshop details ↓</a>
            </article>)}
          </div>
          <p className="site-callout">The day ends with the poster session at 17:30 and the gala dinner from 19:00. All times are IST.</p>
          <div className="cta-row" style={{ justifyContent: "flex-start" }}>
            <Link className="site-btn" href="/dashboard#conference-plans">Choose your workshops →</Link>
          </div>
        </div>
      </section>
      {workshops.map(workshop => <WorkshopDetails key={workshop.id} workshop={workshop} />)}
      <section className="site-section is-rule is-tight" aria-labelledby="workshop-questions">
        <div className="site-shell">
          <p className="site-kicker is-green">Registration</p>
          <h2 id="workshop-questions">Reserve your seat.</h2>
          <p className="lead">Both workshops are included in your conference registration. Seats are limited; choose your workshops on your conference dashboard after registering.</p>
          <div className="cta-row" style={{ justifyContent: "flex-start" }}>
            <Link className="site-btn" href="/dashboard#conference-plans">Choose your workshops →</Link>
            <Link className="site-btn site-btn-ghost" href={submitHref}>Register as an attendee</Link>
          </div>
          <div className="site-callout is-blue">Questions: <a href={`mailto:${CONFERENCE_EMAIL}`} style={{ color: "var(--blue)" }}>{CONFERENCE_EMAIL}</a></div>
        </div>
      </section>
    </SiteShell>
  );
}
