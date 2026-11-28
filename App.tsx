import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  ImageBackground,
  Linking,
  Platform,
  SafeAreaView,
  ScrollView,
  StatusBar as RNStatusBar,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  TextInput,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import * as Notifications from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import * as Speech from 'expo-speech';

// Логотип Qamqor (файл assets/logo.png)
const LOGO = require('./assets/logo.png');
const HEADER_IMAGE = require('./assets/header.jpg'); // таулар мен киіз үй

// Сервер ИИ-помощника (Supabase). Значения берутся из файла .env.local
const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const SUPABASE_KEY = process.env.EXPO_PUBLIC_SUPABASE_KEY ?? '';
const AI_READY = SUPABASE_URL.startsWith('https://') && !SUPABASE_URL.includes('ВАШ') && SUPABASE_KEY.length > 20;
type AiMessage = { role: 'user' | 'assistant'; content: string };

// Показывать уведомление, даже когда приложение открыто
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

type Lang = 'kk' | 'ru';
type Tab = 'home' | 'tasks' | 'family' | 'guides' | 'settings';
type Filter = 'today' | 'week' | 'all';
type IconName = keyof typeof Ionicons.glyphMap;

// ---------- Тексты на двух языках ----------
const T = {
  kk: {
    morning: 'Қайырлы таң!',
    day: 'Қайырлы күн!',
    evening: 'Қайырлы кеш!',
    myFamily: 'Менің жақындарым',
    all: 'Барлығы',
    call: 'Қоңырау',
    callLong: 'Қоңырау шалу',
    todayTasks: 'Бүгінгі міндеттер',
    noTasks: 'Бүгін міндет жоқ',
    sosTitle: 'Көмек керек пе?',
    sosHint: 'Өзіңізді нашар сезінсеңіз, басыңыз',
    sosScreenHint: 'WhatsApp арқылы хабар жіберу үшін басыңыз. Кімге:',
    sosMessage: 'Маған көмек керек! Маған тез қоңырау шалыңыз. (Qamqor)',
    sosOpened: 'WhatsApp ашылды. Хабарды жіберу үшін онда «Жіберу» батырмасын басыңыз.',
    sosResend: 'WhatsApp-ты қайта ашу',
    sosLocating: 'Орныңыз анықталуда…',
    sosWithLocation: 'Хабарға картадағы орныңыз қосылды.',
    sosNoLocation: 'Орныңыз анықталмады, хабар орынсыз дайындалды.',
    myLocation: 'Менің орным',
    sosBar: 'Көмек керек',
    aiTitle: 'Qamqor көмекші',
    aiEntry: 'Көмекшіден сұрау',
    aiEntrySub: 'Телефон туралы кез келген сұрақ қойыңыз',
    aiPlaceholder: 'Сұрағыңызды жазыңыз…',
    aiMicHint: 'Жазу қиын болса, пернетақтадағы микрофонды басып, сұрағыңызды айтыңыз',
    aiThinking: 'Көмекші ойланып жатыр…',
    aiWelcome: 'Сәлеметсіз бе! Мен телефонды қолдануға көмектесемін. Не білгіңіз келеді?',
    aiEx1: 'WhatsApp-та фото қалай жіберемін?',
    aiEx2: 'Телефонның дыбысын қалай қаттырақ етемін?',
    aiEx3: 'eGov-қа қалай кіремін?',
    aiWarning: 'Көмекші қателесуі мүмкін. Денсаулық пен ақша туралы жақындарыңызбен ақылдасыңыз.',
    aiNoNet: 'Интернет жоқ немесе сервер жауап бермеді. Сәлден соң қайталап көріңіз.',
    aiNotSet: 'Көмекші әлі қосылмаған (сервер бапталмаған).',
    aiTooLong: 'Сұрақ тым ұзын, қысқартып жазыңыз.',
    aiEmpty: 'Алдымен сұрақ жазыңыз',
    aiClear: 'Жаңа сұхбат',
    emergencyTitle: 'Жедел қызметтер',
    dialHint: 'Нөмір өзі теріледі, тек жасыл трубканы басыңыз',
    waError: 'WhatsApp ашылмады. Қолданба орнатылғанын тексеріңіз немесе қоңырау шалыңыз.',
    video: 'WhatsApp',
    call112: '112-ге қоңырау',
    cancel: 'Болдырмау',
    tabHome: 'Басты бет',
    tabTasks: 'Міндеттер',
    tabFamily: 'Жақындар',
    tabSettings: 'Баптаулар',
    tasksTitle: 'Міндеттерім',
    today: 'Бүгін',
    week: 'Апта',
    allTab: 'Барлығы',
    remindersTitle: 'Еске салғыштар',
    remindersHint: 'Сізге маңызды істерді еске салады',
    familyTitle: 'Жақындарым',
    addPerson: 'Жаңа адам қосу',
    soon: 'Бұл бөлім жақында қосылады',
    settingsTitle: 'Баптаулар',
    language: 'Тіл',
    languageValue: 'Қазақша',
    bigText: 'Ірі қаріп',
    dark: 'Қараңғы режим',
    easy: 'Жеңіл режим',
    notifications: 'Хабарландырулар',
    about: 'Қолданба туралы',
    easyTitle: 'Жеңіл режим',
    fullMode: 'Толық режим',
    nextTask: 'Келесі іс',
    done: 'Орындадым',
    doneAlready: 'Орындалды',
    addTask: 'Іс қосу',
    newTask: 'Жаңа іс',
    taskName: 'Не істеу керек?',
    taskPlaceholder: 'Мысалы: Дәрі ішу',
    kind: 'Түрі',
    time: 'Уақыты',
    repeat: 'Қайталау',
    once: 'Бір рет',
    daily: 'Күн сайын',
    tomorrow: 'Ертең',
    save: 'Сақтау',
    test1: 'Тексеру: 1 минуттан кейін',
    nameError: 'Істің атын жазыңыз',
    noPermission: 'Хабарландыруға рұқсат жоқ. Телефон баптауларынан рұқсат беріңіз, әйтпесе еске салғыш келмейді.',
    timeCame: 'Уақыты келді',
    later: '10 минуттан кейін еске салу',
    deleteAsk: 'Бұл істі өшіру керек пе?',
    delete: 'Өшіру',
    notifTitle: 'Qamqor: еске салу',
    longPressHint: 'Істі өшіру үшін оны басып ұстап тұрыңыз',
    kindPill: 'Дәрі',
    kindDoctor: 'Дәрігер',
    kindPay: 'Төлем',
    kindOther: 'Басқа',
    tabGuides: 'Нұсқаулар',
    guidesTitle: 'Нұсқаулар',
    guidesHint: 'Телефонды қолдануды қадамдап үйреніңіз',
    stepsCount: 'қадам',
    next: 'Келесі',
    prev: 'Артқа',
    finish: 'Дайын',
    mayDiffer: 'Телефоныңызда атаулар сәл басқаша болуы мүмкін',
    newPerson: 'Жаңа адам',
    personName: 'Аты',
    namePh: 'Мысалы: Дана',
    relationQ: 'Сізге кім болады?',
    phone: 'Телефон нөмірі',
    addPhoto: 'Фото қосу',
    changePhoto: 'Фотоны ауыстыру',
    personNameError: 'Атын жазыңыз',
    phoneError: 'Нөмірді толық жазыңыз',
    sosReceiver: 'SOS алады',
    makeSos: 'SOS осы адамға жіберілсін',
    personMenu: 'Не істейміз?',
    setPhoto: 'Фото қою',
    deletePerson: 'Тізімнен өшіру',
    noContacts: 'Әзірге ешкім жоқ. Жақыныңызды қосыңыз.',
    personHint: 'Фото қою немесе өшіру үшін адамды басып ұстап тұрыңыз',
    noSosContact: 'SOS жіберетін адам жоқ. «Жақындар» бөлімінде адам қосыңыз.',
    nameQ: 'Сізді қалай атайық?',
    nameQPh: 'Мысалы: Айгүл',
    skip: 'Өткізу',
    start: 'Бастау',
    replayIntro: 'Таныстыруды қайта көрсету',
    listen: 'Тыңдау',
    stopListen: 'Тоқтату',
    readAloud: 'Еске салғыш пен көмекші жауабын дауыстап оқу',
    sendAlso: 'Басқа жақындарға да жіберу:',
    noKkVoice:
      'Телефонда қазақ дауысы табылмады, сондықтан мәтінді орыс дауысы оқиды. Телефон баптауларындағы «Мәтінді дыбыстау» бөлімінен қазақ тілін қосып көріңіз.',
    intro1: 'Жақындарға бір басумен қоңырау',
    intro1Sub: 'Адамның суретін және жасыл батырманы басыңыз',
    intro2: 'Маңызды істерді еске салады',
    intro2Sub: 'Дәрі, дәрігер, төлем: уақыты келгенде телефон өзі хабар береді',
    intro3: 'Көмек керек болса, SOS',
    intro3Sub: 'Қызыл батырма жақыныңызға WhatsApp арқылы хабар дайындайды',
  },
  ru: {
    morning: 'Доброе утро!',
    day: 'Добрый день!',
    evening: 'Добрый вечер!',
    myFamily: 'Мои близкие',
    all: 'Все',
    call: 'Звонок',
    callLong: 'Позвонить',
    todayTasks: 'Дела на сегодня',
    noTasks: 'На сегодня дел нет',
    sosTitle: 'Нужна помощь?',
    sosHint: 'Если вам плохо, нажмите',
    sosScreenHint: 'Нажмите, чтобы отправить сообщение в WhatsApp. Кому:',
    sosMessage: 'Мне нужна помощь! Срочно позвоните мне. (Qamqor)',
    sosOpened: 'WhatsApp открыт. Чтобы сообщение ушло, нажмите там «Отправить».',
    sosResend: 'Открыть WhatsApp снова',
    sosLocating: 'Определяем, где вы…',
    sosWithLocation: 'К сообщению добавлено ваше место на карте.',
    sosNoLocation: 'Не удалось определить место, сообщение подготовлено без него.',
    myLocation: 'Где я',
    sosBar: 'Нужна помощь',
    aiTitle: 'Qamqor көмекші',
    aiEntry: 'Спросить помощника',
    aiEntrySub: 'Задайте любой вопрос о телефоне',
    aiPlaceholder: 'Напишите ваш вопрос…',
    aiMicHint: 'Если трудно печатать, нажмите микрофон на клавиатуре и скажите вопрос',
    aiThinking: 'Помощник думает…',
    aiWelcome: 'Здравствуйте! Я помогу разобраться с телефоном. Что вы хотите узнать?',
    aiEx1: 'Как отправить фото в WhatsApp?',
    aiEx2: 'Как сделать звук телефона громче?',
    aiEx3: 'Как войти в eGov?',
    aiWarning: 'Помощник может ошибаться. О здоровье и деньгах советуйтесь с близкими.',
    aiNoNet: 'Нет интернета или сервер не ответил. Попробуйте чуть позже.',
    aiNotSet: 'Помощник ещё не подключён (сервер не настроен).',
    aiTooLong: 'Вопрос слишком длинный, напишите короче.',
    aiEmpty: 'Сначала напишите вопрос',
    aiClear: 'Новый разговор',
    emergencyTitle: 'Экстренные службы',
    dialHint: 'Номер наберётся сам, останется нажать зелёную трубку',
    waError: 'Не удалось открыть WhatsApp. Проверьте, что он установлен, или позвоните.',
    video: 'WhatsApp',
    call112: 'Позвонить 112',
    cancel: 'Отмена',
    tabHome: 'Главная',
    tabTasks: 'Дела',
    tabFamily: 'Близкие',
    tabSettings: 'Настройки',
    tasksTitle: 'Мои дела',
    today: 'Сегодня',
    week: 'Неделя',
    allTab: 'Все',
    remindersTitle: 'Напоминания',
    remindersHint: 'Приложение напомнит о важных делах',
    familyTitle: 'Мои близкие',
    addPerson: 'Добавить человека',
    soon: 'Этот раздел скоро появится',
    settingsTitle: 'Настройки',
    language: 'Язык',
    languageValue: 'Русский',
    bigText: 'Крупный шрифт',
    dark: 'Тёмная тема',
    easy: 'Простой режим',
    notifications: 'Уведомления',
    about: 'О приложении',
    easyTitle: 'Простой режим',
    fullMode: 'Обычный режим',
    nextTask: 'Следующее дело',
    done: 'Сделала',
    doneAlready: 'Сделано',
    addTask: 'Добавить дело',
    newTask: 'Новое дело',
    taskName: 'Что нужно сделать?',
    taskPlaceholder: 'Например: Выпить лекарство',
    kind: 'Тип',
    time: 'Время',
    repeat: 'Повтор',
    once: 'Один раз',
    daily: 'Каждый день',
    tomorrow: 'Завтра',
    save: 'Сохранить',
    test1: 'Проверка: через 1 минуту',
    nameError: 'Напишите, что нужно сделать',
    noPermission: 'Нет разрешения на уведомления. Разрешите их в настройках телефона, иначе напоминание не придёт.',
    timeCame: 'Пора',
    later: 'Напомнить через 10 минут',
    deleteAsk: 'Удалить это дело?',
    delete: 'Удалить',
    notifTitle: 'Qamqor: напоминание',
    longPressHint: 'Чтобы удалить дело, нажмите на него и подержите',
    kindPill: 'Лекарство',
    kindDoctor: 'Врач',
    kindPay: 'Оплата',
    kindOther: 'Другое',
    tabGuides: 'Инструкции',
    guidesTitle: 'Инструкции',
    guidesHint: 'Пошаговые подсказки по телефону',
    stepsCount: 'шага',
    next: 'Далее',
    prev: 'Назад',
    finish: 'Готово',
    mayDiffer: 'На вашем телефоне названия могут немного отличаться',
    newPerson: 'Новый человек',
    personName: 'Имя',
    namePh: 'Например: Дана',
    relationQ: 'Кем вам приходится?',
    phone: 'Номер телефона',
    addPhoto: 'Добавить фото',
    changePhoto: 'Сменить фото',
    personNameError: 'Напишите имя',
    phoneError: 'Напишите номер полностью',
    sosReceiver: 'Получает SOS',
    makeSos: 'Отправлять SOS этому человеку',
    personMenu: 'Что сделать?',
    setPhoto: 'Поставить фото',
    deletePerson: 'Удалить из списка',
    noContacts: 'Пока никого нет. Добавьте близкого.',
    personHint: 'Чтобы поставить фото или удалить, нажмите на человека и подержите',
    noSosContact: 'Некому отправить SOS. Добавьте человека в разделе «Близкие».',
    nameQ: 'Как к вам обращаться?',
    nameQPh: 'Например: Айгүл',
    skip: 'Пропустить',
    start: 'Начать',
    replayIntro: 'Показать знакомство заново',
    listen: 'Слушать',
    stopListen: 'Остановить',
    readAloud: 'Читать вслух напоминания и ответы помощника',
    sendAlso: 'Отправить и другим близким:',
    noKkVoice:
      'На телефоне не найден казахский голос, поэтому текст прочитает русский голос. Попробуйте добавить казахский язык в настройках телефона, в разделе «Синтез речи».',
    intro1: 'Звонок близким одним нажатием',
    intro1Sub: 'Нажмите на зелёную кнопку под фото человека',
    intro2: 'Напоминает о важных делах',
    intro2Sub: 'Лекарство, врач, оплата: телефон сам подскажет, когда придёт время',
    intro3: 'Если нужна помощь, SOS',
    intro3Sub: 'Красная кнопка подготовит сообщение близкому в WhatsApp',
  },
};

