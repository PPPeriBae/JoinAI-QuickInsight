/* eslint-disable no-console */
(() => {
  const getBridge = () => {
    const bridge = typeof moaBridge !== 'undefined' ? moaBridge : window.moaBridge;
    if (!bridge) {
      throw new Error('moaBridge not found. Open in MOA app webview.');
    }
    return bridge;
  };

  const ensureVersion = (minVersion) => {
    const bridge = getBridge();
    if (!bridge.getVersionByUA) return true;
    const version = bridge.getVersionByUA();
    if (!version) return false;
    const toNums = (v) => v.split('.').map((n) => parseInt(n, 10));
    const a = toNums(version);
    const b = toNums(minVersion);
    for (let i = 0; i < 3; i += 1) {
      if ((a[i] || 0) > (b[i] || 0)) return true;
      if ((a[i] || 0) < (b[i] || 0)) return false;
    }
    return true;
  };

  const preview = (url, fileName, cookie) => {
    const bridge = getBridge();
    if (!ensureVersion('3.2.20')) {
      console.warn('MOA version < 3.2.20');
      return;
    }
    bridge.preview({ url, fileName, cookie });
  };

  const downloadByUrl = (url, fileName, cookie) => {
    const bridge = getBridge();
    if (!ensureVersion('3.2.20')) {
      console.warn('MOA version < 3.2.20');
      return;
    }
    bridge.download({
      uid: String(Date.now()),
      fileName,
      url,
      cookie,
      enableUploadToKnowledgeBase: false,
    });
  };

  const downloadByBase64 = (base64, fileName) => {
    const bridge = getBridge();
    if (!ensureVersion('3.2.20')) {
      console.warn('MOA version < 3.2.20');
      return;
    }
    bridge.download({
      uid: String(Date.now()),
      fileName,
      base64,
      enableUploadToKnowledgeBase: false,
    });
  };

  const loadFile = (fileName) => {
    const bridge = getBridge();
    if (!ensureVersion('3.2.20')) {
      console.warn('MOA version < 3.2.20');
      return;
    }
    bridge.loadFile({ fileName });
  };

  const fileSelector = () => {
    const bridge = getBridge();
    if (!ensureVersion('3.2.22')) {
      console.warn('MOA version < 3.2.22');
      return;
    }
    bridge.fileSelector((data) => {
      console.log('[fileSelector]', data);
    });
  };

  window.MOA_TESTS = window.MOA_TESTS || {};
  window.MOA_TESTS.file = {
    preview,
    downloadByUrl,
    downloadByBase64,
    loadFile,
    fileSelector,
  };

  console.log('MOA file bridge tests loaded:', Object.keys(window.MOA_TESTS.file));
})();
