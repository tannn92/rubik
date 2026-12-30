/** Đúng khi build cho App Store hoặc Google Play (`vite --mode native`), sai ở bản web. */
export const IS_NATIVE = import.meta.env.MODE === 'native';
