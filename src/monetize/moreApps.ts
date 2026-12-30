export interface OtherApp {
  name: string;
  icon: string;
  link: string;
}

export interface Here {
  platform: 'ios' | 'android';
  /** Mã của chính app này, để không tự giới thiệu mình. */
  self: string;
  vietnam: boolean;
  language: 'en' | 'vi';
}

const STORE = { ios: 'https://apps.apple.com/', android: 'https://play.google.com/store/apps/' };
const ICON_HOST = 'https://tannn92.github.io/';

export function chooseApps(data: unknown, here: Here): OtherApp[] {
  const list = (data as { apps?: unknown } | null)?.apps;
  if (!Array.isArray(list)) return [];
  return list.flatMap((a) => {
    const [name, icon, link] = [a?.name?.[here.language], a?.icon, a?.[here.platform]];
    const usable =
      typeof name === 'string' &&
      typeof icon === 'string' && icon.startsWith(ICON_HOST) &&
      typeof link === 'string' && link.startsWith(STORE[here.platform]);
    // Game phát hành ở Việt Nam phải có giấy phép, nên không giới thiệu ở đó.
    if (!usable || a.id === here.self || (a.game && here.vietnam)) return [];
    return [{ name, icon, link }];
  });
}

export const isInVietnam = (timeZone: string, languages: readonly string[]) =>
  /^Asia\/(Ho_Chi_Minh|Saigon)$/.test(timeZone) || languages.some((l) => /-VN$/i.test(l));

/** Mất mạng hoặc dữ liệu hỏng thì trả về danh sách trống. */
export async function fetchApps(url: string, here: Here): Promise<OtherApp[]> {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(5000), cache: 'no-cache' });
    return response.ok ? chooseApps(await response.json(), here) : [];
  } catch {
    return [];
  }
}
