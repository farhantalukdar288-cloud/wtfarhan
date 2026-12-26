import { useEffect, useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';

const birthDate = new Date(2009, 3, 1, 0, 0, 0);
const DAY_MS = 86400000;
const YEAR_DAYS = 365.2425;

function lifeStats(now: Date) {
  const elapsed = Math.max(0, now.getTime() - birthDate.getTime());
  const days = Math.floor(elapsed / DAY_MS);
  const seconds = Math.floor(elapsed / 1000);
  return {
    days,
    weeks: (days / 7).toFixed(1),
    months: (days / (YEAR_DAYS / 12)).toFixed(1),
    hours: Math.floor(elapsed / 3600000),
    heartbeats: Math.floor((seconds * 70.2) / 60),
    breaths: Math.floor((seconds * 16) / 60),
    sleep: Math.floor(days * 8),
    orbits: (days / YEAR_DAYS).toFixed(2),
    blinks: Math.floor((seconds * 20) / 60),
    moons: Math.floor(days / 29.53059),
    dayBorn: birthDate.toLocaleDateString('en-US', { weekday: 'long' }),
    seconds,
  };
}

function ageParts(now: Date) {
  let years = now.getFullYear() - birthDate.getFullYear();
  let anniversary = new Date(birthDate.getFullYear() + years, birthDate.getMonth(), birthDate.getDate());
  if (now < anniversary) {
    years--;
    anniversary = new Date(birthDate.getFullYear() + years, birthDate.getMonth(), birthDate.getDate());
  }
  let months = now.getMonth() - anniversary.getMonth();
  if (months < 0) months += 12;
  let monthMark = new Date(anniversary.getFullYear(), anniversary.getMonth() + months, anniversary.getDate());
  if (now < monthMark) {
    months--;
    monthMark = new Date(anniversary.getFullYear(), anniversary.getMonth() + months, anniversary.getDate());
  }
  const diff = Math.max(0, now.getTime() - monthMark.getTime());
  const days = Math.floor(diff / 86400000);
  const hours = Math.floor((diff % 86400000) / 3600000);
  const minutes = Math.floor((diff % 3600000) / 60000);
  const seconds = Math.floor((diff % 60000) / 1000);
  return { years, months, days, hours, minutes, seconds };
}

export default function About() {
  const [age, setAge] = useState(ageParts(new Date()));
  useEffect(() => {
    const timer = window.setInterval(() => setAge(ageParts(new Date())), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const stats = lifeStats(new Date());

  return (
    <>
      <Head>
        <title>Get to Know Me — FARHAN</title>
      </Head>
      <main className="site">
        <nav className="nav">
          <Link href="/" className="brand">F<span>•</span></Link>
          <div className="navlinks">
            <Link href="/">Home</Link>
            <Link href="/about">About</Link>
            <Link href="/contact">Contact</Link>
            <Link href="/socials">Socials</Link>
          </div>
        </nav>
        <section className="inner">
          <div className="eyebrow">GET TO KNOW ME</div>
          <h1>A little more <em>FARHAN.</em></h1>
          <p className="lead">A few things about me, kept simple and personal.</p>
          <div className="profilegrid">
            <div className="info-card age-card">
              <span>BIRTHDAY</span>
              <h2>01 April 2009</h2>
              <p className="age-label">MY AGE • LIVE</p>
              <div className="age-counter" aria-label="Live age counter">
                <div><strong>{age.years}</strong><small>Years</small></div>
                <div><strong>{age.months}</strong><small>Months</small></div>
                <div><strong>{age.days}</strong><small>Days</small></div>
                <div><strong>{age.hours}</strong><small>Hours</small></div>
                <div><strong>{age.minutes}</strong><small>Minutes</small></div>
                <div><strong>{age.seconds}</strong><small>Seconds</small></div>
              </div>
              <div className="life-stats" aria-label="Live life statistics">
                <div className="life-stat"><span>📅</span><strong>{stats.days.toLocaleString()} Days Lived</strong></div>
                <div className="life-stat"><span>🗓️</span><strong>{stats.weeks} Weeks Lived</strong></div>
                <div className="life-stat"><span>🌙</span><strong>{stats.months} Months Lived</strong></div>
                <div className="life-stat"><span>⏰</span><strong>{stats.hours.toLocaleString()} Hours Lived</strong></div>
                <div className="life-stat"><span>❤️</span><strong>{stats.heartbeats.toLocaleString()} Heartbeats (est.)</strong></div>
                <div className="life-stat"><span>💨</span><strong>{stats.breaths.toLocaleString()} Breaths Taken</strong></div>
                <div className="life-stat"><span>😴</span><strong>{stats.sleep.toLocaleString()} Hours Slept</strong></div>
                <div className="life-stat"><span>🌍</span><strong>{stats.orbits} Orbits Around Sun</strong></div>
                <div className="life-stat"><span>👁️</span><strong>{stats.blinks.toLocaleString()} Eye Blinks</strong></div>
                <div className="life-stat"><span>🌕</span><strong>{stats.moons.toLocaleString()} Full Moons Seen</strong></div>
                <div className="life-stat"><span>🎉</span><strong>{stats.dayBorn} Day Born On</strong></div>
                <div className="life-stat"><span>⏱️</span><strong>{stats.seconds.toLocaleString()} Seconds Alive</strong></div>
              </div>
            </div>
          </div>
        </section>
        <footer>
          <Link href="/">← Home</Link>
          <span>FARHAN</span>
        </footer>
      </main>
    </>
  );
}
