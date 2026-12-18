const LANG_STORAGE_KEY = 'skyglass.lang';

export const LANG_OPTIONS = [
  { id: 'zh', label: '中文' },
  { id: 'en', label: 'EN' },
  { id: 'ja', label: '日本語' }
];

export function normalizeLang(val) {
  const s = String(val || '').trim().toLowerCase();
  if (s === 'en' || s.startsWith('en-')) return 'en';
  if (s === 'ja' || s.startsWith('ja-') || s === 'jp') return 'ja';
  return 'zh';
}

export function getLang() {
  try {
    return normalizeLang(localStorage.getItem(LANG_STORAGE_KEY));
  } catch {
    return 'zh';
  }
}

export function setLang(lang) {
  const safe = normalizeLang(lang);
  try {
    localStorage.setItem(LANG_STORAGE_KEY, safe);
  } catch {}
  if (typeof document !== 'undefined' && document.documentElement) {
    document.documentElement.lang = safe === 'en' ? 'en' : safe === 'ja' ? 'ja' : 'zh-CN';
  }
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    window.dispatchEvent(new CustomEvent('skyglass:langchange', { detail: { lang: safe } }));
  }
  return safe;
}

const MESSAGES = {
  zh: {
    pageTitle: 'SkyGlass 实时天景工作区预览',
    langLabel: '语言',
    cityPlaceholder: '搜索城市...',
    citySwitchBtn: '切换',
    geoBtn: '自动定位',
    geoLocating: '定位中...',
    weatherLabel: '天气',
    copyCherryBtn: '复制 Cherry Studio 样式',
    copiedCherryBtn: '已复制导入代码',
    copyCherryManual: '请手动复制导入代码',
    collapseBtn: '收起',
    expandBtn: '展开控制台',
    advOpenBtn: '高级参数',
    advCloseBtn: '收起参数',
    agPaletteLabel: 'Antigravity 外观',
    agOptAuto: '跟随天景',
    agOptLight: '浅色玻璃',
    agOptDark: '深色玻璃',
    agOptOff: '原版界面',
    agBtnApply: '应用到 Antigravity',
    agBtnCdpConnect: '无改包连接应用',
    agBtnShortcut: '无改包快捷方式',
    agBtnInstall: '安装适配并应用',
    agBtnUpdate: '重新应用补丁',
    agConfirmInstall: '安装适配将关闭并重新打开 Antigravity，请先保存正在编辑的内容。继续吗？',
    agInstalling: '正在安装适配并重新打开 Antigravity…',
    agInstallRetry: '未检测到新版适配，请重试',
    agApplied: '客户端已应用',
    agAppliedOriginal: '原版',
    agWaiting: '已保存，正在等待客户端确认…',
    agNextOpen: '已保存，下次打开 Antigravity 时生效',
    agCdpStandby: '无改包模式待命（端口 {port}）：可先生成快捷方式启动客户端',
    agCdpWaitingHint: '已保存配置。未检测到开启调试端口 {port} 的 Antigravity，请先点击“无改包快捷方式”并用它启动客户端。',
    agShortcutCreated: '已生成无改包启动方式：{path}',
    agActionInstall: '重新应用补丁',
    agActionApply: '保存配置',
    agActionStatus: '读取客户端回执',
    agActionInspection: '检查安装状态',
    agActionCdpSync: '连接桌面客户端',
    agActionShortcut: '生成启动快捷方式',
    agNoResponse: '{action}时未收到本地服务响应。请确认 47890 服务正在运行，再刷新面板核对状态。',
    agFail: '请求失败',
    monthLabel: '月份',
    timeLabel: '时间',
    lunarAgeLabel: '连续月龄',
    cloudLabel: '云量',
    precipRainLabel: '降水',
    precipSnowLabel: '雪量',
    windLabel: '风速',
    effectLabel: '现象',
    headingLabel: '窗外朝向',
    kpLabel: '地磁 Kp',
    constellationBtn: '星座连线',
    compassBtn: '读取罗盘',
    bortleLabel: '光污染',
    bortleAuto: '自动',
    bortleCity: '城市',
    bortleSuburb: '郊区',
    bortleDark: '暗夜',
    fxSpaceStation: '空间站',
    fxComet: '大彗星',
    glassFxBtn: '活体玻璃',
    ecoBtn: '节能',
    resetViewBtn: '回正视角',
    glassOpacityLabel: '通透',
    glassBlurLabel: '模糊',
    pitchHud: '朝向 {dir} {deg}° · 仰角 {pitch}°',
    dragHint: '右键拖动天空可调视角 · 点击下方天象可跳转预览',
    nextPassLine: '下次{name}过境 {time} · {alt}°',
    cometActiveLine: '彗星 {name} · {mag}等',
    timeMachineTip: '点击跳转预览该天象',
    starKind: '恒星',
    planetKind: '行星',
    satKind: '空间站',
    cometKind: '彗星',
    magUnit: '等',
    compassReading: '读取中...',
    compassUnavailable: '本机无电子罗盘',
    compassDenied: '未授予方向传感器权限',
    compassError: '方向传感器不可用',
    compassSynced: '已同步罗盘 {deg}°',
    recentThreads: '场景预览',
    airSpaceTitle: '空气与空间天气',
    aqiGood: '优',
    aqiFair: '良',
    aqiMod: '轻度',
    aqiPoor: '污染',
    pmVisLine: 'PM2.5 {pm} · 能见度 {vis} km',
    spaceLine: '地磁 Kp {kp} · {storm} · 极光 {prob}%',
    stormQuiet: '平静',
    stormActive: '活跃',
    stormG1: 'G1 弱磁暴',
    stormG2: 'G2 中等磁暴',
    stormG3: 'G3 强磁暴',
    stormG4: 'G4 严重磁暴',
    stormG5: 'G5 极强磁暴',
    engineTitle: 'SkyGlass 本地引擎',
    demoEngineTitle: 'SkyGlass 在线演示',
    sourceSim: '模拟预览中',
    sourceLive: 'Open-Meteo 实时',
    sourceFallback: '离线兜底数据',
    userMsgDemo: '试着切换不同城市和月份，看看冬天和夏天的日出日落高度，还有连续月龄的月相过渡。',
    aiCoreTitle: 'SkyGlass 天文与气象核心 · ',
    aiBodyDemo: '当前已连接本地天气与天文服务。系统按城市经纬度实时计算太阳仰角与昼夜长度，并按 29.53 天朔望月连续绘制月相。',
    inputPlaceholderDemo: '输入消息，窗口玻璃会自动随天空明暗调整透明度...',
    sendBtnDemo: '发送',
    searchNotFound: '未找到匹配城市',
    dayUnit: '天',
    cloudTag: '云量 {pct}%',
    humidityTag: '湿度 {pct}%',
    windTag: '风速 {speed} km/h',
    snowTag: ' · 降雪 {val} cm/h',
    rainTag: ' · 降水 {val} mm/h',
    highLowTag: ' · 最高 {max}° 最低 {min}°',
    sunTimes: '日出 {rise} · 日落 {set}',
    moonLine: '月龄 {age}天 · {phase} ({illum}%)',
    simSolarEclipse: '模拟日全食中 · Kp {kp}',
    simLunarEclipse: '模拟月全食血月中 · Kp {kp}',
    eclipseActiveLine: '正在发生 {label} ({cov}%)',
    auroraActiveLine: '极光活跃 Kp {kp} · 概率 {prob}%',
    eclipseNextLine: '下次食象 {date} {label} ({days}天后){maj}',
    eclipseNoneLine: '地磁 Kp {kp} · 近期无本地食象',
    meteorActiveLine: '{name} ZHR {zhr} · 辐射点仰角 {alt}°{fb}',
    meteorGmnPrefix: 'GMN活跃: {list}',
    meteorCurPrefix: '当前: {name}',
    meteorSporadic: '偶发流星夜',
    meteorNextSuffix: ' · 下次{name} {days}天后',
    fireballSuffix: ' · 火流星 {date}',
    meteorNightPreview: '夜间预览',
    aiStateSim: '模拟 {month}月 {time} · 太阳仰角 {elev}°',
    aiStateLive: '实时 {time} · 太阳仰角 {elev}°',
    modeLive: '实时模式',
    modeSim: '模拟调试',
    fxAuto: '自动',
    fxRainbow: '彩虹',
    fxFog: '大雾',
    fxDust: '沙尘',
    fxSunbeams: '丁达尔',
    fxFrost: '霜冻',
    fxMilkyway: '银河',
    fxAurora: '极光',
    fxSolarEclipse: '日食',
    fxLunarEclipse: '月食',
    fxMeteorShower: '流星雨',
    wxLive: '跟随实时',
    wxClear: '晴朗',
    wxCloudy: '多云',
    wxRain: '小雨',
    wxSnow: '降雪',
    wxSleet: '雨夹雪',
    wxThunder: '雷暴',
    wxHail: '冰雹',
    wxHeavyRain: '中大雨',
    cloudCumulonimbus: '积雨云',
    cloudNimbostratus: '雨层云',
    cloudFew: '晴空少云',
    cloudCirrus: '卷云',
    cloudStratus: '层云',
    cloudCumulus: '积云',
    threads: ['实时天景预览', '星空与天象观测', '磨砂玻璃效果预览'],
    threadDemos: [
      {
        user: '试着切换不同城市和月份，看看冬天和夏天的日出日落高度，还有连续月龄的月相过渡。',
        body: '当前已连接本地天气与天文服务。系统按城市经纬度实时计算太阳仰角与昼夜长度，并按 29.53 天朔望月连续绘制月相。'
      },
      {
        user: '晚上看得到真实的星座、银河、极光和流星雨辐射点吗？',
        body: '已接入 J2000 亮星目录与四季星图，并同步 NOAA 实时地磁 Kp、OVATION 极光分布、GMN 流星监测网与 NASA 火流星目录。'
      },
      {
        user: '白天遇上雷暴或晚上天黑后，窗口上的字会不会看不清？',
        body: '背景引擎会实时采样天光亮度，进入夜晚或阴雨雷暴时自动切换为高对比深色玻璃与亮白文字，零下低温还会启用冰霜描边。'
      }
    ]
  },
  en: {
    pageTitle: 'SkyGlass Live Atmospheric Workspace Preview',
    langLabel: 'Lang',
    cityPlaceholder: 'Search city...',
    citySwitchBtn: 'Go',
    geoBtn: 'Locate',
    geoLocating: 'Locating...',
    weatherLabel: 'Weather',
    copyCherryBtn: 'Copy Cherry Studio CSS',
    copiedCherryBtn: 'CSS Import Copied',
    copyCherryManual: 'Copy import rule manually',
    collapseBtn: 'Hide',
    expandBtn: 'Show Controls',
    advOpenBtn: 'Advanced',
    advCloseBtn: 'Hide Params',
    agPaletteLabel: 'Antigravity Theme',
    agOptAuto: 'Follow Sky',
    agOptLight: 'Light Glass',
    agOptDark: 'Dark Glass',
    agOptOff: 'Native UI',
    agBtnApply: 'Apply to Antigravity',
    agBtnCdpConnect: 'Connect via CDP',
    agBtnShortcut: 'CDP Shortcut',
    agBtnInstall: 'Install & Apply',
    agBtnUpdate: 'Reapply Patch',
    agConfirmInstall: 'Installing the patch will close and reopen Antigravity. Save your work first. Continue?',
    agInstalling: 'Installing patch and reopening Antigravity…',
    agInstallRetry: 'Updated patch not detected. Please retry.',
    agApplied: 'Applied',
    agAppliedOriginal: 'Native',
    agWaiting: 'Saved, waiting for client receipt…',
    agNextOpen: 'Saved, will apply next time Antigravity opens',
    agCdpStandby: 'CDP zero-patch standby (port {port}): create a shortcut and launch Antigravity with it',
    agCdpWaitingHint: 'Saved. Antigravity is not exposing CDP port {port} yet. Click CDP Shortcut and launch Antigravity from it.',
    agShortcutCreated: 'Launcher ready: {path}',
    agActionInstall: 'reapplying patch',
    agActionApply: 'saving config',
    agActionStatus: 'checking client receipt',
    agActionInspection: 'checking patch status',
    agActionCdpSync: 'connecting over CDP',
    agActionShortcut: 'creating CDP shortcut',
    agNoResponse: 'No response from local server while {action}. Ensure port 47890 is running and refresh.',
    agFail: 'Request failed',
    monthLabel: 'Month',
    timeLabel: 'Time',
    lunarAgeLabel: 'Lunar Age',
    cloudLabel: 'Cloud',
    precipRainLabel: 'Rain',
    precipSnowLabel: 'Snow',
    windLabel: 'Wind',
    effectLabel: 'FX',
    headingLabel: 'Window View',
    kpLabel: 'Kp Index',
    constellationBtn: 'Constellations',
    compassBtn: 'Compass',
    bortleLabel: 'Sky',
    bortleAuto: 'Auto',
    bortleCity: 'City',
    bortleSuburb: 'Suburb',
    bortleDark: 'Dark',
    fxSpaceStation: 'Space Station',
    fxComet: 'Great Comet',
    glassFxBtn: 'Glass FX',
    ecoBtn: 'Eco',
    resetViewBtn: 'Reset View',
    glassOpacityLabel: 'Opacity',
    glassBlurLabel: 'Blur',
    pitchHud: 'View {dir} {deg}° · Pitch {pitch}°',
    dragHint: 'Right-drag sky to pan & tilt · Click event lines to jump',
    nextPassLine: 'Next {name} {time} · {alt}°',
    cometActiveLine: 'Comet {name} · mag {mag}',
    timeMachineTip: 'Click to jump to event',
    starKind: 'Star',
    planetKind: 'Planet',
    satKind: 'Station',
    cometKind: 'Comet',
    magUnit: 'mag',
    compassReading: 'Reading...',
    compassUnavailable: 'No compass sensor',
    compassDenied: 'Orientation permission denied',
    compassError: 'Orientation sensor unavailable',
    compassSynced: 'Compass synced {deg}°',
    recentThreads: 'Views',
    airSpaceTitle: 'Air & Space Weather',
    aqiGood: 'Good',
    aqiFair: 'Fair',
    aqiMod: 'Moderate',
    aqiPoor: 'Poor',
    pmVisLine: 'PM2.5 {pm} · Vis {vis} km',
    spaceLine: 'Kp {kp} · {storm} · Aurora {prob}%',
    stormQuiet: 'Quiet',
    stormActive: 'Active',
    stormG1: 'G1 Minor',
    stormG2: 'G2 Moderate',
    stormG3: 'G3 Strong',
    stormG4: 'G4 Severe',
    stormG5: 'G5 Extreme',
    engineTitle: 'SkyGlass Local Engine',
    demoEngineTitle: 'SkyGlass Live Demo',
    sourceSim: 'Simulation',
    sourceLive: 'Open-Meteo Live',
    sourceFallback: 'Offline Fallback',
    userMsgDemo: 'Try switching cities and months to compare winter vs summer sun arcs and continuous lunar phases.',
    aiCoreTitle: 'SkyGlass Astronomy & Weather Core · ',
    aiBodyDemo: 'Connected to local weather and astronomy services. Computes real-time solar elevation and day length from coordinates, plus a continuous 29.53-day lunar phase.',
    inputPlaceholderDemo: 'Type a message — glass contrast adapts automatically to sky luminance...',
    sendBtnDemo: 'Send',
    searchNotFound: 'No matching city found',
    dayUnit: 'd',
    cloudTag: 'Cloud {pct}%',
    humidityTag: 'Humidity {pct}%',
    windTag: 'Wind {speed} km/h',
    snowTag: ' · Snow {val} cm/h',
    rainTag: ' · Precip {val} mm/h',
    highLowTag: ' · H {max}° L {min}°',
    sunTimes: 'Sunrise {rise} · Sunset {set}',
    moonLine: 'Moon {age}d · {phase} ({illum}%)',
    simSolarEclipse: 'Simulating Total Solar Eclipse · Kp {kp}',
    simLunarEclipse: 'Simulating Blood Moon Eclipse · Kp {kp}',
    eclipseActiveLine: 'Active: {label} ({cov}%)',
    auroraActiveLine: 'Aurora Active Kp {kp} · Prob {prob}%',
    eclipseNextLine: 'Next Eclipse: {date} {label} ({days}d){maj}',
    eclipseNoneLine: 'Geomagnetic Kp {kp} · No nearby eclipse',
    meteorActiveLine: '{name} ZHR {zhr} · Radiant {alt}°{fb}',
    meteorGmnPrefix: 'GMN Active: {list}',
    meteorCurPrefix: 'Active: {name}',
    meteorSporadic: 'Sporadic meteors tonight',
    meteorNextSuffix: ' · Next {name} in {days}d',
    fireballSuffix: ' · Fireball {date}',
    meteorNightPreview: 'Night Preview',
    aiStateSim: 'Sim {month} {time} · Sun Alt {elev}°',
    aiStateLive: 'Live {time} · Sun Alt {elev}°',
    modeLive: 'Live',
    modeSim: 'Simulate',
    fxAuto: 'Auto',
    fxRainbow: 'Rainbow',
    fxFog: 'Fog',
    fxDust: 'Dust',
    fxSunbeams: 'Sunbeams',
    fxFrost: 'Frost',
    fxMilkyway: 'Milky Way',
    fxAurora: 'Aurora',
    fxSolarEclipse: 'Solar Eclipse',
    fxLunarEclipse: 'Lunar Eclipse',
    fxMeteorShower: 'Meteor Shower',
    wxLive: 'Live',
    wxClear: 'Clear',
    wxCloudy: 'Cloudy',
    wxRain: 'Light Rain',
    wxSnow: 'Snow',
    wxSleet: 'Sleet',
    wxThunder: 'Thunder',
    wxHail: 'Hail',
    wxHeavyRain: 'Rain',
    cloudCumulonimbus: 'Cumulonimbus',
    cloudNimbostratus: 'Nimbostratus',
    cloudFew: 'Clear Sky',
    cloudCirrus: 'Cirrus',
    cloudStratus: 'Stratus',
    cloudCumulus: 'Cumulus',
    threads: ['Live Sky Preview', 'Starfield & Events', 'Frosted Glass UI'],
    threadDemos: [
      {
        user: 'Try switching cities and months to compare winter vs summer sun arcs and continuous lunar phases.',
        body: 'Connected to local weather and astronomy services. Computes real-time solar elevation and day length from coordinates, plus a continuous 29.53-day lunar phase.'
      },
      {
        user: 'Does the night sky show real constellations, Milky Way, auroras, and meteor radiants?',
        body: 'Projects J2000 bright stars, constellations, planets, and the Galactic plane by compass heading, synced live with NOAA SWPC Kp, OVATION, GMN flux, and NASA fireballs.'
      },
      {
        user: 'How does text stay readable during daytime storms or at night?',
        body: 'SkyGlass samples live sky luminance every frame and shifts surfaces between bright frosted glass and high-contrast dark glass with frost rims below freezing.'
      }
    ]
  },
  ja: {
    pageTitle: 'SkyGlass リアルタイム空景ワークスペース',
    langLabel: '言語',
    cityPlaceholder: '都市を検索...',
    citySwitchBtn: '切替',
    geoBtn: '現在地',
    geoLocating: '測位中...',
    weatherLabel: '天気',
    copyCherryBtn: 'Cherry Studio スタイルをコピー',
    copiedCherryBtn: 'インポートコードをコピー済み',
    copyCherryManual: '手動でインポートコードをコピーしてください',
    collapseBtn: '閉じる',
    expandBtn: 'パネルを開く',
    advOpenBtn: '詳細設定',
    advCloseBtn: '詳細を隠す',
    agPaletteLabel: 'Antigravity 外観',
    agOptAuto: '空景に連動',
    agOptLight: 'ライトガラス',
    agOptDark: 'ダークガラス',
    agOptOff: '標準 UI',
    agBtnApply: 'Antigravity に適用',
    agBtnCdpConnect: 'CDP で接続適用',
    agBtnShortcut: '無改変ショートカット',
    agBtnInstall: 'パッチ導入して適用',
    agBtnUpdate: 'パッチを再適用',
    agConfirmInstall: 'パッチ適用には Antigravity の再起動が必要です。編集内容を保存してから続行しますか？',
    agInstalling: 'パッチを適用して Antigravity を再起動しています…',
    agInstallRetry: '新しいパッチを検出できませんでした。再試行してください。',
    agApplied: '適用済み',
    agAppliedOriginal: '標準 UI',
    agWaiting: '保存済み・クライアント応答待ち…',
    agNextOpen: '保存済み・次回起動時に適用されます',
    agCdpStandby: '無改変 CDP 待機中（ポート {port}）：ショートカットを作成して起動してください',
    agCdpWaitingHint: '設定を保存しました。CDP ポート {port} の Antigravity が見つかりません。ショートカットから再起動してください。',
    agShortcutCreated: '起動ショートカットを作成しました：{path}',
    agActionInstall: 'パッチ再適用',
    agActionApply: '設定保存',
    agActionStatus: '適用状態確認',
    agActionInspection: 'パッチ確認',
    agActionCdpSync: 'CDP 接続',
    agActionShortcut: 'ショートカット作成',
    agNoResponse: '{action}中にローカルサーバーからの応答がありません。47890 番ポートの稼働を確認してください。',
    agFail: 'リクエスト失敗',
    monthLabel: '月',
    timeLabel: '時刻',
    lunarAgeLabel: '月齢',
    cloudLabel: '雲量',
    precipRainLabel: '降水',
    precipSnowLabel: '降雪',
    windLabel: '風速',
    effectLabel: '現象',
    headingLabel: '方角',
    kpLabel: '地磁気 Kp',
    constellationBtn: '星座線',
    compassBtn: 'コンパス',
    bortleLabel: '光害',
    bortleAuto: '自動',
    bortleCity: '都市',
    bortleSuburb: '郊外',
    bortleDark: '暗夜',
    fxSpaceStation: '宇宙ステーション',
    fxComet: '大彗星',
    glassFxBtn: 'ガラス演出',
    ecoBtn: '省電力',
    resetViewBtn: '視点リセット',
    glassOpacityLabel: '透過',
    glassBlurLabel: 'ぼかし',
    pitchHud: '方角 {dir} {deg}° · 仰角 {pitch}°',
    dragHint: '右ドラッグで星空回転 · 天象行クリックでタイムマシン移動',
    nextPassLine: '次の{name}通過 {time} · {alt}°',
    cometActiveLine: '彗星 {name} · {mag}等',
    timeMachineTip: 'クリックしてその天象をプレビュー',
    starKind: '恒星',
    planetKind: '惑星',
    satKind: '宇宙ステーション',
    cometKind: '彗星',
    magUnit: '等',
    compassReading: '取得中...',
    compassUnavailable: '電子コンパスなし',
    compassDenied: '方位センサー権限が拒否されました',
    compassError: '方位センサーを利用できません',
    compassSynced: '方位同期 {deg}°',
    recentThreads: 'プレビュー',
    airSpaceTitle: '大気・宇宙天気',
    aqiGood: '良好',
    aqiFair: '普通',
    aqiMod: 'やや注意',
    aqiPoor: '悪い',
    pmVisLine: 'PM2.5 {pm} · 視程 {vis} km',
    spaceLine: '地磁気 Kp {kp} · {storm} · オーロラ {prob}%',
    stormQuiet: '静穏',
    stormActive: '活発',
    stormG1: 'G1 弱い磁気嵐',
    stormG2: 'G2 中程度の磁気嵐',
    stormG3: 'G3 強い磁気嵐',
    stormG4: 'G4 激しい磁気嵐',
    stormG5: 'G5 極端な磁気嵐',
    engineTitle: 'SkyGlass ローカルエンジン',
    demoEngineTitle: 'SkyGlass ライブデモ',
    sourceSim: 'シミュレーション',
    sourceLive: 'Open-Meteo リアルタイム',
    sourceFallback: 'オフライン予備データ',
    userMsgDemo: '都市や月を切り替えて、冬と夏の太陽高度や連続的な月齢の移り変わりを確認できます。',
    aiCoreTitle: 'SkyGlass 天文・気象コア · ',
    aiBodyDemo: 'ローカルの天気・天文サービスに接続済みです。緯度経度から太陽高度と日長を計算し、29.53日周期の月相を連続描画します。',
    inputPlaceholderDemo: 'メッセージを入力すると、空の明るさに応じてガラスの透明度が自動調整されます...',
    sendBtnDemo: '送信',
    searchNotFound: '該当する都市が見つかりません',
    dayUnit: '日',
    cloudTag: '雲量 {pct}%',
    humidityTag: '湿度 {pct}%',
    windTag: '風速 {speed} km/h',
    snowTag: ' · 降雪 {val} cm/h',
    rainTag: ' · 降水 {val} mm/h',
    highLowTag: ' · 最高 {max}° 最低 {min}°',
    sunTimes: '日の出 {rise} · 日の入 {set}',
    moonLine: '月齢 {age}日 · {phase} ({illum}%)',
    simSolarEclipse: '皆既日食シミュレーション中 · Kp {kp}',
    simLunarEclipse: '皆既月食シミュレーション中 · Kp {kp}',
    eclipseActiveLine: '観測中: {label} ({cov}%)',
    auroraActiveLine: 'オーロラ活発 Kp {kp} · 確率 {prob}%',
    eclipseNextLine: '次の食: {date} {label} (あと{days}日){maj}',
    eclipseNoneLine: '地磁気 Kp {kp} · 近日の食なし',
    meteorActiveLine: '{name} ZHR {zhr} · 放射点高度 {alt}°{fb}',
    meteorGmnPrefix: 'GMN観測中: {list}',
    meteorCurPrefix: '活動中: {name}',
    meteorSporadic: '散在流星夜',
    meteorNextSuffix: ' · 次の{name}まで {days}日',
    fireballSuffix: ' · 火球 {date}',
    meteorNightPreview: '夜間プレビュー',
    aiStateSim: 'シミュ {month} {time} · 太陽高度 {elev}°',
    aiStateLive: '現在 {time} · 太陽高度 {elev}°',
    modeLive: 'リアルタイム',
    modeSim: 'シミュレート',
    fxAuto: '自動',
    fxRainbow: '虹',
    fxFog: '霧',
    fxDust: '砂塵',
    fxSunbeams: '薄明光線',
    fxFrost: '霜',
    fxMilkyway: '天の川',
    fxAurora: 'オーロラ',
    fxSolarEclipse: '日食',
    fxLunarEclipse: '月食',
    fxMeteorShower: '流星群',
    wxLive: 'リアルタイム',
    wxClear: '快晴',
    wxCloudy: 'くもり',
    wxRain: '小雨',
    wxSnow: '雪',
    wxSleet: 'みぞれ',
    wxThunder: '雷雨',
    wxHail: 'ひょう',
    wxHeavyRain: '雨',
    cloudCumulonimbus: '積乱雲',
    cloudNimbostratus: '乱層雲',
    cloudFew: '快晴',
    cloudCirrus: '巻雲',
    cloudStratus: '層雲',
    cloudCumulus: '積雲',
    threads: ['リアルタイム空景', '星図と天象観測', 'グラス UI プレビュー'],
    threadDemos: [
      {
        user: '都市や月を切り替えて、冬と夏の太陽高度や連続的な月齢の移り変わりを確認できます。',
        body: 'ローカルの天気・天文サービスに接続済みです。緯度経度から太陽高度と日長を計算し、29.53日周期の月相を連続描画します。'
      },
      {
        user: '夜空には実際の星座や天の川、オーロラ、流星群も表示されますか？',
        body: 'J2000 恒星・星座線・天の川・惑星を方位角に合わせて投影し、NOAA の Kp/OVATION オーロラ、GMN 流星観測網、NASA 火球データと連動します。'
      },
      {
        user: '昼の雷雨や夜間の暗い背景でも文字は見やすいですか？',
        body: '背景の輝度をリアルタイムに計測し、夜間や悪天候時は高コントラストなダークガラスと白文字へ自動切替し、氷点下では霜の縁取りも表示されます。'
      }
    ]
  }
};

