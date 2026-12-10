// Parole → immagine. Basta l'inizio della parola (senza accenti), es. "banan" vale per banana e banane.
// Le parole più lunghe hanno la precedenza (es. "melanzan" prima di "mel").
const EMOJI = {
  // frutta
  'mel': '🍎', 'banan': '🍌', 'aranc': '🍊', 'mandarin': '🍊', 'clementin': '🍊', 'per': '🍐', 'uva': '🍇',
  'fragol': '🍓', 'limon': '🍋', 'anguri': '🍉', 'cocomer': '🍉', 'melon': '🍈', 'pesc': '🍑', 'albicocc': '🍑',
  'kiwi': '🥝', 'anana': '🍍', 'ciliegi': '🍒', 'mirtill': '🫐', 'cocco': '🥥', 'frutta': '🍎', 'mango': '🥭',
  'prugn': '🍑', 'lampon': '🍓', 'castagn': '🌰', 'noc': '🌰',
  // verdura
  'carot': '🥕', 'pomodor': '🍅', 'pelati': '🥫', 'passata': '🥫', 'patat': '🥔', 'cetriol': '🥒', 'zucchin': '🥒',
  'broccol': '🥦', 'cavol': '🥦', 'insalat': '🥬', 'lattug': '🥬', 'spinac': '🥬', 'cipoll': '🧅', 'aglio': '🧄',
  'peperon': '🫑', 'peperoncin': '🌶️', 'mais': '🌽', 'melanzan': '🍆', 'fungh': '🍄', 'avocado': '🥑',
  'zucca': '🎃', 'verdur': '🥦', 'basilic': '🌿', 'prezzemol': '🌿', 'piselli': '🫛', 'fagiol': '🫘',
  'ceci': '🫘', 'lenticch': '🫘', 'olive': '🫒',
  // frigo
  'latte': '🥛', 'formagg': '🧀', 'parmigian': '🧀', 'grana': '🧀', 'mozzarell': '🧀', 'ricott': '🧀',
  'stracchin': '🧀', 'burro': '🧈', 'uov': '🥚', 'yogurt': '🥣', 'panna': '🥛', 'prosciutt': '🥓',
  'salam': '🍖', 'mortadell': '🍖', 'pancett': '🥓', 'speck': '🥓', 'bresaol': '🍖',
  // pane e pasta
  'pane': '🍞', 'pan ': '🍞', 'pan di stelle': '🍪', 'gocciole': '🍪', 'oreo': '🍪', 'kinder': '🍫','panin': '🥖', 'baguette': '🥖', 'pasta': '🍝', 'spaghett': '🍝', 'penne': '🍝',
  'fusill': '🍝', 'tortellin': '🥟', 'ravioli': '🥟', 'gnocch': '🥔', 'riso': '🍚', 'cornett': '🥐',
  'brioche': '🥐', 'croissant': '🥐', 'pizza': '🍕', 'cereal': '🥣', 'grissin': '🥨', 'cracker': '🍘',
  'fette biscottate': '🍞', 'farina': '🌾', 'piadin': '🫓', 'focacci': '🍞', 'tramezzin': '🥪', 'toast': '🥪',
  // carne e pesce
  'pollo': '🍗', 'tacchin': '🍗', 'carne': '🥩', 'bistecc': '🥩', 'macinat': '🥩', 'manzo': '🥩',
  'maiale': '🥩', 'salsicc': '🌭', 'wurstel': '🌭', 'hamburger': '🍔', 'polpett': '🧆', 'pesce': '🐟',
  'salmon': '🐟', 'merluzz': '🐟', 'tonno': '🐟', 'gamber': '🍤', 'cozze': '🦪', 'vongol': '🦪',
  'calamar': '🦑', 'polpo': '🐙', 'bastoncin': '🐟', 'cotolett': '🍗',
  // dispensa
  'olio': '🫒', 'sale': '🧂', 'pepe': '🧂', 'zucchero': '🍬', 'miele': '🍯', 'marmellat': '🫙',
  'nutella': '🍫', 'crema': '🍫', 'caffe': '☕', 'the': '🍵', 'te ': '🍵', 'camomill': '🍵', 'tisan': '🍵',
  'aceto': '🫙', 'maionese': '🫙', 'ketchup': '🍅', 'senape': '🫙', 'brodo': '🍲', 'dado': '🍲',
  'arachid': '🥜', 'mandorl': '🥜', 'nocciol': '🌰', 'lievito': '🧁', 'pangrattato': '🍞', 'sugo': '🥫',
  'pesto': '🌿', 'scatolett': '🥫', 'mais in scatola': '🌽',
  // dolci e snack
  'biscott': '🍪', 'cioccolat': '🍫', 'caramell': '🍬', 'gelat': '🍦', 'ghiacciol': '🍧', 'ciambell': '🍩',
  'merendin': '🧁', 'muffin': '🧁', 'popcorn': '🍿', 'torta': '🎂', 'lecca': '🍭', 'patatin': '🍟',
  'chips': '🍟', 'budino': '🍮', 'crostat': '🥧', 'wafer': '🍫', 'snack': '🍫', 'chewing': '🍬', 'gomm': '🍬',
  'pandoro': '🎂', 'panettone': '🎂', 'dolc': '🍰', 'cono': '🍦', 'pancake': '🥞', 'waffle': '🧇',
  // bevande
  'acqua': '💧', 'succ': '🧃', 'spremut': '🧃', 'bibit': '🥤', 'coca': '🥤', 'aranciata': '🥤',
  'the freddo': '🧋', 'te freddo': '🧋', 'vino': '🍷', 'birra': '🍺', 'spumante': '🍾', 'prosecco': '🍾',
  'latte di': '🥛', 'ghiaccio': '🧊',
  // casa e igiene
  'carta igienica': '🧻', 'carta': '🧻', 'scottex': '🧻', 'fazzolett': '🤧', 'tovagliol': '🧻',
  'sapone': '🧼', 'bagnoschiuma': '🧴', 'shampoo': '🧴', 'balsamo': '🧴', 'crema mani': '🧴', 'crema corpo': '🧴', 'deodorant': '🧴',
  'dentifricio': '🪥', 'spazzolin': '🪥', 'spugn': '🧽', 'detersiv': '🫧', 'ammorbident': '🫧',
  'candeggin': '🫧', 'sgrassator': '🫧', 'piatti': '🍽️', 'sacchett': '🛍️', 'sacchi': '🗑️',
  'spazzatura': '🗑️', 'pannolin': '👶', 'salviett': '🧻', 'lampadin': '💡', 'pile': '🔋', 'batteri': '🔋',
  'cerott': '🩹', 'alluminio': '🧻', 'pellicola': '🧻', 'stuzzicadent': '🪥', 'fiammifer': '🔥',
  'candel': '🕯️', 'fiori': '💐', 'piant': '🪴', 'regalo': '🎁', 'palloncin': '🎈',
  // animali
  'cane': '🐶', 'crocchett': '🐶', 'gatt': '🐱', 'croccantin': '🐱', 'sabbiett': '🐱', 'pesci': '🐠',
  // scuola
  'quadern': '📒', 'matit': '✏️', 'penn': '🖊️', 'pennarell': '🖍️', 'colla': '🧴', 'gomma': '🧽'
};


