// Clubes de la demo. Los escudos se pintan como escudos genéricos (forma + colores + siglas),
// no son los oficiales: los reales llegarán desde TheSportsDB a través del servidor.
// patron: 'rayas' (verticales) | 'mitad' (dos mitades) | 'banda' (franja diagonal) | 'franja' (horizontal) | 'liso'

export const CLUBES = {
  'barcelona': { nombre: 'FC Barcelona', siglas: 'FCB', colores: ['#a50044', '#004d98'], patron: 'rayas' },
  'real-madrid': { nombre: 'Real Madrid', siglas: 'RMA', colores: ['#ffffff', '#febe10'], patron: 'franja' },
  'atletico': { nombre: 'Atlético de Madrid', siglas: 'ATM', colores: ['#cb3524', '#ffffff'], patron: 'rayas' },
  'valencia': { nombre: 'Valencia CF', siglas: 'VCF', colores: ['#ffffff', '#111111'], patron: 'franja' },
  'sevilla': { nombre: 'Sevilla FC', siglas: 'SFC', colores: ['#ffffff', '#d4001f'], patron: 'mitad' },
  'betis': { nombre: 'Real Betis', siglas: 'RBB', colores: ['#0bb363', '#ffffff'], patron: 'rayas' },
  'malaga': { nombre: 'Málaga CF', siglas: 'MCF', colores: ['#6cace4', '#ffffff'], patron: 'rayas' },
  'villarreal': { nombre: 'Villarreal CF', siglas: 'VIL', colores: ['#ffe667', '#005187'], patron: 'franja' },
  'zaragoza': { nombre: 'Real Zaragoza', siglas: 'RZA', colores: ['#ffffff', '#0a3c8c'], patron: 'banda' },
  'sporting-gijon': { nombre: 'Sporting de Gijón', siglas: 'SPG', colores: ['#e30613', '#ffffff'], patron: 'rayas' },
  'valladolid': { nombre: 'Real Valladolid', siglas: 'RVA', colores: ['#5c2483', '#ffffff'], patron: 'rayas' },
  'castellon': { nombre: 'CD Castellón', siglas: 'CDC', colores: ['#111111', '#ffffff'], patron: 'rayas' },

  'liverpool': { nombre: 'Liverpool FC', siglas: 'LFC', colores: ['#c8102e', '#f6eb61'], patron: 'liso' },
  'chelsea': { nombre: 'Chelsea FC', siglas: 'CFC', colores: ['#034694', '#ffffff'], patron: 'liso' },
  'arsenal': { nombre: 'Arsenal FC', siglas: 'AFC', colores: ['#ef0107', '#ffffff'], patron: 'mitad' },
  'man-utd': { nombre: 'Manchester United', siglas: 'MUN', colores: ['#da291c', '#fbe122'], patron: 'liso' },
  'middlesbrough': { nombre: 'Middlesbrough FC', siglas: 'MFC', colores: ['#e11b22', '#ffffff'], patron: 'franja' },
  'bolton': { nombre: 'Bolton Wanderers', siglas: 'BWF', colores: ['#ffffff', '#263c7e'], patron: 'franja' },

  'milan': { nombre: 'AC Milan', siglas: 'ACM', colores: ['#fb090b', '#111111'], patron: 'rayas' },
  'inter': { nombre: 'Inter de Milán', siglas: 'INT', colores: ['#0068a8', '#111111'], patron: 'rayas' },
  'juventus': { nombre: 'Juventus', siglas: 'JUV', colores: ['#ffffff', '#111111'], patron: 'rayas' },
  'lazio': { nombre: 'SS Lazio', siglas: 'LAZ', colores: ['#87d8f7', '#ffffff'], patron: 'franja' },
  'parma': { nombre: 'Parma', siglas: 'PAR', colores: ['#ffd200', '#0a3c8c'], patron: 'franja' },
  'fiorentina': { nombre: 'Fiorentina', siglas: 'FIO', colores: ['#5b2d8e', '#ffffff'], patron: 'liso' },
  'sampdoria': { nombre: 'Sampdoria', siglas: 'SAM', colores: ['#1b5497', '#ffffff'], patron: 'franja' },
  'brescia': { nombre: 'Brescia', siglas: 'BRE', colores: ['#0060a8', '#ffffff'], patron: 'banda' },
  'reggina': { nombre: 'Reggina', siglas: 'REG', colores: ['#8b1e2d', '#ffffff'], patron: 'liso' },

  'psg': { nombre: 'Paris Saint-Germain', siglas: 'PSG', colores: ['#004170', '#da291c'], patron: 'franja' },
  'monaco': { nombre: 'AS Monaco', siglas: 'ASM', colores: ['#e51b22', '#ffffff'], patron: 'banda' },

  'ajax': { nombre: 'Ajax', siglas: 'AJA', colores: ['#ffffff', '#d2122e'], patron: 'franja' },
  'groningen': { nombre: 'FC Groningen', siglas: 'GRO', colores: ['#00a650', '#ffffff'], patron: 'mitad' },
  'malmo': { nombre: 'Malmö FF', siglas: 'MFF', colores: ['#7fb7e6', '#ffffff'], patron: 'liso' },
  'brondby': { nombre: 'Brøndby IF', siglas: 'BIF', colores: ['#ffd700', '#0a2a6b'], patron: 'liso' },
  'cska-sofia': { nombre: 'CSKA Sofía', siglas: 'CSK', colores: ['#d2122e', '#ffffff'], patron: 'liso' },
  'sporting-cp': { nombre: 'Sporting de Portugal', siglas: 'SCP', colores: ['#008057', '#ffffff'], patron: 'franja' },
  'porto': { nombre: 'FC Porto', siglas: 'FCP', colores: ['#0a3c8c', '#ffffff'], patron: 'rayas' },

  'gremio': { nombre: 'Grêmio', siglas: 'GRE', colores: ['#0d80bf', '#111111'], patron: 'rayas' },
  'flamengo': { nombre: 'Flamengo', siglas: 'FLA', colores: ['#c4161c', '#111111'], patron: 'franja' },
  'atletico-mineiro': { nombre: 'Atlético Mineiro', siglas: 'CAM', colores: ['#111111', '#ffffff'], patron: 'rayas' },
  'fluminense': { nombre: 'Fluminense', siglas: 'FLU', colores: ['#870a28', '#00613c'], patron: 'rayas' },
  'botafogo': { nombre: 'Botafogo', siglas: 'BOT', colores: ['#111111', '#ffffff'], patron: 'rayas' },
  'internacional': { nombre: 'Internacional', siglas: 'INT', colores: ['#e5050f', '#ffffff'], patron: 'liso' },
  'independiente': { nombre: 'Independiente', siglas: 'CAI', colores: ['#e30613', '#ffffff'], patron: 'liso' },
  'penarol': { nombre: 'Peñarol', siglas: 'CAP', colores: ['#ffd100', '#111111'], patron: 'rayas' },
  'queretaro': { nombre: 'Querétaro', siglas: 'QRO', colores: ['#0a3c8c', '#111111'], patron: 'rayas' },

  'vissel-kobe': { nombre: 'Vissel Kobe', siglas: 'VIS', colores: ['#a6192e', '#111111'], patron: 'liso' },
  'sagan-tosu': { nombre: 'Sagan Tosu', siglas: 'SAG', colores: ['#4ab5e3', '#e85298'], patron: 'mitad' },
  'cerezo-osaka': { nombre: 'Cerezo Osaka', siglas: 'CER', colores: ['#e5348b', '#1c2a5c'], patron: 'liso' },
  'kashiwa': { nombre: 'Kashiwa Reysol', siglas: 'KAS', colores: ['#fff200', '#111111'], patron: 'liso' },
  'emirates': { nombre: 'Emirates Club', siglas: 'EMI', colores: ['#d2122e', '#ffffff'], patron: 'mitad' },
  'al-nassr': { nombre: 'Al-Nassr', siglas: 'NAS', colores: ['#ffd400', '#0a3c8c'], patron: 'franja' },
  'al-rayyan': { nombre: 'Al-Rayyan', siglas: 'RAY', colores: ['#d2122e', '#111111'], patron: 'liso' },
  'mumbai-city': { nombre: 'Mumbai City', siglas: 'MCF', colores: ['#3fa9f5', '#ff8c00'], patron: 'liso' },
  'kitchee': { nombre: 'Kitchee', siglas: 'KIT', colores: ['#0a3c8c', '#ffffff'], patron: 'liso' },
  'melbourne-city': { nombre: 'Melbourne City', siglas: 'MEL', colores: ['#6caddf', '#ffffff'], patron: 'liso' },

  'nycfc': { nombre: 'New York City FC', siglas: 'NYC', colores: ['#6cace4', '#f15524'], patron: 'liso' },
  'ny-red-bulls': { nombre: 'New York Red Bulls', siglas: 'NYR', colores: ['#ed1e36', '#ffffff'], patron: 'mitad' },
  'la-galaxy': { nombre: 'LA Galaxy', siglas: 'LAG', colores: ['#00245d', '#ffd200'], patron: 'banda' },
  'chicago-fire': { nombre: 'Chicago Fire', siglas: 'CHI', colores: ['#c8102e', '#ffffff'], patron: 'franja' },
  'dc-united': { nombre: 'DC United', siglas: 'DCU', colores: ['#111111', '#ef3e42'], patron: 'franja' },
};

export function club(id) {
  return CLUBES[id] || { nombre: id, siglas: String(id).slice(0, 3).toUpperCase(), colores: ['#2a587f', '#ffffff'], patron: 'liso' };
}
