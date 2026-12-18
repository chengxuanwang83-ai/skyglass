const SYNODIC_MONTH = 29.53058867;
const REF_NEW_MOON_MS = Date.UTC(2000, 0, 6, 18, 14, 0);
const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

// Curated J2000 bright stars: [id, raHours, decDeg, mag, bv, zhName]
const BRIGHT_STARS = [
  // Ursa Minor (小熊座)
  ['umi_polaris', 2.5303, 89.264, 1.98, 0.60, '北极星'],
  ['umi_kochab', 14.8451, 74.156, 2.08, 1.47, '帝星'],
  ['umi_pherkad', 15.3455, 71.834, 3.05, 0.05],
  ['umi_yildun', 17.5369, 86.586, 4.35, 0.02],
  ['umi_eps', 16.7662, 82.037, 4.23, 0.90],
  ['umi_zeta', 15.7344, 77.794, 4.28, 0.04],
  ['umi_eta', 16.2918, 75.755, 4.95, 0.37],

  // Ursa Major (大熊座 / 北斗七星)
  ['uma_dubhe', 11.0621, 61.751, 1.79, 1.07, '天枢'],
  ['uma_merak', 11.0307, 56.382, 2.37, -0.02, '天璇'],
  ['uma_phecda', 11.8972, 53.695, 2.44, 0.00, '天玑'],
  ['uma_megrez', 12.2570, 57.033, 3.31, 0.08, '天权'],
  ['uma_alioth', 12.9005, 55.960, 1.77, -0.02, '玉衡'],
  ['uma_mizar', 13.3988, 54.925, 2.27, 0.02, '开阳'],
  ['uma_alkaid', 13.7923, 49.313, 1.86, -0.19, '摇光'],

  // Cassiopeia (仙后座)
  ['cas_caph', 0.1529, 59.150, 2.27, 0.34],
  ['cas_schedar', 0.6751, 56.537, 2.23, 1.17, '王良四'],
  ['cas_gamma', 0.9451, 60.717, 2.47, -0.15],
  ['cas_ruchbah', 1.4303, 60.235, 2.68, 0.13],
  ['cas_segin', 1.9066, 63.670, 3.37, -0.15],

  // Draco (天龙座)
  ['dra_eltanin', 17.9434, 51.489, 2.23, 1.52],
  ['dra_rastaban', 17.5072, 52.301, 2.79, 0.98],
  ['dra_kuma', 17.5370, 55.184, 4.88, 0.25],
  ['dra_grumium', 17.8920, 56.873, 3.75, 1.26],
  ['dra_thuban', 14.0732, 64.376, 3.65, -0.05],

  // Cepheus (仙王座)
  ['cep_alderamin', 21.3096, 62.586, 2.44, 0.22],
  ['cep_alfirk', 21.4777, 70.561, 3.23, -0.22],
  ['cep_errai', 23.6559, 77.632, 3.21, 1.03],
  ['cep_zeta', 22.1812, 58.201, 3.35, 1.57],

  // Orion (猎户座)
  ['ori_betelgeuse', 5.9195, 7.407, 0.42, 1.85, '参宿四'],
  ['ori_rigel', 5.2423, -8.202, 0.13, -0.03, '参宿七'],
  ['ori_bellatrix', 5.4188, 6.350, 1.64, -0.22, '参宿五'],
  ['ori_saiph', 5.7959, -9.670, 2.09, -0.17, '参宿六'],
  ['ori_alnitak', 5.6793, -1.943, 1.77, -0.21, '参宿一'],
  ['ori_alnilam', 5.6036, -1.202, 1.69, -0.19, '参宿二'],
  ['ori_mintaka', 5.5334, -0.299, 2.23, -0.22, '参宿三'],
  ['ori_meissa', 5.5856, 9.934, 3.54, -0.18],

  // Canis Major (大犬座)
  ['cma_sirius', 6.7525, -16.716, -1.46, 0.00, '天狼星'],
  ['cma_adhara', 6.9771, -28.972, 1.50, -0.21],
  ['cma_wezen', 7.1399, -26.393, 1.84, 0.68],
  ['cma_mirzam', 6.3783, -17.956, 1.98, -0.23],
  ['cma_aludra', 7.4015, -29.303, 2.45, -0.08],
  ['cma_furud', 6.3383, -30.063, 3.02, -0.18],

  // Canis Minor (小犬座)
  ['cmi_procyon', 7.6550, 5.225, 0.34, 0.42, '南河三'],
  ['cmi_gomeisa', 7.4525, 8.289, 2.89, -0.09],

  // Taurus (金牛座)
  ['tau_aldebaran', 4.5987, 16.509, 0.85, 1.54, '毕宿五'],
  ['tau_elnath', 5.4382, 28.607, 1.65, -0.13, '五车五'],
  ['tau_tianguan', 5.6274, 21.143, 3.00, -0.19],
  ['tau_alcyone', 3.7914, 24.105, 2.87, -0.09, '昴宿六'],
  ['tau_ain', 4.4777, 19.180, 3.53, 1.01],
  ['tau_gamma', 4.3299, 15.628, 3.65, 0.99],

  // Gemini (双子座)
  ['gem_pollux', 7.7553, 28.026, 1.14, 1.00, '北河三'],
  ['gem_castor', 7.5767, 31.888, 1.58, 0.03, '北河二'],
  ['gem_alhena', 6.6285, 16.399, 1.93, 0.00],
  ['gem_tejat', 6.3827, 22.514, 2.88, 1.64],
  ['gem_mebsuta', 6.7322, 25.131, 2.98, 1.40],
  ['gem_wasat', 7.3352, 21.982, 3.53, 0.34],

  // Auriga (御夫座)
  ['aur_capella', 5.2782, 45.998, 0.08, 0.80, '五车二'],
  ['aur_menkalinan', 5.9921, 44.947, 1.90, 0.03],
  ['aur_theta', 5.9958, 37.213, 2.62, -0.08],
  ['aur_hassaleh', 4.9499, 33.166, 2.69, 1.53],

  // Perseus (英仙座)
  ['per_mirfak', 3.4054, 49.861, 1.79, 0.48, '天船三'],
  ['per_algol', 3.1361, 40.956, 2.12, -0.05, '大陵五'],
  ['per_zeta', 3.9022, 31.884, 2.85, 0.12],
  ['per_epsilon', 3.9644, 40.010, 2.89, -0.18],

  // Leo (狮子座)
  ['leo_regulus', 10.1395, 11.967, 1.35, -0.11, '轩辕十四'],
  ['leo_denebola', 11.8177, 14.572, 2.14, 0.09, '五帝座一'],
  ['leo_algieba', 10.3329, 19.842, 2.28, 1.15, '轩辕十二'],
  ['leo_zosma', 11.2351, 20.524, 2.56, 0.12],
  ['leo_chertan', 11.2373, 15.430, 3.33, 0.07],
  ['leo_adhafera', 10.2782, 23.417, 3.44, 0.31],
  ['leo_rasalas', 9.8794, 26.007, 3.88, 1.22],

  // Bootes (牧夫座)
  ['boo_arcturus', 14.2610, 19.182, -0.05, 1.23, '大角星'],
  ['boo_izar', 14.7498, 27.074, 2.37, 0.97],
  ['boo_muphrid', 13.9114, 18.398, 2.68, 0.58],
  ['boo_seginus', 14.5346, 38.308, 3.03, 0.19],
  ['boo_nekkar', 15.0323, 40.391, 3.50, 0.97],

  // Virgo (室女座)
  ['vir_spica', 13.4199, -11.161, 0.97, -0.23, '角宿一'],
  ['vir_gamma', 12.6942, -1.449, 2.74, 0.36],
  ['vir_eps', 13.0363, 10.959, 2.83, 0.94],
  ['vir_zeta', 13.5782, -0.596, 3.38, 0.10],

  // Lyra (天琴座)
  ['lyr_vega', 18.6156, 38.784, 0.03, 0.00, '织女星'],
  ['lyr_sheliak', 18.8347, 33.363, 3.52, 0.00],
  ['lyr_sulafat', 18.9824, 32.690, 3.24, -0.05],
  ['lyr_delta2', 18.9084, 36.899, 4.22, 1.67],
  ['lyr_zeta1', 18.7460, 37.605, 4.34, 0.19],

  // Cygnus (天鹅座)
  ['cyg_deneb', 20.6905, 45.280, 1.25, 0.09, '天津四'],
  ['cyg_sadr', 20.3705, 40.257, 2.20, 0.68, '天津一'],
  ['cyg_gienah', 20.7702, 33.970, 2.46, 1.03, '天津九'],
  ['cyg_fawaris', 19.7496, 45.131, 2.87, -0.03, '天津二'],
  ['cyg_albireo', 19.5120, 27.960, 3.08, 1.13, '辇道增七'],

  // Aquila (天鹰座)
  ['aql_altair', 19.8464, 8.868, 0.76, 0.22, '牛郎星'],
  ['aql_tarazed', 19.7710, 10.613, 2.72, 1.52, '河鼓三'],
  ['aql_alshain', 19.9219, 6.407, 3.71, 0.86, '河鼓一'],
  ['aql_delta', 19.4249, 3.115, 3.36, 0.32],
  ['aql_zeta', 19.0902, 13.864, 2.99, 0.01],
  ['aql_theta', 20.1884, -0.821, 3.23, -0.07],

  // Scorpius (天蝎座)
  ['sco_antares', 16.4901, -26.432, 0.96, 1.83, '心宿二'],
  ['sco_shaula', 17.5601, -37.104, 1.63, -0.22, '尾宿八'],
  ['sco_sargas', 17.6220, -42.998, 1.87, 0.40],
  ['sco_dschubba', 16.0056, -22.622, 2.32, -0.12],
  ['sco_eps', 16.8361, -34.293, 2.29, 1.15],
  ['sco_acrab', 16.0906, -19.806, 2.62, -0.07],
  ['sco_lesath', 17.5127, -37.296, 2.69, -0.22],
  ['sco_zeta2', 16.9098, -42.362, 3.62, 1.36],
  ['sco_kappa', 17.7082, -39.030, 2.41, -0.22],

  // Sagittarius (人马座)
  ['sgr_kaus_aus', 18.4029, -34.385, 1.85, -0.03, '箕宿三'],
  ['sgr_nunki', 18.9211, -26.297, 2.02, -0.22, '斗宿四'],
  ['sgr_ascella', 19.0434, -29.880, 2.59, 0.08],
  ['sgr_kaus_med', 18.3499, -29.828, 2.70, 1.38],
  ['sgr_kaus_bor', 18.4660, -25.422, 2.81, 1.04],
  ['sgr_alnasl', 18.0968, -30.424, 2.99, 1.00],

  // Pegasus (飞马座)
  ['peg_enif', 21.7364, 9.875, 2.39, 1.53],
  ['peg_scheat', 23.0629, 28.083, 2.42, 1.67, '室宿二'],
  ['peg_markab', 23.0793, 15.205, 2.49, -0.04, '室宿一'],
  ['peg_algenib', 0.2206, 15.184, 2.83, -0.23, '壁宿一'],

  // Andromeda (仙女座)
  ['and_alpheratz', 0.1398, 29.091, 2.06, -0.11, '壁宿二'],
  ['and_mirach', 1.1622, 35.621, 2.05, 1.58, '奎宿九'],
  ['and_almach', 2.0650, 42.330, 2.26, 1.37, '天大将军一'],

  // Piscis Austrinus / Phoenix / Cetus / Hydra / Corona Borealis / Aries
  ['psa_fomalhaut', 22.9608, -29.622, 1.16, 0.09, '北落师门'],
  ['ari_hamal', 2.1196, 23.462, 2.00, 1.15, '娄宿三'],
  ['cet_diphda', 0.7265, -17.987, 2.04, 1.02, '土司空'],
  ['cet_menkar', 3.0380, 4.090, 2.53, 1.64],
  ['hya_alphard', 9.4598, -8.659, 1.98, 1.44, '星宿一'],
  ['crb_alphecca', 15.5781, 26.715, 2.23, -0.02, '贯索四'],
  ['oph_rasalhague', 17.5822, 12.560, 2.07, 0.15, '候'],
  ['cor_alcor', 13.4204, 54.988, 3.99, 0.16],

  // Southern Sky (南半球亮星与南十字)
  ['car_canopus', 6.3992, -52.696, -0.72, 0.15, '老人星'],
  ['car_miaplacidus', 9.2200, -69.717, 1.68, 0.00],
  ['car_avior', 8.3752, -59.509, 1.86, 1.28],
  ['eri_achernar', 1.6286, -57.237, 0.46, -0.16, '水委一'],
  ['cen_rigil', 14.6601, -60.834, -0.01, 0.71, '南门二'],
  ['cen_hadar', 14.0637, -60.373, 0.61, -0.23, '马腹一'],
  ['cen_menkent', 14.1114, -36.370, 2.06, 1.01],
  ['cru_acrux', 12.4433, -63.099, 0.76, -0.24, '十字架二'],
  ['cru_mimosa', 12.7953, -59.689, 1.25, -0.23, '十字架三'],
  ['cru_gacrux', 12.5194, -57.113, 1.63, 1.59, '十字架一'],
  ['cru_imai', 12.2524, -58.749, 2.80, -0.18],
  ['pav_peacock', 20.4275, -56.735, 1.94, -0.20],
  ['gru_alnair', 22.1372, -46.961, 1.74, -0.13],
  ['vel_regor', 8.1589, -47.337, 1.75, -0.22],
  ['vel_al Suhail', 9.1333, -43.433, 2.21, 1.66],
  ['tri_atria', 16.8111, -69.028, 1.92, 1.44]
];