// Reparti del supermercato, nell'ordine in cui compaiono nella lista.
// Ogni prodotto va nel reparto della sua immagine.
const REPARTI = [
  { name: 'Frutta e verdura', icon: '🍎', color: '#40A86B', emoji: '🍎🍌🍊🍐🍇🍓🍋🍉🍈🍑🥝🍍🍒🫐🥥🥭🌰🥕🍅🥔🥒🥦🥬🧅🧄🫑🌶️🌽🍆🍄🥑🎃🌿🫛' },
  { name: 'Pane e forno', icon: '🍞', color: '#F4A261', emoji: '🍞🥖🥐🍕🥨🍘🫓🥪' },
  { name: 'Pasta e dispensa', icon: '🍝', color: '#B5838D', emoji: '🍝🥟🍚🥣🌾🥫🫘🫒🧂🍯🫙☕🍵🍲🥜' },
  { name: 'Carne e pesce', icon: '🍗', color: '#E76F51', emoji: '🍗🥩🌭🍔🧆🐟🍤🦪🦑🐙🥓🍖' },
  { name: 'Frigo', icon: '🥛', color: '#4EA8DE', emoji: '🥛🧀🧈🥚' },
  { name: 'Dolci e snack', icon: '🍪', color: '#B76EF0', emoji: '🍪🍫🍬🍦🍧🍩🧁🍿🎂🍭🍟🍮🥧🍰🥞🧇' },
  { name: 'Bevande', icon: '🧃', color: '#2BB3D6', emoji: '💧🧃🥤🧋🍷🍺🍾🧊' },
  { name: 'Casa e igiene', icon: '🧼', color: '#7FA046', emoji: '🧻🤧🧼🧴🪥🧽🫧🍽️🛍️🗑️👶💡🔋🩹🔥🕯️💐🪴🎁🎈' },
  { name: 'Animali', icon: '🐾', color: '#E9A400', emoji: '🐶🐱🐠' },
  { name: 'Altro', icon: '🛒', color: '#7D8597', emoji: '🛒📒✏️🖊️🖍️' }
];
