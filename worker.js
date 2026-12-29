// ============================================================
//  FACTORY DEFENSE — Cloudflare Worker + Supabase REST API
//  Контент по opgame.txt
// ============================================================

const TILE = 16;
const TICK_MS = 500;
const SAFE_ZONE_RADIUS = 160;
const BASE_MIN_DIST = 1200;
const BASE_MAX_DIST = 3000;
const VIEW_RADIUS = 450;
const PLAYER_MAX_HP = 100;
const MAX_STEP_PER_SYNC = 120;
const UNDERGROUND_DISTANCE = 5;
const MAX_WIRE_TILES = 16;

const CHUNK_TILES = 64;
const CHUNK_PX = CHUNK_TILES * TILE;
const INITIAL_RADIUS_TILES = 400;
const INITIAL_RADIUS_CHUNKS = Math.ceil(INITIAL_RADIUS_TILES / CHUNK_TILES);
const LAZY_RADIUS_CHUNKS = 1;

const CONVEYOR_MIN_GAP = 0.25;
const DIR_VEC = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // N, E, S, W

const ITEMS = {
  chugunid_ore:    { id: 'chugunid_ore',    name: 'Чугунидовая руда',    price: 5,   color: '#8a7a6a' },
  branzoviy_ore:   { id: 'branzoviy_ore',   name: 'Бранзовиевая руда',   price: 8,   color: '#b87333' },
  kvaribid:        { id: 'kvaribid',        name: 'Кварибид',            price: 20,  color: '#7dd3fc' },
  elertsiy:        { id: 'elertsiy',        name: 'Элерций',             price: 30,  color: '#c084fc' },
  triziviy:        { id: 'triziviy',        name: 'Тризивий',            price: 100, color: '#f0abfc' },
  rizanid:         { id: 'rizanid',         name: 'Ризанид (необраб.)',  price: 25,  color: '#f87171' },
  solan:           { id: 'solan',           name: 'Солан',               price: 15,  color: '#fde047' },
  spiranid:        { id: 'spiranid',        name: 'Спиранид',            price: 10,  color: '#22c55e' },
  khladizin:       { id: 'khladizin',       name: 'Хладизин',            price: 40,  color: '#38bdf8' },
  kvantocirid_gas: { id: 'kvantocirid_gas', name: 'Квантоцирид (газ)',   price: 150, color: '#a78bfa' },
  kvantocirid_conc:{ id: 'kvantocirid_conc',name: 'Конц. квантоцирид',   price: 300, color: '#8b5cf6' },
  chugunid_ingot:  { id: 'chugunid_ingot',  name: 'Чугунидовый слиток',  price: 15,  color: '#9ca3af' },
  branzoviy_ingot: { id: 'branzoviy_ingot', name: 'Бранзовиевый слиток', price: 25,  color: '#d97706' },
  hardened_ingot:  { id: 'hardened_ingot',  name: 'Закалённый слиток',   price: 60,  color: '#e5e7eb' },
  empty_board:     { id: 'empty_board',     name: 'Пустая плата',        price: 50,  color: '#22c55e' },
  branzoviy_wire:  { id: 'branzoviy_wire',  name: 'Бранзовиевый провод', price: 40,  color: '#f59e0b' },
  microchip:       { id: 'microchip',       name: 'Микросхема',          price: 150, color: '#10b981' },
  khladizin_barrel:{ id: 'khladizin_barrel',name: 'Бочка с хладизином',  price: 100, color: '#0ea5e9' },
  bolt:            { id: 'bolt',            name: 'Болт',                price: 10,  color: '#a1a1aa' },
  carcass:         { id: 'carcass',         name: 'Каркас',              price: 35,  color: '#71717a' },
  triziviy_rod:    { id: 'triziviy_rod',    name: 'Тризивиевый стержень',price: 400, color: '#d946ef' },
  accumulator:     { id: 'accumulator',     name: 'Аккумулятор',         price: 80,  color: '#facc15' },
  solar_cell:      { id: 'solar_cell',      name: 'Солнечная ячейка',    price: 90,  color: '#fde68a' },
  kvantocirid_can: { id: 'kvantocirid_can', name: 'Канистра конц. квантоцирида', price: 300, color: '#7c3aed' },
  kvaribid_case:   { id: 'kvaribid_case',   name: 'Кварибидный корпус',  price: 60,  color: '#67e8f9' },
  triziviy_cap:    { id: 'triziviy_cap',    name: 'Тризивиевый конденсатор', price: 250, color: '#c026d3' },
  branzoviy_trap:  { id: 'branzoviy_trap',  name: 'Бранзовиевая ловушка',price: 350, color: '#f97316' },
  chugunid_can:    { id: 'chugunid_can',    name: 'Чугунидовая канистра',price: 30,  color: '#6b7280' },
  khladizin_chamber:{id: 'khladizin_chamber',name:'Хладизиновая камера', price: 200, color: '#0284c7' },
  rizanid_powder:  { id: 'rizanid_powder',  name: 'Ризанидный порошок',  price: 60,  color: '#ef4444' },
  autogun_ammo:    { id: 'autogun_ammo',    name: 'Патрон автопушки',    price: 30,  color: '#fb923c' },
  turret_ammo:     { id: 'turret_ammo',     name: 'Патрон турели',       price: 45,  color: '#f97316' },
  bomb:            { id: 'bomb',            name: 'Бомба',               price: 80,  color: '#dc2626' },
  railgun_ammo:    { id: 'railgun_ammo',    name: 'Патрон рельсотрона',  price: 90,  color: '#a5b4fc' },
  solan_plate:     { id: 'solan_plate',     name: 'Пластина солана',     price: 30,  color: '#fef08a' },
  optical_lens:    { id: 'optical_lens',    name: 'Оптическая линза',    price: 200, color: '#93c5fd' },
  high_container:  { id: 'high_container',  name: 'Высокозащищённый контейнер', price: 250, color: '#4b5563' },
};

const ORES = [
  { id: 'chugunid',  itemId: 'chugunid_ore',  rarity: 1.0,  minAmount: 50, maxAmount: 200, minVeinSize: 3, maxVeinSize: 8, color: '#8a7a6a' },
  { id: 'branzoviy', itemId: 'branzoviy_ore', rarity: 0.8,  minAmount: 40, maxAmount: 150, minVeinSize: 3, maxVeinSize: 6, color: '#b87333' },
  { id: 'kvaribid',  itemId: 'kvaribid',      rarity: 0.4,  minAmount: 20, maxAmount: 80,  minVeinSize: 2, maxVeinSize: 4, color: '#7dd3fc' },
  { id: 'elertsiy',  itemId: 'elertsiy',      rarity: 0.3,  minAmount: 15, maxAmount: 60,  minVeinSize: 2, maxVeinSize: 4, color: '#c084fc' },
  { id: 'triziviy',  itemId: 'triziviy',      rarity: 0.1,  minAmount: 5,  maxAmount: 30,  minVeinSize: 1, maxVeinSize: 3, color: '#f0abfc' },
  { id: 'rizanid',   itemId: 'rizanid',       rarity: 0.25, minAmount: 10, maxAmount: 50,  minVeinSize: 2, maxVeinSize: 4, color: '#f87171' },
  { id: 'solan',     itemId: 'solan',         rarity: 0.35, minAmount: 20, maxAmount: 70,  minVeinSize: 2, maxVeinSize: 5, color: '#fde047' },
  { id: 'spiranid',  itemId: 'spiranid',      rarity: 0.12, minAmount: 300,maxAmount: 800, minVeinSize: 4, maxVeinSize: 10, color: '#22c55e', isLiquid: true },
  { id: 'khladizin', itemId: 'khladizin',     rarity: 0.05, minAmount: 200,maxAmount: 600, minVeinSize: 3, maxVeinSize: 8,  color: '#38bdf8', isLiquid: true },
];