export function t(key, params = null, lang = getLang()) {
  const l = normalizeLang(lang);
  const template = MESSAGES[l]?.[key] ?? MESSAGES.zh[key] ?? key;
  if (typeof template !== 'string' || !params) return template;
  return template.replace(/\{(\w+)\}/g, (_, k) => (params[k] !== undefined ? String(params[k]) : `{${k}}`));
}

export function getPresetCities(lang = getLang()) {
  const l = normalizeLang(lang);
  const names = {
    zh: ['北京', '海口', '哈尔滨', '伦敦'],
    en: ['Beijing', 'Haikou', 'Harbin', 'London'],
    ja: ['北京', '海口', 'ハルビン', 'ロンドン']
  }[l];
  return [
    { key: 'beijing', name: names[0], lat: 39.9042, lon: 116.4074, tz: 480, timezone: 'Asia/Shanghai', pop: 21800000 },
    { key: 'haikou', name: names[1], lat: 20.044, lon: 110.1999, tz: 480, timezone: 'Asia/Shanghai', pop: 2870000 },
    { key: 'harbin', name: names[2], lat: 45.8038, lon: 126.5349, tz: 480, timezone: 'Asia/Shanghai', pop: 10000000 },
    { key: 'london', name: names[3], lat: 51.5072, lon: -0.1276, tz: 0, timezone: 'Europe/London', pop: 8980000 }
  ];
}

