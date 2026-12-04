// ============================================================================
// CARTA DE QUINCHA
// Transcripta de "Menu Quincha 26 NOV.pdf". Para actualizar un precio o un
// plato, editá este archivo. El PDF descargable está en /public/carta-quincha.pdf.
// price: precio en pesos argentinos (null si no tiene precio propio).
// ============================================================================

export type MenuItem = { name: string; desc?: string; price: number | null; includes?: string[] };
export type MenuGroup = { title?: string; note?: string; items: MenuItem[] };
export type MenuTab = { id: string; label: string; title: string; intro?: string; groups: MenuGroup[] };

export const menuPdf = "/carta-quincha.pdf";

export const historia =
  "Quincha nació con la idea de crear un lugar para encontrarse. Un espacio para compartir una buena comida, celebrar, conversar o simplemente disfrutar sin apuro. Porque los mejores momentos siempre encuentran lugar alrededor de una mesa.";

const G = "Guarnición a elección.";

export const menu: MenuTab[] = [
  {
    id: "para-empezar",
    label: "Para empezar",
    title: "Para empezar",
    groups: [
      {
        items: [
          { name: "Rabas", desc: "Aros de calamar rebozados y fritos, acompañados con alioli casero.", price: 35000 },
          { name: "Provoleta Quincha", desc: "Provoleta a la parrilla con rúcula fresca, morrones asados y cebolla caramelizada.", price: 21800 },
          { name: "Provoleta clásica", desc: "Provoleta grillada, terminada con orégano y ají molido.", price: 18200 },
          { name: "Muzzarelitas fritas", desc: "Bocaditos de mozzarella crocantes, servidos con salsa picante.", price: 18200 },
          { name: "Empanadas de osobuco braseado (2 unidades)", desc: "Empanadas artesanales rellenas de osobuco braseado, acompañadas de salsa de tomate especiada.", price: 13200 },
          { name: "Tortilla Quincha (para compartir)", desc: "Tortilla de papas con cebolla caramelizada y queso fundido.", price: 19800 },
          { name: "Langostinos apanados", desc: "Langostinos crocantes con salsa Mil Islas.", price: 18200 },
          { name: "Croquetas de espinaca", desc: "Croquetas doradas de espinaca y queso, acompañadas de alioli de morrones asados.", price: 17600 },
          { name: "Burratina italiana", desc: "Burrata fresca con rúcula, jamón crudo, tomates asados, pistachos, alcaparras fritas y reducción de aceto balsámico.", price: 35300 },
          { name: "Papas fritas deliciosas", desc: "Con cheddar, panceta y verdeo.", price: 23500 },
        ],
      },
    ],
  },
  {
    id: "sandwiches-ensaladas-pastas",
    label: "Sandwiches, ensaladas y pastas",
    title: "Sandwiches, ensaladas y pastas",
    groups: [
      {
        title: "Sandwiches",
        note: "*Acompañados de papas fritas.",
        items: [
          { name: "Hamburguesa clásica*", desc: "Doble blend de carne vacuna, cheddar, tomate, lechuga, cebolla morada y pepinos encurtidos en pan de papa.", price: 23200 },
          { name: "Hamburguesa Quincha*", desc: "Blend de carne vacuna con queso provolone, panceta crocante, huevo frito, rúcula y cebolla caramelizada en pan de papa.", price: 27600 },
          { name: "Vegan burger*", desc: "Medallón vegetal, lechuga, tomate y pepino en pan de papa.", price: 23200 },
          { name: "Chicken sandwich*", desc: "Pollo marinado, cheddar, panceta crocante y rúcula en pan de campo.", price: 23900 },
          { name: "Sandwich de pollo crispy*", desc: "Con lechuga, cebolla crujiente, barbacoa y salsa ranchera.", price: 28500 },
        ],
      },
      {
        title: "Ensaladas",
        items: [
          { name: "Caesar", desc: "Mix de hojas, croutons crocantes, parmesano y aderezo Caesar.", price: 20500 },
          { name: "Caesar con pollo grillado", desc: "La clásica Caesar con pechuga de pollo grillada.", price: 25200 },
          { name: "Caesar con langostinos", desc: "La clásica Caesar con langostinos apanados y crocantes.", price: 27800 },
          { name: "Gran quinoa", desc: "Quinoa roja, cabutia asada, palta, rúcula, cebolla al curry, rabanitos, almendras tostadas y praliné de maní, con aderezo de miel y lima.", price: 22100 },
          { name: "Ensalada gravlax", desc: "Salmón curado, rúcula, mango, palta y croutons de zucchini con vinagreta cítrica de yogurt.", price: 29500 },
        ],
      },
      {
        title: "Pastas",
        note: "*Salsa a elección: pomodoro, crema, pesto, boloñesa, hongos, rosa o mixta.",
        items: [
          { name: "Ñoquis de rúcula rellenos*", desc: "Ñoquis artesanales rellenos, elaborados con rúcula fresca.", price: 24800 },
          { name: "Ravioles de espinaca y pollo*", desc: "Pasta fresca rellena de espinaca y pollo.", price: 30900 },
          { name: "Ravioles de salmón", desc: "Ravioles artesanales de salmón, acompañados con crema de langostinos.", price: 35800 },
          { name: "Sorrentinos de jamón y queso*", desc: "Sorrentinos artesanales rellenos de jamón y queso.", price: 32000 },
          { name: "Fettuccine*", desc: "Pasta fresca elaborada artesanalmente.", price: 25400 },
          { name: "Fusilli fresco al fierrito", desc: "Pasta fresca salteada con salsa boloñesa y pesto.", price: 28400 },
        ],
      },
    ],
  },
  {
    id: "brasas-y-cocina",
    label: "Brasas y cocina",
    title: "Brasas y cocina",
    groups: [
      {
        items: [
          { name: "Bife de chorizo (400 g)", desc: `Corte premium de novillo, cocido a las brasas. ${G}`, price: 43100 },
          { name: "Asado del medio (400 g)", desc: `Costilla vacuna de cocción lenta, tierna y jugosa. ${G}`, price: 50200 },
          { name: "Pechuga grillada", desc: `Pechuga de pollo a la parrilla con limón asado. ${G}`, price: 28700 },
          { name: "Pata y muslo deshuesado", desc: `Pollo grillado acompañado de limón asado. ${G}`, price: 28700 },
          { name: "Salmón a la parrilla", desc: `Filet de salmón grillado con limón asado. ${G}`, price: 46300 },
          { name: "Milanesa de bife de chorizo", desc: `Milanesa de bife de chorizo. ${G}`, price: 41900 },
          { name: "Pamplona rellena", desc: "Carne vacuna rellena con queso, espinaca y tomates secos, envuelto en panceta crocante.", price: 39700 },
          { name: "Ojo de bife criollo a caballo", desc: "Ojo de bife con huevo frito, morrones asados, cebolla dulce y papas fritas.", price: 45300 },
          { name: "Bondiola braseada", desc: "Bondiola cocida lentamente, acompañada de puré de batata caramelizado y cebollas al curry.", price: 32600 },
          { name: "Milanesa napolitana", desc: "Milanesa de ternera con tomate y mozzarella gratinada, acompañada de papas fritas.", price: 30900 },
          { name: "Milanesa Quincha", desc: "Nuestra versión napolitana, coronada con panceta crocante y huevo frito.", price: 34200 },
          { name: "Milanesa con fettuccine", desc: "Milanesa de bife de chorizo con fettuccine y manteca de hierbas.", price: 43100 },
          { name: "Suprema Quincha", desc: "Suprema de pollo con ñoquis, salsa de tomate, pesto fresco y huevo frito.", price: 30300 },
          { name: "Wok de vegetales", desc: "Vegetales salteados con arroz, quinoa, almendras tostadas y salsa de soja.", price: 28400 },
          { name: "Tomahawk", desc: "Ojo de bife con hueso a la parrilla, dorado y con un interior jugoso, acompañado de guarnición a elección.", price: 120000 },
          { name: "Trucha arcoíris a la plancha", desc: "Salsa a elección (manteca negra y alcaparras, crema de hongos, crema de queso azul).", price: 45000 },
        ],
      },
      {
        title: "Guarniciones",
        items: [
          { name: "Puré de calabaza", desc: "Puré de calabaza asada, suave y cremoso.", price: 9000 },
          { name: "Puré de papas", desc: "Puré de papas tradicional con manteca.", price: 9000 },
          { name: "Puré de batata", desc: "Puré de batatas de textura cremosa.", price: 9000 },
          { name: "Papas fritas", desc: "Papas fritas doradas y crocantes.", price: 9000 },
          { name: "Ensalada de rúcula y parmesano", price: 7900 },
          { name: "Zanahoria y huevo", price: 7900 },
          { name: "Ensalada mixta", price: 7900 },
          { name: "Vegetales salteados", price: 12000 },
        ],
      },
    ],
  },
  {
    id: "sushi",
    label: "Sushi",
    title: "Sushi",
    groups: [
      {
        title: "Entradas",
        items: [
          { name: "Tartar nikkei", desc: "Tartar de salmón con palta, salsa nikkei, ají amarillo y verdeo fresco.", price: 30900 },
          { name: "Ceviche clásico", desc: "Pesca blanca marinada en leche de tigre, cebolla morada, cilantro, maíz cancha y camote.", price: 27000 },
          { name: "Ceviche de maracuyá", desc: "Salmón marinado en leche de tigre de maracuyá con mango, cebolla morada, pimientos, cilantro, maíz y camote.", price: 34200 },
          { name: "Ceviche Quincha", desc: "Salmón, pesca blanca, palta en cubos, cebolla morada, jalapeño, cilantro con salsa de ají amarillo y aro de calamar.", price: 30000 },
        ],
      },
      {
        title: "Rolls tradicionales x5",
        items: [
          { name: "New York roll", desc: "Salmón rosado y palta, envueltos en arroz y sésamo.", price: 13200 },
          { name: "Philadelphia roll", desc: "Salmón rosado y queso crema, envueltos en arroz y sésamo.", price: 13200 },
          { name: "New York Phila", desc: "Salmón rosado, palta y queso crema, envueltos en arroz y sésamo.", price: 13200 },
          { name: "Buenos Aires roll", desc: "Langostino cocido, palta y queso crema, cubierto con salmón rosado y salsa Buenos Aires.", price: 13200 },
          { name: "Veggie roll", desc: "Palta, zanahoria y queso crema, envueltos en arroz.", price: 13200 },
        ],
      },
      {
        title: "Rolls especiales x5",
        items: [
          { name: "Tropical roll", desc: "Salmón, queso crema y mango, terminados con salsa de maracuyá y ciboulette.", price: 17600 },
          { name: "Quincha hot roll", desc: "Salmón, palta y queso crema, rebozado en panko, frito y acompañado con salsa teriyaki.", price: 17600 },
          { name: "Teriyaki roll", desc: "Langostino crocante, queso crema y cobertura de salmón con salsa teriyaki y ralladura de lima.", price: 17600 },
          { name: "Tartar spicy roll", desc: "Tartar de salmón, palta, salsa spicy y verdeo fresco.", price: 17600 },
          { name: "Avocado roll", desc: "Salmón cocido, queso crema, envuelto en arroz con cobertura de palta, salsa teriyaki y sésamo negro.", price: 17600 },
        ],
      },
      {
        title: "Nigiris, sashimi y geishas",
        items: [
          { name: "Nigiri de salmón (2 u)", desc: "Láminas de salmón rosado sobre arroz avinagrado.", price: 5300 },
          { name: "Nigiri de pesca blanca (2 u)", desc: "Pesca blanca fresca sobre arroz avinagrado.", price: 4900 },
          { name: "Nigiri anticucho (2 u)", desc: "Salmón sellado con salsa anticuchera, chalaquita e hilos de batata.", price: 5600 },
          { name: "Nigiri trufado (2 u)", desc: "Salmón rosado con aceite de trufa, lima y sal en escamas.", price: 7100 },
          { name: "Nigiri veggie (2 u)", desc: "Palta laminada sobre arroz, envuelta con alga nori.", price: 4900 },
          { name: "Sashimi de salmón (5 u)", desc: "Cortes frescos de salmón rosado.", price: 16600 },
          { name: "Sashimi de pesca blanca (5 u)", desc: "Cortes frescos de pesca blanca.", price: 13200 },
          { name: "Geisha de salmón", desc: "Salmón rosado con queso crema y palta.", price: 19800 },
          { name: "Geisha placer real", desc: "Salmón rosado, queso crema y palta, con batata crocante y salsa de maracuyá.", price: 23200 },
        ],
      },
      {
        title: "Poke salad",
        items: [
          { name: "Salmón", desc: "Base de arroz shari, palta, salmón en cubos, queso philadelphia con salsa teriyaki.", price: 23700 },
          { name: "Langostinos", desc: "Base de arroz shari, palta, langostino apanado frito, queso philadelphia con salsa teriyaki.", price: 26500 },
          { name: "Veggie", desc: "Base de arroz shari, palta, pepinos, zanahoria, mango, queso philadelphia con salsa teriyaki.", price: 21500 },
        ],
      },
      {
        title: "Tiraditos",
        items: [
          { name: "Salmón", desc: "Láminas de salmón bañadas en salsa maracuyá con batata frita.", price: 34200 },
          { name: "Acevichado", desc: "Láminas de pesca blanca con salsa acevichada, palta, camote con hilos de batata y ají amarillo.", price: 30300 },
        ],
      },
    ],
  },
  {
    id: "celiacos-kids",
    label: "Sin TACC y kids",
    title: "Menú apto celíacos y menú kids",
    groups: [
      {
        title: "Apto celíacos · Platos",
        note: "Productos Sintaxis® en empaque individual cerrado.",
        items: [
          { name: "Tarta de jamón y queso", desc: "Clásica tarta de jamón y queso.", price: 24900 },
          { name: "Tarta de puerro", desc: "Tarta de puerro de elaboración artesanal.", price: 24900 },
          { name: "Tarta de calabaza y queso", desc: "Tarta de elaboración artesanal.", price: 24900 },
          { name: "Ravioles de jamón y queso", desc: "Con salsa rosa.", price: 31000 },
          { name: "Suprema napolitana", desc: "Con papas al horno.", price: 31000 },
          { name: "Bondiola en salsa de oporto y naranja", desc: "Con calabazas asadas.", price: 31000 },
        ],
      },
      {
        title: "Apto celíacos · Postres",
        items: [
          { name: "Crumble de manzana", desc: "Manzanas horneadas con crocante de manteca.", price: 12700 },
          { name: "Tiramisú", price: 12700 },
          { name: "Brownie", desc: "Con dulce y crema.", price: 12700 },
        ],
      },
      {
        title: "Menú kids",
        note: "Incluye agua o gaseosa y una bocha de helado a elección.",
        items: [
          { name: "Hamburguesa con cheddar", desc: "Hamburguesa con queso cheddar, acompañada de papas fritas.", price: 25200 },
          { name: "Milanesa de ternera", desc: "Milanesa de ternera con papas fritas o puré.", price: 25200 },
          { name: "Tallarines", desc: "Pasta fresca con salsa pomodoro o crema.", price: 25200 },
        ],
      },
    ],
  },
  {
    id: "lo-dulce",
    label: "Lo dulce",
    title: "Lo dulce",
    groups: [
      {
        items: [
          { name: "Apple crumble", desc: "Manzanas horneadas con crocante de manteca, acompañado de helado de crema americana.", price: 15200 },
          { name: "Flan casero", desc: "Flan tradicional servido con dulce de leche o mixto.", price: 12100 },
          { name: "Brownie tibio", desc: "Brownie de chocolate, acompañado de helado de crema americana y frutos rojos.", price: 16000 },
          { name: "Ensalada de frutas", desc: "Frutas frescas de estación con helado de crema americana.", price: 15500 },
          { name: "Helado (2 bochas)", desc: "Dos bochas de helado artesanal. Sabores: chocolate, frutilla, dulce de leche o crema americana.", price: 15200 },
          { name: "Matilda", desc: "Torta de intenso chocolate con generosas capas de crema de chocolate.", price: 16000 },
          { name: "Cheesecake de frutos rojos", desc: "Base crocante de galletitas y suave crema de queso, coronada con una irresistible cobertura de frutos rojos.", price: 15000 },
          { name: "Torta banana split", desc: "Bizcochuelo húmedo con trocitos de banana caramelizada, acompañado de una irresistible cobertura de dulce de leche y chocolate.", price: 16000 },
          { name: "Charlotte de frutilla", desc: "Vainillas artesanales rellenas de delicada mousse de frutillas naturales, coronadas con ganache de chocolate blanco.", price: 12000 },
          { name: "Tiramisú", desc: "Vainillas artesanales humedecidas en licor de café, con cremosa mascarpone casera y un delicado toque de cacao amargo.", price: 15000 },
        ],
      },
    ],
  },
  {
    id: "bebidas",
    label: "Bebidas",
    title: "Bebidas",
    intro: "Bebidas para acompañar cada momento del día. Desde un café por la mañana hasta una limonada fresca o una cerveza al atardecer.",
    groups: [
      {
        title: "Aguas",
        items: [
          { name: "Agua sin gas", price: 5800 },
          { name: "Agua con gas", price: 5800 },
          { name: "Agua saborizada Aquarius", desc: "Pera, manzana o pomelo.", price: 5800 },
        ],
      },
      {
        title: "Gaseosas",
        items: [
          { name: "Coca Cola", price: 5800 },
          { name: "Coca Cola Zero", price: 5800 },
          { name: "Sprite", price: 5800 },
          { name: "Sprite Zero", price: 5800 },
          { name: "Tónica", price: 5800 },
        ],
      },
      {
        title: "Jugos y licuados",
        items: [
          { name: "Jugo de naranja", price: 7800 },
          { name: "Limonada clásica", price: 7800 },
          { name: "Limonada con menta y jengibre", price: 8100 },
          { name: "Limonada con menta, jengibre y maracuyá", price: 9000 },
          { name: "Limonada de frutos rojos", price: 9000 },
          { name: "Pomelada", price: 7800 },
          { name: "Pomelada con menta y jengibre", price: 7800 },
          { name: "Frutilla o banana", desc: "Opcional agua o leche.", price: 8600 },
        ],
      },
      {
        title: "Cervezas",
        items: [
          { name: "Heineken 0.0", price: 9500 },
          { name: "Heineken", price: 9500 },
          { name: "Imperial variedad", price: 7800 },
          { name: "Imperial 0.0", price: 7800 },
        ],
      },
      {
        title: "Energizantes",
        items: [{ name: "Red Bull", price: 5300 }],
      },
    ],
  },
  {
    id: "cafe",
    label: "Café",
    title: "Cafetería y café de especialidad",
    groups: [
      {
        title: "Cafetería · Nespresso",
        items: [
          { name: "Espresso", desc: "Opcional cortado.", price: 5000 },
          { name: "Americano", price: 5000 },
          { name: "Lágrima", desc: "Jarrito o doble.", price: 5000 },
          { name: "Macchiato", price: 5000 },
          { name: "Café doble", desc: "Opcional cortado.", price: 6600 },
          { name: "Latte", price: 6600 },
          { name: "Capuccino", price: 6600 },
          { name: "Capuccino italiano", price: 7500 },
          { name: "Flat white", price: 6600 },
          { name: "Submarino", price: 7000 },
          { name: "Té", desc: "Opcional frío.", price: 5000 },
          { name: "Adicional leche de almendras o crema", price: 1100 },
        ],
      },
      {
        title: "Café de especialidad",
        items: [
          { name: "Capuccino al cioccolato", desc: "Café, leche, syrup de chocolate, espuma de leche y chocolate rallado.", price: 7400 },
          { name: "Iced coffee", desc: "Café con rocas de hielo y syrup de vainilla.", price: 6600 },
          { name: "Iced latte", desc: "Café con rocas de hielo, syrup de vainilla y leche.", price: 7400 },
          { name: "Frappuchino", desc: "Café, leche, crema batida y topping de chocolate.", price: 8200 },
          { name: "Frappuchino de dulce de leche", desc: "Café, leche, dulce de leche y crema batida.", price: 8200 },
        ],
      },
    ],
  },
  {
    id: "merienda",
    label: "Merienda",
    title: "Merienda",
    groups: [
      {
        items: [
          { name: "Medialunas de manteca x2", desc: "Medialunas artesanales de manteca, recién horneadas.", price: 4900 },
          { name: "Medialunas de jamón y queso x2", desc: "Medialunas rellenas con jamón y queso fundido.", price: 13200 },
          { name: "Avocado toast", desc: "Pan de campo tostado con queso crema, palta, huevos revueltos y mix de semillas.", price: 12700 },
          { name: "Baguette de jamón crudo", desc: "Baguette con manteca, jamón crudo, rúcula fresca y queso tybo.", price: 13200 },
          { name: "Sándwich de pan árabe", desc: "En pan árabe con jamón y queso.", price: 12200 },
          { name: "Tostadas de campo", desc: "Pan de campo tostado con queso crema o manteca, acompañado de mermelada de estación.", price: 11600 },
          { name: "Yogur griego", desc: "Yogur griego con granola artesanal y frutos rojos frescos.", price: 10800 },
        ],
      },
      {
        title: "Para compartir",
        items: [
          {
            name: "Té Quincha (para dos)",
            desc: "Una propuesta para compartir de a dos que combina pastelería artesanal y cafetería de especialidad.",
            includes: ["Scon de queso", "Medialunas de jamón y queso", "Budín a elección", "Alfajor de maicena", "Rogel", "Barrita de chocolate crocante", "Torta Balcarce", "Dos infusiones a elección (té o café)"],
            price: 43100,
          },
          {
            name: "Té Kids",
            desc: "Una merienda pensada especialmente para los más chicos.",
            includes: ["Muffin de vainilla", "Brownie", "Alfajor de maicena", "Dos bebidas a elección (jugo o chocolatada)"],
            price: 30900,
          },
        ],
      },
    ],
  },
];

export function formatPrice(n: number) {
  return "$" + String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}
