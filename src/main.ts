import './style.css';
import { FACES, type Face } from './cube/types';
import { language, t } from './i18n';
import type { Monetize } from './monetize';
import { loadAge, saveAge, type AgeGroup } from './monetize/age';
import { IS_NATIVE } from './platform';
import { aboutDialog, SITE } from './screens/about';
import { captureScreen } from './screens/capture';
import { doneScreen } from './screens/done';
import { guideScreen } from './screens/guide';
import { reviewScreen } from './screens/review';
import { welcomeScreen } from './screens/welcome';
import { loadSession, newSession, saveSession, type Session } from './session';
import { warmUp } from './solver/client';
import { classify, type FaceSamples } from './vision/classify';

document.documentElement.lang = language;
document.title = t.appName;

const root = document.getElementById('app')!;
let session = loadSession();
let cleanup = () => {};
/** Quảng cáo và App khác. Bản web không có. */
let monetize: Monetize | null = null;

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
      about: monetize ? aboutDialog(monetize.ads.privacyChoices()) : undefined,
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
    // Tải sẵn quảng cáo cho lúc giải xong, nhưng không hiện bảng hỏi nào giữa chừng.
    void monetize?.ads.start(false);
    return guideScreen(root, {
      state: session.state!,
      solution: session.solution,
      step: session.step,
      onStep: (step) => update({ step }),
      onFinish: () => go({ screen: 'done' }),
      onRestart: restart,
    });
  },

  done: () => doneScreen(root, restart, monetize),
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

function open(): void {
  try {
    go();
  } catch {
    // Phiên đã lưu không mở được: làm lại từ đầu còn hơn kẹt ở màn hình trắng.
    restart();
  }
}

async function openNative(group: AgeGroup): Promise<void> {
  try {
    const { createMonetize } = await import('./monetize');
    monetize = createMonetize(group, { id: 'com.tannn92.cuberescue', appsUrl: `${SITE}apps.json` });
  } catch {
    // Không có quảng cáo thì app vẫn phải giải được.
  }
  open();
}

if (IS_NATIVE) {
  const known = loadAge();
  if (known) void openNative(known);
  else {
    welcomeScreen(root, (group) => {
      saveAge(group);
      void openNative(group);
    });
  }
} else open();
