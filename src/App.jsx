import { Scrapbook, samplePages } from './index';

// Add once in index.html for the handwriting font:
// <link href="https://fonts.googleapis.com/css2?family=Caveat:wght@400;700&display=swap" rel="stylesheet">

export default function App() {
  return (
    <div style={{ height: '100dvh' }}>
      <Scrapbook pages={samplePages} />
    </div>
  );
}