const CONSTELLATION_LINES = [
  // Ursa Minor
  ['umi_polaris', 'umi_yildun'],
  ['umi_yildun', 'umi_eps'],
  ['umi_eps', 'umi_zeta'],
  ['umi_zeta', 'umi_kochab'],
  ['umi_kochab', 'umi_pherkad'],
  ['umi_pherkad', 'umi_eta'],
  ['umi_eta', 'umi_zeta'],
  // Big Dipper (Ursa Major)
  ['uma_dubhe', 'uma_merak'],
  ['uma_merak', 'uma_phecda'],
  ['uma_phecda', 'uma_megrez'],
  ['uma_megrez', 'uma_dubhe'],
  ['uma_megrez', 'uma_alioth'],
  ['uma_alioth', 'uma_mizar'],
  ['uma_mizar', 'uma_alkaid'],
  // Cassiopeia W
  ['cas_caph', 'cas_schedar'],
  ['cas_schedar', 'cas_gamma'],
  ['cas_gamma', 'cas_ruchbah'],
  ['cas_ruchbah', 'cas_segin'],
  // Orion
  ['ori_meissa', 'ori_betelgeuse'],
  ['ori_meissa', 'ori_bellatrix'],
  ['ori_betelgeuse', 'ori_bellatrix'],
  ['ori_betelgeuse', 'ori_alnitak'],
  ['ori_bellatrix', 'ori_mintaka'],
  ['ori_mintaka', 'ori_alnilam'],
  ['ori_alnilam', 'ori_alnitak'],
  ['ori_mintaka', 'ori_rigel'],
  ['ori_alnitak', 'ori_saiph'],
  ['ori_rigel', 'ori_saiph'],
  // Canis Major
  ['cma_sirius', 'cma_mirzam'],
  ['cma_sirius', 'cma_wezen'],
  ['cma_wezen', 'cma_adhara'],
  ['cma_wezen', 'cma_aludra'],
  ['cma_adhara', 'cma_furud'],
  // Canis Minor
  ['cmi_procyon', 'cmi_gomeisa'],
  // Taurus
  ['tau_elnath', 'tau_ain'],
  ['tau_ain', 'tau_gamma'],
  ['tau_gamma', 'tau_aldebaran'],
  ['tau_aldebaran', 'tau_tianguan'],
  // Gemini
  ['gem_castor', 'gem_pollux'],
  ['gem_castor', 'gem_mebsuta'],
  ['gem_mebsuta', 'gem_tejat'],
  ['gem_pollux', 'gem_wasat'],
  ['gem_wasat', 'gem_alhena'],
  // Auriga
  ['aur_capella', 'aur_menkalinan'],
  ['aur_menkalinan', 'aur_theta'],
  ['aur_theta', 'tau_elnath'],
  ['tau_elnath', 'aur_hassaleh'],
  ['aur_hassaleh', 'aur_capella'],
  // Leo
  ['leo_rasalas', 'leo_adhafera'],
  ['leo_adhafera', 'leo_algieba'],
  ['leo_algieba', 'leo_regulus'],
  ['leo_regulus', 'leo_chertan'],
  ['leo_chertan', 'leo_denebola'],
  ['leo_denebola', 'leo_zosma'],
  ['leo_zosma', 'leo_algieba'],
  // Bootes
  ['boo_arcturus', 'boo_muphrid'],
  ['boo_arcturus', 'boo_izar'],
  ['boo_izar', 'boo_nekkar'],
  ['boo_nekkar', 'boo_seginus'],
  ['boo_seginus', 'boo_arcturus'],
  // Lyra
  ['lyr_vega', 'lyr_zeta1'],
  ['lyr_zeta1', 'lyr_delta2'],
  ['lyr_delta2', 'lyr_sulafat'],
  ['lyr_sulafat', 'lyr_sheliak'],
  ['lyr_sheliak', 'lyr_zeta1'],
  // Cygnus Northern Cross
  ['cyg_deneb', 'cyg_sadr'],
  ['cyg_sadr', 'cyg_albireo'],
  ['cyg_fawaris', 'cyg_sadr'],
  ['cyg_sadr', 'cyg_gienah'],
  // Aquila
  ['aql_tarazed', 'aql_altair'],
  ['aql_altair', 'aql_alshain'],
  ['aql_altair', 'aql_zeta'],
  ['aql_altair', 'aql_delta'],
  ['aql_delta', 'aql_theta'],
  // Scorpius
  ['sco_acrab', 'sco_dschubba'],
  ['sco_dschubba', 'sco_antares'],
  ['sco_antares', 'sco_eps'],
  ['sco_eps', 'sco_zeta2'],
  ['sco_zeta2', 'sco_sargas'],
  ['sco_sargas', 'sco_kappa'],
  ['sco_kappa', 'sco_shaula'],
  ['sco_shaula', 'sco_lesath'],
  // Sagittarius Teapot
  ['sgr_alnasl', 'sgr_kaus_med'],
  ['sgr_kaus_med', 'sgr_kaus_aus'],
  ['sgr_kaus_aus', 'sgr_ascella'],
  ['sgr_ascella', 'sgr_nunki'],
  ['sgr_nunki', 'sgr_kaus_bor'],
  ['sgr_kaus_bor', 'sgr_kaus_med'],
  // Pegasus Great Square & Andromeda
  ['peg_markab', 'peg_scheat'],
  ['peg_scheat', 'and_alpheratz'],
  ['and_alpheratz', 'peg_algenib'],
  ['peg_algenib', 'peg_markab'],
  ['and_alpheratz', 'and_mirach'],
  ['and_mirach', 'and_almach'],
  // Crux
  ['cru_gacrux', 'cru_acrux'],
  ['cru_mimosa', 'cru_imai']
];

