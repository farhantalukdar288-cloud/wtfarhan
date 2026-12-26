import type { AppProps } from 'next/app';
import '../styles/global.css';
import Snowfall from '../components/components/Snowfall';

export default function App({ Component, pageProps }: AppProps) {
  return (
    <>
      <Component {...pageProps} />
      <Snowfall />
    </>
  );
}
