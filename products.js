// ЭТО ГЛАВНЫЙ ФАЙЛ, КОТОРЫЙ ТЫ БУДЕШЬ МЕНЯТЬ
const SHOP = {
  name: "UNITEDBYWAR",
  currency: "zł",
  telegram: "@unitedbywar"          // твой ник в Telegram без @, например "mybrand"
};

// name   - название по-русски, nameEn - по-английски
// desc / descEn - описание (можно не писать)
// color  - цвет вещи на гоблине
// video  - видео вращения, например "images/tee-1/spin.mp4"
// frames - или количество фото 01.jpg, 02.jpg ... (например 24)
// print  - принт на груди гоблина, например "images/tee-1/print.png"
const PRODUCTS = [
  { id:"tee-1", cat:"tee", name:"Футболка «Пепел»", nameEn:"“Ash” T-shirt",   price:420, color:"#26262b", sizes:"S M L XL", video:"", frames:0, print:"" },
  { id:"tee-2", cat:"tee", name:"Футболка «Кость»", nameEn:"“Bone” T-shirt",   price:420, color:"#e6dcc3", sizes:"S M L XL", video:"", frames:0, print:"" },
  { id:"tee-3", cat:"tee", name:"Футболка «Кровь»", nameEn:"“Blood” T-shirt",   price:420, color:"#8c1c1c", sizes:"S M L XL", video:"", frames:0, print:"" },
  { id:"tee-4", cat:"tee", name:"Футболка «Мана»", nameEn:"“Mana” T-shirt",    price:420, color:"#1f4fa8", sizes:"S M L XL", video:"", frames:0, print:"" },
  { id:"tee-5", cat:"tee", name:"Футболка «Топь»", nameEn:"“Mire” T-shirt",    price:420, color:"#46552b", sizes:"S M L XL", video:"", frames:0, print:"" },
  { id:"tee-6", cat:"tee", name:"Футболка «Порча»", nameEn:"“Curse” T-shirt",   price:420, color:"#55287a", sizes:"S M L XL", video:"", frames:0, print:"" },

  { id:"hoodie-1", cat:"hoodie", name:"Худи «Ночь»", nameEn:"“Night” Hoodie",    price:420, color:"#17171c", sizes:"M L XL", video:"", frames:0, print:"" },
  { id:"hoodie-2", cat:"hoodie", name:"Худи «Туман»", nameEn:"“Mist” Hoodie",   price:420, color:"#77787f", sizes:"M L XL", video:"", frames:0, print:"" },
  { id:"hoodie-3", cat:"hoodie", name:"Худи «Пламя»", nameEn:"“Flame” Hoodie",   price:420, color:"#c4561a", sizes:"M L XL", video:"", frames:0, print:"" },

  { id:"pants-1", cat:"pants", name:"Штаны «Карго»", nameEn:"“Cargo” Pants",    price:420, color:"#4b4a32", sizes:"S M L", video:"", frames:0 },
  { id:"pants-2", cat:"pants", name:"Джинсы «Шахта»", nameEn:"“Mine” Jeans",   price:420, color:"#2b4468", sizes:"S M L", video:"", frames:0 },
  { id:"pants-3", cat:"pants", name:"Штаны «Уголь»", nameEn:"“Coal” Pants",    price:420, color:"#202024", sizes:"S M L", video:"", frames:0 },

  { id:"hat-1", cat:"hat", type:"cap",    name:"Кепка «Рейд»", nameEn:"“Raid” Cap",   price:420,  color:"#8c1c1c", sizes:"one size", video:"", frames:0 },
  { id:"hat-2", cat:"hat", type:"beanie", name:"Шапка «Мороз»", nameEn:"“Frost” Beanie",  price:420,  color:"#1f4fa8", sizes:"one size", video:"", frames:0 },
  { id:"hat-3", cat:"hat", type:"bucket", name:"Панама «Болото»", nameEn:"“Swamp” Bucket Hat",price:420, color:"#46552b", sizes:"one size", video:"", frames:0 },

  { id:"acc-1", cat:"acc", type:"glasses", name:"Очки «Ювелир»", nameEn:"“Jeweler” Glasses",  price:420,  color:"#111114", sizes:"one size", video:"", frames:0 },
  { id:"acc-2", cat:"acc", type:"chain",   name:"Цепь «Тяжесть»", nameEn:"“Heavy” Chain", price:420, color:"#c9ced6", sizes:"one size", video:"", frames:0 },
  { id:"acc-3", cat:"acc", type:"bag",     name:"Сумка «Добыча»", nameEn:"“Loot” Bag", price:420, color:"#5a3a22", sizes:"one size", video:"", frames:0 }
];
