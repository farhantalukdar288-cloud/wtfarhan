import type { AppProps } from 'next/app';
import '../styles/global.css';
import Snowfall from '../components/components/Snowfall';
import AmbientDetails from '../components/AmbientDetails';

export default function App({ Component, pageProps }: AppProps) {
  return (
    <>
      <Component {...pageProps} />
      <Snowfall />
      <AmbientDetails />
    </>
  );
}
