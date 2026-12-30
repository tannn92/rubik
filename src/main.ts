import './style.css';
import { FACES, type Face } from './cube/types';
import { language, t } from './i18n';
import { captureScreen } from './screens/capture';
import { doneScreen } from './screens/done';
import { guideScreen } from './screens/guide';
import { reviewScreen } from './screens/review';
import { loadSession, newSession, saveSession, type Session } from './session';
import { warmUp } from './solver/client';
import { classify, type FaceSamples } from './vision/classify';

document.documentElement.lang = language;
document.title = t.appName;

const root = document.getElementById('app')!;
let session = loadSession();
let cleanup = () => {};

function update(change: Partial<Session>): void {
  session = { ...session, ...change };
  saveSession(session);
}

function go(change: Partial<Session> = {}): void {
  update(change);
  cleanup();
  cleanup = SCREENS[session.screen]();
}

const allSamples = () => session.samples as FaceSamples;

const SCREENS: Record<Session['screen'], () => () => void> = {
  capture() {
    warmUp();
    // App bị đóng ngay sau mặt thứ 6, trước khi kịp lưu màn hình kiểm tra.
    if (FACES.every((f) => session.samples[f])) {
      update({ screen: 'review', ...classify(allSamples()) });
      return SCREENS.review();
    }
    return captureScreen(root, {
      samples: session.samples,
      onFace: (f, s) => update({ samples: { ...session.samples, [f]: s } }),
      onDone: () => go({ screen: 'review', ...classify(allSamples()) }),
      onRestart: restart,
    });
  },

  review() {
    warmUp();
    return reviewScreen(root, {
      state: session.state!,
      uncertain: session.uncertain,
      onEdit: (state, uncertain) => update({ state, uncertain }),
      onRetake: retake,
      onRestart: restart,
      onExport: new URLSearchParams(location.search).has('mau') ? exportSamples : undefined,
      onSolved: (solution) => go({ screen: 'guide', solution, step: 0 }),
    });
  },

  guide() {
    return guideScreen(root, {
      state: session.state!,
      solution: session.solution,
      step: session.step,
      onStep: (step) => update({ step }),
      onFinish: () => go({ screen: 'done' }),
      onRestart: restart,
    });
  },

  done: () => doneScreen(root, restart),
};

/** Tải về mẫu màu và đáp án đúng. File chỉ có số RGB, không có ảnh. */
function exportSamples(truth: string): void {
  const fixture = { device: navigator.userAgent, light: '', samples: session.samples, truth };
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([JSON.stringify(fixture)], { type: 'application/json' }));
  link.download = `mau-${Date.now()}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
}

const restart = () => go(newSession());

/** Chụp lại một mặt, giữ nguyên màu của năm mặt kia. */
function retake(f: Face): void {
  cleanup();
  cleanup = captureScreen(root, {
    samples: session.samples,
    only: f,
    onFace: (_, s) => {
      const samples = { ...session.samples, [f]: s };
      const fresh = classify(samples as FaceSamples);
      const start = FACES.indexOf(f) * 9;
      const inFace = (i: number) => i >= start && i < start + 9;
      update({
        samples,
        state: [...session.state!].map((c, i) => (inFace(i) ? fresh.state[i] : c)).join(''),
        uncertain: [...session.uncertain.filter((i) => !inFace(i)), ...fresh.uncertain.filter(inFace)],
      });
    },
    onDone: () => go(),
    onCancel: () => go(),
    onRestart: restart,
  });
}

try {
  go();
} catch {
  // Phiên đã lưu không mở được: làm lại từ đầu còn hơn kẹt ở màn hình trắng.
  restart();
}