export function getWeatherOptions(lang = getLang()) {
  return [
    { id: 'live', label: t('wxLive', null, lang) },
    { id: 'clear', label: t('wxClear', null, lang) },
    { id: 'cloudy', label: t('wxCloudy', null, lang) },
    { id: 'rain', label: t('wxRain', null, lang) },
    { id: 'snow', label: t('wxSnow', null, lang) },
    { id: 'sleet', label: t('wxSleet', null, lang) },
    { id: 'thunder', label: t('wxThunder', null, lang) },
    { id: 'hail', label: t('wxHail', null, lang) }
  ];
}

export function getBortleOptions(lang = getLang()) {
  return [
    { id: 'auto', label: t('bortleAuto', null, lang) },
    { id: 'city', label: t('bortleCity', null, lang) },
    { id: 'suburb', label: t('bortleSuburb', null, lang) },
    { id: 'dark', label: t('bortleDark', null, lang) }
  ];
}

export function getEffectOptions(lang = getLang()) {
  return [
    { id: '', label: t('fxAuto', null, lang) },
    { id: 'rainbow', label: t('fxRainbow', null, lang) },
    { id: 'fog', label: t('fxFog', null, lang) },
    { id: 'dust', label: t('fxDust', null, lang) },
    { id: 'sunbeams', label: t('fxSunbeams', null, lang) },
    { id: 'frost', label: t('fxFrost', null, lang) },
    { id: 'milkyway', label: t('fxMilkyway', null, lang) },
    { id: 'aurora', label: t('fxAurora', null, lang) },
    { id: 'solar_eclipse', label: t('fxSolarEclipse', null, lang) },
    { id: 'lunar_eclipse', label: t('fxLunarEclipse', null, lang) },
    { id: 'meteor_shower', label: t('fxMeteorShower', null, lang) },
    { id: 'space_station', label: t('fxSpaceStation', null, lang) },
    { id: 'comet', label: t('fxComet', null, lang) }
  ];
}