const BUILDINGS = {
  core: { id: 'core', name: 'Ядро', category: 'core', size: [2, 2], hp: 1000, cost: {}, sprite: 'core', animated: true },

  power_pole: {
    id: 'power_pole', name: 'Опора ЛЭП', category: 'power', size: [1, 1], hp: 150,
    cost: { chugunid_ore: 2, branzoviy_ore: 2 }, sprite: 'power_pole', powerType: 'pole', poleRadius: 4,
  },
  power_pole_improved: {
    id: 'power_pole_improved', name: 'Улучш. ЛЭП', category: 'power', size: [1, 1], hp: 250,
    cost: { chugunid_ingot: 5, bolt: 3, branzoviy_wire: 3 }, sprite: 'power_pole_improved', powerType: 'pole', poleRadius: 7,
  },
  switch: {
    id: 'switch', name: 'Переключатель', category: 'power', size: [1, 1], hp: 100,
    cost: { chugunid_ingot: 3, branzoviy_wire: 2 }, sprite: 'switch', powerType: 'switch', poleRadius: 1,
  },
  energy_monitor: {
    id: 'energy_monitor', name: 'Монитор энергии', category: 'power', size: [1, 1], hp: 100,
    cost: { carcass: 1, branzoviy_ingot: 2 }, sprite: 'energy_monitor', powerType: 'monitor',
  },
  battery_small: {
    id: 'battery_small', name: 'Батарея (малая)', category: 'power', size: [1, 1], hp: 150,
    cost: { accumulator: 1, branzoviy_wire: 2 }, sprite: 'battery_small', powerType: 'battery', capacity: 200,
  },
  battery_large: {
    id: 'battery_large', name: 'Батарея (большая)', category: 'power', size: [2, 2], hp: 300,
    cost: { accumulator: 4, microchip: 2, chugunid_ingot: 5 }, sprite: 'battery_large', powerType: 'battery', capacity: 1000,
  },
  solar_panel: {
    id: 'solar_panel', name: 'Солнечная панель', category: 'power', size: [2, 2], hp: 200,
    cost: { solar_cell: 2, branzoviy_wire: 2 }, sprite: 'solar_panel', powerType: 'generator', powerOutput: 5,
  },
  generator_spiranid: {
    id: 'generator_spiranid', name: 'Генератор на ЖТ', category: 'power', size: [1, 1], hp: 150,
    cost: { chugunid_ore: 5, branzoviy_ore: 5 }, sprite: 'generator_spiranid',
    powerType: 'generator', powerOutput: 20, fuelFluid: 'spiranid', fuelRate: 0.2,
  },
  reactor: {
    id: 'reactor', name: 'Тризивиевый реактор', category: 'power', size: [4, 4], hp: 1000,
    cost: { khladizin_chamber: 4, bolt: 10, hardened_ingot: 20, microchip: 5 }, sprite: 'reactor',
    powerType: 'generator', powerOutput: 100, fuelItem: 'triziviy_rod', fuelItemRate: 0.05,
    coolantFluid: 'khladizin', coolantRate: 0.2, explosive: true,
  },

  smelter: {
    id: 'smelter', name: 'Плавильня', category: 'factory', size: [2, 2], hp: 200,
    cost: { chugunid_ore: 10, branzoviy_ore: 10 }, sprite: 'smelter', autoRecipe: true,
    recipes: [
      { id: 'chugunid', name: 'Чугунид', inputs: { chugunid_ore: 1 }, outputs: { chugunid_ingot: 1 }, time: 20 },
      { id: 'branzoviy', name: 'Бранзовий', inputs: { branzoviy_ore: 1 }, outputs: { branzoviy_ingot: 1 }, time: 20 },
    ],
  },
  former: {
    id: 'former', name: 'Формовочная', category: 'factory', size: [2, 2], hp: 200,
    cost: { chugunid_ingot: 10 }, sprite: 'former', powerNeed: 5, selectableRecipes: true,
    recipes: [
      { id: 'chugunid_can', name: 'Чугунидовая канистра', inputs: { chugunid_ingot: 1 }, outputs: { chugunid_can: 1 }, time: 25 },
      { id: 'bolt', name: 'Болт', inputs: { chugunid_ingot: 1 }, outputs: { bolt: 2 }, time: 20 },
      { id: 'empty_board', name: 'Пустая плата', inputs: { kvaribid: 1 }, outputs: { empty_board: 1 }, time: 25 },
      { id: 'branzoviy_wire', name: 'Бранзовиевый провод', inputs: { branzoviy_ingot: 1 }, outputs: { branzoviy_wire: 2 }, time: 20 },
      { id: 'kvaribid_case', name: 'Кварибидный корпус', inputs: { kvaribid: 2 }, outputs: { kvaribid_case: 1 }, time: 30 },
    ],
  },
  ammo_factory: {
    id: 'ammo_factory', name: 'Патронный фабрикатор', category: 'factory', size: [2, 2], hp: 250,
    cost: { microchip: 2, chugunid_ingot: 10 }, sprite: 'ammo_factory', powerNeed: 5, selectableRecipes: true,
    recipes: [
      { id: 'autogun_ammo', name: 'Патрон автопушки', inputs: { chugunid_ingot: 1, rizanid_powder: 1 }, outputs: { autogun_ammo: 2 }, time: 25 },
      { id: 'turret_ammo', name: 'Патрон турели', inputs: { branzoviy_ingot: 1, rizanid_powder: 1 }, outputs: { turret_ammo: 2 }, time: 25 },
      { id: 'bomb', name: 'Бомба', inputs: { carcass: 1, rizanid_powder: 1 }, outputs: { bomb: 1 }, time: 35 },
      { id: 'railgun_ammo', name: 'Патрон рельсотрона', inputs: { chugunid_ingot: 1, branzoviy_ingot: 1 }, outputs: { railgun_ammo: 1 }, time: 30 },
    ],
  },
  solan_slicer: {
    id: 'solan_slicer', name: 'Слайсер солана', category: 'factory', size: [2, 2], hp: 200,
    cost: { carcass: 2, bolt: 5, chugunid_ingot: 5 }, sprite: 'solan_slicer', powerNeed: 5,
    recipe: { id: 'solan_plate', name: 'Пластина солана', inputs: { solan: 1 }, outputs: { solan_plate: 2 }, time: 20 },
  },
  khladizin_compressor: {
    id: 'khladizin_compressor', name: 'Хладизиновый компрессор', category: 'factory', size: [2, 2], hp: 250,
    cost: { chugunid_ingot: 10, branzoviy_ingot: 5, kvaribid_case: 2 }, sprite: 'khladizin_compressor', powerNeed: 5,
    recipe: { id: 'khladizin_barrel', name: 'Бочка с хладизином', inputs: { chugunid_can: 1 }, liquidInput: { fluid: 'khladizin', amount: 1 }, outputs: { khladizin_barrel: 1 }, time: 30 },
  },
  atmospheric_collector: {
    id: 'atmospheric_collector', name: 'Атмосферный коллектор', category: 'factory', size: [3, 3], hp: 400,
    cost: { hardened_ingot: 10, microchip: 3, branzoviy_wire: 5, khladizin_barrel: 2 }, sprite: 'atmospheric_collector', powerNeed: 10,
    recipe: { id: 'kvantocirid_gas', name: 'Квантоцирид (газ)', inputs: {}, liquidOutput: { fluid: 'kvantocirid_gas', amount: 1 }, time: 4 },
  },
  compensator: {
    id: 'compensator', name: 'Квантоциридный компенсатор', category: 'factory', size: [3, 3], hp: 400,
    cost: { hardened_ingot: 10, carcass: 2, bolt: 5 }, sprite: 'compensator', powerNeed: 10,
    recipe: { id: 'kvantocirid_conc', name: 'Конц. квантоцирид', inputs: {}, liquidInput: { fluid: 'kvantocirid_gas', amount: 2 }, liquidOutput: { fluid: 'kvantocirid_conc', amount: 1 }, time: 10 },
  },
  rod_former: {
    id: 'rod_former', name: 'Формовщик стержней', category: 'factory', size: [3, 3], hp: 400,
    cost: { khladizin_chamber: 2, chugunid_ingot: 10, branzoviy_ingot: 5, microchip: 3 }, sprite: 'rod_former', powerNeed: 10,
    recipe: { id: 'triziviy_rod', name: 'Тризивиевый стержень', inputs: { triziviy: 1, khladizin_barrel: 1 }, outputs: { triziviy_rod: 1 }, time: 60 },
  },
  rizanid_analyzer: {
    id: 'rizanid_analyzer', name: 'Анализатор ризанида', category: 'factory', size: [2, 2], hp: 200,
    cost: { chugunid_ingot: 5, kvaribid_case: 2 }, sprite: 'rizanid_analyzer', powerNeed: 5,
    recipe: { id: 'rizanid_powder', name: 'Ризанидный порошок', inputs: { rizanid: 1 }, outputs: { rizanid_powder: 1 }, time: 25 },
  },
  optical_lens_plant: {
    id: 'optical_lens_plant', name: 'Завод оптических линз', category: 'factory', size: [2, 2], hp: 250,
    cost: { hardened_ingot: 10, bolt: 5, carcass: 3, microchip: 3 }, sprite: 'optical_lens_plant', powerNeed: 10,
    recipe: { id: 'optical_lens', name: 'Оптическая линза', inputs: { triziviy_rod: 1, kvaribid_case: 1 }, outputs: { optical_lens: 1 }, time: 50 },
  },
  kvantocirid_extractor: {
    id: 'kvantocirid_extractor', name: 'Квантоциридный экстрактор', category: 'factory', size: [4, 4], hp: 800,
    cost: { hardened_ingot: 20, bolt: 10, carcass: 5, branzoviy_wire: 10, kvaribid_case: 5, triziviy_rod: 1, microchip: 5, optical_lens: 2 },
    sprite: 'kvantocirid_extractor', powerNeed: 20,
    recipe: { id: 'kvantocirid_conc', name: 'Конц. квантоцирид (добыча)', inputs: { high_container: 1 }, liquidOutput: { fluid: 'kvantocirid_conc', amount: 2 }, time: 40 },
  },
  constructor: {
    id: 'constructor', name: 'Конструктор', category: 'factory', size: [3, 3], hp: 400,
    cost: { chugunid_ingot: 10, branzoviy_wire: 5 }, sprite: 'constructor', powerNeed: 5, selectableRecipes: true,
    recipes: [
      { id: 'hardened_ingot', name: 'Закалённый слиток', inputs: { chugunid_ingot: 1 }, liquidInput: { fluid: 'khladizin', amount: 1 }, outputs: { hardened_ingot: 1 }, time: 30 },
      { id: 'microchip', name: 'Микросхема', inputs: { empty_board: 1, branzoviy_ingot: 1 }, outputs: { microchip: 1 }, time: 35 },
      { id: 'carcass', name: 'Каркас', inputs: { chugunid_ingot: 1, bolt: 2 }, outputs: { carcass: 1 }, time: 30 },
      { id: 'accumulator', name: 'Аккумулятор', inputs: { elertsiy: 1, chugunid_ingot: 1, branzoviy_wire: 1 }, outputs: { accumulator: 1 }, time: 40 },
      { id: 'solar_cell', name: 'Солнечная ячейка', inputs: { branzoviy_ingot: 1, solan_plate: 1 }, outputs: { solar_cell: 1 }, time: 35 },
      { id: 'kvantocirid_can', name: 'Канистра конц. квантоцирида', inputs: { chugunid_can: 1 }, liquidInput: { fluid: 'kvantocirid_conc', amount: 1 }, outputs: { kvantocirid_can: 1 }, time: 35 },
      { id: 'triziviy_cap', name: 'Тризивиевый конденсатор', inputs: { triziviy: 1, microchip: 1 }, outputs: { triziviy_cap: 1 }, time: 45 },
      { id: 'branzoviy_trap', name: 'Бранзовиевая ловушка', inputs: { triziviy_cap: 1, branzoviy_ingot: 1 }, outputs: { branzoviy_trap: 1 }, time: 50 },
      { id: 'khladizin_chamber', name: 'Хладизиновая камера', inputs: { khladizin_barrel: 1, kvaribid_case: 1 }, outputs: { khladizin_chamber: 1 }, time: 40 },
      { id: 'high_container', name: 'Высокозащищённый контейнер', inputs: { hardened_ingot: 2, kvaribid_case: 1, microchip: 1 }, outputs: { high_container: 1 }, time: 50 },
    ],
  },

  mechanical_miner: {
    id: 'mechanical_miner', name: 'Механический бур', category: 'miner', size: [1, 1], hp: 100,
    cost: { chugunid_ingot: 5 }, sprite: 'mechanical_miner', miningRate: 0.5,
  },
  electric_miner: {
    id: 'electric_miner', name: 'Электрический бур', category: 'miner', size: [2, 2], hp: 200,
    cost: { chugunid_ingot: 10, microchip: 2 }, sprite: 'electric_miner', miningRate: 1.5, powerNeed: 10,
  },
  rock_extractor: {
    id: 'rock_extractor', name: 'Экстрактор породы', category: 'miner', size: [3, 3], hp: 400,
    cost: { hardened_ingot: 10, kvaribid_case: 3, carcass: 3, bolt: 5, microchip: 3 },
    sprite: 'rock_extractor', miningRate: 4, powerNeed: 20, consumesItem: 'rizanid_powder', consumeRate: 0.1,
  },

  conveyor_basic: {
    id: 'conveyor_basic', name: 'Конвейер', category: 'conveyor', size: [1, 1], hp: 50,
    cost: { chugunid_ore: 1 }, sprite: 'conveyor_basic', directional: true, conveyorSpeed: 1,
  },
  conveyor_improved: {
    id: 'conveyor_improved', name: 'Улучш. конвейер', category: 'conveyor', size: [1, 1], hp: 70,
    cost: { chugunid_ingot: 2, bolt: 1, branzoviy_wire: 1 }, sprite: 'conveyor_improved', directional: true, conveyorSpeed: 2,
  },
  conveyor_underground: {
    id: 'conveyor_underground', name: 'Конвейерный переход', category: 'conveyor', size: [1, 1], hp: 60,
    cost: { chugunid_ore: 2 }, sprite: 'conveyor_underground', directional: true, conveyorSpeed: 1,
  },
  conveyor_splitter: {
    id: 'conveyor_splitter', name: 'Разделитель', category: 'conveyor', size: [1, 1], hp: 60,
    cost: { chugunid_ore: 2 }, sprite: 'conveyor_splitter', directional: true, conveyorSpeed: 1,
  },
  conveyor_merger: {
    id: 'conveyor_merger', name: 'Соединитель', category: 'conveyor', size: [1, 1], hp: 60,
    cost: { chugunid_ore: 2 }, sprite: 'conveyor_merger', directional: true, conveyorSpeed: 1,
  },

  pipe_basic: {
    id: 'pipe_basic', name: 'Труба', category: 'pipe', size: [1, 1], hp: 50,
    cost: { chugunid_ore: 1 }, sprite: 'pipe_basic', fluidNode: true, fluidCapacity: 100, fluidSpeed: 1,
  },
  pipe_improved: {
    id: 'pipe_improved', name: 'Улучш. труба', category: 'pipe', size: [1, 1], hp: 70,
    cost: { chugunid_ingot: 2, bolt: 1, branzoviy_wire: 1 }, sprite: 'pipe_improved', fluidNode: true, fluidCapacity: 200, fluidSpeed: 2,
  },
  pipe_underground: {
    id: 'pipe_underground', name: 'Подземная труба', category: 'pipe', size: [1, 1], hp: 60,
    cost: { chugunid_ore: 2 }, sprite: 'pipe_underground', directional: true, fluidNode: true, fluidCapacity: 100, fluidSpeed: 1,
  },
  pump: {
    id: 'pump', name: 'Насос', category: 'pump', size: [1, 1], hp: 100,
    cost: { chugunid_ore: 2 }, sprite: 'pump', fluidNode: true, fluidCapacity: 100, fluidSpeed: 1, pumpRate: 1,
  },

  autogun: {
    id: 'autogun', name: 'Автопушка', category: 'weapon', size: [1, 1], hp: 200,
    cost: { chugunid_ingot: 5, bolt: 3, carcass: 1 }, spriteBase: 'autogun_base', spriteTurret: 'autogun_turret', turret: true,
    weapon: { damage: 10, range: 6, fireRate: 10, ammo: 'autogun_ammo' },
  },
  machinegun_turret: {
    id: 'machinegun_turret', name: 'Пулемётная турель', category: 'weapon', size: [2, 2], hp: 400,
    cost: { chugunid_ingot: 10, bolt: 5, carcass: 2, branzoviy_wire: 2 }, spriteBase: 'machinegun_turret_base', spriteTurret: 'machinegun_turret_turret', turret: true,
    weapon: { damage: 18, range: 8, fireRate: 6, ammo: 'turret_ammo' },
  },
  laser: {
    id: 'laser', name: 'Импульсный лазер', category: 'weapon', size: [2, 2], hp: 350,
    cost: { hardened_ingot: 10, microchip: 3, kvaribid_case: 2, bolt: 5 }, spriteBase: 'laser_base', spriteTurret: 'laser_turret', turret: true,
    powerNeed: 10, weapon: { damage: 15, range: 9, fireRate: 12, ammo: null, power: true },
  },
  bombard: {
    id: 'bombard', name: 'Бомбарда', category: 'weapon', size: [2, 2], hp: 350,
    cost: { hardened_ingot: 10, carcass: 2, microchip: 3, bolt: 5, chugunid_can: 2 }, spriteBase: 'bombard_base', spriteTurret: 'bombard_turret', turret: true,
    weapon: { damage: 40, range: 10, fireRate: 30, ammo: 'bomb', aoe: 2 },
  },
  railgun: {
    id: 'railgun', name: 'Рельсотрон', category: 'weapon', size: [3, 3], hp: 600,
    cost: { hardened_ingot: 20, microchip: 5, branzoviy_wire: 10, bolt: 10, carcass: 5, kvaribid_case: 5, triziviy_cap: 2 },
    spriteBase: 'railgun_base', spriteTurret: 'railgun_turret', turret: true, powerNeed: 50,
    weapon: { damage: 200, range: 12, fireRate: 40, ammo: 'railgun_ammo', power: true, coolant: 'khladizin', coolantPerShot: 1, pierce: true },
  },
};

