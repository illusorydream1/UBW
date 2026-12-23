// ВСЕ ТЕКСТЫ САЙТА НА ДВУХ ЯЗЫКАХ
const DEFAULT_LANG = "en";   // какой язык видит новый посетитель: "en" или "ru"

const TEXT = {
  en: {
    shop:"Goblin Shop", outfit:"Your outfit", total:"Total:", order:"Order", clear:"Remove all", bags:"Bags",
    spinHere:"Item photo spins here", hover:"Hover over an item", hint:"Hover to try on. Click to wear or take off.",
    cat:{ tee:"T-shirt", hoodie:"Hoodie", pants:"Pants", hat:"Hat", acc:"Accessory" },
    bag:{ tee:"T-shirt Bag", hoodie:"Hoodie Bag", pants:"Pants Bag", hat:"Hat Bag", acc:"Trinket Chest" },
    flavor:{ tee:"Woven at dusk. Smells of campfire smoke.", hoodie:"The hood hides you from guards and awkward questions.",
      pants:"Survived three dungeons and one troll wedding.", hat:"Keeps your head warm and your secrets safe.", acc:"A trinket a goblin would sell his family for." },
    say:{ tee:"Hmm... looks good on me!", hoodie:"Check out these guns!", pants:"Fits like a glove!", hat:"The crown can wait.", acc:"Approved!" },
    close:"Close", toggle:"Open or close", sizes:"Sizes", equip:"Equip: the goblin approves.", price:"Price:",
    soon:"Real item photo coming soon", empty:"empty", needItem:"Put at least one item on the goblin first.",
    noOrder:"Ordering is not available yet. Please check back soon.", want:"I want to order:", sum:"Total:"
  },
  ru: {
    shop:"Гоблинская Лавка", outfit:"Твой комплект", total:"Итого:", order:"Заказать", clear:"Снять всё", bags:"Сумки",
    spinHere:"Здесь крутится фото вещи", hover:"Наведи на вещь", hint:"Наведи, чтобы примерить. Нажми, чтобы надеть или снять.",
    cat:{ tee:"Футболка", hoodie:"Худи", pants:"Штаны", hat:"Шапка", acc:"Аксессуар" },
    bag:{ tee:"Сумка футболок", hoodie:"Сумка худи", pants:"Сумка штанов", hat:"Сумка шапок", acc:"Сундучок" },
    flavor:{ tee:"Соткана в сумерках. Пахнет дымом костра.", hoodie:"Капюшон скрывает лицо от стражи и лишних вопросов.",
      pants:"Пережили три подземелья и одну свадьбу троллей.", hat:"Голова в тепле, тайны при себе.", acc:"Мелочь, за которую гоблин продал бы родню." },
    say:{ tee:"Хм-м... а мне идёт!", hoodie:"Зацени бицуху!", pants:"Сидят как влитые!", hat:"Корона подождёт.", acc:"Одобряю!" },
    close:"Закрыть", toggle:"Открыть или закрыть", sizes:"Размеры", equip:"При надевании: гоблин одобряет.", price:"Цена:",
    soon:"Тут будет настоящее фото вещи", empty:"пусто", needItem:"Сначала надень на гоблина хотя бы одну вещь.",
    noOrder:"Приём заказов пока не настроен. Загляни позже.", want:"Хочу заказать:", sum:"Итого:"
  }
};

let LANG = DEFAULT_LANG;
try { const saved = localStorage.getItem("lang"); if (TEXT[saved]) LANG = saved; } catch (e) {}
const t = () => TEXT[LANG];
