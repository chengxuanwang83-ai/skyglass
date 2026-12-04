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

function buildFieldStars(count) {
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  const out = [];
  for (let i = 0; i < count; i++) {
    const z = 1 - ((i + 0.5) / count) * 2;
    const decDeg = Math.asin(Math.max(-0.999, Math.min(0.999, z))) * RAD_TO_DEG;
    const raHours = (((i * goldenAngle * RAD_TO_DEG) % 360 + 360) % 360) / 15;
    const hash = Math.abs(Math.sin((i + 1) * 12.9898) * 43758.5453) % 1;
    const mag = 3.55 + hash * 1.35;
    const bv = -0.15 + ((hash * 7.3) % 1) * 1.45;
    out.push([`f_${i}`, raHours, decDeg, mag, bv, null]);
  }
  return out;
}

const FIELD_STARS = buildFieldStars(150);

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
  { id: 'earth', name: '地球', a: 1.00000261, e: 0.01671123, I: 0.0, L0: 100.46457166, dL: 0.98560910, wBar: 102.93768193, Omega: 0.0 },
  { id: 'venus', name: '金星', a: 0.72333566, e: 0.00677672, I: 3.39467605, L0: 181.97909950, dL: 1.60213034, wBar: 131.60246718, Omega: 76.67984255, mag: -4.0, color: [255, 250, 232] },
  { id: 'mars', name: '火星', a: 1.52371034, e: 0.09339410, I: 1.84969142, L0: -4.55343205, dL: 0.52402068, wBar: -23.94362959, Omega: 49.55953891, mag: 0.2, color: [255, 168, 122] },
  { id: 'jupiter', name: '木星', a: 5.20288700, e: 0.04838624, I: 1.30439695, L0: 34.39644051, dL: 0.08309121, wBar: 14.72847983, Omega: 100.47390909, mag: -2.2, color: [255, 244, 218] },
  { id: 'saturn', name: '土星', a: 9.53667594, e: 0.05386179, I: 2.48599187, L0: 49.95424423, dL: 0.03345965, wBar: 92.59887831, Omega: 113.66242448, mag: 0.6, color: [248, 228, 178], hasRings: true }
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

