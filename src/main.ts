import './style.css';
import { FACES } from './cube/types';
import { captureScreen } from './screens/capture';
import { el } from './ui';
import { classify, type FaceSamples } from './vision/classify';

const root = document.getElementById('app')!;
const samples: Partial<FaceSamples> = {};

const cleanup = captureScreen(root, {
  samples,
  onFace: (f, s) => (samples[f] = s),
  onDone: () => {
    cleanup();
    const { state } = classify(samples as FaceSamples);
    root.replaceChildren(
      ...FACES.flatMap((_, g) =>
        Array.from({ length: 9 }, (_, i) =>
          el('span', { 'data-sticker': String(g * 9 + i), 'data-color': state[g * 9 + i] }, state[g * 9 + i]),
        ),
      ),
    );
  },
});