export function getHeadingOptions(lang = getLang()) {
  const l = normalizeLang(lang);
  const labels = {
    zh: ['北', '东北', '东', '东南', '南', '西南', '西', '西北'],
    en: ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'],
    ja: ['北', '北東', '東', '南東', '南', '南西', '西', '北西']
  }[l];
  return [0, 45, 90, 135, 180, 225, 270, 315].map((deg, idx) => ({ deg, label: labels[idx] }));
}

export function getThreads(lang = getLang()) {
  const l = normalizeLang(lang);
  return MESSAGES[l].threads;
}

export function getThreadDemo(idx, lang = getLang()) {
  const l = normalizeLang(lang);
  const demos = MESSAGES[l].threadDemos || MESSAGES.zh.threadDemos;
  return demos[idx] || demos[0];
}

export function getStormText(kp, lang = getLang()) {
  if (kp >= 8.6) return t('stormG5', null, lang);
  if (kp >= 7.6) return t('stormG4', null, lang);
  if (kp >= 6.6) return t('stormG3', null, lang);
  if (kp >= 5.6) return t('stormG2', null, lang);
  if (kp >= 4.6) return t('stormG1', null, lang);
  if (kp >= 3.5) return t('stormActive', null, lang);
  return t('stormQuiet', null, lang);
}

