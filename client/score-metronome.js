export function scoreMetronomeClicks(score) {
  const signatures = [...score.signatures].sort((a,b)=>a[0]-b[0]);
  if (!signatures.length) return null;
  const clicks = [];
  let index = 0;
  for (const [start,end] of score.conductorBars) {
    while (signatures[index+1]?.[0] <= start) index++;
    if (start < signatures[index][0]) continue;
    const [beats,unit] = signatures[index][1];
    const compound = unit === 8 && beats >= 6 && beats % 3 === 0;
    const step = compound ? 1.5 : 4/unit;
    const pulseCount = Math.min(128,Math.ceil((end-start-1e-7)/step));
    for (let pulse=0; pulse<pulseCount; pulse++) {
      clicks.push({time:score.timeAt(start+pulse*step),accent:pulse===0});
    }
  }
  return clicks;
}