const KK_DAYS = ['Жексенбі', 'Дүйсенбі', 'Сейсенбі', 'Сәрсенбі', 'Бейсенбі', 'Жұма', 'Сенбі'];
const KK_MONTHS = ['қаңтар', 'ақпан', 'наурыз', 'сәуір', 'мамыр', 'маусым', 'шілде', 'тамыз', 'қыркүйек', 'қазан', 'қараша', 'желтоқсан'];
const RU_DAYS = ['Воскресенье', 'Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота'];
const RU_MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];

function formatDate(d: Date, lang: Lang) {
  return lang === 'kk'
    ? `${KK_DAYS[d.getDay()]}, ${d.getDate()} ${KK_MONTHS[d.getMonth()]}`
    : `${RU_DAYS[d.getDay()]}, ${d.getDate()} ${RU_MONTHS[d.getMonth()]}`;
}

// ---------- Тестовые данные (потом придут из базы) ----------
type Contact = {
  id: string;
  name: string;
  relation: Record<Lang, string>;
  phone: string;
  color: string;
  photo?: string; // адрес фото на телефоне
  sos?: boolean; // этому человеку уходит SOS
};

const RELATIONS: Record<Lang, string>[] = [
  { kk: 'Қызы', ru: 'Дочь' },
  { kk: 'Ұлы', ru: 'Сын' },
  { kk: 'Немересі', ru: 'Внук / внучка' },
  { kk: 'Жұбайы', ru: 'Супруг(а)' },
  { kk: 'Қарындасы', ru: 'Сестра' },
  { kk: 'Інісі', ru: 'Брат' },
  { kk: 'Көршісі', ru: 'Сосед(ка)' },
  { kk: 'Досы', ru: 'Друг' },
];
const AVATAR_COLORS = ['#F4C0D1', '#B5D4F4', '#FAC775', '#C0DD97', '#CECBF6', '#9FE1CB'];
const CONTACTS_KEY = 'qamqor.contacts.v1';

const INITIAL_CONTACTS: Contact[] = [
  { id: '1', name: 'Дана', relation: { kk: 'Қызы', ru: 'Дочь' }, phone: '+77001234567', color: '#F4C0D1', sos: true },
  { id: '2', name: 'Арман', relation: { kk: 'Ұлы', ru: 'Сын' }, phone: '+77007654321', color: '#B5D4F4' },
  { id: '3', name: 'Айгүл', relation: { kk: 'Қарындасы', ru: 'Сестра' }, phone: '+77001112233', color: '#FAC775' },
  { id: '4', name: 'Ерлан', relation: { kk: 'Інісі', ru: 'Брат' }, phone: '+77004445566', color: '#C0DD97' },
];

type Kind = 'pill' | 'doctor' | 'pay' | 'other';
const KIND_ICON: Record<Kind, IconName> = {
  pill: 'medkit-outline',
  doctor: 'medical-outline',
  pay: 'document-text-outline',
  other: 'star-outline',
};

type Task = {
  id: string;
  kind: Kind;
  title: Record<Lang, string>;
  hour: number;
  minute: number;
  repeat: 'once' | 'daily';
  when: 'today' | 'tomorrow' | 'week';
  date?: string; // для разовых дел: день, на который назначено (ГГГГ-ММ-ДД)
  note?: Record<Lang, string>; // своя подпись вместо времени
  doneOn?: string; // день, когда отмечено «сделано» (ГГГГ-ММ-ДД)
  notificationId?: string;
};