export function getAqiBadge(aqi, lang = getLang()) {
  const safeAqi = Math.max(0, Math.round(Number(aqi) || 0));
  if (safeAqi <= 50) return { label: `AQI ${safeAqi} · ${t('aqiGood', null, lang)}`, color: '#34d399' };
  if (safeAqi <= 100) return { label: `AQI ${safeAqi} · ${t('aqiFair', null, lang)}`, color: '#38bdf8' };
  if (safeAqi <= 150) return { label: `AQI ${safeAqi} · ${t('aqiMod', null, lang)}`, color: '#f59e0b' };
  return { label: `AQI ${safeAqi} · ${t('aqiPoor', null, lang)}`, color: '#f87171' };
}

export function getCloudLabel(category, cloudCover, low, mid, high, lang = getLang()) {
  if (category === 'thunder' || category === 'hail') return t('cloudCumulonimbus', null, lang);
  if (category === 'rain' || category === 'sleet') return t('cloudNimbostratus', null, lang);
  if (cloudCover < 15) return t('cloudFew', null, lang);
  if (high >= mid && high >= low && high >= 20) return t('cloudCirrus', null, lang);
  if (low >= 45 && low > mid * 1.15) return t('cloudStratus', null, lang);
  return t('cloudCumulus', null, lang);
}

const EN_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatMonth(month, lang = getLang()) {
  const l = normalizeLang(lang);
  const m = Math.max(1, Math.min(12, Math.round(Number(month) || 1)));
  if (l === 'en') return EN_MONTHS[m - 1];
  return `${m}月`;
}
