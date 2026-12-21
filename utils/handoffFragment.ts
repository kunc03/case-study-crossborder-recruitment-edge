/**
 * Early capture of mobile handoff URL fragments on account deletion / recovery routes:
 *   https://kakehashi-bridge.example/delete-account#access_token=<enc>&refresh_token=<enc>
 */

const HANDOFF_PATHS = ['/delete-account', '/recover-account'];
let fragment = '';
let hasRun = false;

export const scrubUrlFragment = () => {
  if (!import.meta.client || !window.location.hash) return;
  history.replaceState(null, '', window.location.pathname + window.location.search);
};

export const captureHandoffFragment = () => {
  if (hasRun || !import.meta.client) return;
  hasRun = true;

  const path = window.location.pathname.replace(/\/$/, '');
  if (!HANDOFF_PATHS.includes(path)) return;

  fragment = window.location.hash;
  if (!fragment) return;
  scrubUrlFragment();
};

export const readHandoffFragment = () => fragment;