const pad = (n: number) => String(n).padStart(2, '0');
const dayKey = (d: Date = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const isDone = (task: Task) => task.doneOn === dayKey();

// Когда дело: сегодня, завтра, позже или уже прошло
function dayOf(task: Task): 'today' | 'tomorrow' | 'later' | 'past' {
  if (task.repeat === 'daily') return 'today';
  if (!task.date) return task.when === 'week' ? 'later' : task.when; // старые записи без даты
  const today = dayKey();
  const tmr = new Date();
  tmr.setDate(tmr.getDate() + 1);
  if (task.date === today) return 'today';
  if (task.date === dayKey(tmr)) return 'tomorrow';
  return task.date < today ? 'past' : 'later';
}

// Ближайшее время: сегодня, а если уже прошло — завтра
function nextDate(hour: number, minute: number) {
  const d = new Date();
  d.setHours(hour, minute, 0, 0);
  if (d.getTime() <= Date.now()) d.setDate(d.getDate() + 1);
  return d;
}

const TASKS_KEY = 'qamqor.tasks.v1';
const SETTINGS_KEY = 'qamqor.settings.v1';
const CHANNEL_ID = 'reminders';

const INITIAL_TASKS: Task[] = [
  { id: 't1', kind: 'pill', title: { kk: 'Таблетка қабылдау', ru: 'Принять таблетку' }, hour: 9, minute: 0, repeat: 'daily', when: 'today' },
  { id: 't2', kind: 'doctor', title: { kk: 'Дәрігерге бару', ru: 'Сходить к врачу' }, hour: 14, minute: 30, repeat: 'once', when: 'today', date: dayKey() },
  { id: 't3', kind: 'pay', title: { kk: 'Коммуналдық төлем', ru: 'Оплатить коммуналку' }, hour: 12, minute: 0, repeat: 'once', when: 'week', note: { kk: 'Күні: 30.11', ru: 'Срок: 30.11' } },
];

// ---------- Экстренные службы Казахстана ----------
const EMERGENCY: { number: string; icon: IconName; label: Record<Lang, string> }[] = [
  { number: '103', icon: 'medkit', label: { kk: 'Жедел жәрдем', ru: 'Скорая помощь' } },
  { number: '112', icon: 'alert-circle', label: { kk: 'Бірыңғай нөмір', ru: 'Единый номер' } },
  { number: '102', icon: 'shield', label: { kk: 'Полиция', ru: 'Полиция' } },
  { number: '101', icon: 'flame', label: { kk: 'Өрт сөндіру', ru: 'Пожарные' } },
  { number: '104', icon: 'bonfire', label: { kk: 'Газ қызметі', ru: 'Газовая служба' } },
];

// ---------- Инструкции ----------
type Guide = {
  id: string;
  icon: IconName;
  color: string;
  title: Record<Lang, string>;
  steps: { icon: IconName; text: Record<Lang, string> }[];
};

const GUIDES: Guide[] = [
  {
    id: 'video',
    icon: 'videocam',
    color: '#1E8E3E',
    title: { kk: 'WhatsApp арқылы бейнеқоңырау', ru: 'Видеозвонок в WhatsApp' },
    steps: [
      { icon: 'logo-whatsapp', text: { kk: 'WhatsApp қолданбасын ашыңыз.', ru: 'Откройте приложение WhatsApp.' } },
      { icon: 'chatbubbles-outline', text: { kk: 'Керек адамның чатын басыңыз.', ru: 'Нажмите на чат нужного человека.' } },
      { icon: 'videocam-outline', text: { kk: 'Жоғарғы оң жақтағы камера белгісін басыңыз.', ru: 'Нажмите значок камеры вверху справа.' } },
      { icon: 'call-outline', text: { kk: 'Сөйлесуді аяқтау үшін қызыл батырманы басыңыз.', ru: 'Чтобы закончить разговор, нажмите красную кнопку.' } },
    ],
  },
  {
    id: 'wifi',
    icon: 'wifi',
    color: '#1B5FC9',
    title: { kk: 'Wi-Fi-ға қосылу', ru: 'Подключиться к Wi-Fi' },
    steps: [
      { icon: 'settings-outline', text: { kk: 'Телефонның «Баптаулар» қолданбасын ашыңыз.', ru: 'Откройте «Настройки» телефона.' } },
      { icon: 'wifi-outline', text: { kk: '«Wi-Fi» бөлімін басыңыз. Кейде ол «Қосылымдар» ішінде тұрады.', ru: 'Нажмите «Wi-Fi». Иногда он находится внутри раздела «Подключения».' } },
      { icon: 'list-outline', text: { kk: 'Тізімнен үйдегі желінің атын таңдаңыз.', ru: 'Выберите в списке название домашней сети.' } },
      { icon: 'key-outline', text: { kk: 'Құпия сөзді енгізіп, «Қосылу» батырмасын басыңыз. Құпия сөз көбіне роутердің астындағы жапсырмада жазылған.', ru: 'Введите пароль и нажмите «Подключить». Пароль часто написан на наклейке снизу роутера.' } },
    ],
  },
  {
    id: 'font',
    icon: 'text',
    color: '#854F0B',
    title: { kk: 'Телефонда қаріпті үлкейту', ru: 'Увеличить шрифт на телефоне' },
    steps: [
      { icon: 'settings-outline', text: { kk: 'Телефонның «Баптаулар» қолданбасын ашыңыз.', ru: 'Откройте «Настройки» телефона.' } },
      { icon: 'phone-portrait-outline', text: { kk: '«Дисплей» бөлімін ашыңыз.', ru: 'Откройте раздел «Дисплей».' } },
      { icon: 'text-outline', text: { kk: '«Қаріп өлшемі» тармағын басыңыз.', ru: 'Нажмите «Размер шрифта».' } },
      { icon: 'add-circle-outline', text: { kk: 'Сырғытпаны оңға жылжытыңыз. Мәтін бірден үлкейеді.', ru: 'Передвиньте ползунок вправо. Текст сразу станет крупнее.' } },
    ],
  },
  {
    id: 'fraud',
    icon: 'shield-checkmark',
    color: '#D32F2F',
    title: { kk: 'Алаяқтардан сақтану', ru: 'Защита от мошенников' },
    steps: [
      { icon: 'lock-closed-outline', text: { kk: 'SMS-кодты ешкімге айтпаңыз. Банк ешқашан кодты телефонмен сұрамайды.', ru: 'Никому не называйте код из SMS. Банк никогда не спрашивает его по телефону.' } },
      { icon: 'call-outline', text: { kk: '«Туысыңыз қиын жағдайда, ақша жіберіңіз» десе, телефонды қойып, туысыңызға өзіңіз қоңырау шалыңыз.', ru: 'Если говорят «ваш родственник в беде, переведите деньги», положите трубку и сами позвоните родственнику.' } },
      { icon: 'download-outline', text: { kk: 'Бейтаныс адамның өтінішімен ешқандай қолданба орнатпаңыз.', ru: 'Не устанавливайте приложения по просьбе незнакомых людей.' } },
      { icon: 'people-outline', text: { kk: 'Күмәндансаңыз, Qamqor арқылы жақыныңызға қоңырау шалып, ақылдасыңыз.', ru: 'Если сомневаетесь, позвоните близкому через Qamqor и посоветуйтесь.' } },
    ],
  },
];

// ---------- Цвета ----------
const LIGHT = {
  bg: '#F3F6FB',
  card: '#FFFFFF',
  text: '#0F1B2D',
  sub: '#4A5A70',
  border: '#D7E1EE',
  primary: '#1B5FC9',
  primarySoft: '#E3EEFC',
  headerBg: '#D6E8FA',
  mountainFar: '#B9CCE3',
  mountainNear: '#8FA9C9',
  hill: '#9CCB7A',
  green: '#1E8E3E',
  red: '#D32F2F',
};
const DARK = {
  bg: '#0E1726',
  card: '#1A2638',
  text: '#F2F5FA',
  sub: '#AEBBCD',
  border: '#2C3C55',
  primary: '#6AA6FF',
  primarySoft: '#21324D',
  headerBg: '#16233A',
  mountainFar: '#2A3B57',
  mountainNear: '#34496B',
  hill: '#2F5A3A',
  green: '#22A04A',
  red: '#E53935',
};
type Colors = typeof LIGHT;

// ---------- Приложение ----------
export default function App() {
  const [lang, setLang] = useState<Lang>('kk');
  const [tab, setTab] = useState<Tab>('home');
  const [sosOpen, setSosOpen] = useState(false);
  const [sosPressed, setSosPressed] = useState(false);
  const [sosLocating, setSosLocating] = useState(false);
  const [sosText, setSosText] = useState('');
  const [sosHasLocation, setSosHasLocation] = useState(false);
  // Озвучка
  const [speaking, setSpeaking] = useState(false);
  const [kkVoice, setKkVoice] = useState<boolean | null>(null);
  const [kkWarned, setKkWarned] = useState(false);
  const [readAloud, setReadAloud] = useState(true);
  // ИИ-помощник
  const [aiOpen, setAiOpen] = useState(false);
  const [aiMessages, setAiMessages] = useState<AiMessage[]>([]);
  const [aiInput, setAiInput] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const aiScroll = useRef<any>(null); // нужен только для прокрутки чата вниз
  const [big, setBig] = useState(false);
  const [dark, setDark] = useState(false);
  const [easy, setEasy] = useState(false);
  const [onboarded, setOnboarded] = useState(false);
  const [userName, setUserName] = useState('');
  const [obStep, setObStep] = useState(0);
  const [obName, setObName] = useState('');
  const [filter, setFilter] = useState<Filter>('today');
  const [tasks, setTasks] = useState<Task[]>(INITIAL_TASKS);
  const [loaded, setLoaded] = useState(false);
  const [reminderId, setReminderId] = useState<string | null>(null);
  const [guideId, setGuideId] = useState<string | null>(null);
  const [guideStep, setGuideStep] = useState(0);
  const [contacts, setContacts] = useState<Contact[]>(INITIAL_CONTACTS);

  // Форма нового человека
  const [personOpen, setPersonOpen] = useState(false);
  const [pName, setPName] = useState('');
  const [pRel, setPRel] = useState(0);
  const [pPhone, setPPhone] = useState('+7');
  const [pPhoto, setPPhoto] = useState<string | undefined>(undefined);
  const [pError, setPError] = useState<{ name?: string; phone?: string }>({});

  // Форма нового дела
  const [formOpen, setFormOpen] = useState(false);
  const [fTitle, setFTitle] = useState('');
  const [fKind, setFKind] = useState<Kind>('pill');
  const [fHour, setFHour] = useState(9);
  const [fMinute, setFMinute] = useState(0);
  const [fRepeat, setFRepeat] = useState<'once' | 'daily'>('daily');
  const [fError, setFError] = useState('');

  const t = T[lang];
  const c = dark ? DARK : LIGHT;
  const k = big ? 1.2 : 1;
  const st = useMemo(() => makeStyles(c, k), [c, k]);

  // Загрузка сохранённых дел и настроек
  useEffect(() => {
    (async () => {
      try {
        const rawTasks = await AsyncStorage.getItem(TASKS_KEY);
        if (rawTasks) setTasks(JSON.parse(rawTasks));
        const rawContacts = await AsyncStorage.getItem(CONTACTS_KEY);
        if (rawContacts) setContacts(JSON.parse(rawContacts));
        const rawSettings = await AsyncStorage.getItem(SETTINGS_KEY);
        if (rawSettings) {
          const s = JSON.parse(rawSettings);
          if (s.lang === 'kk' || s.lang === 'ru') setLang(s.lang);
          setBig(!!s.big);
          setDark(!!s.dark);
          setEasy(!!s.easy);
          setOnboarded(!!s.onboarded);
          if (typeof s.readAloud === 'boolean') setReadAloud(s.readAloud);
          if (typeof s.userName === 'string') setUserName(s.userName);
        }
      } catch {
        // повреждённые данные: начинаем с примеров
      } finally {
        setLoaded(true);
      }
    })();
  }, []);

  useEffect(() => {
    if (loaded) AsyncStorage.setItem(TASKS_KEY, JSON.stringify(tasks)).catch(() => {});
  }, [tasks, loaded]);

  useEffect(() => {
    if (loaded) AsyncStorage.setItem(CONTACTS_KEY, JSON.stringify(contacts)).catch(() => {});
  }, [contacts, loaded]);

  useEffect(() => {
    if (loaded)
      AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify({ lang, big, dark, easy, onboarded, userName, readAloud })).catch(() => {});
  }, [lang, big, dark, easy, onboarded, userName, readAloud, loaded]);

  // Есть ли на телефоне казахский голос
  useEffect(() => {
    Speech.getAvailableVoicesAsync()
      .then((voices) => setKkVoice(voices.some((v) => (v.language || '').toLowerCase().startsWith('kk'))))
      .catch(() => setKkVoice(false));
  }, []);

  const stopSpeaking = () => {
    Speech.stop();
    setSpeaking(false);
  };

  // Читает текст вслух на выбранном языке
  const speak = (text: string) => {
    Speech.stop();
    let language = lang === 'kk' ? 'kk-KZ' : 'ru-RU';
    if (lang === 'kk' && kkVoice === false) {
      language = 'ru-RU';
      if (!kkWarned) {
        setKkWarned(true);
        Alert.alert(t.noKkVoice);
      }
    }
    setSpeaking(true);
    Speech.speak(text, {
      language,
      rate: 0.85, // чуть медленнее обычного
      onDone: () => setSpeaking(false),
      onStopped: () => setSpeaking(false),
      onError: () => setSpeaking(false),
    });
  };

  // Напоминание открылось: читаем его вслух, если это включено
  useEffect(() => {
    if (!reminderId || !readAloud) return;
    const task = tasks.find((x) => x.id === reminderId);
    if (task) speak(`${t.timeCame}. ${task.title[lang]}`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reminderId]);

  // Канал уведомлений Android и реакция на уведомление
  useEffect(() => {
    if (Platform.OS === 'android') {
      Notifications.setNotificationChannelAsync(CHANNEL_ID, {
        name: 'Еске салғыштар / Напоминания',
        importance: Notifications.AndroidImportance.MAX,
        sound: 'default',
        vibrationPattern: [0, 500, 300, 500],
      }).catch(() => {});
    }
    const pick = (data: unknown) => {
      const id = (data as { taskId?: unknown } | undefined)?.taskId;
      if (typeof id === 'string') setReminderId(id);
    };
    // Нажали на уведомление
    // Телефон запоминает последнее нажатие на уведомление: после обработки стираем его,
    // иначе экран напоминания открывался бы снова при каждом запуске
    const forgetLast = () => {
      const clear = (Notifications as unknown as { clearLastNotificationResponseAsync?: () => Promise<void> })
        .clearLastNotificationResponseAsync;
      clear?.().catch(() => {});
    };
    const tapSub = Notifications.addNotificationResponseReceivedListener((res) => {
      pick(res.notification.request.content.data);
      forgetLast();
    });
    // Уведомление пришло, пока приложение открыто
    const receiveSub = Notifications.addNotificationReceivedListener((n) => pick(n.request.content.data));
    // Приложение было закрыто и открылось нажатием на уведомление
    Notifications.getLastNotificationResponseAsync()
      .then((res) => {
        if (!res) return;
        // Берём только свежие нажатия (последние 10 минут)
        const fired = res.notification.date;
        if (typeof fired === 'number' && Date.now() - fired > 10 * 60_000) {
          forgetLast();
          return;
        }
        pick(res.notification.request.content.data);
        forgetLast();
      })
      .catch(() => {});
    return () => {
      tapSub.remove();
      receiveSub.remove();
    };
  }, []);

  const hour = new Date().getHours();
  const baseGreeting = hour < 12 ? t.morning : hour < 18 ? t.day : t.evening;
  // «Қайырлы таң!» → «Қайырлы таң, Айгүл!»
  const greeting = userName ? `${baseGreeting.slice(0, -1)}, ${userName}!` : baseGreeting;

  const replayIntro = () => {
    setObStep(0);
    setObName(userName);
    setOnboarded(false);
  };
  const todayTasks = tasks.filter((x) => dayOf(x) === 'today');
  const nextTask = todayTasks.find((x) => !isDone(x));

  const timeLabel = (task: Task) => {
    if (task.note) return task.note[lang];
    const d = dayOf(task);
    let day: string;
    if (task.repeat === 'daily') day = t.daily;
    else if (d === 'today') day = t.today;
    else if (d === 'tomorrow') day = t.tomorrow;
    else if (task.date) day = `${task.date.slice(8, 10)}.${task.date.slice(5, 7)}`; // прошедшее или дальнее: дата
    else day = t.week;
    return `${pad(task.hour)}:${pad(task.minute)} · ${day}`;
  };

  const ensurePermission = async () => {
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) return true;
    const asked = await Notifications.requestPermissionsAsync();
    return asked.granted;
  };

  // Планирует уведомление; mode: обычное, проверка через минуту или «напомнить позже»
  const schedule = async (task: Task, mode: 'normal' | 'test' | 'snooze') => {
    let trigger: Notifications.NotificationTriggerInput;
    if (mode === 'test' || mode === 'snooze') {
      trigger = {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: mode === 'test' ? 60 : 600,
        channelId: CHANNEL_ID,
      };
    } else if (task.repeat === 'daily') {
      trigger = {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour: task.hour,
        minute: task.minute,
        channelId: CHANNEL_ID,
      };
    } else {
      trigger = {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: nextDate(task.hour, task.minute),
        channelId: CHANNEL_ID,
      };
    }
    return Notifications.scheduleNotificationAsync({
      content: { title: t.notifTitle, body: task.title[lang], data: { taskId: task.id }, sound: 'default' },
      trigger,
    });
  };

  const openForm = () => {
    setFTitle('');
    setFKind('pill');
    setFHour(9);
    setFMinute(0);
    setFRepeat('daily');
    setFError('');
    setFormOpen(true);
  };

  const saveTask = async (mode: 'normal' | 'test') => {
    const title = fTitle.trim();
    if (!title) {
      setFError(t.nameError);
      return;
    }
    if (!(await ensurePermission())) {
      Alert.alert(t.noPermission);
      return;
    }
    let h = fHour;
    let m = fMinute;
    let repeat = fRepeat;
    if (mode === 'test') {
      const soonTime = new Date(Date.now() + 60_000);
      h = soonTime.getHours();
      m = soonTime.getMinutes();
      repeat = 'once';
    }
    const target = nextDate(h, m);
    const task: Task = {
      id: `u${Date.now()}`,
      kind: fKind,
      title: { kk: title, ru: title },
      hour: h,
      minute: m,
      repeat,
      when: repeat === 'daily' || dayKey(target) === dayKey() ? 'today' : 'tomorrow',
      date: repeat === 'once' ? dayKey(target) : undefined,
    };
    try {
      task.notificationId = await schedule(task, mode);
    } catch {
      Alert.alert(t.noPermission);
    }
    setTasks((list) => [...list, task]);
    setFormOpen(false);
  };

  const deleteTask = (task: Task) => {
    Alert.alert(t.deleteAsk, task.title[lang], [
      { text: t.cancel, style: 'cancel' },
      {
        text: t.delete,
        style: 'destructive',
        onPress: () => {
          if (task.notificationId) Notifications.cancelScheduledNotificationAsync(task.notificationId).catch(() => {});
          setTasks((list) => list.filter((x) => x.id !== task.id));
        },
      },
    ]);
  };

  const markDone = (id: string) =>
    setTasks((list) => list.map((x) => (x.id === id ? { ...x, doneOn: dayKey() } : x)));

  const snooze = async (task: Task) => {
    try {
      await schedule(task, 'snooze');
    } catch {
      Alert.alert(t.noPermission);
    }
    setReminderId(null);
  };

  const call = (phone: string) => Linking.openURL(`tel:${phone}`);
  // Открывает чат WhatsApp с человеком; text — готовое сообщение (необязательно)
  const whatsapp = (phone: string, text?: string) => {
    const digits = phone.replace(/\D/g, '');
    const url = `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
    Linking.openURL(url).catch(() => Alert.alert(t.waError));
  };
  const sosContact: Contact | undefined = contacts.find((p) => p.sos) ?? contacts[0];
  // Ссылка на карту с текущим местом; null, если не получилось за несколько секунд
  const getLocationLink = async (): Promise<string | null> => {
    try {
      const perm = await Location.requestForegroundPermissionsAsync();
      if (perm.status !== 'granted') return null;
      // Свежие координаты, но ждём не дольше 7 секунд
      let pos: Location.LocationObject | null = await Promise.race([
        Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 7000)),
      ]);
      // Не успели: берём последнее известное место (не старше 30 минут)
      if (!pos) pos = await Location.getLastKnownPositionAsync({ maxAge: 30 * 60_000 });
      if (!pos) return null;
      const { latitude, longitude } = pos.coords;
      return `https://maps.google.com/?q=${latitude.toFixed(6)},${longitude.toFixed(6)}`;
    } catch {
      return null;
    }
  };

  const sendSos = async () => {
    if (!sosContact || sosLocating) return;
    setSosLocating(true);
    const link = await getLocationLink();
    setSosLocating(false);
    const text = link ? `${t.sosMessage}\n${t.myLocation}: ${link}` : t.sosMessage;
    setSosText(text);
    setSosHasLocation(!!link);
    whatsapp(sosContact.phone, text);
    setSosPressed(true);
  };

  // ----- Близкие: фото, добавление, удаление -----
  const pickPhoto = async (): Promise<string | undefined> => {
    try {
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.6,
      });
      if (!res.canceled && res.assets.length > 0) return res.assets[0].uri;
    } catch {
      // пользователь закрыл галерею или нет доступа
    }
    return undefined;
  };

  const openPersonForm = () => {
    setPName('');
    setPRel(0);
    setPPhone('+7');
    setPPhoto(undefined);
    setPError({});
    setPersonOpen(true);
  };

  const savePerson = () => {
    const name = pName.trim();
    const digits = pPhone.replace(/\D/g, '');
    const errors: { name?: string; phone?: string } = {};
    if (!name) errors.name = t.personNameError;
    if (digits.length < 10) errors.phone = t.phoneError;
    if (errors.name || errors.phone) {
      setPError(errors);
      return;
    }
    const person: Contact = {
      id: `p${Date.now()}`,
      name,
      relation: RELATIONS[pRel],
      phone: `+${digits}`,
      color: AVATAR_COLORS[contacts.length % AVATAR_COLORS.length],
      photo: pPhoto,
      sos: contacts.length === 0, // первый человек сразу получает SOS
    };
    setContacts((list) => [...list, person]);
    setPersonOpen(false);
  };

  const personMenu = (p: Contact) => {
    Alert.alert(p.name, t.personMenu, [
      {
        text: t.setPhoto,
        onPress: async () => {
          const uri = await pickPhoto();
          if (uri) setContacts((list) => list.map((x) => (x.id === p.id ? { ...x, photo: uri } : x)));
        },
      },
      {
        text: t.makeSos,
        onPress: () => setContacts((list) => list.map((x) => ({ ...x, sos: x.id === p.id }))),
      },
      {
        text: t.deletePerson,
        style: 'destructive',
        onPress: () => setContacts((list) => list.filter((x) => x.id !== p.id)),
      },
    ]);
  };
  const soon = () => Alert.alert(t.soon);
  const toggleTask = (id: string) =>
    setTasks((list) =>
      list.map((x) => (x.id === id ? { ...x, doneOn: isDone(x) ? undefined : dayKey() } : x)),
    );
  const openSos = () => {
    setSosPressed(false);
    setSosOpen(true);
  };
  const closeSos = () => {
    setSosOpen(false);
    setSosPressed(false);
  };

  // ----- Общие элементы -----
  const Avatar = ({ person, size }: { person: Contact; size: number }) => (
    <View style={[st.avatar, { width: size, height: size, borderRadius: size / 2, backgroundColor: person.color, overflow: 'hidden' }]}>
      {person.photo ? (
        <Image source={{ uri: person.photo }} style={{ width: size, height: size }} />
      ) : (
        <Text style={[st.avatarText, { fontSize: size * 0.42 }]}>{person.name[0]}</Text>
      )}
    </View>
  );

  const TaskRow = ({ task }: { task: Task }) => (
    <TouchableOpacity
      style={st.taskRow}
      onPress={() => toggleTask(task.id)}
      onLongPress={() => deleteTask(task)}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: isDone(task) }}
    >
      <View style={st.taskIcon}>
        <Ionicons name={KIND_ICON[task.kind]} size={30 * k} color={c.primary} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[st.taskTitle, isDone(task) && st.taskDone]}>{task.title[lang]}</Text>
        <Text style={st.taskTime}>{timeLabel(task)}</Text>
      </View>
      {isDone(task) ? (
        <Ionicons name="checkmark-circle" size={34 * k} color={c.green} />
      ) : (
        <Ionicons name="ellipse-outline" size={34 * k} color={c.border} />
      )}
    </TouchableOpacity>
  );

  // Кнопка-динамик: читает текст вслух, повторное нажатие останавливает
  const SpeakButton = ({ text }: { text: string }) => (
    <TouchableOpacity
      style={[st.speakButton, speaking && { backgroundColor: c.primary }]}
      onPress={() => (speaking ? stopSpeaking() : speak(text))}
      accessibilityLabel={speaking ? t.stopListen : t.listen}
    >
      <Ionicons name={speaking ? 'stop' : 'volume-high'} size={30} color={speaking ? '#FFFFFF' : c.primary} />
      <Text style={[st.speakText, speaking && { color: '#FFFFFF' }]}>{speaking ? t.stopListen : t.listen}</Text>
    </TouchableOpacity>
  );

  const ScreenTitle = ({ title, right }: { title: string; right?: React.ReactNode }) => (
    <View style={st.screenTitleRow}>
      <Text style={st.screenTitle}>{title}</Text>
      {right}
    </View>
  );

  // Пока данные загружаются, показываем пустой фон, чтобы экран не мигал
  if (!loaded) {
    return <View style={{ flex: 1, backgroundColor: c.bg }} />;
  }

  // ----- Первый запуск: язык, имя, знакомство -----
  if (!onboarded) {
    // Шаг 0: язык
    if (obStep === 0) {
      return (
        <SafeAreaView style={[st.screen, st.obScreen]}>
          <StatusBar style={dark ? 'light' : 'dark'} />
          <Image source={LOGO} style={st.obLogo} resizeMode="contain" accessibilityIgnoresInvertColors />
          <Text style={st.obBrand}>Qamqor</Text>
          <Text style={st.obTitle}>Қош келдіңіз!</Text>
          <Text style={st.obTitle}>Добро пожаловать!</Text>
          <Text style={[st.obSub, { marginTop: 18 }]}>Тілді таңдаңыз / Выберите язык</Text>
          {(['kk', 'ru'] as Lang[]).map((l) => (
            <TouchableOpacity
              key={l}
              style={st.obLangButton}
              onPress={() => {
                setLang(l);
                setObStep(1);
              }}
            >
              <Text style={st.obLangText}>{l === 'kk' ? 'Қазақша' : 'Русский'}</Text>
              <Ionicons name="arrow-forward" size={30} color="#FFFFFF" />
            </TouchableOpacity>
          ))}
        </SafeAreaView>
      );
    }

    // Шаг 1: имя
    if (obStep === 1) {
      return (
        <SafeAreaView style={st.screen}>
          <StatusBar style={dark ? 'light' : 'dark'} />
          <ScrollView contentContainerStyle={[st.content, { flexGrow: 1 }]} keyboardShouldPersistTaps="handled">
            <TouchableOpacity onPress={() => setObStep(0)} accessibilityLabel={t.prev} style={{ padding: 4, alignSelf: 'flex-start' }}>
              <Ionicons name="arrow-back" size={32} color={c.text} />
            </TouchableOpacity>
            <View style={{ flex: 1, justifyContent: 'center', gap: 18 }}>
              <View style={[st.reminderIcon, { alignSelf: 'center' }]}>
                <Ionicons name="person" size={80} color={c.primary} />
              </View>
              <Text style={[st.obTitle, { color: c.text }]}>{t.nameQ}</Text>
              <TextInput
                style={[st.input, { textAlign: 'center', fontSize: 26 }]}
                value={obName}
                onChangeText={setObName}
                placeholder={t.nameQPh}
                placeholderTextColor={c.sub}
                maxLength={30}
                autoFocus
              />
            </View>
            <TouchableOpacity style={st.saveButton} onPress={() => setObStep(2)}>
              <Text style={st.saveText}>{t.next}</Text>
              <Ionicons name="arrow-forward" size={28} color="#FFFFFF" />
            </TouchableOpacity>
            <TouchableOpacity
              style={st.laterButton}
              onPress={() => {
                setObName('');
                setObStep(2);
              }}
            >
              <Text style={st.laterText}>{t.skip}</Text>
            </TouchableOpacity>
          </ScrollView>
        </SafeAreaView>
      );
    }

    // Шаги 2–4: три слайда о главном
    const slides: { icon: IconName; color: string; title: string; sub: string }[] = [
      { icon: 'call', color: c.green, title: t.intro1, sub: t.intro1Sub },
      { icon: 'alarm', color: c.primary, title: t.intro2, sub: t.intro2Sub },
      { icon: 'warning', color: c.red, title: t.intro3, sub: t.intro3Sub },
    ];
    const index = Math.min(obStep - 2, slides.length - 1);
    const slide = slides[index];
    const lastSlide = index === slides.length - 1;
    const finish = () => {
      setUserName(obName.trim());
      setOnboarded(true);
      setObStep(0);
      setTab('home');
    };
    return (
      <SafeAreaView style={st.screen}>
        <StatusBar style={dark ? 'light' : 'dark'} />
        <View style={[st.content, { flex: 1 }]}>
          <View style={st.screenTitleRow}>
            <TouchableOpacity onPress={() => setObStep(obStep - 1)} accessibilityLabel={t.prev} style={{ padding: 4 }}>
              <Ionicons name="arrow-back" size={32} color={c.text} />
            </TouchableOpacity>
            <TouchableOpacity onPress={finish} style={{ padding: 8 }}>
              <Text style={st.link}>{t.skip}</Text>
            </TouchableOpacity>
          </View>
          <View style={st.stepBody}>
            <View style={[st.obSlideIcon, { backgroundColor: slide.color }]}>
              <Ionicons name={slide.icon} size={96} color="#FFFFFF" />
            </View>
            <Text style={[st.obTitle, { color: c.text }]}>{slide.title}</Text>
            <Text style={[st.obSub, { color: c.sub }]}>{slide.sub}</Text>
          </View>
          <View style={st.obDots}>
            {slides.map((_, i) => (
              <View key={i} style={[st.obDot, { backgroundColor: i === index ? c.primary : c.border, width: i === index ? 28 : 12 }]} />
            ))}
          </View>
          <TouchableOpacity
            style={[st.saveButton, lastSlide && { backgroundColor: c.green }]}
            onPress={() => (lastSlide ? finish() : setObStep(obStep + 1))}
          >
            <Text style={st.saveText}>{lastSlide ? t.start : t.next}</Text>
            <Ionicons name={lastSlide ? 'checkmark' : 'arrow-forward'} size={28} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // ----- Экран SOS -----
  if (sosOpen) {
    // Экстренные службы: нажатие открывает набор с готовым номером
    const EmergencyGrid = (
      <View style={st.emGrid}>
        <Text style={st.emTitle}>{t.emergencyTitle}</Text>
        {EMERGENCY.map((e, i) => (
          <TouchableOpacity
            key={e.number}
            style={[st.emButton, i === 0 && st.emButtonMain]}
            onPress={() => call(e.number)}
            accessibilityLabel={`${e.number} ${e.label[lang]}`}
          >
            <Text style={[st.emNumber, { color: c.red }, i === 0 && { fontSize: 40 }]}>{e.number}</Text>
            <View style={{ flex: 1 }}>
              <Text style={[st.emLabel, { color: c.red }]}>{e.label[lang]}</Text>
            </View>
            <Ionicons name={e.icon} size={i === 0 ? 34 : 28} color={c.red} />
          </TouchableOpacity>
        ))}
        <Text style={st.emHint}>{t.dialHint}</Text>
      </View>
    );

    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: c.red }}>
        <StatusBar style="light" />
        <ScrollView contentContainerStyle={st.sosScreen}>
          <Ionicons name="warning" size={80} color="#FFFFFF" />
          <Text style={st.sosTitle}>{t.sosTitle}</Text>

          {!sosContact ? (
            <View style={st.sosNotice}>
              <Text style={st.sosNoticeText}>{t.noSosContact}</Text>
            </View>
          ) : !sosPressed ? (
            <>
              <Text style={st.sosSub}>
                {t.sosScreenHint} {sosContact.name}
              </Text>
              <TouchableOpacity style={st.sosCircle} onPress={sendSos} disabled={sosLocating} accessibilityLabel="SOS">
                {sosLocating ? (
                  <ActivityIndicator size="large" color={c.red} />
                ) : (
                  <>
                    <Ionicons name="logo-whatsapp" size={52} color={c.red} />
                    <Text style={[st.sosCircleText, { color: c.red }]}>SOS</Text>
                  </>
                )}
              </TouchableOpacity>
              {sosLocating && <Text style={st.sosSub}>{t.sosLocating}</Text>}
            </>
          ) : (
            <View style={{ width: '100%', gap: 14 }}>
              <View style={st.sosNotice}>
                <Text style={st.sosNoticeText}>{t.sosOpened}</Text>
                <Text style={[st.sosNoticeText, { marginTop: 8, fontWeight: '700' }]}>
                  {sosHasLocation ? t.sosWithLocation : t.sosNoLocation}
                </Text>
              </View>
              <TouchableOpacity style={st.sosAction} onPress={() => whatsapp(sosContact.phone, sosText || t.sosMessage)}>
                <Ionicons name="logo-whatsapp" size={28} color={c.red} />
                <Text style={[st.sosActionText, { color: c.red }]}>{t.sosResend}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={st.sosAction} onPress={() => call(sosContact.phone)}>
                <Ionicons name="call" size={28} color={c.red} />
                <Text style={[st.sosActionText, { color: c.red }]}>
                  {t.callLong}: {sosContact.name}
                </Text>
              </TouchableOpacity>
              {contacts.filter((p) => p.id !== sosContact.id).length > 0 && (
                <Text style={[st.emTitle, { marginTop: 6 }]}>{t.sendAlso}</Text>
              )}
              {contacts
                .filter((p) => p.id !== sosContact.id)
                .map((p) => (
                  <TouchableOpacity
                    key={p.id}
                    style={st.sosAction}
                    onPress={() => whatsapp(p.phone, sosText || t.sosMessage)}
                  >
                    <Ionicons name="logo-whatsapp" size={28} color={c.red} />
                    <Text style={[st.sosActionText, { color: c.red }]}>{p.name}</Text>
                  </TouchableOpacity>
                ))}
            </View>
          )}

          {EmergencyGrid}

          <TouchableOpacity style={st.sosCancel} onPress={closeSos}>
            <Ionicons name="close" size={28} color="#FFFFFF" />
            <Text style={st.sosCancelText}>{t.cancel}</Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // ----- Экран напоминания (открывается из уведомления) -----
  const reminderTask = reminderId ? tasks.find((x) => x.id === reminderId) : undefined;
  if (reminderTask) {
    return (
      <SafeAreaView style={[st.screen, st.reminderScreen]}>
        <StatusBar style={dark ? 'light' : 'dark'} />
        <View style={st.reminderIcon}>
          <Ionicons name={KIND_ICON[reminderTask.kind]} size={90} color={c.primary} />
        </View>
        <Text style={st.reminderSmall}>{t.timeCame}</Text>
        <Text style={st.reminderTitle}>{reminderTask.title[lang]}</Text>
        <Text style={st.reminderSmall}>
          {pad(reminderTask.hour)}:{pad(reminderTask.minute)}
        </Text>
        <SpeakButton text={`${t.timeCame}. ${reminderTask.title[lang]}`} />
        <TouchableOpacity
          style={[st.doneButton, { alignSelf: 'stretch', marginTop: 16 }]}
          onPress={() => {
            stopSpeaking();
            markDone(reminderTask.id);
            setReminderId(null);
          }}
        >
          <Ionicons name="checkmark" size={36} color="#FFFFFF" />
          <Text style={st.doneButtonText}>{t.done}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={st.laterButton}
          onPress={() => {
            stopSpeaking();
            snooze(reminderTask);
          }}
        >
          <Ionicons name="time-outline" size={26} color={c.text} />
          <Text style={st.laterText}>{t.later}</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  // ----- Форма нового дела -----
  if (formOpen) {
    const kinds: { id: Kind; label: string }[] = [
      { id: 'pill', label: t.kindPill },
      { id: 'doctor', label: t.kindDoctor },
      { id: 'pay', label: t.kindPay },
      { id: 'other', label: t.kindOther },
    ];
    const Stepper = ({ value, onMinus, onPlus }: { value: string; onMinus: () => void; onPlus: () => void }) => (
      <View style={st.stepper}>
        <TouchableOpacity style={st.stepButton} onPress={onPlus} accessibilityLabel="+">
          <Ionicons name="chevron-up" size={34} color={c.primary} />
        </TouchableOpacity>
        <Text style={st.stepValue}>{value}</Text>
        <TouchableOpacity style={st.stepButton} onPress={onMinus} accessibilityLabel="−">
          <Ionicons name="chevron-down" size={34} color={c.primary} />
        </TouchableOpacity>
      </View>
    );
    return (
      <SafeAreaView style={st.screen}>
        <StatusBar style={dark ? 'light' : 'dark'} />
        <ScrollView contentContainerStyle={st.content} keyboardShouldPersistTaps="handled">
          <View style={st.screenTitleRow}>
            <TouchableOpacity onPress={() => setFormOpen(false)} accessibilityLabel={t.cancel} style={{ padding: 4 }}>
              <Ionicons name="arrow-back" size={32} color={c.text} />
            </TouchableOpacity>
            <Text style={[st.screenTitle, { flex: 1, marginLeft: 10 }]}>{t.newTask}</Text>
          </View>

          <Text style={st.label}>{t.taskName}</Text>
          <TextInput
            style={[st.input, fError ? { borderColor: c.red } : null]}
            value={fTitle}
            onChangeText={(v) => {
              setFTitle(v);
              if (fError) setFError('');
            }}
            placeholder={t.taskPlaceholder}
            placeholderTextColor={c.sub}
            maxLength={60}
          />
          {fError ? <Text style={[st.errorText, { color: c.red }]}>{fError}</Text> : null}

          <Text style={st.label}>{t.kind}</Text>
          <View style={st.kindGrid}>
            {kinds.map((kd) => (
              <TouchableOpacity
                key={kd.id}
                style={[st.kindItem, fKind === kd.id && st.kindActive]}
                onPress={() => setFKind(kd.id)}
                accessibilityState={{ selected: fKind === kd.id }}
              >
                <Ionicons name={KIND_ICON[kd.id]} size={30} color={fKind === kd.id ? '#FFFFFF' : c.primary} />
                <Text style={[st.kindText, fKind === kd.id && { color: '#FFFFFF' }]}>{kd.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={st.label}>{t.time}</Text>
          <View style={st.timeRow}>
            <Stepper
              value={pad(fHour)}
              onPlus={() => setFHour((h) => (h + 1) % 24)}
              onMinus={() => setFHour((h) => (h + 23) % 24)}
            />
            <Text style={st.timeColon}>:</Text>
            <Stepper
              value={pad(fMinute)}
              onPlus={() => setFMinute((m) => (m + 5) % 60)}
              onMinus={() => setFMinute((m) => (m + 55) % 60)}
            />
          </View>

          <Text style={st.label}>{t.repeat}</Text>
          <View style={st.segment}>
            {(['once', 'daily'] as const).map((r) => (
              <TouchableOpacity key={r} style={[st.segmentItem, fRepeat === r && st.segmentActive]} onPress={() => setFRepeat(r)}>
                <Text style={[st.segmentText, fRepeat === r && st.segmentTextActive]}>{r === 'once' ? t.once : t.daily}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <TouchableOpacity style={st.saveButton} onPress={() => saveTask('normal')}>
            <Ionicons name="checkmark" size={30} color="#FFFFFF" />
            <Text style={st.saveText}>{t.save}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={st.laterButton} onPress={() => saveTask('test')}>
            <Ionicons name="timer-outline" size={26} color={c.text} />
            <Text style={st.laterText}>{t.test1}</Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // ----- Форма нового человека -----
  if (personOpen) {
    const preview: Contact = {
      id: 'preview',
      name: pName.trim() || '?',
      relation: RELATIONS[pRel],
      phone: '',
      color: AVATAR_COLORS[contacts.length % AVATAR_COLORS.length],
      photo: pPhoto,
    };
    return (
      <SafeAreaView style={st.screen}>
        <StatusBar style={dark ? 'light' : 'dark'} />
        <ScrollView contentContainerStyle={st.content} keyboardShouldPersistTaps="handled">
          <View style={st.screenTitleRow}>
            <TouchableOpacity onPress={() => setPersonOpen(false)} accessibilityLabel={t.cancel} style={{ padding: 4 }}>
              <Ionicons name="arrow-back" size={32} color={c.text} />
            </TouchableOpacity>
            <Text style={[st.screenTitle, { flex: 1, marginLeft: 10 }]}>{t.newPerson}</Text>
          </View>

          <View style={{ alignItems: 'center', gap: 10 }}>
            <Avatar person={preview} size={120} />
            <TouchableOpacity
              style={st.photoButton}
              onPress={async () => {
                const uri = await pickPhoto();
                if (uri) setPPhoto(uri);
              }}
            >
              <Ionicons name="camera-outline" size={26} color={c.primary} />
              <Text style={st.addSmallText}>{pPhoto ? t.changePhoto : t.addPhoto}</Text>
            </TouchableOpacity>
          </View>

          <Text style={st.label}>{t.personName}</Text>
          <TextInput
            style={[st.input, pError.name ? { borderColor: c.red } : null]}
            value={pName}
            onChangeText={(v) => {
              setPName(v);
              if (pError.name) setPError((e) => ({ ...e, name: undefined }));
            }}
            placeholder={t.namePh}
            placeholderTextColor={c.sub}
            maxLength={30}
          />
          {pError.name ? <Text style={[st.errorText, { color: c.red }]}>{pError.name}</Text> : null}

          <Text style={st.label}>{t.relationQ}</Text>
          <View style={st.kindGrid}>
            {RELATIONS.map((r, i) => (
              <TouchableOpacity
                key={r.kk}
                style={[st.relItem, pRel === i && st.kindActive]}
                onPress={() => setPRel(i)}
                accessibilityState={{ selected: pRel === i }}
              >
                <Text style={[st.kindText, pRel === i && { color: '#FFFFFF' }]}>{r[lang]}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={st.label}>{t.phone}</Text>
          <TextInput
            style={[st.input, pError.phone ? { borderColor: c.red } : null]}
            value={pPhone}
            onChangeText={(v) => {
              setPPhone(v);
              if (pError.phone) setPError((e) => ({ ...e, phone: undefined }));
            }}
            placeholder="+7 700 123 45 67"
            placeholderTextColor={c.sub}
            keyboardType="phone-pad"
            maxLength={18}
          />
          {pError.phone ? <Text style={[st.errorText, { color: c.red }]}>{pError.phone}</Text> : null}

          <TouchableOpacity style={st.saveButton} onPress={savePerson}>
            <Ionicons name="checkmark" size={30} color="#FFFFFF" />
            <Text style={st.saveText}>{t.save}</Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // ----- ИИ-помощник -----
  if (aiOpen) {
    const askAi = async (preset?: string) => {
      const question = (preset ?? aiInput).trim();
      if (!question) return setAiError(t.aiEmpty);
      if (question.length > 500) return setAiError(t.aiTooLong);
      if (!AI_READY) return setAiError(t.aiNotSet);
      stopSpeaking();
      const history = aiMessages.slice(-6);
      setAiMessages((m) => [...m, { role: 'user', content: question }]);
      setAiInput('');
      setAiError('');
      setAiLoading(true);
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 30000);
      try {
        const res = await fetch(`${SUPABASE_URL}/functions/v1/assistant`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            apikey: SUPABASE_KEY,
            Authorization: `Bearer ${SUPABASE_KEY}`,
          },
          body: JSON.stringify({ question, lang, history }),
          signal: ctrl.signal,
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || typeof data.answer !== 'string') {
          // Подробности только в терминал Expo, пользователю простой текст
          console.warn('AI error', res.status, data);
          setAiError(t.aiNoNet);
          return;
        }
        setAiMessages((m) => [...m, { role: 'assistant', content: data.answer }]);
        if (readAloud) speak(data.answer); // ответ сразу читается вслух
      } catch (e) {
        console.warn('AI request failed', e);
        setAiError(t.aiNoNet);
      } finally {
        clearTimeout(timer);
        setAiLoading(false);
      }
    };
    const lastAnswer = [...aiMessages].reverse().find((m) => m.role === 'assistant');

    return (
      <SafeAreaView style={st.screen}>
        <StatusBar style={dark ? 'light' : 'dark'} />
        <View style={[st.screenTitleRow, { paddingHorizontal: 16, paddingTop: 8 }]}>
          <TouchableOpacity
            onPress={() => {
              stopSpeaking();
              setAiOpen(false);
            }}
            accessibilityLabel={t.prev}
            style={{ padding: 4 }}
          >
            <Ionicons name="arrow-back" size={32} color={c.text} />
          </TouchableOpacity>
          <Text style={[st.guideHeader, { flex: 1, marginLeft: 10 }]}>{t.aiTitle}</Text>
          {aiMessages.length > 0 && (
            <TouchableOpacity
              onPress={() => {
                stopSpeaking();
                setAiMessages([]);
                setAiError('');
              }}
              accessibilityLabel={t.aiClear}
              style={{ padding: 4 }}
            >
              <Ionicons name="refresh" size={30} color={c.primary} />
            </TouchableOpacity>
          )}
        </View>

        <ScrollView
          ref={aiScroll}
          contentContainerStyle={[st.content, { paddingBottom: 8 }]}
          onContentSizeChange={() => aiScroll.current?.scrollToEnd({ animated: true })}
          keyboardShouldPersistTaps="handled"
        >
          <View style={[st.bubble, st.bubbleAi]}>
            <Text style={st.bubbleText}>{t.aiWelcome}</Text>
          </View>
          {aiMessages.length === 0 &&
            [t.aiEx1, t.aiEx2, t.aiEx3].map((ex) => (
              <TouchableOpacity key={ex} style={st.aiChip} onPress={() => askAi(ex)}>
                <Ionicons name="help-circle-outline" size={24} color={c.primary} />
                <Text style={st.aiChipText}>{ex}</Text>
              </TouchableOpacity>
            ))}
          {aiMessages.map((m, i) => (
            <View key={i} style={[st.bubble, m.role === 'user' ? st.bubbleUser : st.bubbleAi]}>
              <Text style={[st.bubbleText, m.role === 'user' && { color: '#FFFFFF' }]}>{m.content}</Text>
              {m === lastAnswer && <SpeakButton text={m.content} />}
            </View>
          ))}
          {aiLoading && (
            <View style={[st.bubble, st.bubbleAi, { flexDirection: 'row', alignItems: 'center', gap: 10 }]}>
              <ActivityIndicator color={c.primary} />
              <Text style={st.bubbleText}>{t.aiThinking}</Text>
            </View>
          )}
          {aiError ? <Text style={[st.errorText, { color: c.red, marginTop: 0 }]}>{aiError}</Text> : null}
        </ScrollView>

        <View style={st.aiInputArea}>
          <Text style={[st.taskTime, { fontSize: 14 }]}>{t.aiWarning}</Text>
          <View style={st.aiInputRow}>
            <TextInput
              style={[st.input, { flex: 1, maxHeight: 130 }]}
              value={aiInput}
              onChangeText={(v) => {
                setAiInput(v);
                if (aiError) setAiError('');
              }}
              placeholder={t.aiPlaceholder}
              placeholderTextColor={c.sub}
              multiline
              maxLength={500}
            />
            <TouchableOpacity
              style={[st.aiSend, aiLoading && { opacity: 0.5 }]}
              onPress={() => askAi()}
              disabled={aiLoading}
              accessibilityLabel="Send"
            >
              <Ionicons name="send" size={28} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
          <Text style={[st.taskTime, { fontSize: 14 }]}>{t.aiMicHint}</Text>
        </View>
      </SafeAreaView>
    );
  }

  // ----- Одна инструкция, шаг за шагом -----
  const guide = guideId ? GUIDES.find((g) => g.id === guideId) : undefined;
  if (guide) {
    const step = guide.steps[guideStep];
    const last = guideStep === guide.steps.length - 1;
    const closeGuide = () => {
      stopSpeaking();
      setGuideId(null);
      setGuideStep(0);
    };
    const goStep = (n: number) => {
      stopSpeaking();
      setGuideStep(n);
    };
    return (
      <SafeAreaView style={st.screen}>
        <StatusBar style={dark ? 'light' : 'dark'} />
        <View style={[st.content, { flex: 1 }]}>
          <View style={st.screenTitleRow}>
            <TouchableOpacity onPress={closeGuide} accessibilityLabel={t.cancel} style={{ padding: 4 }}>
              <Ionicons name="close" size={34} color={c.text} />
            </TouchableOpacity>
            <Text style={[st.guideHeader, { flex: 1, marginLeft: 10 }]} numberOfLines={2}>
              {guide.title[lang]}
            </Text>
          </View>

          <View style={st.progressRow}>
            {guide.steps.map((_, i) => (
              <View key={i} style={[st.progressDot, { backgroundColor: i <= guideStep ? guide.color : c.border }]} />
            ))}
          </View>
          <Text style={st.stepNumber}>
            {guideStep + 1} / {guide.steps.length}
          </Text>

          <View style={st.stepBody}>
            <View style={[st.stepIcon, { borderColor: guide.color }]}>
              <Ionicons name={step.icon} size={84} color={guide.color} />
            </View>
            <Text style={st.stepText}>{step.text[lang]}</Text>
            <SpeakButton text={step.text[lang]} />
          </View>

          <Text style={[st.taskTime, { textAlign: 'center' }]}>{t.mayDiffer}</Text>
          <View style={st.stepButtons}>
            <TouchableOpacity
              style={[st.stepNavBack, guideStep === 0 && { opacity: 0.4 }]}
              onPress={() => goStep(Math.max(0, guideStep - 1))}
              disabled={guideStep === 0}
            >
              <Ionicons name="arrow-back" size={28} color={c.text} />
              <Text style={st.laterText}>{t.prev}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[st.stepNavNext, { backgroundColor: guide.color }]}
              onPress={() => (last ? closeGuide() : goStep(guideStep + 1))}
            >
              <Text style={st.saveText}>{last ? t.finish : t.next}</Text>
              <Ionicons name={last ? 'checkmark' : 'arrow-forward'} size={28} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  // ----- Простой режим -----
  if (easy) {
    return (
      <SafeAreaView style={st.screen}>
        <StatusBar style={dark ? 'light' : 'dark'} />
        <ScrollView contentContainerStyle={st.content}>
          <ScreenTitle
            title={t.easyTitle}
            right={
              <TouchableOpacity style={st.smallButton} onPress={() => setEasy(false)}>
                <Text style={st.smallButtonText}>{t.fullMode}</Text>
              </TouchableOpacity>
            }
          />
          {contacts.slice(0, 2).map((p) => (
            <TouchableOpacity key={p.id} style={st.easyButton} onPress={() => call(p.phone)}>
              <Avatar person={p} size={64 * k} />
              <View style={{ flex: 1 }}>
                <Text style={st.easyText}>{p.name}</Text>
                <Text style={st.easySub}>{p.relation[lang]}</Text>
              </View>
              <View style={st.callCircle}>
                <Ionicons name="call" size={30} color="#FFFFFF" />
              </View>
            </TouchableOpacity>
          ))}

          <View style={st.easyButton}>
            <Ionicons name={nextTask ? KIND_ICON[nextTask.kind] : 'checkmark-done-outline'} size={44 * k} color={c.primary} />
            <View style={{ flex: 1 }}>
              <Text style={st.easySub}>{t.nextTask}</Text>
              <Text style={st.easyText}>{nextTask ? nextTask.title[lang] : t.noTasks}</Text>
            </View>
          </View>
          {nextTask && (
            <TouchableOpacity style={st.doneButton} onPress={() => markDone(nextTask.id)}>
              <Ionicons name="checkmark" size={32} color="#FFFFFF" />
              <Text style={st.doneButtonText}>{t.done}</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity style={[st.easySos, { backgroundColor: c.red }]} onPress={openSos}>
            <Ionicons name="warning" size={54} color="#FFFFFF" />
            <View>
              <Text style={st.easySosTitle}>SOS</Text>
              <Text style={st.easySosSub}>{t.sosTitle}</Text>
            </View>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // ----- Главная -----
  const Home = (
    <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
      <ImageBackground source={HEADER_IMAGE} style={st.header} imageStyle={st.headerImage} resizeMode="cover">
        {/* В тёмной теме затемняем фото, чтобы текст читался */}
        {dark && <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(8,14,26,0.55)' }]} pointerEvents="none" />}
        {/* Плавный переход фото в фон страницы */}
        <View style={st.headerFade} pointerEvents="none">
          {[0.15, 0.35, 0.55, 0.75, 1].map((o) => (
            <View key={o} style={{ height: 7, backgroundColor: c.bg, opacity: o }} />
          ))}
        </View>

        <View style={st.logoRow}>
          <Image source={LOGO} style={st.logoBox} resizeMode="contain" accessibilityIgnoresInvertColors />
          <Text style={[st.logoText, st.headerShadow]}>Qamqor</Text>
          <TouchableOpacity style={st.gear} onPress={() => setTab('settings')} accessibilityLabel={t.tabSettings}>
            <Ionicons name="settings" size={26} color={c.primary} />
          </TouchableOpacity>
        </View>
        <Text style={[st.greeting, st.headerShadow]}>{greeting}</Text>
        <View style={st.dateRow}>
          <Ionicons name="calendar-outline" size={20 * k} color={dark ? '#FFFFFF' : '#0F1B2D'} />
          <Text style={[st.dateText, st.headerShadow]}>{formatDate(new Date(), lang)}</Text>
        </View>
      </ImageBackground>

      <View style={st.content}>
        <View style={st.sectionRow}>
          <Ionicons name="people" size={24 * k} color={c.primary} />
          <Text style={st.sectionTitle}>{t.myFamily}</Text>
          <TouchableOpacity onPress={() => setTab('family')} style={st.linkRow}>
            <Text style={st.link}>{t.all}</Text>
            <Ionicons name="chevron-forward" size={18} color={c.sub} />
          </TouchableOpacity>
        </View>

        {contacts.length === 0 && (
          <TouchableOpacity style={st.addButton} onPress={openPersonForm}>
            <Ionicons name="person-add" size={26} color={c.primary} />
            <Text style={st.addButtonText}>{t.addPerson}</Text>
          </TouchableOpacity>
        )}
        <View style={st.contactsRow}>
          {contacts.slice(0, 2).map((p) => (
            <View key={p.id} style={st.contactCard}>
              <Avatar person={p} size={84 * k} />
              <Text style={st.contactName}>{p.name}</Text>
              <Text style={st.contactRel}>{p.relation[lang]}</Text>
              <TouchableOpacity style={st.callButton} onPress={() => call(p.phone)} accessibilityLabel={`${t.callLong}: ${p.name}`}>
                <Ionicons name="call" size={22 * k} color="#FFFFFF" />
                <Text style={st.callButtonText}>{t.call}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={st.waButton} onPress={() => whatsapp(p.phone)} accessibilityLabel={`WhatsApp: ${p.name}`}>
                <Ionicons name="logo-whatsapp" size={22 * k} color={c.green} />
                <Text style={st.waButtonText}>{t.video}</Text>
              </TouchableOpacity>
            </View>
          ))}
        </View>

        <View style={st.card}>
          <View style={st.sectionRow}>
            <Ionicons name="calendar" size={24 * k} color={c.primary} />
            <Text style={st.sectionTitle}>{t.todayTasks}</Text>
          </View>
          {todayTasks.length === 0 ? (
            <Text style={st.taskTime}>{t.noTasks}</Text>
          ) : (
            todayTasks.map((task) => <TaskRow key={task.id} task={task} />)
          )}
          <TouchableOpacity style={st.addSmall} onPress={openForm}>
            <Ionicons name="add-circle-outline" size={26 * k} color={c.primary} />
            <Text style={st.addSmallText}>{t.addTask}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );

  // ----- Дела -----
  const isToday = (x: Task) => dayOf(x) === 'today';
  const shown = tasks.filter((x) =>
    filter === 'all' ? true : filter === 'today' ? isToday(x) : !isToday(x) && dayOf(x) !== 'past',
  );
  const Tasks = (
    <ScrollView contentContainerStyle={st.content}>
      <ScreenTitle
        title={t.tasksTitle}
        right={
          <TouchableOpacity onPress={openForm} accessibilityLabel={t.addTask}>
            <Ionicons name="add" size={34} color={c.primary} />
          </TouchableOpacity>
        }
      />
      <View style={st.segment}>
        {(['today', 'week', 'all'] as Filter[]).map((f) => (
          <TouchableOpacity key={f} style={[st.segmentItem, filter === f && st.segmentActive]} onPress={() => setFilter(f)}>
            <Text style={[st.segmentText, filter === f && st.segmentTextActive]}>
              {f === 'today' ? t.today : f === 'week' ? t.week : t.allTab}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
      <View style={st.card}>
        {shown.length === 0 ? <Text style={st.taskTime}>{t.noTasks}</Text> : shown.map((task) => <TaskRow key={task.id} task={task} />)}
      </View>
      <TouchableOpacity style={st.addButton} onPress={openForm}>
        <Ionicons name="add-circle" size={28} color={c.primary} />
        <Text style={st.addButtonText}>{t.addTask}</Text>
      </TouchableOpacity>
      <Text style={[st.taskTime, { textAlign: 'center' }]}>{t.longPressHint}</Text>
      <View style={[st.card, st.infoCard]}>
        <Ionicons name="notifications" size={32 * k} color={c.primary} />
        <View style={{ flex: 1 }}>
          <Text style={st.taskTitle}>{t.remindersTitle}</Text>
          <Text style={st.taskTime}>{t.remindersHint}</Text>
        </View>
      </View>
    </ScrollView>
  );

  // ----- Инструкции: список -----
  const Guides = (
    <ScrollView contentContainerStyle={st.content}>
      <ScreenTitle title={t.guidesTitle} />
      <TouchableOpacity style={st.aiEntry} onPress={() => setAiOpen(true)}>
        <View style={st.aiEntryIcon}>
          <Ionicons name="sparkles" size={34 * k} color="#FFFFFF" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[st.taskTitle, { color: '#FFFFFF' }]}>{t.aiEntry}</Text>
          <Text style={[st.taskTime, { color: '#E3EEFC' }]}>{t.aiEntrySub}</Text>
        </View>
        <Ionicons name="chevron-forward" size={28} color="#FFFFFF" />
      </TouchableOpacity>
      <Text style={st.taskTime}>{t.guidesHint}</Text>
      {GUIDES.map((g) => (
        <TouchableOpacity
          key={g.id}
          style={st.guideCard}
          onPress={() => {
            setGuideStep(0);
            setGuideId(g.id);
          }}
        >
          <View style={[st.guideIcon, { backgroundColor: g.color }]}>
            <Ionicons name={g.icon} size={34 * k} color="#FFFFFF" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={st.taskTitle}>{g.title[lang]}</Text>
            <Text style={st.taskTime}>
              {g.steps.length} {t.stepsCount}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={28} color={c.sub} />
        </TouchableOpacity>
      ))}
    </ScrollView>
  );

  // ----- Близкие -----
  const Family = (
    <ScrollView contentContainerStyle={st.content}>
      <ScreenTitle
        title={t.familyTitle}
        right={
          <TouchableOpacity onPress={openPersonForm} accessibilityLabel={t.addPerson}>
            <Ionicons name="add" size={34} color={c.primary} />
          </TouchableOpacity>
        }
      />
      <View style={st.card}>
        {contacts.length === 0 && <Text style={st.taskTime}>{t.noContacts}</Text>}
        {contacts.map((p) => (
          <View key={p.id} style={st.familyRow}>
            <TouchableOpacity
              style={{ flexDirection: 'row', alignItems: 'center', gap: 14, flex: 1 }}
              onLongPress={() => personMenu(p)}
              delayLongPress={400}
            >
              <Avatar person={p} size={60 * k} />
              <View style={{ flex: 1 }}>
                <Text style={st.taskTitle}>{p.name}</Text>
                <Text style={st.taskTime}>{p.relation[lang]}</Text>
                {p.id === sosContact?.id && (
                  <View style={st.sosTag}>
                    <Ionicons name="warning" size={14} color="#FFFFFF" />
                    <Text style={st.sosTagText}>{t.sosReceiver}</Text>
                  </View>
                )}
              </View>
            </TouchableOpacity>
            <TouchableOpacity style={st.waCircle} onPress={() => whatsapp(p.phone)} accessibilityLabel={`WhatsApp: ${p.name}`}>
              <Ionicons name="logo-whatsapp" size={30} color={c.green} />
            </TouchableOpacity>
            <TouchableOpacity style={st.callCircle} onPress={() => call(p.phone)} accessibilityLabel={`${t.callLong}: ${p.name}`}>
              <Ionicons name="call" size={28} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        ))}
      </View>
      <TouchableOpacity style={st.addButton} onPress={openPersonForm}>
        <Ionicons name="person-add" size={26} color={c.primary} />
        <Text style={st.addButtonText}>{t.addPerson}</Text>
      </TouchableOpacity>
      <Text style={[st.taskTime, { textAlign: 'center' }]}>{t.personHint}</Text>
    </ScrollView>
  );

  // ----- Настройки -----
  const SettingRow = ({ icon, label, right, onPress }: { icon: IconName; label: string; right?: React.ReactNode; onPress?: () => void }) => (
    <TouchableOpacity style={st.settingRow} onPress={onPress} disabled={!onPress}>
      <Ionicons name={icon} size={28 * k} color={c.primary} />
      <Text style={[st.taskTitle, { flex: 1 }]}>{label}</Text>
      {right ?? <Ionicons name="chevron-forward" size={22} color={c.sub} />}
    </TouchableOpacity>
  );
  const switchColors = { false: c.border, true: c.primary };

  const Settings = (
    <ScrollView contentContainerStyle={st.content}>
      <ScreenTitle title={t.settingsTitle} />
      <View style={st.card}>
        <SettingRow
          icon="globe-outline"
          label={t.language}
          onPress={() => setLang(lang === 'kk' ? 'ru' : 'kk')}
          right={<Text style={st.link}>{t.languageValue}</Text>}
        />
        <SettingRow icon="text" label={t.bigText} right={<Switch value={big} onValueChange={setBig} trackColor={switchColors} />} />
        <SettingRow icon="moon-outline" label={t.dark} right={<Switch value={dark} onValueChange={setDark} trackColor={switchColors} />} />
        <SettingRow icon="hand-left-outline" label={t.easy} right={<Switch value={easy} onValueChange={setEasy} trackColor={switchColors} />} />
        <SettingRow icon="notifications-outline" label={t.notifications} onPress={soon} />
        <SettingRow icon="information-circle-outline" label={t.about} onPress={soon} />
        <SettingRow icon="volume-high-outline" label={t.readAloud} right={<Switch value={readAloud} onValueChange={setReadAloud} trackColor={switchColors} />} />
        <SettingRow icon="play-circle-outline" label={t.replayIntro} onPress={replayIntro} />
      </View>
    </ScrollView>
  );

  const TABS: { id: Tab; icon: IconName; label: string }[] = [
    { id: 'home', icon: 'home', label: t.tabHome },
    { id: 'tasks', icon: 'checkbox-outline', label: t.tabTasks },
    { id: 'family', icon: 'people', label: t.tabFamily },
    { id: 'guides', icon: 'book', label: t.tabGuides },
    { id: 'settings', icon: 'settings', label: t.tabSettings },
  ];

  return (
    <SafeAreaView style={st.screen}>
      <StatusBar style={dark ? 'light' : 'dark'} />
      <View style={{ flex: 1 }}>
        {tab === 'home' && Home}
        {tab === 'tasks' && Tasks}
        {tab === 'family' && Family}
        {tab === 'guides' && Guides}
        {tab === 'settings' && Settings}
      </View>
      {/* SOS всегда на виду, на любой вкладке */}
      <TouchableOpacity style={[st.sosBar, { backgroundColor: c.red }]} onPress={openSos} accessibilityLabel={`SOS. ${t.sosTitle}`}>
        <Ionicons name="warning" size={34} color="#FFFFFF" />
        <Text style={st.sosBarTitle}>SOS</Text>
        <Text style={st.sosBarSub}>{t.sosBar}</Text>
      </TouchableOpacity>
      <View style={st.tabBar}>
        {TABS.map((item) => {
          const active = tab === item.id;
          return (
            <TouchableOpacity key={item.id} style={st.tabItem} onPress={() => setTab(item.id)} accessibilityRole="tab" accessibilityState={{ selected: active }}>
              <Ionicons name={item.icon} size={28} color={active ? c.primary : c.sub} />
              <Text style={[st.tabText, { color: active ? c.primary : c.sub }]}>{item.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

// ---------- Стили ----------
function makeStyles(c: Colors, k: number) {
  const f = (n: number) => Math.round(n * k);
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.bg, paddingTop: RNStatusBar.currentHeight ?? 0 },
    content: { padding: 16, gap: 16 },

    header: { backgroundColor: c.headerBg, paddingHorizontal: 20, paddingTop: 16, paddingBottom: 130, overflow: 'hidden' },
    headerImage: { resizeMode: 'cover' },
    headerFade: { position: 'absolute', left: 0, right: 0, bottom: 0 },
    headerShadow: { textShadowColor: c.bg === '#0E1726' ? 'rgba(0,0,0,0.6)' : 'rgba(255,255,255,0.8)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 6 },
    decor: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 130 },
    mountain: { position: 'absolute', bottom: 0, width: 0, height: 0, borderLeftColor: 'transparent', borderRightColor: 'transparent' },
    hill: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 22 },
    logoRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    logoBox: { width: 48, height: 48 },
    logoText: { flex: 1, fontSize: 28, fontWeight: '800', color: c.primary },
    gear: { width: 48, height: 48, borderRadius: 24, backgroundColor: c.card, alignItems: 'center', justifyContent: 'center' },
    greeting: { fontSize: f(32), fontWeight: '800', color: c.bg === '#0E1726' ? '#FFFFFF' : '#0F1B2D', marginTop: 18 },
    dateRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 },
    dateText: { fontSize: f(19), fontWeight: '600', color: c.bg === '#0E1726' ? '#FFFFFF' : '#0F1B2D' },

    sectionRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    sectionTitle: { flex: 1, fontSize: f(21), fontWeight: '700', color: c.text },
    linkRow: { flexDirection: 'row', alignItems: 'center', gap: 2, padding: 6 },
    link: { fontSize: f(17), color: c.sub },

    contactsRow: { flexDirection: 'row', gap: 12 },
    contactCard: { flex: 1, alignItems: 'center', backgroundColor: c.primarySoft, borderRadius: 22, paddingVertical: 16, paddingHorizontal: 10, gap: 4 },
    avatar: { alignItems: 'center', justifyContent: 'center' },
    avatarText: { fontWeight: '800', color: '#1A2433' },
    contactName: { fontSize: f(24), fontWeight: '800', color: c.text, marginTop: 6 },
    contactRel: { fontSize: f(17), color: c.sub },
    callButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: c.green, borderRadius: 16, paddingVertical: 14, alignSelf: 'stretch', marginTop: 10 },
    callButtonText: { fontSize: f(20), fontWeight: '700', color: '#FFFFFF' },
    waButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: c.card, borderWidth: 2, borderColor: c.green, borderRadius: 16, paddingVertical: 10, alignSelf: 'stretch', marginTop: 8 },
    waButtonText: { fontSize: f(18), fontWeight: '700', color: c.green },
    waCircle: { width: 60, height: 60, borderRadius: 30, backgroundColor: c.card, borderWidth: 2, borderColor: c.green, alignItems: 'center', justifyContent: 'center' },

    card: { backgroundColor: c.card, borderRadius: 20, padding: 14, gap: 10, borderWidth: 1, borderColor: c.border },
    infoCard: { flexDirection: 'row', alignItems: 'center', gap: 14 },
    taskRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8, minHeight: 64 },
    taskIcon: { width: 54, height: 54, borderRadius: 16, backgroundColor: c.primarySoft, alignItems: 'center', justifyContent: 'center' },
    taskTitle: { fontSize: f(20), fontWeight: '700', color: c.text },
    taskDone: { color: c.sub },
    taskTime: { fontSize: f(17), color: c.sub, marginTop: 2 },

    sosBanner: { flexDirection: 'row', gap: 14, borderRadius: 24, padding: 18, alignItems: 'center' },
    sosBannerTitle: { fontSize: f(24), fontWeight: '800', color: '#FFFFFF' },
    sosBannerSub: { fontSize: f(17), color: '#FFFFFF', marginTop: 2 },
    sosPill: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#FFFFFF', borderRadius: 30, paddingVertical: 12, marginTop: 12 },
    sosPillText: { fontSize: f(22), fontWeight: '900' },

    screenTitleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 8 },
    screenTitle: { fontSize: f(28), fontWeight: '800', color: c.text },

    segment: { flexDirection: 'row', backgroundColor: c.primarySoft, borderRadius: 16, padding: 4 },
    segmentItem: { flex: 1, paddingVertical: 12, borderRadius: 12, alignItems: 'center' },
    segmentActive: { backgroundColor: c.primary },
    segmentText: { fontSize: f(18), fontWeight: '600', color: c.text },
    segmentTextActive: { color: '#FFFFFF' },

    familyRow: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 8 },
    callCircle: { width: 60, height: 60, borderRadius: 30, backgroundColor: c.green, alignItems: 'center', justifyContent: 'center' },
    addButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, backgroundColor: c.primarySoft, borderRadius: 20, paddingVertical: 18 },
    addButtonText: { fontSize: f(20), fontWeight: '700', color: c.primary },

    settingRow: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 60 },

    tabBar: { flexDirection: 'row', backgroundColor: c.card, borderTopWidth: 1, borderTopColor: c.border, paddingTop: 8, paddingBottom: 12 },
    tabItem: { flex: 1, alignItems: 'center', gap: 2 },
    tabText: { fontSize: f(13), fontWeight: '600' },

    sosScreen: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: 20, gap: 16, paddingTop: (RNStatusBar.currentHeight ?? 0) + 20 },
    sosBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, marginHorizontal: 12, marginBottom: 8, marginTop: 6, borderRadius: 22, paddingVertical: 16 },
    sosBarTitle: { fontSize: 30, fontWeight: '900', color: '#FFFFFF' },
    sosBarSub: { fontSize: f(22), fontWeight: '700', color: '#FFFFFF' },
    aiEntry: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: c.primary, borderRadius: 22, padding: 18 },
    aiEntryIcon: { width: 60, height: 60, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center' },
    bubble: { borderRadius: 20, padding: 16, maxWidth: '92%', gap: 8 },
    bubbleAi: { alignSelf: 'flex-start', backgroundColor: c.card, borderWidth: 1, borderColor: c.border },
    bubbleUser: { alignSelf: 'flex-end', backgroundColor: c.primary },
    bubbleText: { fontSize: f(20), color: c.text, lineHeight: f(29) },
    aiChip: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: c.primarySoft, borderRadius: 18, paddingVertical: 14, paddingHorizontal: 16 },
    aiChipText: { flex: 1, fontSize: f(19), fontWeight: '600', color: c.text },
    aiInputArea: { borderTopWidth: 1, borderTopColor: c.border, backgroundColor: c.card, paddingHorizontal: 12, paddingTop: 8, paddingBottom: 12, gap: 6 },
    aiInputRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 10 },
    aiSend: { width: 60, height: 60, borderRadius: 30, backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center' },
    speakButton: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 2, borderColor: c.primary, borderRadius: 30, paddingVertical: 12, paddingHorizontal: 24, marginTop: 8 },
    speakText: { fontSize: f(20), fontWeight: '700', color: c.primary },
    emGrid: { alignSelf: 'stretch', gap: 10, marginTop: 8 },
    emTitle: { fontSize: 22, fontWeight: '800', color: '#FFFFFF', textAlign: 'center' },
    emButton: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: '#FFFFFF', borderRadius: 18, paddingVertical: 14, paddingHorizontal: 18 },
    emButtonMain: { paddingVertical: 20, borderWidth: 3, borderColor: '#FFD54F' },
    emNumber: { fontSize: 30, fontWeight: '900', minWidth: 70 },
    emLabel: { fontSize: f(20), fontWeight: '700' },
    emHint: { fontSize: 17, color: '#FFFFFF', textAlign: 'center' },
    sosTitle: { fontSize: 36, fontWeight: '900', color: '#FFFFFF', textAlign: 'center' },
    sosSub: { fontSize: 21, color: '#FFFFFF', textAlign: 'center' },
    sosCircle: { width: 210, height: 210, borderRadius: 105, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', marginVertical: 12 },
    sosCircleText: { fontSize: 48, fontWeight: '900' },
    sosNotice: { backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: 18, padding: 16 },
    sosNoticeText: { fontSize: 19, color: '#FFFFFF', textAlign: 'center' },
    sosAction: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, backgroundColor: '#FFFFFF', borderRadius: 20, paddingVertical: 18 },
    sosActionText: { fontSize: 22, fontWeight: '800' },
    sosCancel: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderWidth: 2, borderColor: '#FFFFFF', borderRadius: 30, paddingVertical: 14, alignSelf: 'stretch', marginTop: 12 },
    sosCancelText: { fontSize: 21, fontWeight: '700', color: '#FFFFFF' },

    smallButton: { borderWidth: 1.5, borderColor: c.border, borderRadius: 12, paddingVertical: 8, paddingHorizontal: 12 },
    smallButtonText: { fontSize: f(16), color: c.text },
    easyButton: { flexDirection: 'row', alignItems: 'center', gap: 16, backgroundColor: c.card, borderRadius: 22, padding: 18, borderWidth: 2, borderColor: c.border },
    easyText: { fontSize: f(26), fontWeight: '800', color: c.text },
    easySub: { fontSize: f(18), color: c.sub },
    doneButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, backgroundColor: c.green, borderRadius: 22, paddingVertical: 20 },
    doneButtonText: { fontSize: f(26), fontWeight: '800', color: '#FFFFFF' },
    easySos: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 18, borderRadius: 26, paddingVertical: 26, marginTop: 8 },
    easySosTitle: { fontSize: 40, fontWeight: '900', color: '#FFFFFF' },
    easySosSub: { fontSize: f(20), color: '#FFFFFF' },

    addSmall: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8 },
    addSmallText: { fontSize: f(18), fontWeight: '700', color: c.primary },

    label: { fontSize: f(20), fontWeight: '700', color: c.text, marginTop: 4 },
    input: { fontSize: f(22), color: c.text, backgroundColor: c.card, borderWidth: 2, borderColor: c.border, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 14 },
    errorText: { fontSize: f(16), marginTop: -8 },
    kindGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    kindItem: { width: '48%', flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: c.primarySoft, borderRadius: 16, padding: 14 },
    kindActive: { backgroundColor: c.primary },
    kindText: { fontSize: f(18), fontWeight: '700', color: c.text },
    timeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12 },
    timeColon: { fontSize: 48, fontWeight: '800', color: c.text },
    stepper: { alignItems: 'center', backgroundColor: c.card, borderWidth: 2, borderColor: c.border, borderRadius: 20, paddingHorizontal: 18 },
    stepButton: { padding: 8 },
    stepValue: { fontSize: 48, fontWeight: '800', color: c.text },
    saveButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, backgroundColor: c.primary, borderRadius: 20, paddingVertical: 20, marginTop: 8 },
    saveText: { fontSize: f(24), fontWeight: '800', color: '#FFFFFF' },
    laterButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, borderWidth: 2, borderColor: c.border, borderRadius: 20, paddingVertical: 16, alignSelf: 'stretch', marginTop: 12 },
    laterText: { fontSize: f(19), fontWeight: '600', color: c.text },

    obScreen: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24, gap: 6 },
    obLogo: { width: 150, height: 150 },
    obBrand: { fontSize: 36, fontWeight: '900', color: c.primary, marginTop: 10, marginBottom: 14 },
    obTitle: { fontSize: f(30), fontWeight: '800', color: c.text, textAlign: 'center' },
    obSub: { fontSize: f(21), color: c.sub, textAlign: 'center', lineHeight: f(30) },
    obLangButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', alignSelf: 'stretch', backgroundColor: c.primary, borderRadius: 22, paddingVertical: 24, paddingHorizontal: 26, marginTop: 14 },
    obLangText: { fontSize: 28, fontWeight: '800', color: '#FFFFFF' },
    obSlideIcon: { width: 190, height: 190, borderRadius: 95, alignItems: 'center', justifyContent: 'center' },
    obDots: { flexDirection: 'row', justifyContent: 'center', gap: 8 },
    obDot: { height: 12, borderRadius: 6 },
    photoButton: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 2, borderColor: c.primary, borderRadius: 16, paddingVertical: 10, paddingHorizontal: 16 },
    relItem: { width: '48%', alignItems: 'center', backgroundColor: c.primarySoft, borderRadius: 16, paddingVertical: 14, paddingHorizontal: 8 },
    sosTag: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', backgroundColor: c.red, borderRadius: 10, paddingVertical: 3, paddingHorizontal: 8, marginTop: 4 },
    sosTagText: { fontSize: f(14), fontWeight: '700', color: '#FFFFFF' },
    guideCard: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: c.card, borderRadius: 20, padding: 16, borderWidth: 1, borderColor: c.border },
    guideIcon: { width: 60, height: 60, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
    guideHeader: { fontSize: f(22), fontWeight: '800', color: c.text },
    progressRow: { flexDirection: 'row', gap: 8 },
    progressDot: { flex: 1, height: 8, borderRadius: 4 },
    stepNumber: { fontSize: f(18), color: c.sub, textAlign: 'center' },
    stepBody: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 24 },
    stepIcon: { width: 170, height: 170, borderRadius: 85, borderWidth: 4, alignItems: 'center', justifyContent: 'center', backgroundColor: c.card },
    stepText: { fontSize: f(26), fontWeight: '700', color: c.text, textAlign: 'center', lineHeight: f(36) },
    stepButtons: { flexDirection: 'row', gap: 12 },
    stepNavBack: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderWidth: 2, borderColor: c.border, borderRadius: 20, paddingVertical: 18 },
    stepNavNext: { flex: 1.4, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 20, paddingVertical: 18 },

    reminderScreen: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 },
    reminderIcon: { width: 170, height: 170, borderRadius: 85, backgroundColor: c.primarySoft, alignItems: 'center', justifyContent: 'center' },
    reminderSmall: { fontSize: f(22), color: c.sub, marginTop: 12 },
    reminderTitle: { fontSize: f(34), fontWeight: '900', color: c.text, textAlign: 'center', marginTop: 6 },
  });
}
