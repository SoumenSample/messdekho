import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Navbar } from "@/components/Navbar";

const team = [
  ["Sagnik Choudhury", "Project Leader", "Drives project direction, coordination and delivery across the team.", "/Project Leader.jpeg"],
  ["Sahil Singha", "Frontend Developer", "Builds the React interface and user-facing experience.", "/sahil singha.jpeg"],
  ["Rajesh Kumar Pal", "Backend Developer", "Designs the Node.js & Express APIs powering the platform.", "/rajesh.jpg"],
  ["Swapnendu Chakraborty", "UI/UX Designer", "Shapes the visual language and user flows of MessDekho.", "/UIUX Designer.jpeg"],
  ["Team Member 5", "Database & Testing", "Owns MongoDB schema design and quality assurance.", null],
];

const missions = [
  ["Easy Booking", "Book a PG or mess in a few taps, no back-and-forth calls."],
  ["Verified PGs", "Every listing is checked before it goes live on the platform."],
  ["Affordable Living", "Options across budgets, without hidden charges."],
  ["Secure Experience", "Protected accounts, safe payments and clear communication."],
];

const stack = ["React", "Node.js", "Express.js", "MongoDB", "JavaScript", "HTML5", "CSS3", "Tailwind CSS", "JWT", "Framer Motion", "REST API"];

const info = [
  ["Project Name", "MessDekho"],
  ["Academic Session", "2022 – 2026"],
  ["Department", "Computer Science & Engineering"],
  ["Project Type", "Final Year Major Project"],
  ["Technology", "MERN Stack"],
];

const stats = [
  ["5+", "Team Members"],
  ["100%", "Dedication"],
  ["MERN", "Technology"],
  ["2022-2026", "Batch"],
];

const stages = [
  ["Idea", "Identifying a real problem: booking a PG or mess shouldn't be a hassle."],
  ["Research", "Studying existing platforms and gathering real user pain points."],
  ["Design", "Wireframing flows and crafting the UI/UX for owners and users."],
  ["Development", "Building the MERN stack — auth, listings, booking, dashboards."],
  ["Testing", "Stress-testing bookings, payments and edge cases end to end."],
  ["Deployment", "Shipping MessDekho live for students and property owners."],
];

function AnimatedCounter({ target, suffix = "" }) {
  const [count, setCount] = useState(0);
  const ref = useRef(null);
  const numericTarget = parseInt(target, 10);

  useEffect(() => {
    if (isNaN(numericTarget)) return;
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            let cur = 0;
            const step = Math.max(1, Math.round(numericTarget / 40));
            const t = setInterval(() => {
              cur += step;
              if (cur >= numericTarget) {
                cur = numericTarget;
                clearInterval(t);
              }
              setCount(cur);
            }, 25);
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.6 }
    );
    if (ref.current) obs.observe(ref.current);
    return () => obs.disconnect();
  }, [numericTarget]);

  if (isNaN(numericTarget)) {
    return <span>{target}{suffix}</span>;
  }

  return (
    <span ref={ref}>
      {count}
      {suffix}
    </span>
  );
}

function useReveal() {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("in");
            obs.unobserve(e.target);
          }
        });
      },
      { threshold: 0.15 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return ref;
}

function Reveal({ children, className = "" }) {
  const ref = useReveal();
  return (
    <div ref={ref} className={`reveal ${className}`}>
      {children}
    </div>
  );
}