const ENEMIES = {
  crawler: { id: 'crawler', name: 'Ползун',   hp: 30,  damage: 5,  speed: 0.5, attackRate: 20, sprite: 'crawler' },
  spitter: { id: 'spitter', name: 'Плевун',   hp: 50,  damage: 10, speed: 0.8, attackRate: 30, sprite: 'spitter' },
  brute:   { id: 'brute',   name: 'Громила',  hp: 200, damage: 25, speed: 0.3, attackRate: 40, sprite: 'brute' },
};

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  });

// ---------- Supabase ----------
function sbConfig(env) {
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_KEY) throw new Error('SUPABASE_URL / SUPABASE_SERVICE_KEY not configured');
  return {
    base: env.SUPABASE_URL.replace(/\/$/, ''),
    headers: {
      apikey: env.SUPABASE_SERVICE_KEY,
      Authorization: `Bearer ${env.SUPABASE_SERVICE_KEY}`,
      'Content-Type': 'application/json',
    },
  };
}
async function sbGet(env, table, query = '') {
  const { base, headers } = sbConfig(env);
  const res = await fetch(`${base}/rest/v1/${table}${query ? '?' + query : ''}`, { headers });
  if (!res.ok) throw new Error(`GET ${table}: ${res.status} ${await res.text()}`);
  return res.json();
}
async function sbUpsert(env, table, rows, conflictCol = 'id') {
  if (!rows?.length) return;
  const { base, headers } = sbConfig(env);
  const res = await fetch(`${base}/rest/v1/${table}?on_conflict=${conflictCol}`, {
    method: 'POST',
    headers: { ...headers, Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify(rows),
  });
  if (!res.ok) throw new Error(`UPSERT ${table}: ${res.status} ${await res.text()}`);
}
async function sbInsert(env, table, rows) {
  if (!rows?.length) return;
  const { base, headers } = sbConfig(env);
  const res = await fetch(`${base}/rest/v1/${table}`, {
    method: 'POST',
    headers: { ...headers, Prefer: 'return=minimal' },
    body: JSON.stringify(rows),
  });
  if (!res.ok) throw new Error(`POST ${table}: ${res.status} ${await res.text()}`);
}
async function sbPatch(env, table, filter, body) {
  const { base, headers } = sbConfig(env);
  const res = await fetch(`${base}/rest/v1/${table}?${filter}`, {
    method: 'PATCH',
    headers: { ...headers, Prefer: 'return=minimal' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`PATCH ${table}: ${res.status} ${await res.text()}`);
}
async function sbDelete(env, table, filter) {
  const { base, headers } = sbConfig(env);
  const res = await fetch(`${base}/rest/v1/${table}?${filter}`, {
    method: 'DELETE',
    headers,
  });
  if (!res.ok) throw new Error(`DELETE ${table}: ${res.status} ${await res.text()}`);
}

// ---------- Telegram initData ----------
async function validateInitData(initData, botToken) {
  if (!initData) return null;
  const params = new URLSearchParams(initData);
  const hash = params.get('hash');
  const user = JSON.parse(params.get('user') ?? '{}');
  if (!user.id) return null;
  if (!botToken) return { id: user.id, name: user.first_name ?? 'Player' };
  if (!hash) return null;
  const dataCheckString = [...params.entries()]
    .filter(([k]) => k !== 'hash')
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}=${v}`)
    .join('\n');
  const enc = new TextEncoder();
  const secretKey = await crypto.subtle.importKey('raw', enc.encode('WebAppData'), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const secret = await crypto.subtle.sign('HMAC', secretKey, enc.encode(botToken));
  const hmacKey = await crypto.subtle.importKey('raw', secret, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const expected = await crypto.subtle.sign('HMAC', hmacKey, enc.encode(dataCheckString));
  const expectedHex = [...new Uint8Array(expected)].map(b => b.toString(16).padStart(2, '0')).join('');
  if (expectedHex !== hash) return null;
  return { id: user.id, name: user.first_name ?? 'Player' };
}

// ---------- Генерация мира ----------
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function generateRocksForChunk(cx, cy, rand) {
  const worldX = cx * CHUNK_TILES;
  const worldY = cy * CHUNK_TILES;
  const rocks = [];
  const rockCoords = new Set();
  const blobCount = 3 + Math.floor(rand() * 4);
  for (let bi = 0; bi < blobCount; bi++) {
    const startTx = worldX + Math.floor(rand() * CHUNK_TILES);
    const startTy = worldY + Math.floor(rand() * CHUNK_TILES);
    if (Math.hypot(startTx * TILE, startTy * TILE) < SAFE_ZONE_RADIUS) continue;
    const targetSize = 5 + Math.floor(rand() * 10);
    const tiles = new Map();
    tiles.set(`${startTx}:${startTy}`, { x: startTx, y: startTy });
    let guard = 0;
    while (tiles.size < targetSize && guard++ < 60) {
      const arr = [...tiles.values()];
      const base = arr[Math.floor(rand() * arr.length)];
      const d = DIR_VEC[Math.floor(rand() * 4)];
      const nx = base.x + d[0], ny = base.y + d[1];
      if (nx < worldX || nx >= worldX + CHUNK_TILES || ny < worldY || ny >= worldY + CHUNK_TILES) continue;
      if (Math.hypot(nx * TILE, ny * TILE) < SAFE_ZONE_RADIUS) continue;
      const key = `${nx}:${ny}`;
      if (tiles.has(key)) continue;
      if (Math.hypot(nx - startTx, ny - startTy) > 5) continue;
      tiles.set(key, { x: nx, y: ny });
    }
    let vi = 0;
    for (const t of tiles.values()) {
      rockCoords.add(`${t.x}:${t.y}`);
      rocks.push({ id: `rock:${cx}:${cy}:${bi}:${vi++}`, x: t.x, y: t.y });
    }
  }
  return { rocks, rockCoords };
}

function generateLiquidsForChunk(cx, cy, seed, occupied) {
  const rand = rng(seed ^ (cx * 73856093) ^ (cy * 19349663) ^ 0x9E3779B9);
  const worldX = cx * CHUNK_TILES;
  const worldY = cy * CHUNK_TILES;
  const liquids = [];
  for (const ldef of ORES.filter(o => o.isLiquid)) {
    const chance = ldef.rarity * 0.8;
    if (rand() > chance) continue;
    const startTx = worldX + Math.floor(rand() * CHUNK_TILES);
    const startTy = worldY + Math.floor(rand() * CHUNK_TILES);
    if (Math.hypot(startTx * TILE, startTy * TILE) < SAFE_ZONE_RADIUS) continue;
    if (occupied.has(`${startTx}:${startTy}`)) continue;
    const targetSize = ldef.minVeinSize + Math.floor(rand() * (ldef.maxVeinSize - ldef.minVeinSize + 1));
    const tiles = new Map();
    tiles.set(`${startTx}:${startTy}`, { x: startTx, y: startTy });
    let guard = 0;
    while (tiles.size < targetSize && guard++ < 60) {
      const arr = [...tiles.values()];
      const base = arr[Math.floor(rand() * arr.length)];
      const d = DIR_VEC[Math.floor(rand() * 4)];
      const nx = base.x + d[0], ny = base.y + d[1];
      if (nx < worldX || nx >= worldX + CHUNK_TILES || ny < worldY || ny >= worldY + CHUNK_TILES) continue;
      if (Math.hypot(nx * TILE, ny * TILE) < SAFE_ZONE_RADIUS) continue;
      const key = `${nx}:${ny}`;
      if (tiles.has(key) || occupied.has(key)) continue;
      if (Math.hypot(nx - startTx, ny - startTy) > 5) continue;
      tiles.set(key, { x: nx, y: ny });
    }
    let vi = 0;
    for (const t of tiles.values()) {
      const amount = Math.round((ldef.minAmount + ldef.maxAmount) / 2);
      liquids.push({
        id: `liq:${cx}:${cy}:${ldef.id}:${vi++}`,
        x: t.x, y: t.y, ore_id: ldef.id, amount,
      });
    }
  }
  return liquids;
}

function generateChunk(cx, cy, seed) {
  const rand = rng(seed ^ (cx * 73856093) ^ (cy * 19349663));
  const worldX = cx * CHUNK_TILES;
  const worldY = cy * CHUNK_TILES;
  const ores = [];
  const bases = [];

  const { rocks, rockCoords } = generateRocksForChunk(cx, cy, rand);

  const solidOres = ORES.filter(o => !o.isLiquid);
  const oreAttempts = 8 + Math.floor(rand() * 8);
  const occupied = new Set(rockCoords);
  for (let i = 0; i < oreAttempts; i++) {
    const totalW = solidOres.reduce((s, o) => s + o.rarity, 0);
    let pick = rand() * totalW;
    let chosen = solidOres[0];
    for (const o of solidOres) { pick -= o.rarity; if (pick <= 0) { chosen = o; break; } }

    const tx = worldX + Math.floor(rand() * CHUNK_TILES);
    const ty = worldY + Math.floor(rand() * CHUNK_TILES);
    const px = tx * TILE, py = ty * TILE;
    if (Math.hypot(px, py) < SAFE_ZONE_RADIUS) continue;

    const veinSize = chosen.minVeinSize + Math.floor(rand() * (chosen.maxVeinSize - chosen.minVeinSize + 1));
    const totalAmount = chosen.minAmount + Math.floor(rand() * (chosen.maxAmount - chosen.minAmount + 1));
    const perTile = Math.ceil(totalAmount / veinSize);

    let curX = tx, curY = ty;
    for (let v = 0; v < veinSize; v++) {
      const key = `${curX}:${curY}`;
      if (!occupied.has(key)) {
        occupied.add(key);
        ores.push({ id: `ore:${cx}:${cy}:${i}:${v}`, x: curX, y: curY, ore_id: chosen.id, amount: perTile });
      }
      curX += Math.floor(rand() * 3) - 1;
      curY += Math.floor(rand() * 3) - 1;
    }
  }

  const chunkCenterX = (cx + 0.5) * CHUNK_PX;
  const chunkCenterY = (cy + 0.5) * CHUNK_PX;
  if (Math.hypot(chunkCenterX, chunkCenterY) > BASE_MIN_DIST && rand() < 0.25) {
    const spread = CHUNK_PX * 0.7;
    const bx = chunkCenterX + (rand() - 0.5) * spread;
    const by = chunkCenterY + (rand() - 0.5) * spread;
    if (Math.hypot(bx, by) >= BASE_MIN_DIST) {
      bases.push({
        id: `base:${Math.floor(bx / 1500)}:${Math.floor(by / 1500)}`,
        x: bx, y: by, radius: 150,
        next_raid_at: Math.round(Date.now() + 120_000 + rand() * 180_000),
      });
    }
  }

  const liquids = generateLiquidsForChunk(cx, cy, seed, occupied);

  return { ores, bases, rocks, liquids };
}

async function generateAndSaveChunks(env, coords, seed) {
  if (!coords.length) return;
  const oresMap = new Map();
  const basesMap = new Map();
  const rocksMap = new Map();
  const metaRows = [];

  for (const [cx, cy] of coords) {
    const { ores, bases, rocks, liquids } = generateChunk(cx, cy, seed);
    for (const o of ores) oresMap.set(o.id, o);
    for (const l of liquids) oresMap.set(l.id, l);
    for (const b of bases) basesMap.set(b.id, b);
    for (const r of rocks) rocksMap.set(r.id, r);
    metaRows.push({ key: `chunk:${cx}:${cy}`, value: '1' });
    metaRows.push({ key: `chunk_terrain:${cx}:${cy}`, value: '1' });
  }

  const ores = [...oresMap.values()];
  const bases = [...basesMap.values()];
  const rocks = [...rocksMap.values()];
  for (const b of bases) b.next_raid_at = Math.round(b.next_raid_at);

  for (let i = 0; i < ores.length; i += 1500) await sbUpsert(env, 'ores', ores.slice(i, i + 1500), 'id');
  for (let i = 0; i < rocks.length; i += 1500) await sbUpsert(env, 'rocks', rocks.slice(i, i + 1500), 'id');
  if (bases.length) await sbUpsert(env, 'enemy_bases', bases, 'id');
  for (let i = 0; i < metaRows.length; i += 500) await sbUpsert(env, 'world_meta', metaRows.slice(i, i + 500), 'key');
}

async function ensureTerrainForExistingChunk(env, cx, cy, seed) {
  const key = `chunk_terrain:${cx}:${cy}`;
  const existing = await sbGet(env, 'world_meta', `key=eq.${encodeURIComponent(key)}&limit=1`);
  if (existing.length) return;

  const rand = rng(seed ^ (cx * 73856093) ^ (cy * 19349663));
  const { rocks, rockCoords } = generateRocksForChunk(cx, cy, rand);
  const liquids = generateLiquidsForChunk(cx, cy, seed, rockCoords);

  if (rocks.length) await sbUpsert(env, 'rocks', rocks, 'id');
  if (liquids.length) await sbUpsert(env, 'ores', liquids, 'id');
  await sbUpsert(env, 'world_meta', [{ key, value: '1' }], 'key');
}

async function ensureStarterOres(env) {
  const starter = [
    { id: 'starter:0', x: 5, y: -3, ore_id: 'chugunid', amount: 80 },
    { id: 'starter:1', x: 6, y: -3, ore_id: 'chugunid', amount: 80 },
    { id: 'starter:2', x: 7, y: -3, ore_id: 'chugunid', amount: 80 },
    { id: 'starter:3', x: -4, y: 4, ore_id: 'branzoviy', amount: 60 },
    { id: 'starter:4', x: -4, y: 5, ore_id: 'branzoviy', amount: 60 },
    { id: 'starter:5', x: 4, y: 6, ore_id: 'kvaribid', amount: 30 },
    { id: 'starter:6', x: 5, y: 6, ore_id: 'solan', amount: 30 },
    { id: 'starter:7', x: -5, y: -4, ore_id: 'rizanid', amount: 20 },
  ];
  await sbUpsert(env, 'ores', starter, 'id');
}

async function ensureInitialWorld(env, seed) {
  const meta = await sbGet(env, 'world_meta', 'key=eq.initial_generated&limit=1');
  if (meta.length) return;
  await ensureStarterOres(env);
  const coords = [];
  for (let cx = -INITIAL_RADIUS_CHUNKS; cx <= INITIAL_RADIUS_CHUNKS; cx++) {
    for (let cy = -INITIAL_RADIUS_CHUNKS; cy <= INITIAL_RADIUS_CHUNKS; cy++) coords.push([cx, cy]);
  }
  await generateAndSaveChunks(env, coords, seed);
  await sbUpsert(env, 'world_meta', [{ key: 'initial_generated', value: '1' }], 'key');
}

async function ensureChunksAround(env, px, py, seed) {
  const ccx = Math.floor(px / CHUNK_PX);
  const ccy = Math.floor(py / CHUNK_PX);
  const coords = [];
  for (let dx = -LAZY_RADIUS_CHUNKS; dx <= LAZY_RADIUS_CHUNKS; dx++)
    for (let dy = -LAZY_RADIUS_CHUNKS; dy <= LAZY_RADIUS_CHUNKS; dy++) coords.push([ccx + dx, ccy + dy]);

  const keyList = coords.map(([cx, cy]) => `chunk:${cx}:${cy}`).join(',');
  const existing = await sbGet(env, 'world_meta', `key=in.(${keyList})`);
  const existingSet = new Set(existing.map(r => r.key));
  const missing = coords.filter(([cx, cy]) => !existingSet.has(`chunk:${cx}:${cy}`));
  if (missing.length) await generateAndSaveChunks(env, missing, seed);

  for (const [cx, cy] of coords) {
    if (!existingSet.has(`chunk:${cx}:${cy}`)) continue;
    await ensureTerrainForExistingChunk(env, cx, cy, seed);
  }
}

// ---------- Хелперы ----------
function oppDir(d) { return (d + 2) % 4; }

function getDirBetween(fromTile, toTile) {
  const dx = toTile.x - fromTile.x, dy = toTile.y - fromTile.y;
  if (dx === 0 && dy === 0) return null;
  if (dy === 0) return dx > 0 ? 1 : 3;
  if (dx === 0) return dy > 0 ? 2 : 0;
  return null;
}

function getConveyorEntryProgress(targetB, targetState, fromTile, toTile) {
  const dirToTarget = getDirBetween(fromTile, toTile);
  if (dirToTarget === null) return null;
  const sideOnTarget = oppDir(dirToTarget);
  const d = targetState.direction ?? 1;
  const defId = targetB.def_id;

  if (defId === 'conveyor_merger') {
    if (sideOnTarget === ((d + 1) % 4) || sideOnTarget === ((d + 3) % 4)) return 0.5;
    return null;
  }
  if (defId === 'conveyor_splitter') {
    if (sideOnTarget === oppDir(d)) return 0;
    return null;
  }
  // обычный конвейер, включая подземный выход
  if (sideOnTarget === d) return null;
  if (sideOnTarget === oppDir(d)) return 0;
  return 0.5;
}

function hasSpaceOnConveyor(state, progress) {
  const items = state.items ?? [];
  if (items.length >= 4) return false;
  for (const it of items) if (Math.abs((it.progress ?? 0) - progress) < CONVEYOR_MIN_GAP) return false;
  return true;
}

function findOutputConveyorForBuilding(b, def, conveyorByTile) {
  const [w, h] = def.size ?? [1, 1];
  for (let ix = 0; ix < w; ix++) {
    for (let iy = 0; iy < h; iy++) {
      const cx = b.tile_x + ix, cy = b.tile_y + iy;
      for (let s = 0; s < 4; s++) {
        const nx = cx + DIR_VEC[s][0], ny = cy + DIR_VEC[s][1];
        if (nx >= b.tile_x && nx < b.tile_x + w && ny >= b.tile_y && ny < b.tile_y + h) continue;
        const conv = conveyorByTile.get(`${nx}:${ny}`);
        if (!conv) continue;
        const cst = parseState(conv);
        const ep = getConveyorEntryProgress(conv, cst, { x: cx, y: cy }, { x: nx, y: ny });
        if (ep === null) continue;
        if (!hasSpaceOnConveyor(cst, ep)) continue;
        return { conv, st: cst, ep };
      }
    }
  }
  return null;
}

function canAcceptItem(def) {
  if (!def) return false;
  if (def.category === 'core' || def.category === 'factory' || def.category === 'weapon') return true;
  if (def.category === 'miner' && def.consumesItem) return true;
  if (def.id === 'reactor') return true;
  return false;
}
function circleIntersectsTile(px, py, r, tx, ty) {
  const bx = tx * TILE, by = ty * TILE;
  return px + r > bx && px - r < bx + TILE && py + r > by && py - r < by + TILE;
}
function parseState(b) { return b.state ? JSON.parse(b.state) : {}; }
function setState(b, st) { b.state = JSON.stringify(st); }

function isWireNodeDef(def) {
  if (!def) return false;
  if (def.powerType === 'pole' || def.powerType === 'switch') return true;
  if (def.powerType === 'generator' || def.powerType === 'battery' || def.powerType === 'monitor') return true;
  return (def.powerNeed ?? 0) > 0;
}
function isPoleDef(def) {
  return !!def && (def.powerType === 'pole' || def.powerType === 'switch');
}
function isSwitchOff(b) {
  const def = BUILDINGS[b.def_id];
  if (!def || def.powerType !== 'switch') return false;
  const st = parseState(b);
  return st.on === false;
}

function getFluidNeighbors(node, fluidByTile) {
  const res = [];
  const seen = new Set();
  const add = (nb) => {
    if (!nb || nb.id === node.id || seen.has(nb.id)) return;
    seen.add(nb.id);
    res.push(nb);
  };
  for (let s = 0; s < 4; s++) {
    add(fluidByTile.get(`${node.tile_x + DIR_VEC[s][0]}:${node.tile_y + DIR_VEC[s][1]}`));
  }
  const def = BUILDINGS[node.def_id];
  if (def?.id === 'pipe_underground') {
    const st = parseState(node);
    const d = st.direction ?? 1;
    for (const sign of [1, -1]) {
      const tx = node.tile_x + DIR_VEC[d][0] * UNDERGROUND_DISTANCE * sign;
      const ty = node.tile_y + DIR_VEC[d][1] * UNDERGROUND_DISTANCE * sign;
      const nb = fluidByTile.get(`${tx}:${ty}`);
      if (nb && BUILDINGS[nb.def_id]?.id === 'pipe_underground') {
        const nst = parseState(nb);
        if ((nst.direction ?? 1) === d) add(nb);
      }
    }
  }
  return res;
}

// ---------- Tick ----------
let tickLock = false;
async function maybeGameTick(env) {
  if (tickLock) return;
  tickLock = true;
  try {
    const worlds = await sbGet(env, 'world', 'id=eq.1&limit=1');
    const world = worlds[0];
    if (!world) return;
    const now = Date.now();
    if (now - world.last_tick >= TICK_MS) {
      await sbPatch(env, 'world', 'id=eq.1', { last_tick: now });
      await gameTick(env, now);
    }
  } catch (e) {
    console.error('tick error', e);
  } finally {
    tickLock = false;
  }
}

async function fetchOresForTiles(env, tiles) {
  const result = new Map();
  const uniq = [...new Set(tiles.map(t => `${t.x}:${t.y}`))];
  for (let i = 0; i < uniq.length; i += 40) {
    const chunk = uniq.slice(i, i + 40);
    const orFilter = chunk.map(k => { const [x, y] = k.split(':'); return `and(x.eq.${x},y.eq.${y})`; }).join(',');
    const rows = await sbGet(env, 'ores', `or=(${orFilter})&amount=gt.0`);
    for (const o of rows) result.set(`${o.x}:${o.y}`, o);
  }
  return result;
}

async function gameTick(env, now) {
  const [bases, buildings, enemies] = await Promise.all([
    sbGet(env, 'enemy_bases'),
    sbGet(env, 'buildings'),
    sbGet(env, 'enemies'),
  ]);

  const basesChanged = new Map();
  const buildingsChanged = new Map();
  const enemiesChanged = new Map();
  const enemiesToDelete = [];
  const oresChanged = new Map();
  const markBuilding = (b) => buildingsChanged.set(b.id, b);
  const markOre = (o) => oresChanged.set(o.id, o);

  // 1. Рейды
  const cores = buildings.filter(b => b.def_id === 'core');
  for (const base of bases) {
    if (now >= base.next_raid_at && cores.length) {
      let bestCore = cores[0], bestD = Infinity;
      for (const c of cores) {
        const d = Math.hypot(c.tile_x * TILE - base.x, c.tile_y * TILE - base.y);
        if (d < bestD) { bestD = d; bestCore = c; }
      }
      const st = parseState(bestCore);
      const inv = st.coreInventory ?? {};
      let value = 0;
      for (const [id, qty] of Object.entries(inv)) value += (ITEMS[id]?.price ?? 1) * qty;
      const raidSize = Math.min(20, Math.max(2, Math.floor(value / 300)));
      const defs = ['crawler', 'crawler', 'spitter', 'brute'];
      for (let i = 0; i < raidSize; i++) {
        const defId = defs[Math.floor(Math.random() * defs.length)];
        const angle = Math.random() * Math.PI * 2;
        const r = base.radius + Math.random() * 40;
        const en = {
          id: `e:${crypto.randomUUID()}`, def_id: defId,
          x: base.x + Math.cos(angle) * r, y: base.y + Math.sin(angle) * r,
          hp: ENEMIES[defId].hp, base_id: base.id, target_kind: 'core', target_id: bestCore.id,
        };
        enemies.push(en);
        enemiesChanged.set(en.id, en);
      }
      base.next_raid_at = Math.round(now + 90_000 + Math.random() * 120_000);
      basesChanged.set(base.id, base);
    }
  }

  // 2. Движение врагов
  const nonBlocking = new Set(['conveyor', 'pipe', 'power']);
  for (const en of enemies) {
    const def = ENEMIES[en.def_id];
    if (!def) continue;
    let core = cores.find(c => c.id === en.target_id);
    if (!core && cores.length) core = cores[0];
    if (!core) continue;
    const tx = core.tile_x * TILE + 16, ty = core.tile_y * TILE + 16;
    const dx = tx - en.x, dy = ty - en.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 6) continue;
    const nx = en.x + (dx / dist) * def.speed * (TICK_MS / 1000) * 4;
    const ny = en.y + (dy / dist) * def.speed * (TICK_MS / 1000) * 4;
    const hit = buildings.find(b => {
      if (b._deleted) return false;
      const bdef = BUILDINGS[b.def_id];
      if (!bdef || nonBlocking.has(bdef.category)) return false;
      const [w, h] = bdef.size ?? [1, 1];
      const bx = b.tile_x * TILE, by = b.tile_y * TILE;
      return nx >= bx && nx <= bx + w * TILE && ny >= by && ny <= by + h * TILE;
    });
    if (hit) {
      const newHp = hit.hp - def.damage;
      if (newHp <= 0) {
        hit._deleted = true;
        buildingsChanged.delete(hit.id);
        await sbDelete(env, 'buildings', `id=eq.${encodeURIComponent(hit.id)}`);
      } else {
        hit.hp = newHp;
        markBuilding(hit);
      }
    } else {
      en.x = nx; en.y = ny;
      enemiesChanged.set(en.id, en);
    }
  }

  const liveBuildings = buildings.filter(b => !b._deleted);

  const conveyorByTile = new Map();
  const fluidByTile = new Map();
  const buildingsByTile = new Map();
  for (const b of liveBuildings) {
    const def = BUILDINGS[b.def_id];
    if (!def) continue;
    const [w, h] = def.size ?? [1, 1];
    for (let dx = 0; dx < w; dx++) for (let dy = 0; dy < h; dy++) {
      const key = `${b.tile_x + dx}:${b.tile_y + dy}`;
      buildingsByTile.set(key, b);
    }
    if (def.category === 'conveyor') conveyorByTile.set(`${b.tile_x}:${b.tile_y}`, b);
    if (def.fluidNode) fluidByTile.set(`${b.tile_x}:${b.tile_y}`, b);
  }

  // 3. Добыча: руда/жидкости для буров и насосов
  const miners = liveBuildings.filter(b => BUILDINGS[b.def_id]?.category === 'miner');
  const pumps = liveBuildings.filter(b => BUILDINGS[b.def_id]?.category === 'pump');
  const oreTiles = [...miners.map(b => ({ x: b.tile_x, y: b.tile_y })), ...pumps.map(b => ({ x: b.tile_x, y: b.tile_y }))];
  const oreMap = await fetchOresForTiles(env, oreTiles);

  // 4. Насосы
  for (const p of pumps) {
    const def = BUILDINGS[p.def_id];
    const st = parseState(p);
    st.fluid = st.fluid ?? null;
    st.amount = st.amount ?? 0;
    const ore = oreMap.get(`${p.tile_x}:${p.tile_y}`);
    const oreDef = ore ? ORES.find(o => o.id === ore.ore_id && o.isLiquid) : null;
    if (ore && oreDef && ore.amount > 0) {
      const take = Math.min(def.pumpRate ?? 1, ore.amount);
      if ((st.fluid === null || st.fluid === ore.ore_id) && st.amount + take <= (def.fluidCapacity ?? 100)) {
        st.fluid = ore.ore_id;
        st.amount += take;
        ore.amount -= take;
        markOre(ore);
        st.working = true;
      } else {
        st.working = false;
      }
    } else {
      st.working = false;
    }
    setState(p, st);
    markBuilding(p);
  }

  // 5. Диффузия жидкостей по трубам/насосам (с учётом подземных труб)
  const fluidNodes = liveBuildings.filter(b => BUILDINGS[b.def_id]?.fluidNode);
  for (const node of fluidNodes) {
    const ndef = BUILDINGS[node.def_id];
    const nst = parseState(node);
    nst.fluid = nst.fluid ?? null;
    nst.amount = nst.amount ?? 0;
    if (!nst.fluid || nst.amount <= 0) { setState(node, nst); continue; }
    const speed = ndef.fluidSpeed ?? 1;
    const neighbors = getFluidNeighbors(node, fluidByTile);
    for (const nb of neighbors) {
      const bdef = BUILDINGS[nb.def_id];
      const bst = parseState(nb);
      bst.fluid = bst.fluid ?? null;
      bst.amount = bst.amount ?? 0;
      if (bst.fluid !== null && bst.fluid !== nst.fluid) continue;
      const cap = bdef.fluidCapacity ?? 100;
      const space = cap - bst.amount;
      if (space <= 0) continue;
      const move = Math.min(speed, nst.amount, space);
      if (move > 0) {
        bst.fluid = nst.fluid;
        bst.amount += move;
        nst.amount -= move;
        if (nst.amount <= 1e-6) { nst.amount = 0; nst.fluid = null; }
        setState(nb, bst);
        markBuilding(nb);
        if (nst.amount <= 0) break;
      }
    }
    setState(node, nst);
    markBuilding(node);
  }

  // 6. Цели турелей
  for (const b of liveBuildings) {
    const def = BUILDINGS[b.def_id];
    if (def?.turret && def.weapon) {
      const st = parseState(b);
      const range = def.weapon.range * TILE;
      const cx = b.tile_x * TILE + (def.size[0] * TILE) / 2;
      const cy = b.tile_y * TILE + (def.size[1] * TILE) / 2;
      let best = null, bestD = range;
      for (const e of enemies) {
        if (e._dead) continue;
        const d = Math.hypot(e.x - cx, e.y - cy);
        if (d < bestD) { bestD = d; best = e; }
      }
      b._target = best;
      if (best) {
        const ang = Math.atan2(best.y - cy, best.x - cx);
        if (st.angle === undefined || Math.abs((st.angle ?? 0) - ang) > 0.05) {
          st.angle = ang;
          setState(b, st);
          markBuilding(b);
        }
      }
    }
  }

  // 7. Электрическая сеть (по проводам)
  await computePower(env, liveBuildings, markBuilding, fluidByTile);

  // 8. Буры
  for (const b of miners) {
    if (b._deleted) continue;
    const def = BUILDINGS[b.def_id];
    const st = parseState(b);
    st.inventory = st.inventory ?? {};
    if (def.powerNeed > 0 && st.powerWorking === false) { st.working = false; setState(b, st); markBuilding(b); continue; }
    const ore = oreMap.get(`${b.tile_x}:${b.tile_y}`);
    const oreDef = ore ? ORES.find(o => o.id === ore.ore_id) : null;
    if (!ore || !oreDef || oreDef.isLiquid || ore.amount <= 0) { st.working = false; setState(b, st); markBuilding(b); continue; }

    const foundConv = findOutputConveyorForBuilding(b, def, conveyorByTile);
    if (!foundConv) { st.working = false; setState(b, st); markBuilding(b); continue; }
    const chosenConv = { b: foundConv.conv, st: foundConv.st };
    const entryProgress = foundConv.ep;

    if (def.consumesItem) {
      st.consumeProgress = (st.consumeProgress ?? 0) + (def.consumeRate ?? 0.1);
      if (st.consumeProgress >= 1) {
        if ((st.inventory[def.consumesItem] ?? 0) >= 1) {
          st.inventory[def.consumesItem] -= 1;
          st.consumeProgress -= 1;
        } else {
          st.working = false; setState(b, st); markBuilding(b); continue;
        }
      }
    }

    const rate = def.miningRate ?? 1;
    st.mineAccum = (st.mineAccum ?? 0) + rate;
    const potentialMined = Math.floor(st.mineAccum);
    if (potentialMined <= 0) {
      st.working = true;
      setState(b, st);
      markBuilding(b);
      continue;
    }

    const wantMined = Math.min(potentialMined, ore.amount);
    let placed = 0;
    chosenConv.st.items = chosenConv.st.items ?? [];
    for (let m = 0; m < wantMined; m++) {
      if (!hasSpaceOnConveyor(chosenConv.st, entryProgress)) break;
      chosenConv.st.items.push({
        id: `i:${crypto.randomUUID()}`,
        itemId: oreDef.itemId,
        progress: entryProgress,
      });
      placed++;
    }
    if (placed <= 0) {
      st.working = false;
      setState(b, st);
      markBuilding(b);
      continue;
    }

    st.mineAccum -= placed;
    ore.amount -= placed;
    markOre(ore);

    setState(chosenConv.b, chosenConv.st);
    markBuilding(chosenConv.b);

    st.working = true;
    setState(b, st);
    markBuilding(b);
  }

  // 9. Заводы
  const factories = liveBuildings.filter(b => !b._deleted && BUILDINGS[b.def_id]?.category === 'factory');
  for (const b of factories) {
    if (b._deleted) continue;
    const def = BUILDINGS[b.def_id];
    const st = parseState(b);
    st.inventory = st.inventory ?? {};
    st.outputBuffer = st.outputBuffer ?? {};
    st.progress = st.progress ?? 0;
    st.recipeIndex = st.recipeIndex ?? 0;

    if (def.powerNeed > 0 && st.powerWorking === false) {
      st.working = false; setState(b, st); markBuilding(b); continue;
    }

    let recipe;
    if (def.selectableRecipes) {
      recipe = def.recipes[(st.recipeIndex ?? 0) % def.recipes.length];
    } else if (def.autoRecipe) {
      recipe = def.recipes[0];
      for (const r of def.recipes) {
        const ok = Object.entries(r.inputs ?? {}).every(([id, qty]) => (st.inventory[id] ?? 0) >= qty);
        if (ok) { recipe = r; break; }
      }
    } else {
      recipe = def.recipe;
    }
    if (!recipe) { st.working = false; setState(b, st); markBuilding(b); continue; }

    const inputsOk = Object.entries(recipe.inputs ?? {}).every(([id, qty]) => (st.inventory[id] ?? 0) >= qty);
    let liquidOk = true;
    if (recipe.liquidInput) liquidOk = !!findAdjacentFluid(b, fluidByTile, recipe.liquidInput.fluid, recipe.liquidInput.amount);
    if (!inputsOk || !liquidOk) {
      st.working = false;
      st.progress = 0;
      setState(b, st);
      markBuilding(b);
      continue;
    }

    st.working = true;
    st.progress = (st.progress ?? 0) + 1;
    if (st.progress >= recipe.time) {
      if (recipe.liquidOutput) {
        const space = findAdjacentFluidForOutput(b, fluidByTile, recipe.liquidOutput.fluid, recipe.liquidOutput.amount);
        if (!space) {
          st.progress = recipe.time - 1;
          setState(b, st);
          markBuilding(b);
          continue;
        }
      }
      for (const [id, qty] of Object.entries(recipe.inputs ?? {})) st.inventory[id] -= qty;
      if (recipe.liquidInput) consumeAdjacentFluid(b, fluidByTile, recipe.liquidInput.fluid, recipe.liquidInput.amount, markBuilding);
      for (const [id, qty] of Object.entries(recipe.outputs ?? {})) {
        st.outputBuffer[id] = (st.outputBuffer[id] ?? 0) + qty;
      }
      if (recipe.liquidOutput) {
        produceAdjacentFluid(b, fluidByTile, recipe.liquidOutput.fluid, recipe.liquidOutput.amount, markBuilding);
      }
      st.progress = 0;
    }
    setState(b, st);
    markBuilding(b);
  }

  // Выгрузка outputBuffer
  for (const b of factories) {
    if (b._deleted) continue;
    const def = BUILDINGS[b.def_id];
    const st = parseState(b);
    if (!st.outputBuffer || !Object.keys(st.outputBuffer).length) continue;
    let changed = false;
    for (const [itemId, qty] of Object.entries(st.outputBuffer)) {
      if (qty <= 0) continue;
      const found = findOutputConveyorForBuilding(b, def, conveyorByTile);
      if (!found) break;
      const cst = found.st;
      cst.items = cst.items ?? [];
      cst.items.push({ id: `i:${crypto.randomUUID()}`, itemId, progress: found.ep });
      setState(found.conv, cst);
      markBuilding(found.conv);
      st.outputBuffer[itemId] -= 1;
      changed = true;
    }
    if (changed) { setState(b, st); markBuilding(b); }
  }

  // 10. Движение предметов по конвейерам
  const conveyorStates = new Map();
  for (const b of liveBuildings) {
    if (b._deleted) continue;
    const def = BUILDINGS[b.def_id];
    if (def?.category !== 'conveyor') continue;
    const st = parseState(b);
    st.items = Array.isArray(st.items) ? st.items : [];
    st.direction = st.direction ?? 1;
    conveyorStates.set(b.id, { b, st, def });
  }
  const conveyorChanged = new Set();

  function tryPushItemToTile(fromB, fromSt, item, tx, ty) {
    const key = `${tx}:${ty}`;
    const targetConv = conveyorByTile.get(key);
    if (targetConv) {
      const entry = conveyorStates.get(targetConv.id);
      if (!entry) return false;
      const tst = entry.st;
      const ep = getConveyorEntryProgress(targetConv, tst, { x: fromB.tile_x, y: fromB.tile_y }, { x: tx, y: ty });
      if (ep === null || !hasSpaceOnConveyor(tst, ep)) return false;
      tst.items = tst.items ?? [];
      tst.items.push({ id: item.id, itemId: item.itemId, progress: ep });
      setState(targetConv, tst);
      markBuilding(targetConv);
      conveyorChanged.add(targetConv.id);
      return true;
    }
    const targetB = buildingsByTile.get(key);
    if (targetB && canAcceptItem(BUILDINGS[targetB.def_id])) {
      const tst = parseState(targetB);
      const tdef = BUILDINGS[targetB.def_id];
      if (tdef.category === 'core') {
        tst.coreInventory = tst.coreInventory ?? {};
        tst.coreInventory[item.itemId] = (tst.coreInventory[item.itemId] ?? 0) + 1;
      } else {
        tst.inventory = tst.inventory ?? {};
        tst.inventory[item.itemId] = (tst.inventory[item.itemId] ?? 0) + 1;
      }
      setState(targetB, tst);
      markBuilding(targetB);
      return true;
    }
    return false;
  }

  // 10.1 Движение по конвейеру
  for (const { b, st, def } of conveyorStates.values()) {
    const items = st.items;
    if (!items.length) continue;
    const delta = (def.conveyorSpeed ?? 1) * (TICK_MS / 1000);
    items.sort((a, c) => (c.progress ?? 0) - (a.progress ?? 0));
    let maxAllowed = 1;
    let changed = false;
    for (const it of items) {
      let newP = Math.min(1, (it.progress ?? 0) + delta);
      newP = Math.min(newP, maxAllowed);
      if (newP < 0) newP = 0;
      if (newP !== it.progress) { it.progress = newP; changed = true; }
      maxAllowed = newP - CONVEYOR_MIN_GAP;
      if (maxAllowed < 0) maxAllowed = 0;
    }
    if (changed) {
      setState(b, st);
      conveyorChanged.add(b.id);
    }
  }

  // 10.2 Передача предметов (с разделителем, соединителем и подземными конвейерами)
  for (const { b, st, def } of conveyorStates.values()) {
    while (st.items.length) {
      let frontIdx = -1, frontP = -Infinity;
      for (let i = 0; i < st.items.length; i++) {
        const p = st.items[i].progress ?? 0;
        if (p > frontP) { frontP = p; frontIdx = i; }
      }
      if (frontIdx < 0 || frontP < 1 - 1e-9) break;
      const item = st.items[frontIdx];
      const d = st.direction ?? 1;
      let pushed = false;

      if (def.id === 'conveyor_splitter') {
        const leftDir = (d + 3) % 4;
        const rightDir = (d + 1) % 4;
        const preferred = (st.splitNext ?? 0) === 0 ? leftDir : rightDir;
        const fallback = preferred === leftDir ? rightDir : leftDir;
        for (const outDir of [preferred, fallback]) {
          const tx = b.tile_x + DIR_VEC[outDir][0];
          const ty = b.tile_y + DIR_VEC[outDir][1];
          if (tryPushItemToTile(b, st, item, tx, ty)) {
            pushed = true;
            st.splitNext = ((st.splitNext ?? 0) + 1) % 2;
            break;
          }
        }
      } else if (def.id === 'conveyor_underground') {
        const fwdTx = b.tile_x + DIR_VEC[d][0] * UNDERGROUND_DISTANCE;
        const fwdTy = b.tile_y + DIR_VEC[d][1] * UNDERGROUND_DISTANCE;
        const bwdTx = b.tile_x - DIR_VEC[d][0] * UNDERGROUND_DISTANCE;
        const bwdTy = b.tile_y - DIR_VEC[d][1] * UNDERGROUND_DISTANCE;
        const fwdB = conveyorByTile.get(`${fwdTx}:${fwdTy}`);
        const bwdB = conveyorByTile.get(`${bwdTx}:${bwdTy}`);

        let forwardPair = null;
        if (fwdB && fwdB.def_id === 'conveyor_underground') {
          const fst = conveyorStates.get(fwdB.id)?.st ?? parseState(fwdB);
          if ((fst.direction ?? 1) === d) forwardPair = { b: fwdB, st: fst };
        }
        let hasBackwardPair = false;
        if (bwdB && bwdB.def_id === 'conveyor_underground') {
          const bst = conveyorStates.get(bwdB.id)?.st ?? parseState(bwdB);
          if ((bst.direction ?? 1) === d) hasBackwardPair = true;
        }

        if (forwardPair && !hasBackwardPair) {
          const targetB = forwardPair.b;
          const targetSt = forwardPair.st;
          const ep = getConveyorEntryProgress(targetB, targetSt, { x: b.tile_x, y: b.tile_y }, { x: targetB.tile_x, y: targetB.tile_y });
          if (ep !== null && hasSpaceOnConveyor(targetSt, ep)) {
            targetSt.items = targetSt.items ?? [];
            targetSt.items.push({ id: item.id, itemId: item.itemId, progress: ep });
            setState(targetB, targetSt);
            markBuilding(targetB);
            conveyorChanged.add(targetB.id);
            pushed = true;
          }
        } else {
          const tx = b.tile_x + DIR_VEC[d][0];
          const ty = b.tile_y + DIR_VEC[d][1];
          pushed = tryPushItemToTile(b, st, item, tx, ty);
        }
      } else {
        const tx = b.tile_x + DIR_VEC[d][0];
        const ty = b.tile_y + DIR_VEC[d][1];
        pushed = tryPushItemToTile(b, st, item, tx, ty);
      }

      if (!pushed) break;
      st.items.splice(frontIdx, 1);
      setState(b, st);
      conveyorChanged.add(b.id);
    }
  }

  for (const id of conveyorChanged) {
    const entry = conveyorStates.get(id);
    if (!entry) continue;
    markBuilding(entry.b);
  }

  // 11. Турели
  for (const b of liveBuildings) {
    if (b._deleted) continue;
    const def = BUILDINGS[b.def_id];
    if (!def?.turret || !def.weapon) continue;
    const st = parseState(b);
    st.inventory = st.inventory ?? {};
    st.lastFired = st.lastFired ?? 0;
    const target = b._target;
    if (!target || target._dead) { continue; }
    if (now - st.lastFired < def.weapon.fireRate * TICK_MS) continue;

    const w = def.weapon;
    if (w.ammo) {
      if ((st.inventory[w.ammo] ?? 0) < 1) continue;
    }
    if (w.power && st.powerWorking === false) continue;
    if (w.coolant) {
      if (!consumeAdjacentFluid(b, fluidByTile, w.coolant, w.coolantPerShot ?? 1, markBuilding)) continue;
    }
    if (w.ammo) st.inventory[w.ammo] -= 1;

    const damage = w.damage ?? 10;
    if (w.aoe) {
      for (const e of enemies) {
        if (e._dead) continue;
        if (Math.hypot(e.x - target.x, e.y - target.y) <= w.aoe * TILE) {
          e.hp -= damage;
          if (e.hp <= 0) { e._dead = true; enemiesToDelete.push(e.id); enemiesChanged.delete(e.id); }
          else enemiesChanged.set(e.id, e);
        }
      }
    } else {
      target.hp -= damage;
      if (target.hp <= 0) { target._dead = true; enemiesToDelete.push(target.id); enemiesChanged.delete(target.id); }
      else enemiesChanged.set(target.id, target);
    }

    st.lastFired = now;
    setState(b, st);
    markBuilding(b);
  }

  await Promise.all([
    basesChanged.size ? sbUpsert(env, 'enemy_bases', [...basesChanged.values()], 'id') : null,
    enemiesChanged.size ? sbUpsert(env, 'enemies', [...enemiesChanged.values()], 'id') : null,
    buildingsChanged.size ? sbUpsert(env, 'buildings', [...buildingsChanged.values()], 'id') : null,
    oresChanged.size ? sbUpsert(env, 'ores', [...oresChanged.values()], 'id') : null,
    ...enemiesToDelete.map(id => sbDelete(env, 'enemies', `id=eq.${encodeURIComponent(id)}`)),
  ]);
}

// ---------- Электричество (ручные провода) ----------
async function computePower(env, liveBuildings, markBuilding, fluidByTile) {
  const liveById = new Map(liveBuildings.map(b => [b.id, b]));
  const wireNodes = liveBuildings.filter(b => isWireNodeDef(BUILDINGS[b.def_id]));
  if (!wireNodes.length) return;

  const parent = new Map();
  for (const b of wireNodes) parent.set(b.id, b.id);

  function find(x) {
    let p = parent.get(x);
    while (p !== x) {
      parent.set(x, parent.get(p));
      x = parent.get(x);
      p = parent.get(x);
    }
    return x;
  }
  function union(a, b) {
    const ra = find(a), rb = find(b);
    if (ra !== rb) parent.set(ra, rb);
  }

  for (const b of wireNodes) {
    const st = parseState(b);
    const links = Array.isArray(st.links) ? st.links : [];
    for (const tid of links) {
      const t = liveById.get(tid);
      if (!t) continue;
      const tdef = BUILDINGS[t.def_id];
      if (!isWireNodeDef(tdef)) continue;
      if (isSwitchOff(b) || isSwitchOff(t)) continue;
      union(b.id, t.id);
    }
  }

  const comps = new Map();
  const ensureComp = (root) => {
    if (!comps.has(root)) comps.set(root, { hasPole: false, generators: [], consumers: [], batteries: [], monitors: [] });
    return comps.get(root);
  };

  for (const b of wireNodes) {
    const def = BUILDINGS[b.def_id];
    const root = find(b.id);
    const comp = ensureComp(root);
    if (def.powerType === 'pole' || (def.powerType === 'switch' && !isSwitchOff(b))) comp.hasPole = true;
    if (def.powerType === 'generator') comp.generators.push(b);
    else if (def.powerType === 'battery') comp.batteries.push(b);
    else if (def.powerType === 'monitor') comp.monitors.push(b);
    else if ((def.powerNeed ?? 0) > 0) comp.consumers.push(b);
  }

  function factoryWantsWork(b) {
    const def = BUILDINGS[b.def_id];
    if (!def) return false;
    const st = parseState(b);
    st.inventory = st.inventory ?? {};
    let recipe;
    if (def.selectableRecipes) recipe = def.recipes[(st.recipeIndex ?? 0) % def.recipes.length];
    else if (def.autoRecipe) {
      recipe = def.recipes[0];
      for (const r of def.recipes) {
        if (Object.entries(r.inputs ?? {}).every(([id, qty]) => (st.inventory[id] ?? 0) >= qty)) { recipe = r; break; }
      }
    } else recipe = def.recipe;
    if (!recipe) return false;
    if (!Object.entries(recipe.inputs ?? {}).every(([id, qty]) => (st.inventory[id] ?? 0) >= qty)) return false;
    if (recipe.liquidInput) {
      if (!findAdjacentFluid(b, fluidByTile, recipe.liquidInput.fluid, recipe.liquidInput.amount)) return false;
    }
    return true;
  }

  for (const comp of comps.values()) {
    if (!comp.hasPole) {
      for (const c of comp.consumers) {
        const st = parseState(c);
        if (st.powerWorking !== false) { st.powerWorking = false; setState(c, st); markBuilding(c); }
      }
      for (const g of comp.generators) {
        const st = parseState(g);
        if (st.working !== false) { st.working = false; setState(g, st); markBuilding(g); }
      }
      for (const m of comp.monitors) {
        const st = parseState(m);
        st.energy = { production: 0, demand: 0, stored: 0, capacity: 0 };
        setState(m, st);
        markBuilding(m);
      }
      continue;
    }

    let production = 0;
    for (const g of comp.generators) {
      const def = BUILDINGS[g.def_id];
      const st = parseState(g);
      st.inventory = st.inventory ?? {};
      let active = false, prod = 0;

      if (g.def_id === 'solar_panel') {
        active = true; prod = def.powerOutput;
      } else if (def.fuelFluid) {
        if (consumeAdjacentFluid(g, fluidByTile, def.fuelFluid, def.fuelRate ?? 0.2, markBuilding)) {
          active = true; prod = def.powerOutput;
        }
      } else if (def.fuelItem) {
        const fuelQty = st.inventory[def.fuelItem] ?? 0;
        if (fuelQty > 0) {
          st.progress = (st.progress ?? 0) + (def.fuelItemRate ?? 0.05);
          if (st.progress >= 1) {
            st.progress -= 1;
            st.inventory[def.fuelItem] = fuelQty - 1;
          }
          if (def.coolantFluid) {
            if (consumeAdjacentFluid(g, fluidByTile, def.coolantFluid, def.coolantRate ?? 0.2, markBuilding)) {
              st.coolantDanger = 0;
              active = true; prod = def.powerOutput;
            } else {
              st.coolantDanger = (st.coolantDanger ?? 0) + 1;
              if (st.coolantDanger > 20 && def.explosive) g._explode = true;
            }
          } else { active = true; prod = def.powerOutput; }
        }
      }

      st.working = active;
      setState(g, st);
      markBuilding(g);
      if (active) production += prod;
    }

    let stored = 0, capacity = 0;
    for (const bt of comp.batteries) {
      const def = BUILDINGS[bt.def_id];
      const st = parseState(bt);
      st.charge = st.charge ?? 0;
      stored += st.charge;
      capacity += def.capacity ?? 0;
    }

    let demand = 0;
    const activeConsumers = [];
    for (const c of comp.consumers) {
      const def = BUILDINGS[c.def_id];
      if (!def.powerNeed) continue;
      let wants = false;
      if (def.category === 'weapon') wants = !!c._target;
      else if (def.category === 'miner') wants = true;
      else if (def.category === 'factory') wants = factoryWantsWork(c);
      else wants = true;

      if (wants) {
        demand += def.powerNeed;
        activeConsumers.push({ b: c, need: def.powerNeed });
      } else {
        const st = parseState(c);
        if (st.powerWorking !== false) { st.powerWorking = false; setState(c, st); markBuilding(c); }
      }
    }

    const available = production + stored;
    const workingSet = new Set();
    if (demand <= available) {
      for (const ac of activeConsumers) workingSet.add(ac.b.id);
      if (production >= demand) {
        let excess = production - demand;
        for (const bt of comp.batteries) {
          const def = BUILDINGS[bt.def_id];
          const st = parseState(bt);
          st.charge = st.charge ?? 0;
          const cap = def.capacity ?? 0;
          const add = Math.min(excess, cap - st.charge);
          if (add > 0) { st.charge += add; excess -= add; setState(bt, st); markBuilding(bt); }
          if (excess <= 0) break;
        }
      } else {
        let deficit = demand - production;
        for (const bt of comp.batteries) {
          const st = parseState(bt);
          st.charge = st.charge ?? 0;
          const take = Math.min(deficit, st.charge);
          if (take > 0) { st.charge -= take; deficit -= take; setState(bt, st); markBuilding(bt); }
          if (deficit <= 0) break;
        }
      }
    } else {
      let remaining = available;
      for (const ac of activeConsumers) {
        if (ac.need <= remaining) { remaining -= ac.need; workingSet.add(ac.b.id); }
      }
      const totalUsed = activeConsumers.filter(ac => workingSet.has(ac.b.id)).reduce((s, ac) => s + ac.need, 0);
      if (totalUsed > production) {
        let deficit = totalUsed - production;
        for (const bt of comp.batteries) {
          const st = parseState(bt);
          st.charge = st.charge ?? 0;
          const take = Math.min(deficit, st.charge);
          if (take > 0) { st.charge -= take; deficit -= take; setState(bt, st); markBuilding(bt); }
          if (deficit <= 0) break;
        }
      } else if (production > totalUsed) {
        let excess = production - totalUsed;
        for (const bt of comp.batteries) {
          const def = BUILDINGS[bt.def_id];
          const st = parseState(bt);
          st.charge = st.charge ?? 0;
          const cap = def.capacity ?? 0;
          const add = Math.min(excess, cap - st.charge);
          if (add > 0) { st.charge += add; excess -= add; setState(bt, st); markBuilding(bt); }
          if (excess <= 0) break;
        }
      }
    }

    for (const c of comp.consumers) {
      const st = parseState(c);
      const want = workingSet.has(c.id);
      if (st.powerWorking !== want) { st.powerWorking = want; setState(c, st); markBuilding(c); }
    }

    let totalStored = 0;
    for (const bt of comp.batteries) {
      const st = parseState(bt);
      totalStored += st.charge ?? 0;
    }
    for (const m of comp.monitors) {
      const st = parseState(m);
      st.energy = { production, demand, stored: totalStored, capacity };
      setState(m, st);
      markBuilding(m);
    }
  }

  // Взрыв реактора
  for (const g of liveBuildings) {
    if (!g._explode) continue;
    const gdef = BUILDINGS[g.def_id];
    const gcx = g.tile_x + gdef.size[0] / 2, gcy = g.tile_y + gdef.size[1] / 2;
    for (const b of liveBuildings) {
      if (b._deleted || b.id === g.id) continue;
      const bdef = BUILDINGS[b.def_id];
      if (!bdef) continue;
      const bcx = b.tile_x + bdef.size[0] / 2, bcy = b.tile_y + bdef.size[1] / 2;
      if (Math.hypot(gcx - bcx, gcy - bcy) <= 4) {
        b._deleted = true;
        await sbDelete(env, 'buildings', `id=eq.${encodeURIComponent(b.id)}`);
      }
    }
    g._deleted = true;
    await sbDelete(env, 'buildings', `id=eq.${encodeURIComponent(g.id)}`);
  }
}

// ---------- Жидкости: хелперы для заводов ----------
function findAdjacentFluid(b, fluidByTile, fluidId, amount) {
  for (let s = 0; s < 4; s++) {
    const nb = fluidByTile.get(`${b.tile_x + DIR_VEC[s][0]}:${b.tile_y + DIR_VEC[s][1]}`);
    if (!nb) continue;
    const st = parseState(nb);
    if (st.fluid === fluidId && (st.amount ?? 0) >= amount) return { b: nb, st };
  }
  return null;
}
function consumeAdjacentFluid(b, fluidByTile, fluidId, amount, markBuilding) {
  const res = findAdjacentFluid(b, fluidByTile, fluidId, amount);
  if (!res) return false;
  res.st.amount -= amount;
  if (res.st.amount <= 1e-6) { res.st.amount = 0; res.st.fluid = null; }
  setState(res.b, res.st);
  markBuilding(res.b);
  return true;
}
function findAdjacentFluidForOutput(b, fluidByTile, fluidId, amount) {
  for (let s = 0; s < 4; s++) {
    const nb = fluidByTile.get(`${b.tile_x + DIR_VEC[s][0]}:${b.tile_y + DIR_VEC[s][1]}`);
    if (!nb) continue;
    const def = BUILDINGS[nb.def_id];
    const st = parseState(nb);
    st.fluid = st.fluid ?? null;
    st.amount = st.amount ?? 0;
    if (st.fluid !== null && st.fluid !== fluidId) continue;
    const cap = def.fluidCapacity ?? 100;
    if (st.amount + amount <= cap) return { b: nb, st };
  }
  return null;
}
function produceAdjacentFluid(b, fluidByTile, fluidId, amount, markBuilding) {
  const res = findAdjacentFluidForOutput(b, fluidByTile, fluidId, amount);
  if (!res) return false;
  res.st.fluid = fluidId;
  res.st.amount += amount;
  setState(res.b, res.st);
  markBuilding(res.b);
  return true;
}

// ---------- Handlers ----------
async function handleJoin(req, env) {
  const url = new URL(req.url);
  const body = await req.json().catch(() => ({}));
  const initData = body.initData ?? '';
  const debug = url.searchParams.get('debug') === '1' || body.debug;
  let auth = await validateInitData(initData, env.BOT_TOKEN);
  if (!auth && debug) auth = { id: 999999, name: 'DebugPlayer' };
  if (!auth) return json({ error: 'auth' }, 401);

  let worlds = await sbGet(env, 'world', 'id=eq.1&limit=1');
  let world = worlds[0];
  if (!world) {
    const seed = Math.floor(Math.random() * 2 ** 31);
    await sbUpsert(env, 'world', [{ id: 1, seed, created_at: Date.now(), last_tick: Date.now() }], 'id');
    world = { seed };
  }
  await ensureInitialWorld(env, world.seed);

  let players = await sbGet(env, 'players', `telegram_id=eq.${auth.id}&limit=1`);
  let player = players[0];
  if (!player) {
    const pid = crypto.randomUUID();
    const row = { id: pid, telegram_id: auth.id, name: auth.name, x: 48, y: 48, hp: PLAYER_MAX_HP, last_seen: Date.now() };
    await sbInsert(env, 'players', [row]);
    player = row;
  } else {
    await sbPatch(env, 'players', `id=eq.${encodeURIComponent(player.id)}`, { last_seen: Date.now() });
  }

  return json({ player, seed: world.seed, itemDefs: ITEMS, buildingDefs: BUILDINGS });
}

async function handleSnapshot(req, env) {
  const url = new URL(req.url);
  const px = Number(url.searchParams.get('px') ?? 0);
  const py = Number(url.searchParams.get('py') ?? 0);
  const pid = url.searchParams.get('pid') ?? '';
  const R = VIEW_RADIUS;
  const tx1 = Math.floor((px - R) / TILE), tx2 = Math.ceil((px + R) / TILE);
  const ty1 = Math.floor((py - R) / TILE), ty2 = Math.ceil((py + R) / TILE);

  const worlds = await sbGet(env, 'world', 'id=eq.1&limit=1');
  if (worlds[0]) await ensureChunksAround(env, px, py, worlds[0].seed);

  const [players, buildings, ores, enemies, bases, myCores, rocks] = await Promise.all([
    sbGet(env, 'players', `x=gt.${px - R}&x=lt.${px + R}&y=gt.${py - R}&y=lt.${py + R}`),
    sbGet(env, 'buildings', `tile_x=gt.${tx1 - 4}&tile_x=lt.${tx2 + 4}&tile_y=gt.${ty1 - 4}&tile_y=lt.${ty2 + 4}`),
    sbGet(env, 'ores', `x=gt.${tx1}&x=lt.${tx2}&y=gt.${ty1}&y=lt.${ty2}&amount=gt.0`),
    sbGet(env, 'enemies', `x=gt.${px - R}&x=lt.${px + R}&y=gt.${py - R}&y=lt.${py + R}`),
    sbGet(env, 'enemy_bases'),
    pid ? sbGet(env, 'buildings', `def_id=eq.core&owner_id=eq.${encodeURIComponent(pid)}&limit=1`) : Promise.resolve([]),
    sbGet(env, 'rocks', `x=gte.${tx1 - 2}&x=lte.${tx2 + 2}&y=gte.${ty1 - 2}&y=lte.${ty2 + 2}`),
  ]);

  // Подтягиваем связанные по проводам здания, если их нет в выборке
  const byId = new Map(buildings.map(b => [b.id, b]));
  const linkIds = new Set();
  for (const b of buildings) {
    const st = parseState(b);
    if (Array.isArray(st.links)) for (const id of st.links) if (!byId.has(id)) linkIds.add(id);
  }
  if (linkIds.size) {
    const ids = [...linkIds];
    for (let i = 0; i < ids.length; i += 50) {
      const chunk = ids.slice(i, i + 50);
      const extra = await sbGet(env, 'buildings', `id=in.(${chunk.map(encodeURIComponent).join(',')})`);
      for (const b of extra) if (!byId.has(b.id)) byId.set(b.id, b);
    }
  }
  const allBuildings = [...byId.values()];

  const myCoreRow = myCores[0] ?? null;
  let myCoreInventory = {};
  if (myCoreRow?.state) { try { myCoreInventory = JSON.parse(myCoreRow.state).coreInventory ?? {}; } catch {} }

  const buildingsOut = allBuildings.map(b => {
    const def = BUILDINGS[b.def_id] ?? {};
    const st = parseState(b);
    let recipeName = null;
    if (def.selectableRecipes) recipeName = def.recipes[(st.recipeIndex ?? 0) % def.recipes.length]?.name;
    else if (def.autoRecipe) recipeName = 'авто';
    else if (def.recipe) recipeName = def.recipe.name;
    return {
      ...b,
      sprite: def.sprite ?? def.spriteBase ?? b.def_id,
      spriteBase: def.spriteBase,
      spriteTurret: def.spriteTurret,
      turret: def.turret ?? false,
      maxHp: def.hp ?? 1000,
      animated: def.animated ?? true,
      workingAnimationOnly: def.workingAnimationOnly ?? false,
      directional: def.directional ?? false,
      working: st.working ?? false,
      powerWorking: st.powerWorking,
      inventory: st.inventory,
      direction: st.direction,
      items: st.items ?? [],
      size: def.size ?? [1, 1],
      category: def.category,
      name: def.name ?? b.def_id,
      recipeName,
      selectableRecipes: !!def.selectableRecipes,
      powerNeed: def.powerNeed ?? 0,
      powerOutput: def.powerOutput ?? 0,
      fluid: st.fluid ?? null,
      fluidAmount: st.amount ?? 0,
      energy: st.energy ?? null,
      angle: st.angle ?? 0,
      isSwitch: def.powerType === 'switch',
      switchOn: st.on !== false,
      links: Array.isArray(st.links) ? st.links : [],
    };
  });

  const enemiesOut = enemies.map(e => ({
    ...e,
    sprite: ENEMIES[e.def_id]?.sprite ?? 'crawler',
    name: ENEMIES[e.def_id]?.name ?? e.def_id,
  }));

  return json({
    tick: Date.now(),
    players,
    buildings: buildingsOut,
    ores: ores.map(o => ({ ...o, x: o.x * TILE, y: o.y * TILE, isLiquid: !!ORES.find(x => x.id === o.ore_id && x.isLiquid) })),
    enemies: enemiesOut,
    bases,
    rocks,
    myCoreId: myCoreRow?.id ?? null,
    coreInventory: myCoreInventory,
  });
}

async function handleMove(req, env) {
  const { playerId, x, y, dx, dy } = await req.json();
  if (!playerId) return json({ error: 'playerId' }, 400);
  const players = await sbGet(env, 'players', `id=eq.${encodeURIComponent(playerId)}&limit=1`);
  const player = players[0];
  if (!player) return json({ error: 'player' }, 404);

  let nx, ny;
  if (x !== undefined && y !== undefined) {
    nx = Number(x); ny = Number(y);
    const d = Math.hypot(nx - player.x, ny - player.y);
    if (d > MAX_STEP_PER_SYNC) {
      const k = MAX_STEP_PER_SYNC / (d || 1);
      nx = player.x + (nx - player.x) * k;
      ny = player.y + (ny - player.y) * k;
    }
  } else {
    const len = Math.hypot(dx, dy) || 1;
    nx = player.x + (dx / len) * 20;
    ny = player.y + (dy / len) * 20;
  }

  const r = 5;
  const t = Math.floor(nx / TILE), u = Math.floor(ny / TILE);
  const [nearBuildings, nearRocks] = await Promise.all([
    sbGet(env, 'buildings', `tile_x=gt.${t - 4}&tile_x=lt.${t + 4}&tile_y=gt.${u - 4}&tile_y=lt.${u + 4}`),
    sbGet(env, 'rocks', `x=gte.${t - 1}&x=lte.${t + 1}&y=gte.${u - 1}&y=lte.${u + 1}`),
  ]);
  for (const rock of nearRocks) {
    if (circleIntersectsTile(nx, ny, r, rock.x, rock.y)) return json({ blocked: true, x: player.x, y: player.y });
  }
  for (const b of nearBuildings) {
    const def = BUILDINGS[b.def_id];
    if (def?.category === 'conveyor' || def?.category === 'pipe') continue;
    const [w, h] = def?.size ?? [1, 1];
    const bx = b.tile_x * TILE, by = b.tile_y * TILE;
    if (nx + r > bx && nx - r < bx + w * TILE && ny + r > by && ny - r < by + h * TILE) {
      return json({ blocked: true, x: player.x, y: player.y });
    }
  }
  await sbPatch(env, 'players', `id=eq.${encodeURIComponent(playerId)}`, { x: nx, y: ny });
  return json({ x: nx, y: ny });
}

function initBuildingState(def, direction) {
  const st = { direction: direction ?? 1 };
  if (isWireNodeDef(def)) st.links = [];
  if (def.category === 'core') st.coreInventory = {};
  if (def.fluidNode) { st.fluid = null; st.amount = 0; st.working = false; }
  if (def.category === 'factory') { st.inventory = {}; st.outputBuffer = {}; st.progress = 0; st.recipeIndex = 0; st.working = false; }
  if (def.category === 'miner') { st.inventory = {}; st.working = false; st.consumeProgress = 0; st.mineAccum = 0; }
  if (def.category === 'weapon') { st.inventory = {}; st.lastFired = 0; st.angle = 0; }
  if (def.powerType === 'battery') st.charge = 0;
  if (def.powerType === 'switch') st.on = true;
  if (def.powerType === 'monitor') st.energy = null;
  if (def.id === 'reactor') { st.inventory = {}; st.progress = 0; st.coolantDanger = 0; st.working = false; }
  if (def.category === 'conveyor') st.items = [];
  if (def.id === 'conveyor_splitter') st.splitNext = 0;
  return st;
}

async function handleBuild(req, env) {
  const { playerId, defId, tileX, tileY, direction } = await req.json();
  const def = BUILDINGS[defId];
  if (!def) return json({ error: 'def' }, 400);
  const players = await sbGet(env, 'players', `id=eq.${encodeURIComponent(playerId)}&limit=1`);
  const player = players[0];
  if (!player) return json({ error: 'player' }, 404);
  const distTiles = Math.hypot(tileX * TILE - player.x, tileY * TILE - player.y) / TILE;
  if (distTiles > 8) return json({ error: 'too far' }, 400);

  if (def.category === 'core') {
    const existing = await sbGet(env, 'buildings', `def_id=eq.core&owner_id=eq.${encodeURIComponent(playerId)}&limit=1`);
    if (existing.length) return json({ error: 'core exists' }, 400);
  }

  const [w, h] = def.size;
  const rocksHere = await sbGet(env, 'rocks', `x=gte.${tileX}&x=lte.${tileX + w - 1}&y=gte.${tileY}&y=lte.${tileY + h - 1}`);
  if (rocksHere.length) return json({ error: 'rock' }, 400);

  const near = await sbGet(env, 'buildings', `tile_x=lt.${tileX + w}&tile_y=lt.${tileY + h}&tile_x=gt.${tileX - 4}&tile_y=gt.${tileY - 4}`);
  const clash = near.find(b => {
    const bw = BUILDINGS[b.def_id]?.size?.[0] ?? 1;
    const bh = BUILDINGS[b.def_id]?.size?.[1] ?? 1;
    return tileX < b.tile_x + bw && tileX + w > b.tile_x && tileY < b.tile_y + bh && tileY + h > b.tile_y;
  });
  if (clash) return json({ error: 'occupied' }, 400);

  if (Object.keys(def.cost ?? {}).length > 0) {
    const cores = await sbGet(env, 'buildings', `def_id=eq.core&owner_id=eq.${encodeURIComponent(playerId)}&limit=1`);
    const core = cores[0];
    if (!core) return json({ error: 'no core' }, 400);
    const st = parseState(core);
    const inv = st.coreInventory ?? {};
    for (const [id, qty] of Object.entries(def.cost)) if ((inv[id] ?? 0) < qty) return json({ error: `not enough ${id}` }, 400);
    for (const [id, qty] of Object.entries(def.cost)) inv[id] -= qty;
    st.coreInventory = inv;
    setState(core, st);
    await sbPatch(env, 'buildings', `id=eq.${encodeURIComponent(core.id)}`, { state: core.state });
  }

  const id = crypto.randomUUID();
  const state = initBuildingState(def, direction);
  if (def.category === 'core') {
    const savedKey = `saved_core_inventory:${playerId}`;
    const saved = await sbGet(env, 'world_meta', `key=eq.${encodeURIComponent(savedKey)}&limit=1`);
    if (saved[0]?.value) {
      try { state.coreInventory = JSON.parse(saved[0].value); } catch { state.coreInventory = {}; }
      await sbDelete(env, 'world_meta', `key=eq.${encodeURIComponent(savedKey)}`);
    } else {
      const starterKey = `starter_granted:${playerId}`;
      const starter = await sbGet(env, 'world_meta', `key=eq.${encodeURIComponent(starterKey)}&limit=1`);
      if (!starter.length) {
        state.coreInventory = {
          chugunid_ingot: 20, chugunid_ore: 15, branzoviy_ore: 15,
          bolt: 10, chugunid_can: 2, kvaribid: 5,
        };
        await sbUpsert(env, 'world_meta', [{ key: starterKey, value: '1' }], 'key');
      } else {
        state.coreInventory = {};
      }
    }
  }
  await sbInsert(env, 'buildings', [{
    id, def_id: defId, owner_id: playerId, tile_x: tileX, tile_y: tileY, hp: def.hp, state: JSON.stringify(state),
  }]);
  return json({ id });
}

async function removeLinksToBuilding(env, ownerId, targetId) {
  const rows = await sbGet(env, 'buildings', `owner_id=eq.${encodeURIComponent(ownerId)}`);
  const updates = [];
  for (const b of rows) {
    if (b.id === targetId) continue;
    const st = parseState(b);
    if (Array.isArray(st.links) && st.links.includes(targetId)) {
      st.links = st.links.filter(id => id !== targetId);
      setState(b, st);
      updates.push(sbPatch(env, 'buildings', `id=eq.${encodeURIComponent(b.id)}`, { state: b.state }));
    }
  }
  await Promise.all(updates);
}

async function handleDemolish(req, env) {
  const { playerId, tileX, tileY } = await req.json();
  if (!playerId) return json({ error: 'playerId' }, 400);
  const players = await sbGet(env, 'players', `id=eq.${encodeURIComponent(playerId)}&limit=1`);
  const player = players[0];
  if (!player) return json({ error: 'player' }, 404);
  const distTiles = Math.hypot(tileX * TILE - player.x, tileY * TILE - player.y) / TILE;
  if (distTiles > 10) return json({ error: 'too far' }, 400);

  const candidates = await sbGet(env, 'buildings', `tile_x=lt.${tileX + 4}&tile_y=lt.${tileY + 4}&tile_x=gt.${tileX - 4}&tile_y=gt.${tileY - 4}`);
  const target = candidates.find(b => {
    const [w, h] = BUILDINGS[b.def_id]?.size ?? [1, 1];
    return tileX >= b.tile_x && tileX < b.tile_x + w && tileY >= b.tile_y && tileY < b.tile_y + h;
  });
  if (!target) return json({ error: 'no building' }, 404);
  if (target.owner_id !== playerId) return json({ error: 'not owner' }, 403);

  await removeLinksToBuilding(env, playerId, target.id);

  if (target.def_id === 'core') {
    const st = parseState(target);
    const savedKey = `saved_core_inventory:${playerId}`;
    await sbUpsert(env, 'world_meta', [{ key: savedKey, value: JSON.stringify(st.coreInventory ?? {}) }], 'key');
    await sbDelete(env, 'buildings', `id=eq.${encodeURIComponent(target.id)}`);
    return json({ ok: true, removed: target.id });
  }

  const def = BUILDINGS[target.def_id];
  if (def?.cost && Object.keys(def.cost).length) {
    const cores = await sbGet(env, 'buildings', `def_id=eq.core&owner_id=eq.${encodeURIComponent(playerId)}&limit=1`);
    const core = cores[0];
    if (core) {
      const st = parseState(core);
      st.coreInventory = st.coreInventory ?? {};
      for (const [id, qty] of Object.entries(def.cost)) st.coreInventory[id] = (st.coreInventory[id] ?? 0) + qty;
      setState(core, st);
      await sbPatch(env, 'buildings', `id=eq.${encodeURIComponent(core.id)}`, { state: core.state });
    }
  }
  await sbDelete(env, 'buildings', `id=eq.${encodeURIComponent(target.id)}`);
  return json({ ok: true, removed: target.id });
}

async function handleCoreSend(req, env) {
  const { coreId, items, playerId } = await req.json();
  const cores = await sbGet(env, 'buildings', `id=eq.${encodeURIComponent(coreId)}&def_id=eq.core&limit=1`);
  const core = cores[0];
  if (!core) return json({ error: 'no core' }, 404);
  if (!playerId || core.owner_id !== playerId) return json({ error: 'not owner' }, 403);
  const st = parseState(core);
  st.coreInventory = st.coreInventory ?? {};
  let totalValue = 0;
  for (const [id, qty] of Object.entries(items)) {
    if ((st.coreInventory[id] ?? 0) < qty) return json({ error: `not enough ${id}` }, 400);
    st.coreInventory[id] -= qty;
    totalValue += qty * (ITEMS[id]?.price ?? 0);
  }
  setState(core, st);
  await sbPatch(env, 'buildings', `id=eq.${encodeURIComponent(coreId)}`, { state: core.state });
  return json({ ok: true, value: totalValue });
}

async function handleRecipe(req, env) {
  const { playerId, buildingId } = await req.json();
  if (!playerId || !buildingId) return json({ error: 'args' }, 400);
  const players = await sbGet(env, 'players', `id=eq.${encodeURIComponent(playerId)}&limit=1`);
  if (!players[0]) return json({ error: 'player' }, 404);
  const rows = await sbGet(env, 'buildings', `id=eq.${encodeURIComponent(buildingId)}&limit=1`);
  const b = rows[0];
  if (!b) return json({ error: 'no building' }, 404);
  if (b.owner_id !== playerId) return json({ error: 'not owner' }, 403);
  const def = BUILDINGS[b.def_id];
  const st = parseState(b);
  if (def.selectableRecipes) {
    st.recipeIndex = ((st.recipeIndex ?? 0) + 1) % def.recipes.length;
    setState(b, st);
    await sbPatch(env, 'buildings', `id=eq.${encodeURIComponent(b.id)}`, { state: b.state });
    return json({ ok: true, recipeIndex: st.recipeIndex });
  }
  if (def.powerType === 'switch') {
    st.on = st.on === false ? true : false;
    setState(b, st);
    await sbPatch(env, 'buildings', `id=eq.${encodeURIComponent(b.id)}`, { state: b.state });
    return json({ ok: true, on: st.on });
  }
  return json({ error: 'not toggleable' }, 400);
}

async function handleConnect(req, env) {
  const { playerId, fromId, toId } = await req.json();
  if (!playerId || !fromId || !toId || fromId === toId) return json({ error: 'args' }, 400);
  const players = await sbGet(env, 'players', `id=eq.${encodeURIComponent(playerId)}&limit=1`);
  if (!players[0]) return json({ error: 'player' }, 404);
  const [fromRows, toRows] = await Promise.all([
    sbGet(env, 'buildings', `id=eq.${encodeURIComponent(fromId)}&limit=1`),
    sbGet(env, 'buildings', `id=eq.${encodeURIComponent(toId)}&limit=1`),
  ]);
  const fromB = fromRows[0], toB = toRows[0];
  if (!fromB || !toB) return json({ error: 'not found' }, 404);
  if (fromB.owner_id !== playerId || toB.owner_id !== playerId) return json({ error: 'not owner' }, 403);
  const fromDef = BUILDINGS[fromB.def_id], toDef = BUILDINGS[toB.def_id];
  if (!fromDef || !toDef) return json({ error: 'def' }, 400);
  if (!isPoleDef(fromDef)) return json({ error: 'from must be pole' }, 400);
  if (!isWireNodeDef(toDef)) return json({ error: 'target not wire node' }, 400);

  const fromCx = fromB.tile_x * TILE + (fromDef.size[0] * TILE) / 2;
  const fromCy = fromB.tile_y * TILE + (fromDef.size[1] * TILE) / 2;
  const toCx = toB.tile_x * TILE + (toDef.size[0] * TILE) / 2;
  const toCy = toB.tile_y * TILE + (toDef.size[1] * TILE) / 2;
  if (Math.hypot(fromCx - toCx, fromCy - toCy) > MAX_WIRE_TILES * TILE) return json({ error: 'too far' }, 400);

  const fst = parseState(fromB); fst.links = Array.isArray(fst.links) ? fst.links : [];
  const tst = parseState(toB); tst.links = Array.isArray(tst.links) ? tst.links : [];
  if (!fst.links.includes(toB.id)) fst.links.push(toB.id);
  if (!tst.links.includes(fromB.id)) tst.links.push(fromB.id);
  setState(fromB, fst); setState(toB, tst);
  await Promise.all([
    sbPatch(env, 'buildings', `id=eq.${encodeURIComponent(fromB.id)}`, { state: fromB.state }),
    sbPatch(env, 'buildings', `id=eq.${encodeURIComponent(toB.id)}`, { state: toB.state }),
  ]);
  return json({ ok: true });
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    const path = url.pathname;
    try {
      if (path === '/api/join' && req.method === 'POST') return await handleJoin(req, env);
      if (path === '/api/snapshot') { ctx.waitUntil(maybeGameTick(env)); return await handleSnapshot(req, env); }
      if (path === '/api/move' && req.method === 'POST') { ctx.waitUntil(maybeGameTick(env)); return await handleMove(req, env); }
      if (path === '/api/build' && req.method === 'POST') return await handleBuild(req, env);
      if (path === '/api/demolish' && req.method === 'POST') return await handleDemolish(req, env);
      if (path === '/api/core-send' && req.method === 'POST') return await handleCoreSend(req, env);
      if (path === '/api/recipe' && req.method === 'POST') return await handleRecipe(req, env);
      if (path === '/api/connect' && req.method === 'POST') return await handleConnect(req, env);
      return json({ error: 'not found' }, 404);
    } catch (e) {
      console.error('api error', e);
      return json({ error: String(e?.message ?? e) }, 500);
    }
  },
};