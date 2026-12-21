export const SUB_MOVES: Record<string, string[]> = {
  'sk-01': ['劈山掌', '崩拳', '推山'],
  'sk-02': ['白虹貫日', '撥草尋蛇', '飛燕穿雲'],
  'sk-03': ['力劈華山', '橫掃千軍', '怒斬'],
  'sk-04': ['暗器齊發', '機關暗算', '飛星'],
  'sk-05': ['氣貫丹田', '周天運轉', '真氣護身'],
  'sk-06': ['蜻蜓點水', '踏雪無聲', '凌空一躍'],
  'sk-07': ['罡氣護身', '銅牆鐵壁', '金鐘護體'],
  'sk-08': ['天崩地裂', '一擊必殺', '絕學無雙'],
  'sk-09': ['亢龍有悔', '飛龍在天', '潛龍勿用', '神龍擺尾'],
  'sk-10': ['徘徊空谷', '蕭史乘龍', '杞人憂天'],
  'sk-11': ['破心', '傷肺', '摧肝'],
  'sk-12': ['綿裡藏針', '羅漢伏虎', '金剛護體'],
  'sk-13': ['破劍式', '破刀式', '破槍式', '總訣式'],
  'sk-14': ['燕子抄水', '大魁星', '指南針'],
  'sk-15': ['快劍無影', '刺目', '穿喉'],
  'sk-16': ['清風徐來', '素心劍意', '雙劍合璧'],
  'sk-17': ['陰儀', '陽儀', '兩儀化生'],
  'sk-18': ['血祭', '刀光血影', '嗜血一斬'],
  'sk-19': ['八方藏刀', '穿手', '滾刀'],
  'sk-20': ['火焰燎原', '赤練刀', '焚天'],
  'sk-21': ['狂風卷葉', '旋風斬', '裂空'],
  'sk-22': ['天下無狗', '棒打雙犬', '惡狗攔路', '撥草驚蛇'],
  'sk-23': ['漫天花雨', '暴雨傾盆', '梨花滿天'],
  'sk-24': ['五毒齊發', '腐骨', '千蛛'],
  'sk-25': ['少商劍', '商陽劍', '中衝劍'],
  'sk-26': ['封穴', '點穴', '一陽指'],
  'sk-27': ['九陽歸元', '至陽真氣', '烈陽護體'],
  'sk-28': ['鯨吞萬里', '北冥吸海', '化功'],
  'sk-29': ['紫氣東來', '霞光萬道', '劍心通明'],
  'sk-30': ['易筋洗髓', '金剛不壞', '搬山'],
  'sk-31': ['吸星換月', '化功大法', '星吞'],
  'sk-32': ['羅襪生塵', '凌波踏浪', '微步瞬身'],
  'sk-33': ['踏雪無聲', '寒梅映雪', '雪上飛鴻'],
  'sk-34': ['鬼影迷蹤', '瞬步', '神行百變'],
  'sk-35': ['挪移乾坤', '借力打力', '乾坤倒轉'],
  'sk-36': ['金鐘護體', '鐵布橫練', '銅皮鐵骨'],
  'sk-37': ['洗髓伐毛', '脫胎換骨', '生生不息'],
  'sk-38': ['葵花點穴', '快劍', '鬼魅身法'],
  'sk-39': ['獅吼震魂', '裂石', '音波'],
  'sk-40': ['玄冰刺骨', '霜華', '寒潮'],
};

const BY_NAME: Record<string, string[]> = {
  普通攻擊: ['直拳', '橫擊', '連環'],
  拳掌: SUB_MOVES['sk-01'],
  劍法: SUB_MOVES['sk-02'],
  刀法: SUB_MOVES['sk-03'],
  奇門: SUB_MOVES['sk-04'],
  內功: SUB_MOVES['sk-05'],
  輕功: SUB_MOVES['sk-06'],
  護體: SUB_MOVES['sk-07'],
  絕學: SUB_MOVES['sk-08'],
  降龍十八掌: SUB_MOVES['sk-09'],
  黯然銷魂掌: SUB_MOVES['sk-10'],
  七傷拳: SUB_MOVES['sk-11'],
  '綿掌／羅漢拳': SUB_MOVES['sk-12'],
  獨孤九劍: SUB_MOVES['sk-13'],
  太極劍法: SUB_MOVES['sk-14'],
  辟邪劍法: SUB_MOVES['sk-15'],
  玉女素心劍: SUB_MOVES['sk-16'],
  兩儀劍法: SUB_MOVES['sk-17'],
  血刀大法: SUB_MOVES['sk-18'],
  胡家刀法: SUB_MOVES['sk-19'],
  火焰刀: SUB_MOVES['sk-20'],
  狂風刀法: SUB_MOVES['sk-21'],
  打狗棒法: SUB_MOVES['sk-22'],
  暴雨梨花針: SUB_MOVES['sk-23'],
  五毒神掌: SUB_MOVES['sk-24'],
  六脈神劍: SUB_MOVES['sk-25'],
  一陽指: SUB_MOVES['sk-26'],
  九陽神功: SUB_MOVES['sk-27'],
  北冥神功: SUB_MOVES['sk-28'],
  紫霞神功: SUB_MOVES['sk-29'],
  易筋經: SUB_MOVES['sk-30'],
  吸星大法: SUB_MOVES['sk-31'],
  凌波微步: SUB_MOVES['sk-32'],
  踏雪無痕: SUB_MOVES['sk-33'],
  神行百變: SUB_MOVES['sk-34'],
  乾坤大挪移: SUB_MOVES['sk-35'],
  鐵布衫: SUB_MOVES['sk-36'],
  洗髓經: SUB_MOVES['sk-37'],
  葵花寶典: SUB_MOVES['sk-38'],
  獅吼功: SUB_MOVES['sk-39'],
  寒冰真氣: SUB_MOVES['sk-40'],
};

export function isBasicAttack(skill: { id?: string; name?: string }): boolean {
  return skill.id === 'basic' || skill.name === '普通攻擊' || !skill.name;
}

export function subMoveList(skill: { id?: string; name?: string }): string[] {
  if (isBasicAttack(skill)) return BY_NAME['普通攻擊'];
  return SUB_MOVES[skill.id ?? ''] ?? BY_NAME[skill.name ?? ''] ?? ['起手', '變招', '絕式'];
}

export function subMoveName(skill: { id?: string; name?: string }, turn = 0): string {
  if (isBasicAttack(skill)) return '普通攻擊';
  const list = subMoveList(skill);
  return list[Math.abs(turn) % list.length];
}

export function moveBannerLabel(skill: { id?: string; name?: string }, turn = 0): string {
  if (isBasicAttack(skill)) return '普通攻擊';
  const name = skill.name ?? '武學';
  return `「${name} · ${subMoveName(skill, turn)}」`;
}
