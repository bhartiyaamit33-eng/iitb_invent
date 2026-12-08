import styles from "./ConferenceAgenda.module.css";

const days = [
  {
    id: "day-1",
    date: "Saturday, 30 January 2027",
    number: "Day 1",
    title: "Workshops, posters and gala dinner",
    sessions: [
      { time: "08:30 – 09:30", title: "Registration and welcome coffee", description: "Collect your badge and conference kit." },
      { time: "09:30 – 10:00", title: "Opening ceremony", description: "Welcome to INV.ENT 2027, the idea behind the conference, and what the two days hold." },
      { time: "10:00 – 12:30", title: "Workshop 1: Paper Development Workshop", description: "Finding the paper at the interface of strategy, competitiveness and entrepreneurship. Led by Prof. K. S. Momaya and Prof. Snehal Awate." },
      { time: "12:30 – 14:00", title: "Lunch and networking", description: "" },
      { time: "14:00 – 16:30", title: "Workshop 2: Teaching Entrepreneurship in the Age of AI", description: "New methods for a new classroom. Led by Prof. Sankalp Pratap." },
      { time: "16:30 – 17:30", title: "Tea and poster set-up", description: "Poster presenters put up their posters." },
      { time: "17:30 – 19:00", title: "Poster session", description: "Walk the posters, meet the authors and talk through early-stage research." },
      { time: "19:00 onwards", title: "Gala dinner and networking", description: "Researchers, startup founders, investors, speakers and the organising team under one sky." },
    ],
  },
  {
    id: "day-2",
    date: "Sunday, 31 January 2027",
    number: "Day 2",
    title: "Main conference",
    sessions: [
      { time: "08:30 – 09:00", title: "Registration and morning coffee", description: "For participants joining on Day 2." },
      { time: "09:00 – 09:30", title: "Conference inaugural", description: "Welcome address, remarks from our title sponsor Groww, and the opening of the conference." },
      { time: "09:30 – 11:15", title: "Research paper sessions, block 1", description: "Parallel thematic tracks." },
      { time: "11:15 – 11:45", title: "Tea break", description: "Posters stay up for viewing." },
      { time: "11:45 – 13:30", title: "Research paper sessions, block 2", description: "Parallel thematic tracks." },
      { time: "13:30 – 14:30", title: "Lunch and networking", description: "" },
      { time: "14:30 – 16:30", title: "Startup pitches and IIT Bombay startup showcase", description: "Startups from IIT Bombay and DSSE programmes pitch to a panel of investors, while showcase stalls run alongside. Open to all participants." },
      { time: "16:30 – 17:00", title: "Tea and move to the valedictory venue", description: "" },
      { time: "17:00 – 18:30", title: "Valedictory and awards", description: "Keynote, INV.ENT awards and the Director’s address." },
    ],
  },
] as const;

const researchThemes = [
  "Entrepreneurial finance and investors",
  "Universities and entrepreneurship education",
  "Gender and women's entrepreneurship",
  "Incubators and ecosystem support",
  "GenAI and the new venture",
  "AI, founders and entrepreneurial cognition",
  "Lab-to-market and deep tech",
  "Social innovation and grassroots enterprise",
  "Family business, MSMEs and policy",
];

export function ConferenceAgenda() {
  return (
    <section className="site-section is-tight" aria-labelledby="agenda-heading">
      <div className={`site-shell ${styles.agenda}`}>
        <h2 id="agenda-heading">Conference agenda</h2>
        <p className={styles.intro}>
          Every session is open to all registered participants, whether or not you are presenting.
          Both workshops and the gala dinner are included in your registration.
        </p>
        <nav aria-label="Jump to conference day" className={styles.dayNav}>
          {days.map(day => (
            <a key={day.id} href={`#${day.id}`}>
              <strong>{day.number}</strong>
              <span>{day.date}</span>
              <span aria-hidden="true">↓</span>
            </a>
          ))}
        </nav>
        <p className={styles.timezone}>All times are in Indian Standard Time (IST).</p>
        <div data-testid="programme-shape">
          {days.map(day => (
            <section id={day.id} key={day.id} className={styles.day} aria-labelledby={`${day.id}-heading`}>
              <header className={styles.dayHeader}>
                <p className="site-kicker is-blue">{day.number} · {day.date}</p>
                <h3 id={`${day.id}-heading`}>{day.title}</h3>
              </header>
              <ol className={styles.schedule}>
                {day.sessions.map(session => (
                  <li key={session.time} className={styles.session}>
                    <div className={styles.time}>{session.time}</div>
                    <div className={styles.sessionBody}>
                      <h4>{session.title}</h4>
                      {session.description && <p>{session.description}</p>}
                    </div>
                  </li>
                ))}
              </ol>
              {day.id === "day-1" ? (
                <div className={styles.details}>
                  <article className={styles.detail}>
                    <h4>Poster session</h4>
                    <p>The poster session is where conversations start. Selected authors present their work in a relaxed, walk-around format: no slides, no clock, just you, your research and people who want to talk about it. Come with questions.</p>
                    <p><strong>For poster presenters:</strong> Bring your printed poster to the DSSE Building by 16:30; size and display guidelines will be emailed to you.</p>
                  </article>
                  <article className={styles.detail}>
                    <h4>Gala dinner and networking</h4>
                    <p>The evening of 30 January brings the whole INV.ENT community together over dinner in the DSSE garden: researchers, IIT Bombay startup founders, investors, speakers and the organising committee. It is the best chance in the two days to meet the people behind the papers and the pitches.</p>
                    <p><strong>Included for all registered participants.</strong></p>
                  </article>
                </div>
              ) : (
                <div className={styles.details}>
                  <article className={styles.detail}>
                    <h4>Research paper sessions</h4>
                    <p>Research papers are presented in parallel sessions grouped by theme. Each session has six or seven papers, and each paper gets 10 minutes to present and 5 minutes for questions.</p>
                    <ul className={styles.themes}>
                      {researchThemes.map(theme => <li key={theme}>{theme}</li>)}
                    </ul>
                    <p>The full list of papers in each session, with session chairs, will be published closer to the conference.</p>
                  </article>
                  <article className={styles.detail}>
                    <h4>Startup pitches and showcase</h4>
                    <p>The afternoon belongs to founders. Startups from across IIT Bombay, most of them from pre-incubation, pitch to investors in a live session open to the audience. They include teams from the Groww INV.ENT Program, the Ideas programme and other DSSE programmes.</p>
                    <p>In parallel, the startup showcase has stalls where you can see products, meet founding teams and talk partnerships, hiring or investment.</p>
                  </article>
                </div>
              )}
            </section>
          ))}
        </div>
      </div>
    </section>
  );
}