export default function About() {
  useEffect(() => {
    window.scrollTo(0, 0);
    const glow = document.getElementById("cursor-glow");
    if (!glow) return;
    let mouseX = 0, mouseY = 0, curX = 0, curY = 0;
    const onMove = (e) => { mouseX = e.clientX; mouseY = e.clientY; };
    window.addEventListener("mousemove", onMove);
    let raf;
    const loop = () => {
      curX += (mouseX - curX) * 0.12;
      curY += (mouseY - curY) * 0.12;
      glow.style.transform = `translate3d(${curX - 200}px, ${curY - 200}px, 0)`;
      raf = requestAnimationFrame(loop);
    };
    loop();
    return () => {
      window.removeEventListener("mousemove", onMove);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <>
      <Navbar />
      <div className="about-page">
        <style>{aboutStyles}</style>

        <div className="bg-layer">
          <div className="blob blob1" />
          <div className="blob blob2" />
          <div className="blob blob3" />
          <div className="blob blob4" />
        </div>
        <div id="cursor-glow" />

        <main>
          {/* HERO */}
          <section className="hero">
            <div className="hero-shape shape1" />
            <div className="hero-shape shape2" />
            <div className="badge"><span className="dot" />Final Year Major Project · 2022–2026</div>
            <h1>About MessDekho</h1>
            <p>Making PG &amp; Mess booking simple, smart and reliable.</p>
            <Link to="/" className="cta-btn">Explore Our Platform →</Link>
          </section>

          {/* OUR STORY */}
          <section id="story">
            <p className="eyebrow em reveal in">Our Story</p>
            <div className="glass story-card reveal in">
              <p>MessDekho is a smart PG and mess booking platform built to simplify finding safe, affordable and comfortable accommodation for students and working professionals.</p>
              <p>The platform helps users discover verified PGs and messes, send booking requests, communicate directly with owners, and manage everything from a single dashboard.</p>
              <p>Our vision is a trusted space where users find their perfect stay effortlessly, while owners get a simple, powerful way to manage their properties.</p>
            </div>
          </section>

          {/* TEAM */}
          <section>
            <p className="eyebrow bl">The People</p>
            <h2 className="section-title">Meet Our Team</h2>
            <div className="grid-team">
              {team.map(([name, role, desc, img]) => (
                <Reveal key={name}>
                  <div className="glass team-card">
                    <div className="avatar">
                      {img ? (
                        <img src={img} alt={name} style={{ width: "100%", height: "100%", borderRadius: "50%", objectFit: "cover", objectPosition: "center 20%" }} />
                      ) : (
                        name.split(" ").pop()[0]
                      )}
                    </div>
                    <h3>{name}</h3>
                    <p className="role">{role}</p>
                    <p className="desc">{desc}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </section>

          {/* MENTOR */}
          <section>
            <p className="eyebrow pu">Our Mentor</p>
            <div className="glass mentor-card reveal in">
              <div className="glow" />
              <div className="mentor-avatar">M</div>
              <div className="mentor-text">
                <h3>Runa Chatterjee</h3>
                <p className="dept">Department of Computer Science &amp; Engineering</p>
                <p className="desig">Designation · Assistant Professor</p>
                <p className="msg">"We sincerely thank our mentor for providing continuous guidance, motivation and valuable suggestions throughout the development of this project."</p>
              </div>
            </div>
          </section>

          {/* MISSION */}
          <section>
            <p className="eyebrow em">Our Mission</p>
            <h2 className="section-title">Built around what matters</h2>
            <div className="grid-4">
              {missions.map(([title, desc]) => (
                <Reveal key={title}>
                  <div className="glass mission-card">
                    <div className="bar" />
                    <h3>{title}</h3>
                    <p>{desc}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </section>

          {/* TECH STACK */}
          <section>
            <p className="eyebrow bl">Built With</p>
            <h2 className="section-title">Technology Stack</h2>
            <div className="tech-wrap">
              {stack.map((t) => (
                <Reveal key={t}>
                  <div className="glass tech-chip">
                    <span className="pip" />{t}
                  </div>
                </Reveal>
              ))}
            </div>
          </section>

          {/* PROJECT INFO */}
          <section>
            <p className="eyebrow pu">Project Information</p>
            <div className="info-grid">
              {info.map(([k, v]) => (
                <Reveal key={k}>
                  <div className="glass info-row">
                    <span className="k">{k}</span>
                    <span className="v">{v}</span>
                  </div>
                </Reveal>
              ))}
            </div>
          </section>

          {/* TEAM MESSAGE */}
          <section>
            <p className="eyebrow em">In Our Words</p>
            <h2 className="section-title">Message from Our Team</h2>
            <Reveal>
              <blockquote className="glass msg-block">"We are a team of five Computer Science students from the 2022–2026 batch. Together, we designed and developed MessDekho with the goal of making PG and mess booking easier, faster, and more reliable. Throughout this journey, we learned teamwork, problem solving, UI/UX design, backend development, database management, API integration, and software engineering practices. This project reflects our dedication, creativity, and passion for building real-world solutions."</blockquote>
            </Reveal>
          </section>

          {/* ACHIEVEMENTS */}
          <section>
            <h2 className="section-title">By The Numbers</h2>
            <div className="grid-stats">
              {stats.map(([num, label]) => {
                const match = num.match(/^(\d+)(\D*)$/);
                return (
                  <Reveal key={label}>
                    <div className="glass stat-card">
                      <div className="stat-num">
                        {match ? (
                          <AnimatedCounter target={match[1]} suffix={match[2]} />
                        ) : (
                          num
                        )}
                      </div>
                      <div className="label">{label}</div>
                    </div>
                  </Reveal>
                );
              })}
            </div>
          </section>

          {/* TIMELINE */}
          <section>
            <p className="eyebrow bl">The Journey</p>
            <h2 className="section-title">Project Timeline</h2>
            <div className="timeline-wrap">
              <div className="rail" />
              {stages.map(([title, desc], i) => (
                <Reveal key={title}>
                  <div className="t-item">
                    <div className="t-node">{i + 1}</div>
                    <div className="glass t-card"><h3>{title}</h3><p>{desc}</p></div>
                  </div>
                </Reveal>
              ))}
            </div>
          </section>

          {/* CTA */}
          <section style={{ paddingBottom: "20px" }}>
            <div className="glass cta-box reveal in">
              <div className="glow1" /><div className="glow2" />
              <h2>Ready to find your perfect stay?</h2>
              <p>Browse verified PGs and messes near you, and book in minutes.</p>
              <Link to="/listings" className="cta-white-btn">Explore PGs →</Link>
            </div>
          </section>
        </main>
      </div>
    </>
  );
}

const aboutStyles = `
  .about-page {
    background: #070b14;
    color: #fff;
    font-family: 'Inter', sans-serif;
    overflow-x: hidden;
  }
  .about-page h1, .about-page h2, .about-page h3 {
    font-family: 'Sora', sans-serif;
  }

  .about-page .bg-layer {
    position: fixed; inset: 0; z-index: 0; overflow: hidden;
    background:
      linear-gradient(to right, rgba(255,255,255,0.06) 1px, transparent 1px) 0 0/56px 56px,
      linear-gradient(to bottom, rgba(255,255,255,0.06) 1px, transparent 1px) 0 0/56px 56px,
      #070b14;
  }
  .about-page .blob { position: absolute; border-radius: 50%; filter: blur(60px); will-change: transform; }
  .about-page .blob1 { width:480px; height:480px; top:-10%; left:-10%; background: radial-gradient(circle at 30% 30%, rgba(16,185,129,0.22), transparent 70%); animation: float1 22s ease-in-out infinite; }
  .about-page .blob2 { width:420px; height:420px; top:30%; left:65%; background: radial-gradient(circle at 30% 30%, rgba(59,130,246,0.18), transparent 70%); animation: float2 26s ease-in-out infinite; }
  .about-page .blob3 { width:360px; height:360px; top:65%; left:5%; background: radial-gradient(circle at 30% 30%, rgba(139,92,246,0.20), transparent 70%); animation: float3 30s ease-in-out infinite; }
  .about-page .blob4 { width:300px; height:300px; top:80%; left:60%; background: radial-gradient(circle at 30% 30%, rgba(16,185,129,0.14), transparent 70%); animation: float1 24s ease-in-out infinite reverse; }

  #cursor-glow {
    position: fixed; top:0; left:0; width:400px; height:400px; border-radius:50%;
    pointer-events:none; z-index:1; opacity:0.6; filter: blur(50px);
    background: radial-gradient(circle, rgba(16,185,129,0.16) 0%, rgba(59,130,246,0.10) 40%, transparent 70%);
    transform: translate3d(-200px,-200px,0);
  }

  .about-page .reveal { opacity:0; transform: translateY(28px); transition: opacity .7s cubic-bezier(.22,1,.36,1), transform .7s cubic-bezier(.22,1,.36,1); }
  .about-page .reveal.in { opacity:1; transform: translateY(0); }
  .about-page .eyebrow { text-align:center; font-size:13px; font-weight:600; text-transform:uppercase; letter-spacing:0.12em; margin-bottom:12px; }
  .about-page .em { color: #10b981; }
  .about-page .bl { color: #3b82f6; }
  .about-page .pu { color: #8b5cf6; }
  .about-page .section-title { text-align:center; font-size: clamp(1.7rem,3vw,2.3rem); font-weight:700; margin-bottom: 56px; }
  .about-page section { position: relative; max-width: 1100px; margin: 0 auto; padding: 90px 24px; z-index: 2; }
  .about-page .glass { border:1px solid rgba(255,255,255,0.1); background: rgba(255,255,255,0.04); backdrop-filter: blur(20px); border-radius: 24px; }

  /* Hero */
  .about-page .hero { min-height: 80vh; display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center; padding: 0 24px; max-width:none; }
  .about-page .badge { display:inline-flex; align-items:center; gap:8px; border:1px solid rgba(255,255,255,0.1); background:rgba(255,255,255,0.05); padding:8px 18px; border-radius:999px; font-size:14px; color:#6ee7b7; margin-bottom:24px; backdrop-filter: blur(10px); }
  .about-page .dot { width:6px; height:6px; border-radius:50%; background:#34d399; }
  .about-page .hero h1 { font-size: clamp(2.6rem,7vw,4.5rem); font-weight:800; max-width: 900px; background: linear-gradient(to bottom, #fff, rgba(255,255,255,0.7)); -webkit-background-clip:text; background-clip:text; color:transparent; line-height:1.1; }
  .about-page .hero p { margin-top:24px; font-size: clamp(1.05rem,2vw,1.3rem); color:#cbd5e1; max-width:560px; }
  .about-page .cta-btn { margin-top:40px; display:inline-flex; align-items:center; gap:8px; background: linear-gradient(to right, #10b981, #34d399, #3b82f6); color:#020617; font-weight:600; padding:15px 34px; border-radius:999px; text-decoration:none; box-shadow: 0 0 40px rgba(16,185,129,0.35); transition: transform .2s, box-shadow .2s; }
  .about-page .cta-btn:hover { transform: scale(1.05); box-shadow: 0 0 55px rgba(16,185,129,0.5); }
  .about-page .hero-shape { position:absolute; border-radius:20px; }
  .about-page .shape1 { top:-10px; left:12%; width:96px; height:96px; border:1px solid rgba(52,211,153,0.2); background: rgba(52,211,153,0.05); animation: bob1 8s ease-in-out infinite; }
  .about-page .shape2 { bottom:64px; right:10%; width:80px; height:80px; border-radius:50%; border:1px solid rgba(96,165,250,0.2); background: rgba(96,165,250,0.05); animation: bob2 7s ease-in-out infinite 1s; }

  /* Story */
  .about-page .story-card { padding: 44px; }
  .about-page .story-card p { font-size: 1.15rem; line-height:1.7; color:#e2e8f0; }
  .about-page .story-card p + p { margin-top:22px; font-size:1.05rem; color:#94a3b8; }

  /* Team */
  .about-page .grid-team { display:grid; grid-template-columns: repeat(auto-fit, minmax(230px,1fr)); gap:24px; }
  .about-page .team-card { padding:28px; text-align:center; transition: transform .25s ease; cursor:pointer; }
  .about-page .team-card:hover { transform: translateY(-8px) scale(1.02); border-color: rgba(16,185,129,0.4); box-shadow: 0 10px 40px rgba(16,185,129,0.15); }
  .about-page .avatar { width:96px; height:96px; margin: 0 auto 18px; border-radius:50%; border:1px solid rgba(255,255,255,0.1); background: linear-gradient(135deg, rgba(16,185,129,0.2), rgba(59,130,246,0.15), rgba(139,92,246,0.2)); display:flex; align-items:center; justify-content:center; font-size:1.6rem; font-weight:600; color:rgba(255,255,255,0.7); }
  .about-page .team-card h3 { font-size:1.1rem; }
  .about-page .team-card .role { color:#34d399; font-size:.9rem; font-weight:600; margin-top:4px; }
  .about-page .team-card p.desc { color:#94a3b8; font-size:.9rem; margin-top:12px; line-height:1.5; }

  /* Mentor */
  .about-page .mentor-card { padding:44px; background: linear-gradient(135deg, rgba(16,185,129,0.1), rgba(255,255,255,0.03), rgba(139,92,246,0.1)); position:relative; overflow:hidden; display:flex; gap:28px; align-items:center; text-align:left; flex-wrap:wrap; justify-content:center; }
  .about-page .mentor-card .glow { position:absolute; top:-60px; right:-60px; width:220px; height:220px; background: rgba(139,92,246,0.2); filter: blur(60px); border-radius:50%; }
  .about-page .mentor-avatar { width:112px; height:112px; border-radius:50%; border:1px solid rgba(255,255,255,0.1); background: linear-gradient(135deg, rgba(139,92,246,0.25), rgba(16,185,129,0.2)); display:flex; align-items:center; justify-content:center; font-size:1.7rem; font-weight:600; color:rgba(255,255,255,0.7); flex-shrink:0; }
  .about-page .mentor-text h3 { font-size:1.3rem; }
  .about-page .mentor-text .dept { color:#34d399; font-size:.9rem; margin-top:4px; }
  .about-page .mentor-text .desig { color:#94a3b8; font-size:.85rem; }
  .about-page .mentor-text .msg { margin-top:16px; font-style:italic; color:#cbd5e1; max-width:520px; line-height:1.6; }

  /* Mission */
  .about-page .grid-4 { display:grid; grid-template-columns: repeat(auto-fit, minmax(200px,1fr)); gap:22px; }
  .about-page .mission-card { padding:26px; transition: transform .2s; }
  .about-page .mission-card:hover { transform: translateY(-6px); border-color: rgba(16,185,129,0.3); }
  .about-page .bar { width:32px; height:6px; border-radius:999px; background: linear-gradient(to right,#34d399,#60a5fa); margin-bottom:16px; }
  .about-page .mission-card h3 { font-size:1.05rem; }
  .about-page .mission-card p { color:#94a3b8; font-size:.9rem; margin-top:8px; line-height:1.5; }

  /* Tech stack */
  .about-page .tech-wrap { display:flex; flex-wrap:wrap; justify-content:center; gap:14px; }
  .about-page .tech-chip { display:flex; align-items:center; gap:8px; padding:12px 20px; border-radius:14px; font-size:.9rem; font-weight:500; color:#cbd5e1; transition: all .2s; }
  .about-page .tech-chip:hover { transform: translateY(-4px) scale(1.06); border-color: rgba(52,211,153,0.4); color:#fff; box-shadow: 0 0 25px rgba(16,185,129,0.25); }
  .about-page .tech-chip .pip { width:8px; height:8px; border-radius:50%; background: linear-gradient(135deg,#34d399,#60a5fa); }

  /* Project Info */
  .about-page .info-grid { display:grid; grid-template-columns: repeat(auto-fit, minmax(260px,1fr)); gap:16px; margin-top: 32px; }
  .about-page .info-row { display:flex; justify-content:space-between; align-items:center; padding:20px 24px; }
  .about-page .info-row .k { color:#94a3b8; font-size:.9rem; }
  .about-page .info-row .v { font-weight:600; font-size:.9rem; }

  /* Team Message */
  .about-page blockquote.msg-block { padding:44px; text-align:center; font-style:italic; font-size:1.1rem; line-height:1.8; color:#cbd5e1; }

  /* Stats */
  .about-page .grid-stats { display:grid; grid-template-columns: repeat(auto-fit, minmax(150px,1fr)); gap:20px; }
  .about-page .stat-card { padding:32px; text-align:center; }
  .about-page .stat-num { font-size: clamp(1.6rem,3vw,2.2rem); font-weight:700; background: linear-gradient(to right,#34d399,#60a5fa,#a78bfa); -webkit-background-clip:text; background-clip:text; color:transparent; }
  .about-page .stat-card .label { color:#94a3b8; font-size:.85rem; margin-top:8px; }

  /* Timeline */
  .about-page .timeline-wrap { position:relative; padding-left: 64px; }
  .about-page .rail { position:absolute; left:28px; top:8px; bottom:8px; width:1px; background: linear-gradient(to bottom, rgba(52,211,153,0.6), rgba(96,165,250,0.4), rgba(167,139,250,0.6)); }
  .about-page .t-item { position:relative; margin-bottom:44px; }
  .about-page .t-node { position:absolute; left:-64px; top:4px; width:32px; height:32px; border-radius:50%; border:1px solid rgba(52,211,153,0.5); background:#0b1120; display:flex; align-items:center; justify-content:center; font-size:.75rem; font-weight:700; color:#34d399; box-shadow: 0 0 18px rgba(16,185,129,0.4); }
  .about-page .t-card { padding:22px 24px; }
  .about-page .t-card h3 { font-size:1.05rem; }
  .about-page .t-card p { color:#94a3b8; font-size:.88rem; margin-top:4px; line-height:1.5; }

  /* CTA */
  .about-page .cta-box { padding: 70px 32px; text-align:center; position:relative; overflow:hidden; background: linear-gradient(135deg, rgba(16,185,129,0.2), rgba(59,130,246,0.1), rgba(139,92,246,0.2)); border-radius: 40px; }
  .about-page .cta-box .glow1 { position:absolute; top:-80px; left:-80px; width:256px; height:256px; background: rgba(52,211,153,0.2); filter:blur(60px); border-radius:50%; }
  .about-page .cta-box .glow2 { position:absolute; bottom:-80px; right:-80px; width:256px; height:256px; background: rgba(167,139,250,0.2); filter:blur(60px); border-radius:50%; }
  .about-page .cta-box h2 { font-size: clamp(1.8rem,4vw,2.6rem); position:relative; }
  .about-page .cta-box p { margin-top:12px; color:#cbd5e1; position:relative; }
  .about-page .cta-white-btn { margin-top:28px; display:inline-flex; align-items:center; gap:8px; background:#fff; color:#0f172a; font-weight:600; padding:15px 34px; border-radius:999px; text-decoration:none; position:relative; transition: transform .2s, box-shadow .2s; }
  .about-page .cta-white-btn:hover { transform: scale(1.05); box-shadow: 0 0 40px rgba(255,255,255,0.35); }

  @keyframes float1 { 0%,100%{transform:translate(0,0)} 33%{transform:translate(40px,-30px)} 66%{transform:translate(-30px,20px)} }
  @keyframes float2 { 0%,100%{transform:translate(0,0)} 33%{transform:translate(-30px,20px)} 66%{transform:translate(20px,-25px)} }
  @keyframes float3 { 0%,100%{transform:translate(0,0)} 33%{transform:translate(25px,25px)} 66%{transform:translate(-25px,-15px)} }
  @keyframes bob1 { 0%,100%{transform:translateY(0) rotate(0)} 50%{transform:translateY(-18px) rotate(8deg)} }
  @keyframes bob2 { 0%,100%{transform:translateY(0)} 50%{transform:translateY(16px)} }

  @media (max-width: 768px) {
    #cursor-glow { display:none; }
  }
  @media (max-width: 640px) {
    .about-page .mentor-card { text-align:center; justify-content:center; }
    .about-page .mentor-text .msg { max-width: 100%; }
  }
`;