const CONSTELLATION_NAME_I18N = {
  umi: { zh: '小熊座', en: 'Ursa Minor', ja: 'こぐま座' },
  uma: { zh: '大熊座', en: 'Ursa Major', ja: 'おおぐま座' },
  cas: { zh: '仙后座', en: 'Cassiopeia', ja: 'カシオペヤ座' },
  dra: { zh: '天龙座', en: 'Draco', ja: 'りゅう座' },
  cep: { zh: '仙王座', en: 'Cepheus', ja: 'ケフェウス座' },
  ori: { zh: '猎户座', en: 'Orion', ja: 'オリオン座' },
  cma: { zh: '大犬座', en: 'Canis Major', ja: 'おおいぬ座' },
  cmi: { zh: '小犬座', en: 'Canis Minor', ja: 'こいぬ座' },
  tau: { zh: '金牛座', en: 'Taurus', ja: 'おうし座' },
  gem: { zh: '双子座', en: 'Gemini', ja: 'ふたご座' },
  aur: { zh: '御夫座', en: 'Auriga', ja: 'ぎょしゃ座' },
  per: { zh: '英仙座', en: 'Perseus', ja: 'ペルセウス座' },
  leo: { zh: '狮子座', en: 'Leo', ja: 'しし座' },
  boo: { zh: '牧夫座', en: 'Bootes', ja: 'うしかい座' },
  vir: { zh: '室女座', en: 'Virgo', ja: 'おとめ座' },
  lyr: { zh: '天琴座', en: 'Lyra', ja: 'こと座' },
  cyg: { zh: '天鹅座', en: 'Cygnus', ja: 'はくちょう座' },
  aql: { zh: '天鹰座', en: 'Aquila', ja: 'わし座' },
  sco: { zh: '天蝎座', en: 'Scorpius', ja: 'さそり座' },
  sgr: { zh: '人马座', en: 'Sagittarius', ja: 'いて座' },
  peg: { zh: '飞马座', en: 'Pegasus', ja: 'ペガスス座' },
  and: { zh: '仙女座', en: 'Andromeda', ja: 'アンドロメダ座' },
  psa: { zh: '南鱼座', en: 'Piscis Austrinus', ja: 'みなみのうお座' },
  ari: { zh: '白羊座', en: 'Aries', ja: 'おひつじ座' },
  cet: { zh: '鲸鱼座', en: 'Cetus', ja: 'くじら座' },
  hya: { zh: '长蛇座', en: 'Hydra', ja: 'うみへび座' },
  crb: { zh: '北冕座', en: 'Corona Borealis', ja: 'かんむり座' },
  oph: { zh: '蛇夫座', en: 'Ophiuchus', ja: 'へびつかい座' },
  cor: { zh: '大熊座', en: 'Ursa Major', ja: 'おおぐま座' },
  car: { zh: '船底座', en: 'Carina', ja: 'りゅうこつ座' },
  eri: { zh: '波江座', en: 'Eridanus', ja: 'エリダヌス座' },
  cen: { zh: '半人马座', en: 'Centaurus', ja: 'ケンタウルス座' },
  cru: { zh: '南十字座', en: 'Crux', ja: 'みなみじゅうじ座' },
  pav: { zh: '孔雀座', en: 'Pavo', ja: 'くじゃく座' },
  gru: { zh: '天鹤座', en: 'Grus', ja: 'つる座' },
  vel: { zh: '船帆座', en: 'Vela', ja: 'ほ座' },
  tri: { zh: '南三角座', en: 'Triangulum Australe', ja: 'みなみのさんかく座' }
};

const STAR_NAME_I18N = {
  umi_polaris: ['Polaris', '北極星'],
  umi_kochab: ['Kochab', 'コカブ'],
  uma_dubhe: ['Dubhe', 'ドゥーベ'],
  uma_merak: ['Merak', 'メラク'],
  uma_phecda: ['Phecda', 'フェクダ'],
  uma_megrez: ['Megrez', 'メグレズ'],
  uma_alioth: ['Alioth', 'アリオト'],
  uma_mizar: ['Mizar', 'ミザール'],
  uma_alkaid: ['Alkaid', 'アルカイド'],
  cas_schedar: ['Schedar', 'シェダル'],
  ori_betelgeuse: ['Betelgeuse', 'ベテルギウス'],
  ori_rigel: ['Rigel', 'リゲル'],
  ori_bellatrix: ['Bellatrix', 'ベラトリックス'],
  ori_saiph: ['Saiph', 'サイフ'],
  ori_alnitak: ['Alnitak', 'アルニタク'],
  ori_alnilam: ['Alnilam', 'アルニラム'],
  ori_mintaka: ['Mintaka', 'ミンタカ'],
  cma_sirius: ['Sirius', 'シリウス'],
  cmi_procyon: ['Procyon', 'プロキオン'],
  tau_aldebaran: ['Aldebaran', 'アルデバラン'],
  tau_elnath: ['Elnath', 'エルナト'],
  tau_alcyone: ['Alcyone', 'アルキオネ'],
  gem_pollux: ['Pollux', 'ポルックス'],
  gem_castor: ['Castor', 'カストル'],
  aur_capella: ['Capella', 'カペラ'],
  per_mirfak: ['Mirfak', 'ミルファク'],
  per_algol: ['Algol', 'アルゴル'],
  leo_regulus: ['Regulus', 'レグルス'],
  leo_denebola: ['Denebola', 'デネボラ'],
  leo_algieba: ['Algieba', 'アルギエバ'],
  boo_arcturus: ['Arcturus', 'アークトゥルス'],
  vir_spica: ['Spica', 'スピカ'],
  lyr_vega: ['Vega', 'ベガ'],
  cyg_deneb: ['Deneb', 'デネブ'],
  cyg_sadr: ['Sadr', 'サドル'],
  cyg_gienah: ['Gienah', 'ギェナー'],
  cyg_fawaris: ['Fawaris', 'ファワリス'],
  cyg_albireo: ['Albireo', 'アルビレオ'],
  aql_altair: ['Altair', 'アルタイル'],
  aql_tarazed: ['Tarazed', 'タラゼド'],
  aql_alshain: ['Alshain', 'アルシャイン'],
  sco_antares: ['Antares', 'アンタレス'],
  sco_shaula: ['Shaula', 'シャウラ'],
  sgr_kaus_aus: ['Kaus Australis', 'カウス・アウストラリス'],
  sgr_nunki: ['Nunki', 'ヌンキ'],
  peg_scheat: ['Scheat', 'シェアト'],
  peg_markab: ['Markab', 'マルカブ'],
  peg_algenib: ['Algenib', 'アルゲニブ'],
  and_alpheratz: ['Alpheratz', 'アルフェラッツ'],
  and_mirach: ['Mirach', 'ミラク'],
  and_almach: ['Almach', 'アルマク'],
  psa_fomalhaut: ['Fomalhaut', 'フォーマルハウト'],
  ari_hamal: ['Hamal', 'ハマル'],
  cet_diphda: ['Diphda', 'ディフダ'],
  hya_alphard: ['Alphard', 'アルファルド'],
  crb_alphecca: ['Alphecca', 'アルフェッカ'],
  oph_rasalhague: ['Rasalhague', 'ラス・アルハゲ'],
  car_canopus: ['Canopus', 'カノープス'],
  eri_achernar: ['Achernar', 'アケルナル'],
  cen_rigil: ['Alpha Centauri', 'ケンタウルス座α星'],
  cen_hadar: ['Hadar', 'ハダル'],
  cru_acrux: ['Acrux', 'アクルックス'],
  cru_mimosa: ['Mimosa', 'ミモザ'],
  cru_gacrux: ['Gacrux', 'ガクルックス']
};

function getStarLabel(id, zhName, lang = 'zh') {
  if (!zhName) return null;
  if (lang === 'zh') return zhName;
  const pair = STAR_NAME_I18N[id];
  if (pair) return lang === 'ja' ? pair[1] : pair[0];
  const raw = String(id || '').split('_').slice(1).join(' ');
  return raw ? raw.charAt(0).toUpperCase() + raw.slice(1) : zhName;
}

function getConstellationLabel(id, lang = 'zh') {
  const prefix = String(id || '').split('_')[0];
  const l = lang === 'en' ? 'en' : lang === 'ja' ? 'ja' : 'zh';
  return CONSTELLATION_NAME_I18N[prefix]?.[l] || '';
}

const DEEP_STAR_B64 = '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';
let cachedDeepStars = null;

