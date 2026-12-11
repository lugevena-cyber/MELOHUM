export * as pianoRoll from './piano-roll';
export * as pianoRollCore from './piano-roll-core';
export { mountTimeline,previewTimelineColor } from './workspace-timeline';
export * as controls from './workspace-controls';
export { mountDx7Library } from './dx7-library-view';

export { mountInbox } from './workspace-inbox';
export { mountAuthDialog } from './workspace-auth';
export { openEditor, openConfirmation } from './workspace-form-dialog';
export { mountAdmin } from './workspace-admin';
export { openInstrumentPicker } from './workspace-instrument-picker';
export { mountAccountStorage } from './workspace-account-storage';
export * as score from './score-ui';
export { createArrangementDocument } from './arrangement-document';
export { createEditHistory } from './edit-history';
export { createStudioNoteEdits } from './studio-note-edits';
export * as scoreViewport from './score-viewport';
export { mountTrackDrag } from './track-drag';
export * as timelineEditTools from './timeline-edit-tools';
export { mountStudioInspector } from './studio-inspector';
export * as scoreControls from './score-controls';
export * as editorInput from './editor-input-events';

export { mountAssistant,setSingleTrackView,getAssistantSettings,setAssistantSettings,setAssistantMessages } from "./workspace-assistant";
export { mountStemPanel, mountTranscriptionPanel, renderTranscriptionGroups, setTranscriptionView } from "./workspace-audio-tools";
export { mountSongStudy, mountSourceLibrary, mountStemStudy, mountStemStudyLink } from "./workspace-source-study";

export * as viewState from "./workspace-view-state";
export { renderSelectOptions } from "./workspace-options";
export * as trackSelection from "./timeline-selection";
export * as materialView from "./workspace-material-view";
export { updateRecognitionView, setRecognitionOptions } from "./workspace-recognition";
export { setPerformancePanel, setPerformanceKeyboard } from "./workspace-performance";
export { setStudioControls, getLabControls,setLabControls, setLabSounding, clearLabSounding, formatLabValue } from "./studio-lab-controls";
export { setChannelReduction, setChannelView, setChannelDisclosure, openChannelDisclosure } from "./workspace-channel";
export { setStudioCapture,resetStudioAnalysis,setStudioAudition,getStudioAudioDevice } from "./studio-capture-view";
export { setLabRecordingView } from "./lab-recording-view";
export { setLoopView,setDemoView,setArrangementPanel } from "./arrangement-presentation";
export { setSourceFeedback } from "./source-feedback";

export { mountWorkspacePages } from "./workspace-pages";
export { workspaceLocation } from "./workspace-location";

export { getStudioTempo,setWorkspaceTempo } from "./workspace-tempo";

export { setArrangementSurface,openAudioPanel,toggleAudioPanel } from "./arrangement-surface";

export { registerWorkspaceShortcuts } from "./workspace-shortcuts";
