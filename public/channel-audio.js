const {arrangementChannels,settings:MeldChannelCore,disposeArrangementEffects}=MeldArrangementMixer;
function getArrangementChannelDestination(track,context=getAudioContext()){
 return MeldArrangementMixer.channelDestination(track,context);
}
function arrangementUsesPads(track){
 const base=track.instrumentBase||getInstrumentDefinition(track.instrument).baseInstrument||track.instrument;
 return isDrumInstrument(base);
}
function updateTrackEffectsLive(track){
 MeldArrangementMixer.updateTrackEffectsLive(track,arrangementUsesPads(track));
}
function getArrangementDestination(track,midi,context=getAudioContext()){
 const pad=arrangementUsesPads(track)&&midi!==null?String(drumMidi(midi)):null;
 return MeldArrangementMixer.destination(track,pad,context);
}
