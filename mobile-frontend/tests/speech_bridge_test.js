/* eslint-disable no-console */
(() => {
  const getBridge = () => {
    const bridge = typeof moaBridge !== 'undefined' ? moaBridge : window.moaBridge;
    if (!bridge) {
      throw new Error('moaBridge not found. Open in MOA app webview.');
    }
    return bridge;
  };

  const initSpeechFloating = () => {
    const bridge = getBridge();
    bridge.initSpeechFloating({
      floatingType: '1',
      callback: (data) => {
        console.log('[speechFloating]', data);
      },
    });
  };

  const showSpeechFloatWithAnimation = () => {
    const bridge = getBridge();
    bridge.showSpeechFloatWithAnimation();
  };

  const hideSpeechFloatWithAnimation = () => {
    const bridge = getBridge();
    bridge.hideSpeechFloatWithAnimation();
  };

  const dismissSpeechFloating = () => {
    const bridge = getBridge();
    bridge.dismissSpeechFloating();
  };

  window.MOA_TESTS = window.MOA_TESTS || {};
  window.MOA_TESTS.speech = {
    initSpeechFloating,
    showSpeechFloatWithAnimation,
    hideSpeechFloatWithAnimation,
    dismissSpeechFloating,
  };

  console.log('MOA speech bridge tests loaded:', Object.keys(window.MOA_TESTS.speech));
})();