export function computePlanets({ utcMs, lat = 39.9042, lstHours = 0, headingDeg = 180 }) {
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
    const proj = projectSkyPoint({ altDeg, azDeg, headingDeg });
    if (proj.inFront && altDeg > -1 && proj.x >= -0.04 && proj.x <= 1.04 && proj.y >= -0.04 && proj.y <= 0.88) {
      visible.push({
        id: p.id,
        name: p.name,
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

export function computeSkyField({ utcMs = Date.now(), lat = 39.9042, lstHours = 0, headingDeg = 180 }) {
  const stars = [];
  const byId = new Map();

  for (const [id, ra, dec, mag, bv, name] of BRIGHT_STARS) {
    const { altDeg, azDeg } = equatorialToHorizontal(ra, dec, lat, lstHours);
    const proj = projectSkyPoint({ altDeg, azDeg, headingDeg });
    const entry = {
      id,
      x: proj.x,
      y: proj.y,
      alt: altDeg,
      az: azDeg,
      mag,
      bv,
      color: bvToRgb(bv),
      name: name || null,
      phase: (ra * 1.73 + Math.abs(dec) * 0.41) % (Math.PI * 2),
      inFront: proj.inFront
    };
    byId.set(id, entry);
    if (proj.inFront && altDeg > -0.5 && proj.x >= -0.04 && proj.x <= 1.04 && proj.y >= -0.04 && proj.y <= 0.89) {
      stars.push(entry);
    }
  }

  for (const [id, ra, dec, mag, bv] of FIELD_STARS) {
    const { altDeg, azDeg } = equatorialToHorizontal(ra, dec, lat, lstHours);
    if (altDeg <= 1) continue;
    const proj = projectSkyPoint({ altDeg, azDeg, headingDeg });
    if (proj.inFront && proj.x >= -0.03 && proj.x <= 1.03 && proj.y >= -0.03 && proj.y <= 0.88) {
      stars.push({
        id,
        x: proj.x,
        y: proj.y,
        alt: altDeg,
        az: azDeg,
        mag,
        bv,
        color: bvToRgb(bv),
        name: null,
        phase: (ra * 2.31 + Math.abs(dec) * 0.67) % (Math.PI * 2),
        inFront: true
      });
    }
  }

  const lines = [];
  for (const [idA, idB] of CONSTELLATION_LINES) {
    const a = byId.get(idA);
    const b = byId.get(idB);
    if (!a || !b || !a.inFront || !b.inFront) continue;
    if (a.alt < -2 && b.alt < -2) continue;
    const aIn = a.x >= -0.15 && a.x <= 1.15 && a.y >= -0.15 && a.y <= 0.92;
    const bIn = b.x >= -0.15 && b.x <= 1.15 && b.y >= -0.15 && b.y <= 0.92;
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
    const proj = projectSkyPoint({ altDeg, azDeg, headingDeg });
    const visible =
      proj.inFront &&
      altDeg > -4 &&
      proj.x >= -0.2 &&
      proj.x <= 1.2 &&
      proj.y >= -0.2 &&
      proj.y <= 0.95;
    milkyWay.push({
      x: Number(proj.x.toFixed(4)),
      y: Number(proj.y.toFixed(4)),
      alt: Number(altDeg.toFixed(1)),
      brightness: pt.brightness,
      visible
    });
  }

  const planets = computePlanets({ utcMs, lat, lstHours, headingDeg });

  return { stars, lines, milkyWay, planets };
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

function wrapSolDistance(aDeg, bDeg) {
  return Math.abs(((aDeg - bDeg + 540) % 360) - 180);
}

export function computeMeteorActivity({
  utcMs = Date.now(),
  lat = 39.9042,
  lstHours = 0,
  headingDeg = 180,
  illumination = 0.5,
  lang = 'zh'
}) {
  const l = normalizeAstroLang(lang);
  const solarLonDeg = computeSolarLongitudeDeg(utcMs);
  const allActive = [];
  let best = null;
  let nextMajor = null;
  let minNextDays = 400;

  for (const s of METEOR_SHOWERS) {
    if (s.zhrMax >= 18) {
      const forwardSol = ((s.solPeak - solarLonDeg) % 360 + 360) % 360;
      const daysAway = Math.round(forwardSol / 0.9856);
      if (forwardSol > 0.5 && daysAway < minNextDays) {
        minNextDays = daysAway;
        nextMajor = {
          code: s.code,
          name: getMeteorShowerName(s.code, l, s.name),
          daysAway,
          peakSolDeg: s.solPeak,
          zhrMax: s.zhrMax
        };
      }
    }

    const span = ((s.solEnd - s.solBegin) % 360 + 360) % 360;
    const offset = ((solarLonDeg - s.solBegin) % 360 + 360) % 360;
    if (offset > span) continue;

    const halfW = Math.max(1.2, span * 0.28);
    const distFromPeak = wrapSolDistance(solarLonDeg, s.solPeak);
    const zhr = Math.max(1, Math.round(s.zhrMax * Math.exp(-Math.pow(distFromPeak / halfW, 1.5))));
    const { altDeg, azDeg } = equatorialToHorizontal(s.ra, s.dec, lat, lstHours);
    const proj = projectSkyPoint({ altDeg, azDeg, headingDeg });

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
  showConstellations = false,
  lang = 'zh'
} = {}) {
  const safeLang = normalizeAstroLang(lang);
  const safeHeading = normalizeDeg(Number.isFinite(Number(headingDeg)) ? Number(headingDeg) : 180);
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
    headingDeg: safeHeading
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
    headingDeg: safeHeading
  });
  const moonVisible = moonHoriz.altDeg > -2 && moonProj.visible;
  const moonX = moonProj.x;
  const moonY = moonProj.y;

  const meteorShower = computeMeteorActivity({
    utcMs,
    lat,
    lstHours,
    headingDeg: safeHeading,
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
    headingDeg: safeHeading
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
