import { useMemo, useState } from 'react';
import {
  Alert,
  Linking,
  SafeAreaView,
  ScrollView,
  StatusBar as RNStatusBar,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';

type Lang = 'kk' | 'ru';
type Tab = 'home' | 'tasks' | 'family' | 'settings';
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
type Contact = { id: string; name: string; relation: Record<Lang, string>; phone: string; color: string };

const CONTACTS: Contact[] = [
  { id: '1', name: 'Дана', relation: { kk: 'Қызы', ru: 'Дочь' }, phone: '+77001234567', color: '#F4C0D1' },
  { id: '2', name: 'Арман', relation: { kk: 'Ұлы', ru: 'Сын' }, phone: '+77007654321', color: '#B5D4F4' },
  { id: '3', name: 'Айгүл', relation: { kk: 'Қарындасы', ru: 'Сестра' }, phone: '+77001112233', color: '#FAC775' },
  { id: '4', name: 'Ерлан', relation: { kk: 'Інісі', ru: 'Брат' }, phone: '+77004445566', color: '#C0DD97' },
];

type Task = {
  id: string;
  icon: IconName;
  title: Record<Lang, string>;
  time: Record<Lang, string>;
  when: 'today' | 'week';
  done: boolean;
};

const INITIAL_TASKS: Task[] = [
  { id: 't1', icon: 'medkit-outline', title: { kk: 'Таблетка қабылдау', ru: 'Принять таблетку' }, time: { kk: '09:00 · Бүгін', ru: '09:00 · Сегодня' }, when: 'today', done: true },
  { id: 't2', icon: 'medical-outline', title: { kk: 'Дәрігерге бару', ru: 'Сходить к врачу' }, time: { kk: '14:30 · Бүгін', ru: '14:30 · Сегодня' }, when: 'today', done: false },
  { id: 't3', icon: 'document-text-outline', title: { kk: 'Коммуналдық төлем', ru: 'Оплатить коммуналку' }, time: { kk: 'Күні: 30.11', ru: 'Срок: 30.11' }, when: 'week', done: false },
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
  const [big, setBig] = useState(false);
  const [dark, setDark] = useState(false);
  const [easy, setEasy] = useState(false);
  const [filter, setFilter] = useState<Filter>('today');
  const [tasks, setTasks] = useState<Task[]>(INITIAL_TASKS);

  const t = T[lang];
  const c = dark ? DARK : LIGHT;
  const k = big ? 1.2 : 1;
  const st = useMemo(() => makeStyles(c, k), [c, k]);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? t.morning : hour < 18 ? t.day : t.evening;
  const todayTasks = tasks.filter((x) => x.when === 'today');
  const nextTask = todayTasks.find((x) => !x.done);

  const call = (phone: string) => Linking.openURL(`tel:${phone}`);
  // Открывает чат WhatsApp с человеком; text — готовое сообщение (необязательно)
  const whatsapp = (phone: string, text?: string) => {
    const digits = phone.replace(/\D/g, '');
    const url = `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
    Linking.openURL(url).catch(() => Alert.alert(t.waError));
  };
  const sosContact = CONTACTS[0];
  const sendSos = () => {
    whatsapp(sosContact.phone, t.sosMessage);
    setSosPressed(true);
  };
  const soon = () => Alert.alert(t.soon);
  const toggleTask = (id: string) =>
    setTasks((list) => list.map((x) => (x.id === id ? { ...x, done: !x.done } : x)));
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
    <View style={[st.avatar, { width: size, height: size, borderRadius: size / 2, backgroundColor: person.color }]}>
      <Text style={[st.avatarText, { fontSize: size * 0.42 }]}>{person.name[0]}</Text>
    </View>
  );

  const TaskRow = ({ task }: { task: Task }) => (
    <TouchableOpacity style={st.taskRow} onPress={() => toggleTask(task.id)} accessibilityRole="checkbox" accessibilityState={{ checked: task.done }}>
      <View style={st.taskIcon}>
        <Ionicons name={task.icon} size={30 * k} color={c.primary} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[st.taskTitle, task.done && st.taskDone]}>{task.title[lang]}</Text>
        <Text style={st.taskTime}>{task.time[lang]}</Text>
      </View>
      {task.done ? (
        <Ionicons name="checkmark-circle" size={34 * k} color={c.green} />
      ) : (
        <Ionicons name="ellipse-outline" size={34 * k} color={c.border} />
      )}
    </TouchableOpacity>
  );

  const ScreenTitle = ({ title, right }: { title: string; right?: React.ReactNode }) => (
    <View style={st.screenTitleRow}>
      <Text style={st.screenTitle}>{title}</Text>
      {right}
    </View>
  );

  // ----- Экран SOS -----
  if (sosOpen) {
    return (
      <SafeAreaView style={[st.sosScreen, { backgroundColor: c.red }]}>
        <StatusBar style="light" />
        <Ionicons name="warning" size={110} color="#FFFFFF" />
        <Text style={st.sosTitle}>{t.sosTitle}</Text>

        {!sosPressed ? (
          <>
            <Text style={st.sosSub}>
              {t.sosScreenHint} {sosContact.name}
            </Text>
            <TouchableOpacity style={st.sosCircle} onPress={sendSos} accessibilityLabel="SOS">
              <Ionicons name="call" size={56} color={c.red} />
              <Text style={[st.sosCircleText, { color: c.red }]}>SOS</Text>
            </TouchableOpacity>
          </>
        ) : (
          <View style={{ width: '100%', gap: 14 }}>
            <View style={st.sosNotice}>
              <Text style={st.sosNoticeText}>{t.sosOpened}</Text>
            </View>
            <TouchableOpacity style={st.sosAction} onPress={() => whatsapp(sosContact.phone, t.sosMessage)}>
              <Ionicons name="logo-whatsapp" size={28} color={c.red} />
              <Text style={[st.sosActionText, { color: c.red }]}>{t.sosResend}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={st.sosAction} onPress={() => call(sosContact.phone)}>
              <Ionicons name="call" size={28} color={c.red} />
              <Text style={[st.sosActionText, { color: c.red }]}>
                {t.callLong}: {sosContact.name}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity style={st.sosAction} onPress={() => call('112')}>
              <Ionicons name="medkit" size={28} color={c.red} />
              <Text style={[st.sosActionText, { color: c.red }]}>{t.call112}</Text>
            </TouchableOpacity>
          </View>
        )}

        <TouchableOpacity style={st.sosCancel} onPress={closeSos}>
          <Ionicons name="close" size={28} color="#FFFFFF" />
          <Text style={st.sosCancelText}>{t.cancel}</Text>
        </TouchableOpacity>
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
          {CONTACTS.slice(0, 2).map((p) => (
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
            <Ionicons name={nextTask ? nextTask.icon : 'checkmark-done-outline'} size={44 * k} color={c.primary} />
            <View style={{ flex: 1 }}>
              <Text style={st.easySub}>{t.nextTask}</Text>
              <Text style={st.easyText}>{nextTask ? nextTask.title[lang] : t.noTasks}</Text>
            </View>
          </View>
          {nextTask && (
            <TouchableOpacity style={st.doneButton} onPress={() => toggleTask(nextTask.id)}>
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
      <View style={st.header}>
        <View style={st.decor} pointerEvents="none">
          <View style={[st.mountain, { right: 90, borderBottomWidth: 90, borderLeftWidth: 90, borderRightWidth: 90, borderBottomColor: c.mountainFar }]} />
          <View style={[st.mountain, { right: -30, borderBottomWidth: 120, borderLeftWidth: 110, borderRightWidth: 110, borderBottomColor: c.mountainNear }]} />
          <View style={[st.hill, { backgroundColor: c.hill }]} />
        </View>

        <View style={st.logoRow}>
          <View style={st.logoBox}>
            <Ionicons name="heart" size={26} color="#FFFFFF" />
          </View>
          <Text style={st.logoText}>Qamqor</Text>
          <TouchableOpacity style={st.gear} onPress={() => setTab('settings')} accessibilityLabel={t.tabSettings}>
            <Ionicons name="settings" size={26} color={c.primary} />
          </TouchableOpacity>
        </View>
        <Text style={st.greeting}>{greeting}</Text>
        <View style={st.dateRow}>
          <Ionicons name="calendar-outline" size={20 * k} color={c.text} />
          <Text style={st.dateText}>{formatDate(new Date(), lang)}</Text>
        </View>
      </View>

      <View style={st.content}>
        <View style={st.sectionRow}>
          <Ionicons name="people" size={24 * k} color={c.primary} />
          <Text style={st.sectionTitle}>{t.myFamily}</Text>
          <TouchableOpacity onPress={() => setTab('family')} style={st.linkRow}>
            <Text style={st.link}>{t.all}</Text>
            <Ionicons name="chevron-forward" size={18} color={c.sub} />
          </TouchableOpacity>
        </View>

        <View style={st.contactsRow}>
          {CONTACTS.slice(0, 2).map((p) => (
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
        </View>

        <View style={[st.sosBanner, { backgroundColor: c.red }]}>
          <Ionicons name="warning" size={56} color="#FFFFFF" />
          <View style={{ flex: 1 }}>
            <Text style={st.sosBannerTitle}>{t.sosTitle}</Text>
            <Text style={st.sosBannerSub}>{t.sosHint}</Text>
            <TouchableOpacity style={st.sosPill} onPress={openSos} accessibilityLabel="SOS">
              <Ionicons name="call" size={22} color={c.red} />
              <Text style={[st.sosPillText, { color: c.red }]}>SOS</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </ScrollView>
  );

  // ----- Дела -----
  const shown = tasks.filter((x) => filter === 'all' || x.when === filter);
  const Tasks = (
    <ScrollView contentContainerStyle={st.content}>
      <ScreenTitle title={t.tasksTitle} />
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
      <View style={[st.card, st.infoCard]}>
        <Ionicons name="notifications" size={32 * k} color={c.primary} />
        <View style={{ flex: 1 }}>
          <Text style={st.taskTitle}>{t.remindersTitle}</Text>
          <Text style={st.taskTime}>{t.remindersHint}</Text>
        </View>
      </View>
    </ScrollView>
  );

  // ----- Близкие -----
  const Family = (
    <ScrollView contentContainerStyle={st.content}>
      <ScreenTitle
        title={t.familyTitle}
        right={
          <TouchableOpacity onPress={soon} accessibilityLabel={t.addPerson}>
            <Ionicons name="add" size={34} color={c.primary} />
          </TouchableOpacity>
        }
      />
      <View style={st.card}>
        {CONTACTS.map((p) => (
          <View key={p.id} style={st.familyRow}>
            <Avatar person={p} size={60 * k} />
            <View style={{ flex: 1 }}>
              <Text style={st.taskTitle}>{p.name}</Text>
              <Text style={st.taskTime}>{p.relation[lang]}</Text>
            </View>
            <TouchableOpacity style={st.waCircle} onPress={() => whatsapp(p.phone)} accessibilityLabel={`WhatsApp: ${p.name}`}>
              <Ionicons name="logo-whatsapp" size={30} color={c.green} />
            </TouchableOpacity>
            <TouchableOpacity style={st.callCircle} onPress={() => call(p.phone)} accessibilityLabel={`${t.callLong}: ${p.name}`}>
              <Ionicons name="call" size={28} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        ))}
      </View>
      <TouchableOpacity style={st.addButton} onPress={soon}>
        <Ionicons name="person-add" size={26} color={c.primary} />
        <Text style={st.addButtonText}>{t.addPerson}</Text>
      </TouchableOpacity>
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
      </View>
    </ScrollView>
  );

  const TABS: { id: Tab; icon: IconName; label: string }[] = [
    { id: 'home', icon: 'home', label: t.tabHome },
    { id: 'tasks', icon: 'checkbox-outline', label: t.tabTasks },
    { id: 'family', icon: 'people', label: t.tabFamily },
    { id: 'settings', icon: 'settings', label: t.tabSettings },
  ];

  return (
    <SafeAreaView style={st.screen}>
      <StatusBar style={dark ? 'light' : 'dark'} />
      <View style={{ flex: 1 }}>
        {tab === 'home' && Home}
        {tab === 'tasks' && Tasks}
        {tab === 'family' && Family}
        {tab === 'settings' && Settings}
      </View>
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

    header: { backgroundColor: c.headerBg, paddingHorizontal: 20, paddingTop: 16, paddingBottom: 56, overflow: 'hidden' },
    decor: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 130 },
    mountain: { position: 'absolute', bottom: 0, width: 0, height: 0, borderLeftColor: 'transparent', borderRightColor: 'transparent' },
    hill: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 22 },
    logoRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    logoBox: { width: 44, height: 44, borderRadius: 12, backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center' },
    logoText: { flex: 1, fontSize: 28, fontWeight: '800', color: c.primary },
    gear: { width: 48, height: 48, borderRadius: 24, backgroundColor: c.card, alignItems: 'center', justifyContent: 'center' },
    greeting: { fontSize: f(32), fontWeight: '800', color: c.text, marginTop: 18 },
    dateRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 },
    dateText: { fontSize: f(19), color: c.text },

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

    sosScreen: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 18, paddingTop: (RNStatusBar.currentHeight ?? 0) + 24 },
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
  });
}