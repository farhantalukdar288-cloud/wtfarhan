import Head from 'next/head';
import Link from 'next/link';
import { ArrowRight, Sparkles } from 'lucide-react';
import MagnetCard from '../components/MagnetCard';
import CheekyLink from '../components/CheekyLink';

export default function Home() {
    return (
        <>
            <Head>
                <title>FARHAN — My World</title>
                <meta name="description" content="A personal corner of the internet for Farhan Talukdar." />
                <link rel="manifest" href="/manifest.json" />
            </Head>
            <main className="site">
                <nav className="nav">
                    <div className="navlinks">
                        <Link href="/about">About</Link>
                        <Link href="/contact">Contact</Link>
                        <Link href="/socials">Socials</Link>
                    </div>
                </nav>
                <section className="hero">
                    <div className="eyebrow"><Sparkles size={15} /> PERSONAL SPACE</div>
                    <h1>Hey, I’m <em>FARHAN.</em></h1>
                    <p className="lead">Welcome to my little corner of the internet — everything here is about me, my links, and the places you can find me online.</p>
                    <div className="actions">
                        <Link href="/about" className="primary">Get to know me <ArrowRight size={18} /></Link>
                        <Link href="/contact" className="secondary">Contact me</Link>
                    </div>
                </section>
                <section className="cards">
                    <article className="snow-card"><MagnetCard><span className="num">01</span><h2>Chat With My AI</h2><p>Ask my AI about me, my interests, favourites and the story behind this little website.</p><Link href="/chat">Chat now →</Link></MagnetCard></article>
                    <article className="snow-card"><MagnetCard><span className="num">02</span><h2>Who I am</h2><p>A personal profile with my story, interests and what I’m working toward.</p><Link href="/about">Explore →</Link></MagnetCard></article>
                    <article className="snow-card"><MagnetCard><span className="num">03</span><h2>Reach me</h2><p>My public contact details in one simple, easy-to-share place.</p><Link href="/contact">Contact →</Link></MagnetCard></article>
                    <article className="snow-card"><MagnetCard><span className="num">04</span><h2>Find me</h2><p>My social profiles and other public accounts, all together.</p><Link href="/socials">Socials →</Link></MagnetCard></article>
                    <article className="snow-card"><MagnetCard><span className="num">05</span><h2>A Note From Me</h2><p>A small, honest note about why I made this little corner of the internet.</p><Link href="/note">Read my note →</Link></MagnetCard></article>
                    <article className="snow-card"><MagnetCard><span className="num">06</span><h2>Interest & More</h2><p>A closer look at the things I keep coming back to — beyond the usual profile.</p><CheekyLink href="/interests" label="Open the space" /></MagnetCard></article>
                    <article className="snow-card"><MagnetCard><span className="num">07</span><h2>Check It Out</h2><p>Step into a quiet winter frame shaped out of drifting snow.</p><Link href="/check-it-out">Step inside →</Link></MagnetCard></article>
                    <article className="snow-card"><MagnetCard><span className="num">08</span><h2>Vibe Scanner</h2><p>Hold your thumb to reveal what your energy is really saying.</p><Link href="/scanner">Scan now →</Link></MagnetCard></article>
                    <article className="snow-card"><MagnetCard><span className="num">09</span><h2>Secret Wall</h2><p>Leave an anonymous thought on the wall for the next visitor to find.</p><Link href="/wall">Leave a mark →</Link></MagnetCard></article>
                    <article className="snow-card"><MagnetCard><span className="num">10</span><h2>3 Shots</h2><p>Three questions. No cheating, cuh.</p><Link href="/quiz">Take a shot →</Link></MagnetCard></article>
                </section>
                <footer><span>© 2026 FARHAN</span><span>Made for my world.</span></footer>
            </main>
        </>
    );
}
