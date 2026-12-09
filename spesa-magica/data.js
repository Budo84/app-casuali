// Catalogo prodotti: [nome, emoji]
const CATS = [
  { id: 'frutta', name: 'Frutta', emoji: '🍎', color: '#FF6B6B', items: [
    ['Mele','🍎'],['Banane','🍌'],['Arance','🍊'],['Pere','🍐'],['Uva','🍇'],['Fragole','🍓'],
    ['Limoni','🍋'],['Anguria','🍉'],['Pesche','🍑'],['Kiwi','🥝'],['Ananas','🍍'],['Ciliegie','🍒'],
    ['Mirtilli','🫐'],['Cocco','🥥'] ]},
  { id: 'verdura', name: 'Verdura', emoji: '🥕', color: '#40A86B', items: [
    ['Carote','🥕'],['Pomodori','🍅'],['Patate','🥔'],['Cetrioli','🥒'],['Broccoli','🥦'],['Insalata','🥬'],
    ['Cipolle','🧅'],['Aglio','🧄'],['Peperoni','🫑'],['Mais','🌽'],['Melanzane','🍆'],['Funghi','🍄'],
    ['Avocado','🥑'] ]},
  { id: 'frigo', name: 'Latte e frigo', emoji: '🥛', color: '#4EA8DE', items: [
    ['Latte','🥛'],['Formaggio','🧀'],['Mozzarella','🧀'],['Burro','🧈'],['Uova','🥚'],['Yogurt','🥣'],
    ['Prosciutto','🥓'] ]},
  { id: 'pane', name: 'Pane e pasta', emoji: '🍞', color: '#F4A261', items: [
    ['Pane','🍞'],['Pasta','🍝'],['Riso','🍚'],['Cornetti','🥐'],['Baguette','🥖'],['Pizza','🍕'],
    ['Cereali','🥣'],['Grissini','🥨'],['Farina','🌾'],['Piadine','🫓'] ]},
  { id: 'carne', name: 'Carne e pesce', emoji: '🍗', color: '#E76F51', items: [
    ['Pollo','🍗'],['Carne','🥩'],['Pesce','🐟'],['Gamberi','🍤'],['Würstel','🌭'],['Hamburger','🍔'],
    ['Salame','🍖'],['Tonno','🐠'] ]},
  { id: 'dispensa', name: 'Dispensa', emoji: '🥫', color: '#B5838D', items: [
    ['Olio','🫒'],['Sale','🧂'],['Miele','🍯'],['Marmellata','🫙'],['Passata','🥫'],['Fagioli','🫘'],
    ['Caffè','☕'],['Tè','🍵'],['Arachidi','🥜'] ]},
  { id: 'dolci', name: 'Dolci e snack', emoji: '🍪', color: '#B76EF0', items: [
    ['Biscotti','🍪'],['Cioccolato','🍫'],['Caramelle','🍬'],['Gelato','🍦'],['Ciambelle','🍩'],
    ['Merendine','🧁'],['Popcorn','🍿'],['Torta','🎂'],['Lecca-lecca','🍭'] ]},
  { id: 'bevande', name: 'Bevande', emoji: '🧃', color: '#2BB3D6', items: [
    ['Acqua','💧'],['Succo','🧃'],['Bibita','🥤'],['Tè freddo','🧋'] ]},
  { id: 'casa', name: 'Casa e igiene', emoji: '🧼', color: '#7FA046', items: [
    ['Carta igienica','🧻'],['Sapone','🧼'],['Spazzolino','🪥'],['Shampoo','🧴'],['Spugne','🧽'],
    ['Detersivo','🫧'],['Sacchetti','🛍️'],['Pannolini','👶'],['Lampadine','💡'],['Pile','🔋'] ]},
  { id: 'animali', name: 'Animali', emoji: '🐾', color: '#E9A400', items: [
    ['Cibo cane','🐶'],['Cibo gatto','🐱'],['Cibo pesci','🐠'] ]},
];

const CUSTOM_CAT = { id: 'altro', name: 'Altro', emoji: '✨', color: '#7D8597' };

// Emoji tra cui scegliere per i prodotti personalizzati
const PICK_EMOJI = ['🛒','⭐','🎁','🥫','🧃','🍪','🍬','🧀','🥛','🍞','🍎','🥕','🍝','🥤','🍫','🍦',
  '🧁','🥜','🍯','🧂','🌶️','🫒','🍋','🥥','🍄','🧴','🧻','🐶','🎈','🌸','🕯️','🖍️','📒','🎂','🍼','🧸','🔋','🩹'];

// Adesivi da collezionare: [emoji, nome]
const STICKERS = [
  ['🦁','Leone'],['🐯','Tigre'],['🐼','Panda'],['🐨','Koala'],['🦊','Volpe'],['🐸','Rana'],
  ['🐵','Scimmietta'],['🦄','Unicorno'],['🐙','Polpo'],['🦋','Farfalla'],['🐢','Tartaruga'],['🐬','Delfino'],
  ['🦖','Dinosauro'],['🐧','Pinguino'],['🦉','Gufo'],['🐝','Ape'],['🐞','Coccinella'],['🦒','Giraffa'],
  ['🐘','Elefante'],['🦓','Zebra'],['🐳','Balena'],['🦜','Pappagallo'],['🦔','Riccio'],['🐰','Coniglio']
];

const CHEERS = ['Bravo!','Super!','Fantastico!','Evviva!','Grande!','Che campione!','Ottimo lavoro!','Sei un mito!','Perfetto!','Wow!'];
const CHEER_EMOJI = ['🎉','⭐','🥳','👏','🌟','💪','🚀'];