function decodeBase64Bytes(b64) {
  if (typeof Buffer === 'function') {
    return Uint8Array.from(Buffer.from(b64, 'base64'));
  }
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function bvToPaletteIdx(bv) {
  if (bv <= -0.1) return 0;
  if (bv <= 0.15) return 1;
  if (bv <= 0.45) return 2;
  if (bv <= 0.85) return 3;
  if (bv <= 1.35) return 4;
  return 5;
}

function getDeepStars() {
  if (cachedDeepStars) return cachedDeepStars;
  if (!DEEP_STAR_B64 || DEEP_STAR_B64.startsWith('__')) {
    cachedDeepStars = { count: 0, ra: new Float32Array(0), dec: new Float32Array(0), mag: new Float32Array(0), bvIdx: new Uint8Array(0) };
    return cachedDeepStars;
  }
  const bytes = decodeBase64Bytes(DEEP_STAR_B64);
  const count = Math.floor(bytes.length / 6);
  const ra = new Float32Array(count);
  const dec = new Float32Array(count);
  const mag = new Float32Array(count);
  const bvIdx = new Uint8Array(count);
  for (let i = 0; i < count; i++) {
    const off = i * 6;
    const raU16 = bytes[off] | (bytes[off + 1] << 8);
    let decI16 = bytes[off + 2] | (bytes[off + 3] << 8);
    if (decI16 >= 32768) decI16 -= 65536;
    const magU8 = bytes[off + 4];
    const bvU8 = bytes[off + 5];
    ra[i] = (raU16 / 65535) * 24;
    dec[i] = (decI16 / 32767) * 90;
    mag[i] = (magU8 / 255) * 8.0 - 1.5;
    bvIdx[i] = bvToPaletteIdx((bvU8 / 255) * 3.0 - 0.5);
  }
  cachedDeepStars = { count, ra, dec, mag, bvIdx };
  return cachedDeepStars;
}

// IAU J2000 Galactic Equator (b = 0) points in (RA hours, Dec deg)
function buildGalacticPlanePoints() {
  const alpha0 = 282.85948; // alpha_G + 90
  const deltaG = 27.12825 * DEG_TO_RAD;
  const l0 = 32.93192; // l_NCP - 90
  const pts = [];
  for (let l = 0; l < 360; l += 5) {
    const dL = (l - l0) * DEG_TO_RAD;
    const sinDec = Math.cos(deltaG) * Math.sin(dL);
    const dec = Math.asin(Math.max(-1, Math.min(1, sinDec))) * RAD_TO_DEG;
    const y = Math.sin(deltaG) * Math.sin(dL);
    const x = Math.cos(dL);
    const raDeg = ((alpha0 + Math.atan2(y, x) * RAD_TO_DEG) % 360 + 360) % 360;
    // Galactic Core brightest near l=0 (Sagittarius/Scorpius), secondary peak near l=80 (Cygnus)
    const core = Math.pow(Math.max(0, Math.cos(l * DEG_TO_RAD)), 1.5);
    const cygnus = Math.exp(-Math.pow((((l - 78 + 540) % 360) - 180) / 38, 2)) * 0.42;
    const brightness = Math.min(1, 0.34 + 0.52 * core + cygnus);
    pts.push({ ra: raDeg / 15, dec, l, brightness });
  }
  return pts;
}

const GALACTIC_PLANE_PTS = buildGalacticPlanePoints();

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

export function computeMagLat(lat, lon) {
  const latR = clamp(Number(lat) || 0, -89.9, 89.9) * DEG_TO_RAD;
  const lonR = (Number(lon) || 0) * DEG_TO_RAD;
  const poleLatR = 80.7 * DEG_TO_RAD;
  const poleLonR = -72.7 * DEG_TO_RAD;
  const sinMag =
    Math.sin(latR) * Math.sin(poleLatR) +
    Math.cos(latR) * Math.cos(poleLatR) * Math.cos(lonR - poleLonR);
  return Math.asin(clamp(sinMag, -1, 1)) * RAD_TO_DEG;
}

const PLANET_ELEMENTS = [
  { id: 'earth', name: '地球', names: { zh: '地球', en: 'Earth', ja: '地球' }, a: 1.00000261, e: 0.01671123, I: 0.0, L0: 100.46457166, dL: 0.98560910, wBar: 102.93768193, Omega: 0.0 },
  { id: 'venus', name: '金星', names: { zh: '金星', en: 'Venus', ja: '金星' }, a: 0.72333566, e: 0.00677672, I: 3.39467605, L0: 181.97909950, dL: 1.60213034, wBar: 131.60246718, Omega: 76.67984255, mag: -4.0, color: [255, 250, 232] },
  { id: 'mars', name: '火星', names: { zh: '火星', en: 'Mars', ja: '火星' }, a: 1.52371034, e: 0.09339410, I: 1.84969142, L0: -4.55343205, dL: 0.52402068, wBar: -23.94362959, Omega: 49.55953891, mag: 0.2, color: [255, 168, 122] },
  { id: 'jupiter', name: '木星', names: { zh: '木星', en: 'Jupiter', ja: '木星' }, a: 5.20288700, e: 0.04838624, I: 1.30439695, L0: 34.39644051, dL: 0.08309121, wBar: 14.72847983, Omega: 100.47390909, mag: -2.2, color: [255, 244, 218] },
  { id: 'saturn', name: '土星', names: { zh: '土星', en: 'Saturn', ja: '土星' }, a: 9.53667594, e: 0.05386179, I: 2.48599187, L0: 49.95424423, dL: 0.03345965, wBar: 92.59887831, Omega: 113.66242448, mag: 0.6, color: [248, 228, 178], hasRings: true }
];

function heliocentricEcliptic(el, d) {
  const M = normalizeDeg(el.L0 + el.dL * d - el.wBar) * DEG_TO_RAD;
  let E = M + el.e * Math.sin(M);
  for (let i = 0; i < 4; i++) {
    const f = E - el.e * Math.sin(E) - M;
    const fp = 1 - el.e * Math.cos(E);
    E -= f / fp;
  }
  const xp = el.a * (Math.cos(E) - el.e);
  const yp = el.a * Math.sqrt(1 - el.e * el.e) * Math.sin(E);

  const w = (el.wBar - el.Omega) * DEG_TO_RAD;
  const Om = el.Omega * DEG_TO_RAD;
  const inc = el.I * DEG_TO_RAD;
  const cosW = Math.cos(w);
  const sinW = Math.sin(w);
  const cosO = Math.cos(Om);
  const sinO = Math.sin(Om);
  const cosI = Math.cos(inc);
  const sinI = Math.sin(inc);

  const x = (cosW * cosO - sinW * sinO * cosI) * xp + (-sinW * cosO - cosW * sinO * cosI) * yp;
  const y = (cosW * sinO + sinW * cosO * cosI) * xp + (-sinW * sinO + cosW * cosO * cosI) * yp;
  const z = (sinW * sinI) * xp + (cosW * sinI) * yp;
  return [x, y, z];
}

export function computePlanets({ utcMs, lat = 39.9042, lstHours = 0, headingDeg = 180, pitchDeg = 32, lang = 'zh' }) {
  const l = normalizeAstroLang(lang);
  const jd = utcMs / 86400000 + 2440587.5;
  const d = jd - 2451545.0;
  const eps = 23.43928 * DEG_TO_RAD;
  const [xe, ye, ze] = heliocentricEcliptic(PLANET_ELEMENTS[0], d);
  const visible = [];

  for (let i = 1; i < PLANET_ELEMENTS.length; i++) {
    const p = PLANET_ELEMENTS[i];
    const [xp, yp, zp] = heliocentricEcliptic(p, d);
    const gx = xp - xe;
    const gy = yp - ye;
    const gz = zp - ze;

    const xeq = gx;
    const yeq = gy * Math.cos(eps) - gz * Math.sin(eps);
    const zeq = gy * Math.sin(eps) + gz * Math.cos(eps);
    const dist = Math.hypot(xeq, yeq, zeq);
    const raHours = normalizeDeg(Math.atan2(yeq, xeq) * RAD_TO_DEG) / 15;
    const decDeg = Math.asin(clamp(zeq / dist, -1, 1)) * RAD_TO_DEG;

    const { altDeg, azDeg } = equatorialToHorizontal(raHours, decDeg, lat, lstHours);
    const proj = projectSkyPoint({ altDeg, azDeg, headingDeg, pitchDeg });
    if (proj.inFront && altDeg > -1 && proj.x >= -0.04 && proj.x <= 1.04 && proj.y >= -0.04 && proj.y <= 0.92) {
      visible.push({
        id: p.id,
        name: p.names?.[l] || p.name,
        x: proj.x,
        y: proj.y,
        alt: altDeg,
        az: azDeg,
        mag: p.mag,
        color: p.color,
        hasRings: Boolean(p.hasRings)
      });
    }
  }
  return visible;
}

function normalizeAstroLang(lang) {
  return lang === 'en' ? 'en' : lang === 'ja' ? 'ja' : 'zh';
}

const ECLIPSE_LABEL_I18N = {
  solar_annular: { zh: '日环食', en: 'Annular Solar Eclipse', ja: '金環日食' },
  solar_total: { zh: '日全食', en: 'Total Solar Eclipse', ja: '皆既日食' },
  solar_partial: { zh: '日偏食', en: 'Partial Solar Eclipse', ja: '部分日食' },
  lunar_total: { zh: '月全食', en: 'Total Lunar Eclipse', ja: '皆既月食' },
  lunar_partial: { zh: '月偏食', en: 'Partial Lunar Eclipse', ja: '部分月食' },
  lunar_penumbral: { zh: '半影月食', en: 'Penumbral Lunar Eclipse', ja: '半影月食' }
};

function getEclipseLabel(kind, type, lang = 'zh', fallbackZh = '') {
  const l = normalizeAstroLang(lang);
  return ECLIPSE_LABEL_I18N[`${kind}_${type}`]?.[l] || fallbackZh;
}

const METEOR_NAME_I18N = {
  QUA: { zh: '象限仪座流星雨', en: 'Quadrantids', ja: 'しぶんぎ座流星群' },
  LYR: { zh: '天琴座流星雨', en: 'Lyrids', ja: 'こと座流星群' },
  ETA: { zh: '宝瓶座η流星雨', en: 'Eta Aquariids', ja: 'みずがめ座η流星群' },
  SDA: { zh: '宝瓶座δ南流星雨', en: 'S. Delta Aquariids', ja: 'みずがめ座δ南流星群' },
  PER: { zh: '英仙座流星雨', en: 'Perseids', ja: 'ペルセウス座流星群' },
  DRA: { zh: '天龙座流星雨', en: 'Draconids', ja: 'りゅう座流星群' },
  ORI: { zh: '猎户座流星雨', en: 'Orionids', ja: 'オリオン座流星群' },
  STA: { zh: '金牛座南流星雨', en: 'Southern Taurids', ja: 'おうし座南流星群' },
  LEO: { zh: '狮子座流星雨', en: 'Leonids', ja: 'しし座流星群' },
  HYD: { zh: '长蛇座σ流星雨', en: 'Sigma Hydrids', ja: 'うみへび座σ流星群' },
  MON: { zh: '麒麟座流星雨', en: 'Monocerotids', ja: 'いっかくじゅう座流星群' },
  GEM: { zh: '双子座流星雨', en: 'Geminids', ja: 'ふたご座流星群' },
  URS: { zh: '小熊座流星雨', en: 'Ursids', ja: 'こぐま座流星群' }
};

function getMeteorShowerName(code, lang = 'zh', fallback = '') {
  const l = normalizeAstroLang(lang);
  return METEOR_NAME_I18N[code]?.[l] || fallback || code;
}

// NASA Five Millennium Catalog verified eclipses 2026-2030
const ECLIPSE_CATALOG = [
  { iso: '2026-02-17T12:12:00Z', kind: 'solar', type: 'annular', labelZh: '日环食', lat: -64.7, lon: 86.8, halfMin: 130 },
  { iso: '2026-03-03T11:34:00Z', kind: 'lunar', type: 'total', labelZh: '月全食', lat: 6.0, lon: -171.0, halfMin: 165 },
  { iso: '2026-08-12T17:45:00Z', kind: 'solar', type: 'total', labelZh: '日全食', lat: 65.2, lon: -25.2, halfMin: 130 },
  { iso: '2026-08-28T04:12:00Z', kind: 'lunar', type: 'partial', labelZh: '月偏食', lat: -9.0, lon: -63.0, halfMin: 150 },
  { iso: '2027-02-06T16:00:00Z', kind: 'solar', type: 'annular', labelZh: '日环食', lat: -31.3, lon: -48.5, halfMin: 135 },
  { iso: '2027-02-20T23:13:00Z', kind: 'lunar', type: 'penumbral', labelZh: '半影月食', lat: 10.0, lon: 15.0, halfMin: 120 },
  { iso: '2027-07-18T16:03:00Z', kind: 'lunar', type: 'penumbral', labelZh: '半影月食', lat: -22.0, lon: 121.0, halfMin: 115 },
  { iso: '2027-08-02T10:06:00Z', kind: 'solar', type: 'total', labelZh: '日全食', lat: 25.5, lon: 33.2, halfMin: 145 },
  { iso: '2027-08-17T07:14:00Z', kind: 'lunar', type: 'penumbral', labelZh: '半影月食', lat: -12.0, lon: -108.0, halfMin: 115 },
  { iso: '2028-01-12T04:13:00Z', kind: 'lunar', type: 'partial', labelZh: '月偏食', lat: 23.0, lon: -61.0, halfMin: 145 },
  { iso: '2028-01-26T15:07:00Z', kind: 'solar', type: 'annular', labelZh: '日环食', lat: 3.0, lon: -52.0, halfMin: 135 },
  { iso: '2028-07-06T18:20:00Z', kind: 'lunar', type: 'partial', labelZh: '月偏食', lat: -23.0, lon: 86.0, halfMin: 145 },
  { iso: '2028-07-22T02:55:00Z', kind: 'solar', type: 'total', labelZh: '日全食', lat: -15.6, lon: 126.7, halfMin: 140 },
  { iso: '2028-12-31T16:51:00Z', kind: 'lunar', type: 'total', labelZh: '月全食', lat: 23.0, lon: 108.0, halfMin: 170 },
  { iso: '2029-01-14T17:12:00Z', kind: 'solar', type: 'partial', labelZh: '日偏食', lat: 63.7, lon: -114.2, halfMin: 115 },
  { iso: '2029-06-12T04:05:00Z', kind: 'solar', type: 'partial', labelZh: '日偏食', lat: 66.8, lon: -66.2, halfMin: 115 },
  { iso: '2029-06-26T03:22:00Z', kind: 'lunar', type: 'total', labelZh: '月全食', lat: -23.0, lon: -50.0, halfMin: 165 },
  { iso: '2029-07-11T15:37:00Z', kind: 'solar', type: 'partial', labelZh: '日偏食', lat: -64.0, lon: -86.0, halfMin: 110 },
  { iso: '2029-12-05T15:02:00Z', kind: 'solar', type: 'partial', labelZh: '日偏食', lat: -68.0, lon: 136.0, halfMin: 110 },
  { iso: '2029-12-20T22:42:00Z', kind: 'lunar', type: 'total', labelZh: '月全食', lat: 23.0, lon: 19.0, halfMin: 165 },
  { iso: '2030-06-01T06:27:00Z', kind: 'solar', type: 'annular', labelZh: '日环食', lat: 56.5, lon: 80.1, halfMin: 140 },
  { iso: '2030-06-15T18:33:00Z', kind: 'lunar', type: 'partial', labelZh: '月偏食', lat: -23.0, lon: 82.0, halfMin: 145 },
  { iso: '2030-11-25T06:50:00Z', kind: 'solar', type: 'total', labelZh: '日全食', lat: -43.6, lon: 71.2, halfMin: 135 },
  { iso: '2030-12-09T22:28:00Z', kind: 'lunar', type: 'penumbral', labelZh: '半影月食', lat: 22.0, lon: 21.0, halfMin: 120 }
];

function sphericalDistanceDeg(lat1, lon1, lat2, lon2) {
  const a1 = lat1 * DEG_TO_RAD;
  const a2 = lat2 * DEG_TO_RAD;
  const dLon = (lon2 - lon1) * DEG_TO_RAD;
  const cosD = Math.sin(a1) * Math.sin(a2) + Math.cos(a1) * Math.cos(a2) * Math.cos(dLon);
  return Math.acos(clamp(cosD, -1, 1)) * RAD_TO_DEG;
}

export function computeEclipseState({ utcMs, lat = 39.9042, lon = 116.4074, sunElevDeg = 0, moonElevDeg = 0, lang = 'zh' }) {
  const l = normalizeAstroLang(lang);
  let active = null;
  let nextVisible = null;
  let nextMajor = null;

  for (const ev of ECLIPSE_CATALOG) {
    const peakMs = Date.parse(ev.iso);
    const angDeg = sphericalDistanceDeg(lat, lon, ev.lat, ev.lon);
    const maxVisDeg = ev.kind === 'lunar' ? 88 : ev.type === 'partial' ? 46 : 62;
    const isLocallyVisible = angDeg <= maxVisDeg;
    const absDiffMin = Math.abs(utcMs - peakMs) / 60000;
    const bodyUp = ev.kind === 'solar' ? sunElevDeg > -2 : moonElevDeg > -2;
    const label = getEclipseLabel(ev.kind, ev.type, l, ev.labelZh);

    if (absDiffMin <= ev.halfMin && isLocallyVisible && bodyUp) {
      const progress = 1 - absDiffMin / ev.halfMin;
      const distFactor = clamp(1 - angDeg / maxVisDeg, 0.28, 1);
      const peakCov =
        ev.type === 'total' ? 0.99 : ev.type === 'annular' ? 0.93 : ev.type === 'partial' ? 0.62 : 0.36;
      active = {
        active: true,
        kind: ev.kind,
        type: ev.type,
        label,
        labelZh: ev.labelZh,
        peakIso: ev.iso,
        coverage: Number(clamp(peakCov * progress * (0.45 + 0.55 * distFactor), 0.1, 1).toFixed(2))
      };
    }

    if (peakMs > utcMs && isLocallyVisible) {
      const daysAway = Math.max(0, Math.round((peakMs - utcMs) / 86400000));
      const item = {
        kind: ev.kind,
        type: ev.type,
        label,
        labelZh: ev.labelZh,
        dateText: ev.iso.slice(0, 10),
        peakIso: ev.iso,
        daysAway
      };
      if (!nextVisible) nextVisible = item;
      if (!nextMajor && ev.type !== 'penumbral') nextMajor = item;
    }
  }

  return {
    active: Boolean(active),
    kind: active?.kind || null,
    type: active?.type || null,
    label: active?.label || '',
    labelZh: active?.labelZh || '',
    coverage: active?.coverage || 0,
    nextVisible,
    nextMajor
  };
}

export function normalizeDeg(deg) {
  return ((deg % 360) + 360) % 360;
}

export function getHeadingLabel(headingDeg, lang = 'zh') {
  const l = normalizeAstroLang(lang);
  const dirs = {
    zh: ['正北', '东北', '正东', '东南', '正南', '西南', '正西', '西北'],
    en: ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'],
    ja: ['北', '北東', '東', '南東', '南', '南西', '西', '北西']
  }[l];
  const idx = Math.round(normalizeDeg(headingDeg) / 45) % 8;
  return dirs[idx];
}

export function computeLSTHours(utcMs, lonDeg) {
  const jd = utcMs / 86400000 + 2440587.5;
  const d = jd - 2451545.0;
  const gmstDeg = normalizeDeg(280.46061837 + 360.98564736629 * d);
  return normalizeDeg(gmstDeg + lonDeg) / 15;
}

export function equatorialToHorizontal(raHours, decDeg, latDeg, lstHours) {
  const haRad = (lstHours - raHours) * 15 * DEG_TO_RAD;
  const decRad = decDeg * DEG_TO_RAD;
  const latRad = clamp(latDeg, -89.9, 89.9) * DEG_TO_RAD;
  const sinAlt =
    Math.sin(latRad) * Math.sin(decRad) +
    Math.cos(latRad) * Math.cos(decRad) * Math.cos(haRad);
  const altDeg = Math.asin(clamp(sinAlt, -1, 1)) * RAD_TO_DEG;
  const east = -Math.cos(decRad) * Math.sin(haRad);
  const north =
    Math.sin(decRad) * Math.cos(latRad) -
    Math.cos(decRad) * Math.sin(latRad) * Math.cos(haRad);
  const azDeg = normalizeDeg(Math.atan2(east, north) * RAD_TO_DEG);
  return { altDeg, azDeg };
}

export function projectSkyPoint({
  altDeg,
  azDeg,
  headingDeg = 180,
  pitchDeg = 32,
  maxPx = 1.22,
  maxPy = 0.84
}) {
  const dAzRad = (((azDeg - headingDeg + 540) % 360) - 180) * DEG_TO_RAD;
  const altRad = altDeg * DEG_TO_RAD;
  const pitchRad = pitchDeg * DEG_TO_RAD;

  const vx = Math.cos(altRad) * Math.sin(dAzRad);
  const vy = Math.sin(altRad);
  const vz = Math.cos(altRad) * Math.cos(dAzRad);

  const cx = vx;
  const cy = vy * Math.cos(pitchRad) - vz * Math.sin(pitchRad);
  const cz = vy * Math.sin(pitchRad) + vz * Math.cos(pitchRad);

  if (cz <= -0.92) {
    return { x: 0.5, y: 2, visible: false, inFront: false };
  }

  const k = 2 / (1 + cz);
  const x = 0.5 + (cx * k) / (2 * maxPx);
  const y = 0.5 - (cy * k) / (2 * maxPy);
  const visible =
    cz > 0.05 &&
    altDeg > -6 &&
    x >= -0.08 &&
    x <= 1.08 &&
    y >= -0.08 &&
    y <= 0.96;

  return { x, y, visible, inFront: cz > 0 };
}

export function bvToRgb(bv) {
  if (bv <= -0.1) return [176, 208, 255];
  if (bv <= 0.15) return [220, 236, 255];
  if (bv <= 0.45) return [252, 250, 246];
  if (bv <= 0.85) return [255, 242, 214];
  if (bv <= 1.35) return [255, 218, 168];
  return [255, 186, 134];
}

export function computeSkyField({
  utcMs = Date.now(),
  lat = 39.9042,
  lstHours = 0,
  headingDeg = 180,
  pitchDeg = 32,
  limitingMag = 5.25,
  includeDeepStars = true,
  lang = 'zh'
}) {
  const stars = [];
  const deepStars = [];
  const byId = new Map();
  const safePitch = clamp(Number(pitchDeg) || 32, 5, 85);

  for (const [id, ra, dec, mag, bv, name] of BRIGHT_STARS) {
    const { altDeg, azDeg } = equatorialToHorizontal(ra, dec, lat, lstHours);
    const proj = projectSkyPoint({ altDeg, azDeg, headingDeg, pitchDeg: safePitch });
    const entry = {
      id,
      con: getConstellationLabel(id, lang),
      x: proj.x,
      y: proj.y,
      alt: altDeg,
      az: azDeg,
      mag,
      bv,
      color: bvToRgb(bv),
      name: getStarLabel(id, name, lang),
      phase: (ra * 1.73 + Math.abs(dec) * 0.41) % (Math.PI * 2),
      inFront: proj.inFront
    };
    byId.set(id, entry);
    if (proj.inFront && altDeg > -0.5 && proj.x >= -0.04 && proj.x <= 1.04 && proj.y >= -0.04 && proj.y <= 0.94) {
      stars.push(entry);
    }
  }

  if (includeDeepStars) {
    const cat = getDeepStars();
    const latRad = clamp(lat, -89.9, 89.9) * DEG_TO_RAD;
    const sinLat = Math.sin(latRad);
    const cosLat = Math.cos(latRad);
    const pitchRad = safePitch * DEG_TO_RAD;
    const sinP = Math.sin(pitchRad);
    const cosP = Math.cos(pitchRad);

    for (let i = 0; i < cat.count; i++) {
      const m = cat.mag[i];
      if (m > limitingMag) break; // Sorted ascending by mag
      const haRad = (lstHours - cat.ra[i]) * 15 * DEG_TO_RAD;
      const decRad = cat.dec[i] * DEG_TO_RAD;
      const sinDec = Math.sin(decRad);
      const cosDec = Math.cos(decRad);
      const sinAlt = sinLat * sinDec + cosLat * cosDec * Math.cos(haRad);
      const altDeg = Math.asin(clamp(sinAlt, -1, 1)) * RAD_TO_DEG;
      if (altDeg <= 1) continue;

      const east = -cosDec * Math.sin(haRad);
      const north = sinDec * cosLat - cosDec * sinLat * Math.cos(haRad);
      const azDeg = normalizeDeg(Math.atan2(east, north) * RAD_TO_DEG);
      const dAzRad = (((azDeg - headingDeg + 540) % 360) - 180) * DEG_TO_RAD;
      const altRad = altDeg * DEG_TO_RAD;
      const cosAlt = Math.cos(altRad);
      const vx = cosAlt * Math.sin(dAzRad);
      const vy = sinAlt;
      const vz = cosAlt * Math.cos(dAzRad);
      const cy = vy * cosP - vz * sinP;
      const cz = vy * sinP + vz * cosP;
      if (cz <= 0.05) continue;

      const k = 2 / (1 + cz);
      const x = 0.5 + (vx * k) / 2.44;
      const y = 0.5 - (cy * k) / 1.68;
      if (x >= -0.02 && x <= 1.02 && y >= -0.02 && y <= 0.92) {
        deepStars.push([
          Math.round(x * 10000) / 10000,
          Math.round(y * 10000) / 10000,
          Math.round(m * 100) / 100,
          cat.bvIdx[i]
        ]);
      }
    }
  }

  const lines = [];
  for (const [idA, idB] of CONSTELLATION_LINES) {
    const a = byId.get(idA);
    const b = byId.get(idB);
    if (!a || !b || !a.inFront || !b.inFront) continue;
    if (a.alt < -2 && b.alt < -2) continue;
    const aIn = a.x >= -0.15 && a.x <= 1.15 && a.y >= -0.15 && a.y <= 0.95;
    const bIn = b.x >= -0.15 && b.x <= 1.15 && b.y >= -0.15 && b.y <= 0.95;
    if (!aIn && !bIn) continue;
    lines.push([
      Number(a.x.toFixed(4)),
      Number(a.y.toFixed(4)),
      Number(b.x.toFixed(4)),
      Number(b.y.toFixed(4))
    ]);
  }

  const milkyWay = [];
  for (const pt of GALACTIC_PLANE_PTS) {
    const { altDeg, azDeg } = equatorialToHorizontal(pt.ra, pt.dec, lat, lstHours);
    const proj = projectSkyPoint({ altDeg, azDeg, headingDeg, pitchDeg: safePitch });
    const visible =
      proj.inFront &&
      altDeg > -4 &&
      proj.x >= -0.2 &&
      proj.x <= 1.2 &&
      proj.y >= -0.2 &&
      proj.y <= 0.98;
    milkyWay.push({
      x: Number(proj.x.toFixed(4)),
      y: Number(proj.y.toFixed(4)),
      alt: Number(altDeg.toFixed(1)),
      brightness: pt.brightness,
      visible
    });
  }

  const planets = computePlanets({ utcMs, lat, lstHours, headingDeg, pitchDeg: safePitch, lang });

  return { stars, deepStars, lines, milkyWay, planets };
}

function computeMoonEquatorial(utcMs) {
  const jd = utcMs / 86400000 + 2440587.5;
  const d = jd - 2451545.0;
  const L0 = normalizeDeg(218.3164477 + 13.17639648 * d);
  const mMoon = normalizeDeg(134.9633964 + 13.06499295 * d) * DEG_TO_RAD;
  const mSun = normalizeDeg(357.5291092 + 0.98560028 * d) * DEG_TO_RAD;
  const D = normalizeDeg(297.8501921 + 12.19074912 * d) * DEG_TO_RAD;
  const F = normalizeDeg(93.2720950 + 13.22935024 * d) * DEG_TO_RAD;

  const lambda =
    (L0 +
      6.289 * Math.sin(mMoon) +
      1.274 * Math.sin(2 * D - mMoon) +
      0.658 * Math.sin(2 * D) +
      0.214 * Math.sin(2 * mMoon) -
      0.186 * Math.sin(mSun) -
      0.114 * Math.sin(2 * F)) *
    DEG_TO_RAD;

  const beta =
    (5.128 * Math.sin(F) +
      0.28 * Math.sin(mMoon + F) +
      0.277 * Math.sin(mMoon - F) +
      0.173 * Math.sin(2 * D - F)) *
    DEG_TO_RAD;

  const eps = (23.4393 - 0.00000036 * d) * DEG_TO_RAD;
  const sinDec =
    Math.sin(beta) * Math.cos(eps) +
    Math.cos(beta) * Math.sin(eps) * Math.sin(lambda);
  const moonDecDeg = Math.asin(clamp(sinDec, -1, 1)) * RAD_TO_DEG;

  const yRa =
    Math.cos(beta) * Math.cos(eps) * Math.sin(lambda) -
    Math.sin(beta) * Math.sin(eps);
  const xRa = Math.cos(beta) * Math.cos(lambda);
  const moonRaHours = normalizeDeg(Math.atan2(yRa, xRa) * RAD_TO_DEG) / 15;
  return { moonRaHours, moonDecDeg };
}

export function formatHour(hour) {
  const normalized = ((hour % 24) + 24) % 24;
  let hh = Math.floor(normalized);
  let mm = Math.round((normalized - hh) * 60);
  if (mm === 60) {
    mm = 0;
    hh = (hh + 1) % 24;
  }
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

const METEOR_SHOWERS = [
  { code: 'QUA', name: '象限仪座流星雨', solBegin: 279, solPeak: 283.2, solEnd: 288, zhrMax: 110, ra: 15.33, dec: 49, speedKmS: 41, color: [195, 225, 255] },
  { code: 'LYR', name: '天琴座流星雨', solBegin: 25, solPeak: 32.3, solEnd: 38, zhrMax: 18, ra: 18.07, dec: 34, speedKmS: 49, color: [215, 235, 255] },
  { code: 'ETA', name: '宝瓶座η流星雨', solBegin: 30, solPeak: 45.5, solEnd: 65, zhrMax: 50, ra: 22.53, dec: -1, speedKmS: 66, color: [185, 248, 225] },
  { code: 'SDA', name: '宝瓶座δ南流星雨', solBegin: 114, solPeak: 127.0, solEnd: 145, zhrMax: 25, ra: 22.67, dec: -16, speedKmS: 41, color: [235, 245, 255] },
  { code: 'PER', name: '英仙座流星雨', solBegin: 123, solPeak: 140.0, solEnd: 150, zhrMax: 100, ra: 3.20, dec: 58, speedKmS: 59, color: [176, 246, 220] },
  { code: 'DRA', name: '天龙座流星雨', solBegin: 193, solPeak: 195.4, solEnd: 198, zhrMax: 10, ra: 17.47, dec: 54, speedKmS: 21, color: [255, 234, 196] },
  { code: 'ORI', name: '猎户座流星雨', solBegin: 190, solPeak: 208.0, solEnd: 226, zhrMax: 20, ra: 6.33, dec: 16, speedKmS: 66, color: [195, 245, 232] },
  { code: 'STA', name: '金牛座南流星雨', solBegin: 190, solPeak: 223.0, solEnd: 238, zhrMax: 8, ra: 3.47, dec: 14, speedKmS: 27, color: [255, 228, 178] },
  { code: 'LEO', name: '狮子座流星雨', solBegin: 224, solPeak: 235.3, solEnd: 245, zhrMax: 15, ra: 10.13, dec: 22, speedKmS: 71, color: [176, 250, 214] },
  { code: 'HYD', name: '长蛇座σ流星雨', solBegin: 238, solPeak: 257.0, solEnd: 270, zhrMax: 7, ra: 8.47, dec: 2, speedKmS: 58, color: [215, 242, 255] },
  { code: 'MON', name: '麒麟座流星雨', solBegin: 250, solPeak: 257.0, solEnd: 266, zhrMax: 3, ra: 6.67, dec: 8, speedKmS: 41, color: [225, 240, 255] },
  { code: 'GEM', name: '双子座流星雨', solBegin: 255, solPeak: 262.2, solEnd: 267, zhrMax: 120, ra: 7.47, dec: 33, speedKmS: 35, color: [200, 248, 226] },
  { code: 'URS', name: '小熊座流星雨', solBegin: 265, solPeak: 270.7, solEnd: 275, zhrMax: 10, ra: 14.47, dec: 76, speedKmS: 33, color: [232, 244, 255] }
];

export function computeSolarLongitudeDeg(utcMs) {
  const jd = utcMs / 86400000 + 2440587.5;
  const d = jd - 2451545.0;
  const L = normalizeDeg(280.46 + 0.9856474 * d);
  const g = normalizeDeg(357.528 + 0.9856003 * d) * DEG_TO_RAD;
  return normalizeDeg(L + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g));
}

export function computeSolarLongitudeJ2000Deg(utcMs) {
  const jd = utcMs / 86400000 + 2440587.5;
  const d = jd - 2451545.0;
  const ofDate = computeSolarLongitudeDeg(utcMs);
  const precessionDeg = 0.0139697 * (d / 365.25);
  return normalizeDeg(ofDate - precessionDeg);
}

function wrapSolDistance(aDeg, bDeg) {
  return Math.abs(((aDeg - bDeg + 540) % 360) - 180);
}

function solveNextSolarLongitudeMs(startUtcMs, targetSolJ2000Deg) {
  const startSol = computeSolarLongitudeJ2000Deg(startUtcMs);
  const forwardSol = ((targetSolJ2000Deg - startSol) % 360 + 360) % 360;
  let ms = startUtcMs + (forwardSol / 0.9856474) * 86400000;
  for (let i = 0; i < 6; i++) {
    const curSol = computeSolarLongitudeJ2000Deg(ms);
    const errDeg = ((targetSolJ2000Deg - curSol + 540) % 360) - 180;
    if (Math.abs(errDeg) < 0.00001) break;
    const nextSol = computeSolarLongitudeJ2000Deg(ms + 3600000);
    const degPerDay = (((nextSol - curSol + 540) % 360) - 180) * 24;
    const rate = Number.isFinite(degPerDay) && degPerDay > 0.5 ? degPerDay : 0.9856474;
    ms += (errDeg / rate) * 86400000;
  }
  return Math.round(ms / 60000) * 60000;
}

export function computeMeteorActivity({
  utcMs = Date.now(),
  lat = 39.9042,
  lstHours = 0,
  headingDeg = 180,
  pitchDeg = 32,
  illumination = 0.5,
  lang = 'zh'
}) {
  const l = normalizeAstroLang(lang);
  const solarLonDeg = computeSolarLongitudeJ2000Deg(utcMs);
  const allActive = [];
  let best = null;
  let nextMajor = null;
  let minNextDays = 400;

  for (const s of METEOR_SHOWERS) {
    if (s.zhrMax >= 18) {
      const forwardSol = ((s.solPeak - solarLonDeg) % 360 + 360) % 360;
      if (forwardSol > 0.5) {
        const peakMs = solveNextSolarLongitudeMs(utcMs, s.solPeak);
        const daysAway = Math.max(0, Math.round((peakMs - utcMs) / 86400000));
        if (daysAway < minNextDays) {
          minNextDays = daysAway;
          nextMajor = {
            code: s.code,
            name: getMeteorShowerName(s.code, l, s.name),
            daysAway,
            peakIso: new Date(peakMs).toISOString(),
            peakSolDeg: s.solPeak,
            zhrMax: s.zhrMax
          };
        }
      }
    }

    const span = ((s.solEnd - s.solBegin) % 360 + 360) % 360;
    const offset = ((solarLonDeg - s.solBegin) % 360 + 360) % 360;
    if (offset > span) continue;

    const halfW = Math.max(1.2, span * 0.28);
    const distFromPeak = wrapSolDistance(solarLonDeg, s.solPeak);
    const zhr = Math.max(1, Math.round(s.zhrMax * Math.exp(-Math.pow(distFromPeak / halfW, 1.5))));
    const { altDeg, azDeg } = equatorialToHorizontal(s.ra, s.dec, lat, lstHours);
    const proj = projectSkyPoint({ altDeg, azDeg, headingDeg, pitchDeg });

    const altFactor = Math.max(0.15, Math.sin(Math.max(5, altDeg) * DEG_TO_RAD));
    const moonFactor = 1 - illumination * 0.45;
    const effectiveZhr = Math.max(1, Math.round(zhr * altFactor * moonFactor));
    const rateMultiplier = Number(clamp(1 + effectiveZhr / 28, 1.1, 6.0).toFixed(2));

    const entry = {
      code: s.code,
      name: getMeteorShowerName(s.code, l, s.name),
      zhr,
      effectiveZhr,
      rateMultiplier,
      radiantAlt: Number(altDeg.toFixed(1)),
      radiantAz: Number(azDeg.toFixed(1)),
      radiantX: Number(proj.x.toFixed(4)),
      radiantY: Number(proj.y.toFixed(4)),
      radiantInFront: proj.inFront,
      speedKmS: s.speedKmS,
      color: s.color
    };
    allActive.push(entry);

    if (!best || entry.effectiveZhr > best.effectiveZhr) {
      best = entry;
    }
  }

  if (best) {
    return {
      active: true,
      ...best,
      solarLonDeg: Number(solarLonDeg.toFixed(2)),
      allActive,
      nextMajor
    };
  }

  // Fallback sporadic night baseline + nearest radiant candidate if requested for sim
  return {
    active: false,
    code: null,
    name: '',
    zhr: 6,
    effectiveZhr: 4,
    rateMultiplier: 1,
    radiantAlt: 45,
    radiantAz: headingDeg,
    radiantX: 0.5,
    radiantY: 0.25,
    radiantInFront: false,
    speedKmS: 40,
    color: [235, 245, 255],
    solarLonDeg: Number(solarLonDeg.toFixed(2)),
    allActive: [],
    nextMajor
  };
}

export function getMeteorShower(dayOfYear) {
  const windows = [
    { start: 1, end: 6, name: '象限仪座流星雨', rateMultiplier: 2.8 },
    { start: 108, end: 116, name: '天琴座流星雨', rateMultiplier: 2.2 },
    { start: 218, end: 235, name: '英仙座流星雨', rateMultiplier: 3.4 },
    { start: 290, end: 298, name: '猎户座流星雨', rateMultiplier: 2.2 },
    { start: 318, end: 324, name: '狮子座流星雨', rateMultiplier: 2.2 },
    { start: 341, end: 352, name: '双子座流星雨', rateMultiplier: 3.4 }
  ];
  const hit = windows.find((w) => dayOfYear >= w.start && dayOfYear <= w.end);
  return hit
    ? { active: true, name: hit.name, rateMultiplier: hit.rateMultiplier }
    : { active: false, name: '', rateMultiplier: 1 };
}

export function getLunarPhaseLabel(phaseFraction, lang = 'zh') {
  const l = normalizeAstroLang(lang);
  const labels = {
    zh: ['新月', '蛾眉月', '上弦月', '盈凸月', '满月', '亏凸月', '下弦月', '残月'],
    en: ['New Moon', 'Waxing Crescent', 'First Quarter', 'Waxing Gibbous', 'Full Moon', 'Waning Gibbous', 'Last Quarter', 'Waning Crescent'],
    ja: ['新月', '三日月', '上弦の月', '十三夜月', '満月', '居待月', '下弦の月', '有明月']
  }[l];
  if (phaseFraction < 0.03 || phaseFraction >= 0.97) return labels[0];
  if (phaseFraction < 0.22) return labels[1];
  if (phaseFraction < 0.28) return labels[2];
  if (phaseFraction < 0.47) return labels[3];
  if (phaseFraction < 0.53) return labels[4];
  if (phaseFraction < 0.72) return labels[5];
  if (phaseFraction < 0.78) return labels[6];
  return labels[7];
}

/**
 * Computes seasonal and latitude-aware solar trajectory, sunrise/sunset,
 * continuous 29.53-day lunar phase & spherical horizontal position,
 * and projected local stars/constellations/Milky Way for the given compass heading.
 * Pure JS with zero Node dependencies so both server and browser can share it.
 */
export function computeAstronomy({
  date = new Date(),
  lat = 39.9042,
  lon = 116.4074,
  tzOffsetMinutes = -date.getTimezoneOffset(),
  overrideLunarAge = null,
  headingDeg = 180,
  pitchDeg = 32,
  bortle = 'auto',
  population = 0,
  pm25 = 25,
  cloudCover = 15,
  includeDeepStars = true,
  showConstellations = false,
  lang = 'zh'
} = {}) {
  const safeLang = normalizeAstroLang(lang);
  const safeHeading = normalizeDeg(Number.isFinite(Number(headingDeg)) ? Number(headingDeg) : 180);
  const safePitch = clamp(Number.isFinite(Number(pitchDeg)) ? Number(pitchDeg) : 32, 5, 85);
  const safeBortle = bortle === 'city' || bortle === 'suburb' || bortle === 'dark' ? bortle : 'auto';
  const safePop = Math.max(0, Number(population) || 0);
  const utcMs = date.getTime();
  const localMs = utcMs + tzOffsetMinutes * 60000;
  const localDate = new Date(localMs);

  const localHour =
    localDate.getUTCHours() +
    localDate.getUTCMinutes() / 60 +
    localDate.getUTCSeconds() / 3600;

  const yearStartMs = Date.UTC(localDate.getUTCFullYear(), 0, 1);
  const dayStartMs = Date.UTC(
    localDate.getUTCFullYear(),
    localDate.getUTCMonth(),
    localDate.getUTCDate()
  );
  const dayOfYear = Math.floor((dayStartMs - yearStartMs) / 86400000) + 1;

  // Fractional year in radians
  const gamma = ((2 * Math.PI) / 365) * (dayOfYear - 1 + (localHour - 12) / 24);

  // Equation of time (minutes)
  const eqTime =
    229.18 *
    (0.000075 +
      0.001868 * Math.cos(gamma) -
      0.032077 * Math.sin(gamma) -
      0.014615 * Math.cos(2 * gamma) -
      0.040849 * Math.sin(2 * gamma));

  // Solar declination (radians)
  const decl =
    0.006918 -
    0.399912 * Math.cos(gamma) +
    0.070257 * Math.sin(gamma) -
    0.006758 * Math.cos(2 * gamma) +
    0.000907 * Math.sin(2 * gamma) -
    0.002697 * Math.cos(3 * gamma) +
    0.00148 * Math.sin(3 * gamma);

  const latRad = clamp(lat, -89.9, 89.9) * DEG_TO_RAD;

  // Sunrise & sunset local hour
  const zenithRad = 90.833 * DEG_TO_RAD;
  const rawCosH0 =
    Math.cos(zenithRad) / (Math.cos(latRad) * Math.cos(decl)) -
    Math.tan(latRad) * Math.tan(decl);

  const polarDay = rawCosH0 <= -1;
  const polarNight = rawCosH0 >= 1;
  const cosH0 = clamp(rawCosH0, -1, 1);
  const haDeg = Math.acos(cosH0) * RAD_TO_DEG;

  const solarNoonMin = 720 - 4 * lon - eqTime + tzOffsetMinutes;
  const sunriseHour = polarDay ? 0 : polarNight ? 12 : (solarNoonMin - 4 * haDeg) / 60;
  const sunsetHour = polarDay ? 24 : polarNight ? 12 : (solarNoonMin + 4 * haDeg) / 60;
  const dayLengthHours = Math.max(0, sunsetHour - sunriseHour);

  // Current solar elevation & azimuth
  const trueSolarTimeMin = (((localHour * 60 + eqTime + 4 * lon - tzOffsetMinutes) % 1440) + 1440) % 1440;
  const hourAngleRad = (trueSolarTimeMin / 4 - 180) * DEG_TO_RAD;
  const sinElev =
    Math.sin(latRad) * Math.sin(decl) +
    Math.cos(latRad) * Math.cos(decl) * Math.cos(hourAngleRad);
  const sunElevDeg = Math.asin(clamp(sinElev, -1, 1)) * RAD_TO_DEG;

  const sunEast = -Math.cos(decl) * Math.sin(hourAngleRad);
  const sunNorth =
    Math.sin(decl) * Math.cos(latRad) -
    Math.cos(decl) * Math.sin(latRad) * Math.cos(hourAngleRad);
  const sunAzDeg = normalizeDeg(Math.atan2(sunEast, sunNorth) * RAD_TO_DEG);

  const dayProgress =
    dayLengthHours > 0.1 ? (localHour - sunriseHour) / dayLengthHours : 0.5;
  const sunProj = projectSkyPoint({
    altDeg: sunElevDeg,
    azDeg: sunAzDeg,
    headingDeg: safeHeading,
    pitchDeg: safePitch
  });
  const sunVisible = sunElevDeg > -5 && sunProj.visible;
  const sunX = sunProj.x;
  const sunY = sunProj.y;

  const sunDeltaAz = ((sunAzDeg - safeHeading + 540) % 360) - 180;
  const sunHorizonX = clamp(0.5 + sunDeltaAz / 124, 0.04, 0.96);
  const horizonGlowScale = clamp(1 - Math.max(0, Math.abs(sunDeltaAz) - 55) / 140, 0.32, 1);

  const antisolarAz = normalizeDeg(sunAzDeg + 180);
  const antiDelta = ((antisolarAz - safeHeading + 540) % 360) - 180;
  const antisolarX = clamp(0.5 + antiDelta / 124, 0.14, 0.86);
  const antisolarInView = Math.abs(antiDelta) < 75;

  const lstHours = computeLSTHours(utcMs, lon);

  // Continuous lunar age
  const hasOverrideLunar =
    typeof overrideLunarAge === 'number' && Number.isFinite(overrideLunarAge);
  let lunarAge;
  if (hasOverrideLunar) {
    lunarAge = ((overrideLunarAge % SYNODIC_MONTH) + SYNODIC_MONTH) % SYNODIC_MONTH;
  } else {
    const daysSinceNew = (utcMs - REF_NEW_MOON_MS) / 86400000;
    lunarAge = ((daysSinceNew % SYNODIC_MONTH) + SYNODIC_MONTH) % SYNODIC_MONTH;
  }

  const phaseFraction = lunarAge / SYNODIC_MONTH;
  const illumination = (1 - Math.cos(phaseFraction * 2 * Math.PI)) / 2;
  // 0 = full moon, +pi/2 = first quarter (right lit), -pi/2 = last quarter (left lit), +-pi = new moon
  const moonPhi = (0.5 - phaseFraction) * 2 * Math.PI;
  const moonPhaseLabel = getLunarPhaseLabel(phaseFraction, safeLang);

  // Spherical lunar horizontal position
  let moonRaHours;
  let moonDecDeg;
  if (hasOverrideLunar) {
    const sunRaHours = normalizeDeg(lstHours * 15 - hourAngleRad * RAD_TO_DEG) / 15;
    moonRaHours = (sunRaHours + phaseFraction * 24) % 24;
    moonDecDeg = -decl * RAD_TO_DEG * Math.cos(phaseFraction * 2 * Math.PI);
  } else {
    ({ moonRaHours, moonDecDeg } = computeMoonEquatorial(utcMs));
  }
  const moonHoriz = equatorialToHorizontal(moonRaHours, moonDecDeg, lat, lstHours);
  const moonProj = projectSkyPoint({
    altDeg: moonHoriz.altDeg,
    azDeg: moonHoriz.azDeg,
    headingDeg: safeHeading,
    pitchDeg: safePitch
  });
  const moonVisible = moonHoriz.altDeg > -2 && moonProj.visible;
  const moonX = moonProj.x;
  const moonY = moonProj.y;

  const safePm = Number(pm25 ?? 25);
  let resolvedBortle = safeBortle;
  let baseLimitMag = 5.25;
  if (safeBortle === 'auto') {
    if (safePop >= 800000 || safePm >= 58) {
      resolvedBortle = 'city';
      baseLimitMag = 4.35;
    } else if ((safePop > 0 && safePop < 80000 && safePm <= 20) || safePm <= 12) {
      resolvedBortle = 'dark';
      baseLimitMag = 5.7;
    } else {
      resolvedBortle = 'suburb';
      baseLimitMag = clamp(5.55 - Math.max(0, safePm - 12) * 0.022, 4.55, 5.55);
    }
  } else {
    baseLimitMag = safeBortle === 'city' ? 4.3 : safeBortle === 'dark' ? 5.8 : 5.25;
  }
  const moonPenalty = moonHoriz.altDeg > 0 ? illumination * 1.15 : 0;
  const hazePenalty = clamp((safePm - 25) / 115, 0, 1.25);
  const cloudPenalty = clamp(Number(cloudCover ?? 15) / 100, 0, 1) * 1.7;
  const limitingMag = Number(clamp(baseLimitMag - moonPenalty - hazePenalty - cloudPenalty, 2.3, 5.8).toFixed(2));

  const meteorShower = computeMeteorActivity({
    utcMs,
    lat,
    lstHours,
    headingDeg: safeHeading,
    pitchDeg: safePitch,
    illumination,
    lang: safeLang
  });
  const magLat = Number(computeMagLat(lat, lon).toFixed(1));
  const eclipse = computeEclipseState({
    utcMs,
    lat,
    lon,
    sunElevDeg,
    moonElevDeg: moonHoriz.altDeg,
    lang: safeLang
  });
  const skyField = computeSkyField({
    utcMs,
    lat,
    lstHours,
    headingDeg: safeHeading,
    pitchDeg: safePitch,
    limitingMag,
    includeDeepStars,
    lang: safeLang
  });

  const polarLabels = {
    zh: ['极昼', '极夜'],
    en: ['Polar Day', 'Polar Night'],
    ja: ['白夜', '極夜']
  }[safeLang];

  return {
    lat,
    lon,
    magLat,
    lstHours,
    headingDeg: safeHeading,
    headingLabel: getHeadingLabel(safeHeading, safeLang),
    pitchDeg: Math.round(safePitch),
    bortle: safeBortle,
    resolvedBortle,
    limitingMag,
    deepStarCount: (skyField.deepStars?.length || 0) + (skyField.stars?.length || 0),
    showConstellations: Boolean(showConstellations),
    lang: safeLang,
    localHour,
    localTimeText: formatHour(localHour),
    dayOfYear,
    sunriseHour,
    sunsetHour,
    sunriseText: polarDay ? polarLabels[0] : polarNight ? polarLabels[1] : formatHour(sunriseHour),
    sunsetText: polarDay ? polarLabels[0] : polarNight ? polarLabels[1] : formatHour(sunsetHour),
    dayLengthHours,
    sunElevDeg,
    sunAzDeg,
    sunHorizonX,
    horizonGlowScale,
    antisolarX,
    antisolarInView,
    dayProgress,
    sunVisible,
    sunX,
    sunY,
    lunarAge,
    synodicMonth: SYNODIC_MONTH,
    phaseFraction,
    illumination,
    moonPhi,
    moonPhaseLabel,
    moonElevDeg: moonHoriz.altDeg,
    moonAzDeg: moonHoriz.azDeg,
    moonVisible,
    moonX,
    moonY,
    meteorShower,
    eclipse,
    skyField
  };
}
