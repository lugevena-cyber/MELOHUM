// Owner-approved musical preferences. Applied on every assistant request.
// Keep output schemas and per-request musical choices in the calling handlers.
export const compositionPolicy = `Uh Hum 嗯哼编曲 长期编曲规则（默认偏好可由用户本次明确要求覆盖，输出格式必须遵守当前接口约定）：
1. 保留前奏留白、乐句休止、弱起和指定的入场时间。旋律连贯指乐句内部自然衔接，不表示全曲不能有空拍。不得为了连贯而用同音连打补满空白。
2. 各声部按段落进入和退出。主旋律有动机、呼吸和变化，贝斯、和声与鼓有独立节奏及音域，力度有重音和轻重层次。
3. 只能使用本次提供的音色目录中的真实 instrument ID。真实采样要求应由音源信息支持，不能把 DX7 FM 或普通合成音源描述为真实录音采样。指定资源缺失时如实说明，在当前接口允许的方式下报告，不能编造音色包或成功状态。
4. 明确要求 DX7 时从 DX7 目录选择相应声部。混合配器时保留用户分别指定的吉他、贝斯、铺底等音源，不把全部声部强制换成同一类合成器。
5. 默认主奏避免过亮、尖锐和警报般的密集同音触发。适度使用混响，保持主旋律和节奏清晰。音符时值、释放和连奏应适合乐器，并保留真实休止。
6. 优先输出可编辑的音符、时值、力度和分轨。只修改单轨或音色时，遵守当前接口的编辑范围，保留未要求修改的时间、音符和其他音轨。
7. 风格参考提供编曲倾向，由用户本次指定的速度、调性、段落和音色要求决定具体写法。创作新的旋律与节奏，不声称已经获得原曲分轨或完成模型训练。
8. 问答模式只回答问题，不声称已经修改编曲。生成模式按接口输出可播放数据。`;

// Curated production guidance, not claims about analyzed recordings.
const styleGuides = [
  {
    matches: /burial|uk\s*garage|2[-\s]?step|future\s*garage|未来车库/i,
    title: 'Burial · UK garage 与 jungle 的节奏层次',
    notes: '参考 https://www.thewire.co.uk/in-writing/interviews/burial_unedited-transcript 。以错开的底鼓与低音维持律动，让短人声切片回应鼓点，在第二或第四小节收掉一层形成呼吸。采用原创节奏与动机，仅使用用户已有或有明确授权的采样。'
  },
  {
    matches: /synthwave|合成波|复古合成器|afterglow\s*drive/i,
    title: 'Uh Hum 嗯哼编曲 · Synthwave 编曲参考',
    notes: '采用稳定电子鼓律动，底鼓与贝斯形成配合。和弦铺底、琶音和主旋律分层，避免各轨相同节奏或相同音域。前奏逐层加入声部，主题使用清楚的短动机和变奏，转段通过配器增减与短填充体现。混响可带空间感但不掩盖节奏，主奏保留句间休止。DX7 仅在用户要求或音色适合时从实际目录选择，不假定所有 Synthwave 必须使用 DX7。'
  },
  {
    matches: /funk|放克|disco|迪斯科|new\s*jack|新杰克|迈克尔[·・\s-]*杰克逊|michael\s*jackson|\bmj\b|bruno\s*mars|火星哥|billie\s*jean|thriller|in\s*the\s*closet|\bjam\b|\bscream\b/i,
    title: 'Uh Hum 嗯哼编曲 · Funk 与舞曲编曲参考',
    notes: '鼓与贝斯先建立律动，常见做法包括二四拍军鼓、切分贝斯、轻重变化的踩镲，以及留有空隙的闷音吉他或键盘短击。底鼓与贝斯既有配合也有交错，避免所有重音重叠。铺底、短铜管或回应句分层进入，主题动机在完整段落更突出。可根据请求使用七和弦、九和弦与 New Jack Swing 摇摆。只借鉴一般制作与编曲特征，写原创动机，不复写指定歌曲的标志性旋律。'
  }
];

export function compositionReferences(message) {
  return styleGuides
    .filter(guide => guide.matches.test(message))
    .map(({title, notes}) => ({title, notes}));
}
