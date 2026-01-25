/* eslint-disable no-console */
(() => {
  const getBridge = () => {
    const bridge = typeof moaBridge !== 'undefined' ? moaBridge : window.moaBridge;
    if (!bridge) {
      throw new Error('moaBridge not found. Open in MOA app webview.');
    }
    return bridge;
  };

  const getAlbumAuthorityState = () => {
    const bridge = getBridge();
    window.__moaAlbumAuth = (state) => console.log('[albumAuthority]', state);
    bridge.getAlbumAuthorityState({ callback: '__moaAlbumAuth' });
  };

  const getCameraAuthorityState = () => {
    const bridge = getBridge();
    window.__moaCameraAuth = (state) => console.log('[cameraAuthority]', state);
    bridge.getCameraAuthorityState({ callback: '__moaCameraAuth' });
  };

  const getAlbumAndCameraAuthority = () => {
    const bridge = getBridge();
    window.__moaAlbumCameraAuth = (state) => console.log('[albumCameraAuthority]', state);
    bridge.getAlbumAndCameraAuthority({ callback: '__moaAlbumCameraAuth' });
  };

  const getAudioAuthorizeState = () => {
    const bridge = getBridge();
    bridge.getAudioAuthorizeState((state) => console.log('[audioAuthority]', state));
  };

  window.MOA_TESTS = window.MOA_TESTS || {};
  window.MOA_TESTS.permission = {
    getAlbumAuthorityState,
    getCameraAuthorityState,
    getAlbumAndCameraAuthority,
    getAudioAuthorizeState,
  };

  console.log('MOA permission bridge tests loaded:', Object.keys(window.MOA_TESTS.permission));
})();
