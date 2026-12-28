import Head from 'next/head';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import KabirSnowAvatar from '../components/KabirSnowAvatar';

export default function CheckItOutPage() {
  return (
    <>
      <Head>
        <title>Check It Out — FARHAN</title>
        <meta name="description" content="Interactive snow-particle avatar space." />
      </Head>

      <main
        style={{
          position: 'relative',
          minHeight: '100vh',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'fixed',
            top: 24,
            left: 24,
            zIndex: 50,
          }}
        >
          <Link href="/" className="back-link" style={{ marginBottom: 0 }}>
            <ArrowLeft size={16} /> Back
          </Link>
        </div>

        <KabirSnowAvatar />
      </main>
    </>
  );
}
