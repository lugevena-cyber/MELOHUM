// The instrument catalog and editing commands are shared with the other workspaces.
globalThis.MeldSoundBrowser = {
  samples: openSamples,
  useInstrument: useLibraryInstrument,
  stopOtherPreviews() {
    globalThis.MeldDx7Library?.stop();
    globalThis.MeldSourceInstruments?.stopPreview();
  },
  registerStop(stop) {
    globalThis.MeldSoundLibrary = { stop };
    return () => {
      if (globalThis.MeldSoundLibrary?.stop === stop) delete globalThis.MeldSoundLibrary;
    };
  },
};
