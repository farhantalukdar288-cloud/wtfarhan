import Head from "next/head";
import CheekyLink from "../components/CheekyLink";
import MagnetCard from "../components/MagnetCard";

export default function Home() {
  return (
    <>
      <Head>
        <title>Farhan — Personal Archive</title>
        <meta
          name="description"
          content="A personal profile, playlists, favorite films, and a collection of moments."
        />
      </Head>

      <header className="site-header">
        <span className="brand">wtfarhan</span>
        <nav className="nav">
          <CheekyLink href="/about">About</CheekyLink>
          <CheekyLink href="/playlist">Playlist</CheekyLink>
          <CheekyLink href="/movies">Movies</CheekyLink>
          <CheekyLink href="/gallery">Gallery</CheekyLink>
          <CheekyLink href="/contact">Contact</CheekyLink>
        </nav>
      </header>

      <main className="page">
        <section className="hero">
          <p className="eyebrow">A quiet corner on the web</p>
          <h1>
            Welcome to <span>Farhan’s</span> personal archive.
          </h1>
          <p className="lead">
            Not a portfolio and not a resume — just a clean space to keep
            my story, the music I replay, the films that stay with me, and a
            few frames from everyday life.
          </p>
        </section>

        <section className="cards">
          <MagnetCard href="/about" className="card snow-card">
            <span className="num">01</span>
            <h2>About Me</h2>
            <p>
              Background, interests, and a simple snapshot of who I am.
            </p>
          </MagnetCard>

          <MagnetCard href="/playlist" className="card snow-card">
            <span className="num">02</span>
            <h2>Playlist</h2>
            <p>
              Songs for late nights, long walks, and quiet focus.
            </p>
          </MagnetCard>

          <MagnetCard href="/movies" className="card snow-card">
            <span className="num">03</span>
            <h2>Movies</h2>
            <p>
              Films and stories worth watching more than once.
            </p>
          </MagnetCard>

          <MagnetCard href="/gallery" className="card snow-card">
            <span className="num">04</span>
            <h2>Gallery</h2>
            <p>
              Captured moments, light, and small details I wanted to keep.
            </p>
          </MagnetCard>

          <MagnetCard href="/social" className="card snow-card">
            <span className="num">05</span>
            <h2>Social</h2>
            <p>
              Where to find me around the internet.
            </p>
          </MagnetCard>

          <MagnetCard href="/contact" className="card snow-card">
            <span className="num">06</span>
            <h2>Contact</h2>
            <p>
              Send a message or leave a quick note.
            </p>
          </MagnetCard>

          <article
            id="snow-avatar-zone"
            className="card snow-card check-it-out-card"
            aria-label="Check It Out — Interactive Snow Avatar"
          >
            <div className="check-it-out-header">
              <span className="num">07</span>
              <h2>Check It Out</h2>
            </div>
          </article>
        </section>
      </main>
    </>
  );
}
