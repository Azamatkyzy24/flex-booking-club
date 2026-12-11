// Three languages for the member pages: English, Russian, Kazakh.
// How to use in a component:
//   const { t, tp, lang } = useT();
//   t("nav.home")                    -> "Home" / "Главная" / "Басты бет"
//   t("home.hello", { name: "Aida" }) -> fills {name}
//   tp("card.spotsLeft", 3)          -> plural form that fits 3 ("3 места", "3 spots")
// To add a text: add the key to `en`, then TypeScript makes you add it to `ru` and `kk` too.
import { useSyncExternalStore } from "react";
import { PHRASES } from "./i18n-phrases";
import { CONTENT, NAMES } from "./i18n-content";

export type Lang = "kk" | "ru" | "en";
export const LANGS: { code: Lang; label: string; name: string }[] = [
  { code: "kk", label: "ҚАЗ", name: "Қазақша" },
  { code: "ru", label: "РУС", name: "Русский" },
  { code: "en", label: "ENG", name: "English" },
];
/** Locale used for dates and numbers. */
export const LOCALE: Record<Lang, string> = { en: "en-US", ru: "ru-RU", kk: "kk-KZ" };

// Plural forms are separated by "|". Order: en = one|other, ru = one|few|many, kk = one form only.
const en = {
  // navigation
  "nav.home": "Home", "nav.workouts": "Workouts", "nav.trainers": "Trainers", "nav.news": "News",
  "nav.profile": "Profile", "nav.trainer": "Trainer", "nav.admin": "Admin", "nav.language": "Language",
  // common
  "common.loading": "Loading…", "common.save": "Save", "common.saving": "Saving…", "common.cancel": "Cancel",
  "common.email": "Email", "common.password": "Password", "common.min": "min",
  "status.upcoming": "Upcoming", "status.completed": "Completed", "status.cancelled": "Cancelled",
  "type.Group Class": "Group Class", "type.Personal Training": "Personal Training",
  "notFound.title": "Page not found", "notFound.text": "The page you're looking for doesn't exist or has been moved.",
  "notFound.home": "Go home",
  // home
  "home.welcome": "Welcome back", "home.hello": "Hey {name}, ready to move?", "home.book": "Book a Workout",
  "home.balance": "Wallet balance", "home.upcoming": "Upcoming bookings", "home.noUpcoming": "No upcoming bookings yet.",
  "home.popular": "Popular classes",
  // workouts + session card
  "workouts.title": "Browse Workouts", "workouts.all": "All", "workouts.anyDate": "Any date",
  "workouts.none": "No sessions match these filters.",
  "workouts.search": "Search by class, trainer or type", "workouts.searchLabel": "Search workouts",
  "card.spotsLeft": "{n} spot left|{n} spots left", "card.cancelled": "Cancelled",
  "card.spotOpened": "A spot opened up — book it before it's gone!", "card.booked": "{booked}/{capacity} booked",
  "card.deposit": "Deposit {amount}", "card.isBooked": "Booked", "card.onWaitlist": "On waitlist",
  "card.joinWaitlist": "Join waitlist", "card.book": "Book", "card.joinedWaitlist": "You're on the waitlist.",
  // login / register
  "login.title": "Welcome back", "login.subtitle": "Log in to book classes and manage your wallet.",
  "login.submit": "Log in", "login.busy": "Logging in…", "login.noAccount": "No account yet?", "login.create": "Create one",
  "login.empty": "Enter your email and password.", "login.failed": "Login failed. Check your email and password.",
  "register.title": "Create your account", "register.subtitle": "Flex membership — pay per session, no commitment.",
  "register.fullName": "Full name", "register.passwordHint": "At least 6 characters",
  "register.confirm": "Confirm password", "register.confirmHint": "Repeat your password",
  "register.submit": "Create account", "register.busy": "Creating account…",
  "register.haveAccount": "Already have an account?", "register.login": "Log in",
  "register.errName": "Enter your full name.", "register.errEmail": "Enter a valid email address.",
  "register.errPassword": "Password must be at least 6 characters.", "register.failed": "Registration failed. Please try again.",
  // wallet
  "wallet.title": "Wallet", "wallet.balance": "Current balance", "wallet.topUp": "Top Up {amount}",
  "wallet.demo": "Demo top-up — no real payment is made.", "wallet.added": "{amount} added (demo)",
  "wallet.failed": "Top up failed.", "wallet.history": "Transaction history",
  "tx.topup": "Top-up", "tx.deposit": "Deposit", "tx.refund": "Refund", "tx.membership": "Membership",
  // bookings
  "bookings.title": "My Bookings", "bookings.cancelTitle": "Cancellation policy:",
  "bookings.cancelText": "cancel up to {hours} hours before the session for a full deposit refund. After that, the deposit is non-refundable. A membership visit returns to your membership whenever you cancel before the class starts.",
  "bookings.rescheduleTitle": "Rescheduling policy:",
  "bookings.rescheduleText": "You can reschedule your booking at any time before the workout starts, subject to session availability. Your deposit or membership visit will be transferred to the new session.",
  "bookings.none": "No bookings here.", "bookings.visit": "Visit", "bookings.membership": "Membership",
  "bookings.paid": "Paid", "bookings.dueAtGym": "Due at gym", "bookings.total": "Total", "bookings.depositPaid": "Deposit paid",
  "bookings.view": "View booking", "bookings.yourRating": "Your rating", "bookings.rate": "Rate this session",
  // profile
  "profile.title": "Profile", "profile.name": "Name", "profile.edit": "Edit profile", "profile.myAccount": "My Account",
  "profile.bookings": "My Bookings", "profile.bookingsCount": "{n} booking|{n} bookings",
  "profile.membership": "Membership", "profile.visitsLeft": "{plan} · {left} of {total} visits left",
  "profile.single": "Single visits (pay per session)", "profile.wallet": "Wallet",
  "profile.available": "{amount} available balance", "profile.logout": "Log out", "profile.loggingOut": "Logging out…",
  "profile.logoutFailed": "Could not log out. Please try again.", "profile.fullName": "Full name",
  "profile.emailNote": "Email is your login and cannot be changed here.", "profile.saved": "Profile saved.",
  "profile.changePassword": "Change password", "profile.newPassword": "New password (min {n})",
  "profile.repeatPassword": "Repeat new password", "profile.passwordChanged": "Password changed.",
  "profile.addPhoto": "Add photo", "profile.changePhoto": "Change photo", "profile.removePhoto": "Remove photo",
  "profile.photoHint": "JPG, PNG or WEBP, up to 2 MB.", "profile.photoUpdated": "Photo updated.",
  "profile.photoRemoved": "Photo removed.",
  // messages from checks and the database (translated by msg())
  "err.name": "Name must be 2-60 characters.",
  "err.nameChars": "Name can contain only letters, spaces, hyphens and apostrophes.",
  "err.pwShort": "Password must be at least 8 characters.", "err.pwMix": "Password must contain a letter and a digit.",
  "err.pwMatch": "Passwords do not match.", "err.photoType": "Choose a JPG, PNG or WEBP picture.",
  "err.photoEmpty": "This file is empty.", "err.photoSize": "The picture must be 2 MB or smaller.",
  "err.login": "Please log in.", "err.invalidLogin": "Invalid login credentials",
};

export type Key = keyof typeof en;
type Dict = Record<Key, string>;

const ru: Dict = {
  "nav.home": "Главная", "nav.workouts": "Тренировки", "nav.trainers": "Тренеры", "nav.news": "Новости",
  "nav.profile": "Профиль", "nav.trainer": "Тренер", "nav.admin": "Админ", "nav.language": "Язык",
  "common.loading": "Загрузка…", "common.save": "Сохранить", "common.saving": "Сохранение…", "common.cancel": "Отмена",
  "common.email": "Email", "common.password": "Пароль", "common.min": "мин",
  "status.upcoming": "Предстоит", "status.completed": "Завершено", "status.cancelled": "Отменено",
  "type.Group Class": "Групповое занятие", "type.Personal Training": "Персональная тренировка",
  "notFound.title": "Страница не найдена", "notFound.text": "Такой страницы нет или она была перемещена.",
  "notFound.home": "На главную",
  "home.welcome": "С возвращением", "home.hello": "Привет, {name}! Готовы к тренировке?", "home.book": "Записаться",
  "home.balance": "Баланс кошелька", "home.upcoming": "Ближайшие записи", "home.noUpcoming": "Пока нет предстоящих записей.",
  "home.popular": "Популярные занятия",
  "workouts.title": "Тренировки", "workouts.all": "Все", "workouts.anyDate": "Любая дата",
  "workouts.none": "Нет занятий по этим фильтрам.",
  "workouts.search": "Поиск по занятию, тренеру или типу", "workouts.searchLabel": "Поиск тренировок",
  "card.spotsLeft": "Осталось {n} место|Осталось {n} места|Осталось {n} мест", "card.cancelled": "Отменено",
  "card.spotOpened": "Освободилось место — успейте записаться!", "card.booked": "Записано {booked}/{capacity}",
  "card.deposit": "Депозит {amount}", "card.isBooked": "Вы записаны", "card.onWaitlist": "В листе ожидания",
  "card.joinWaitlist": "В лист ожидания", "card.book": "Записаться", "card.joinedWaitlist": "Вы в листе ожидания.",
  "login.title": "С возвращением", "login.subtitle": "Войдите, чтобы записываться на занятия и управлять кошельком.",
  "login.submit": "Войти", "login.busy": "Вход…", "login.noAccount": "Нет аккаунта?", "login.create": "Создать",
  "login.empty": "Введите email и пароль.", "login.failed": "Не удалось войти. Проверьте email и пароль.",
  "register.title": "Создайте аккаунт", "register.subtitle": "Гибкое членство — платите за каждое занятие, без обязательств.",
  "register.fullName": "Полное имя", "register.passwordHint": "Не менее 6 символов",
  "register.confirm": "Подтвердите пароль", "register.confirmHint": "Повторите пароль",
  "register.submit": "Создать аккаунт", "register.busy": "Создание аккаунта…",
  "register.haveAccount": "Уже есть аккаунт?", "register.login": "Войти",
  "register.errName": "Введите полное имя.", "register.errEmail": "Введите правильный email.",
  "register.errPassword": "Пароль должен быть не менее 6 символов.", "register.failed": "Не удалось зарегистрироваться. Попробуйте ещё раз.",
  "wallet.title": "Кошелёк", "wallet.balance": "Текущий баланс", "wallet.topUp": "Пополнить на {amount}",
  "wallet.demo": "Демо-пополнение — реальная оплата не проводится.", "wallet.added": "Добавлено {amount} (демо)",
  "wallet.failed": "Не удалось пополнить.", "wallet.history": "История операций",
  "tx.topup": "Пополнение", "tx.deposit": "Депозит", "tx.refund": "Возврат", "tx.membership": "Абонемент",
  "bookings.title": "Мои записи", "bookings.cancelTitle": "Правила отмены:",
  "bookings.cancelText": "отмените запись не позднее чем за {hours} часов до занятия — депозит вернётся полностью. Позже депозит не возвращается. Визит по абонементу возвращается, если отменить до начала занятия.",
  "bookings.rescheduleTitle": "Правила переноса:",
  "bookings.rescheduleText": "Запись можно перенести в любое время до начала тренировки, если есть свободные места. Депозит или визит по абонементу переходит на новое занятие.",
  "bookings.none": "Здесь пока нет записей.", "bookings.visit": "Визит", "bookings.membership": "Абонемент",
  "bookings.paid": "Оплачено", "bookings.dueAtGym": "Оплата в зале", "bookings.total": "Итого", "bookings.depositPaid": "Депозит",
  "bookings.view": "Открыть запись", "bookings.yourRating": "Ваша оценка", "bookings.rate": "Оценить занятие",
  "profile.title": "Профиль", "profile.name": "Имя", "profile.edit": "Редактировать", "profile.myAccount": "Мой аккаунт",
  "profile.bookings": "Мои записи", "profile.bookingsCount": "{n} запись|{n} записи|{n} записей",
  "profile.membership": "Абонемент", "profile.visitsLeft": "{plan} · осталось {left} из {total} визитов",
  "profile.single": "Разовые визиты (оплата за занятие)", "profile.wallet": "Кошелёк",
  "profile.available": "Доступно {amount}", "profile.logout": "Выйти", "profile.loggingOut": "Выход…",
  "profile.logoutFailed": "Не удалось выйти. Попробуйте ещё раз.", "profile.fullName": "Полное имя",
  "profile.emailNote": "Email — это ваш логин, его здесь изменить нельзя.", "profile.saved": "Профиль сохранён.",
  "profile.changePassword": "Сменить пароль", "profile.newPassword": "Новый пароль (мин. {n})",
  "profile.repeatPassword": "Повторите новый пароль", "profile.passwordChanged": "Пароль изменён.",
  "profile.addPhoto": "Добавить фото", "profile.changePhoto": "Сменить фото", "profile.removePhoto": "Удалить фото",
  "profile.photoHint": "JPG, PNG или WEBP, до 2 МБ.", "profile.photoUpdated": "Фото обновлено.",
  "profile.photoRemoved": "Фото удалено.",
  "err.name": "Имя должно быть от 2 до 60 символов.",
  "err.nameChars": "Имя может содержать только буквы, пробелы, дефисы и апострофы.",
  "err.pwShort": "Пароль должен быть не менее 8 символов.", "err.pwMix": "Пароль должен содержать букву и цифру.",
  "err.pwMatch": "Пароли не совпадают.", "err.photoType": "Выберите картинку JPG, PNG или WEBP.",
  "err.photoEmpty": "Файл пустой.", "err.photoSize": "Картинка должна быть не больше 2 МБ.",
  "err.login": "Пожалуйста, войдите в аккаунт.", "err.invalidLogin": "Неверный email или пароль",
};

const kk: Dict = {
  "nav.home": "Басты бет", "nav.workouts": "Жаттығулар", "nav.trainers": "Жаттықтырушылар", "nav.news": "Жаңалықтар",
  "nav.profile": "Профиль", "nav.trainer": "Жаттықтырушы", "nav.admin": "Әкімші", "nav.language": "Тіл",
  "common.loading": "Жүктелуде…", "common.save": "Сақтау", "common.saving": "Сақталуда…", "common.cancel": "Бас тарту",
  "common.email": "Email", "common.password": "Құпиясөз", "common.min": "мин",
  "status.upcoming": "Алдағы", "status.completed": "Аяқталды", "status.cancelled": "Бас тартылды",
  "type.Group Class": "Топтық сабақ", "type.Personal Training": "Жеке жаттығу",
  "notFound.title": "Бет табылмады", "notFound.text": "Мұндай бет жоқ немесе басқа жерге көшірілген.",
  "notFound.home": "Басты бетке",
  "home.welcome": "Қайта қош келдіңіз", "home.hello": "Сәлем, {name}! Жаттығуға дайынсыз ба?", "home.book": "Жаттығуға жазылу",
  "home.balance": "Әмиян балансы", "home.upcoming": "Алдағы жазылулар", "home.noUpcoming": "Әзірге алдағы жазылулар жоқ.",
  "home.popular": "Танымал сабақтар",
  "workouts.title": "Жаттығулар", "workouts.all": "Барлығы", "workouts.anyDate": "Кез келген күн",
  "workouts.none": "Бұл сүзгілер бойынша сабақ жоқ.",
  "workouts.search": "Сабақ, жаттықтырушы немесе түрі бойынша іздеу", "workouts.searchLabel": "Жаттығуларды іздеу",
  "card.spotsLeft": "{n} орын қалды", "card.cancelled": "Бас тартылды",
  "card.spotOpened": "Орын босады — үлгеріп жазылыңыз!", "card.booked": "{booked}/{capacity} жазылды",
  "card.deposit": "Депозит {amount}", "card.isBooked": "Жазылдыңыз", "card.onWaitlist": "Күту тізімінде",
  "card.joinWaitlist": "Күту тізіміне", "card.book": "Жазылу", "card.joinedWaitlist": "Сіз күту тізіміндесіз.",
  "login.title": "Қайта қош келдіңіз", "login.subtitle": "Сабақтарға жазылу және әмиянды басқару үшін кіріңіз.",
  "login.submit": "Кіру", "login.busy": "Кіруде…", "login.noAccount": "Аккаунтыңыз жоқ па?", "login.create": "Тіркелу",
  "login.empty": "Email мен құпиясөзді енгізіңіз.", "login.failed": "Кіру мүмкін болмады. Email мен құпиясөзді тексеріңіз.",
  "register.title": "Аккаунт ашыңыз", "register.subtitle": "Икемді мүшелік — әр сабаққа төлейсіз, міндеттеме жоқ.",
  "register.fullName": "Толық аты-жөні", "register.passwordHint": "Кемінде 6 таңба",
  "register.confirm": "Құпиясөзді растаңыз", "register.confirmHint": "Құпиясөзді қайталаңыз",
  "register.submit": "Аккаунт ашу", "register.busy": "Аккаунт ашылуда…",
  "register.haveAccount": "Аккаунтыңыз бар ма?", "register.login": "Кіру",
  "register.errName": "Толық аты-жөніңізді енгізіңіз.", "register.errEmail": "Дұрыс email енгізіңіз.",
  "register.errPassword": "Құпиясөз кемінде 6 таңбадан тұруы керек.", "register.failed": "Тіркелу мүмкін болмады. Қайталап көріңіз.",
  "wallet.title": "Әмиян", "wallet.balance": "Ағымдағы баланс", "wallet.topUp": "{amount} толтыру",
  "wallet.demo": "Демо толтыру — нақты төлем жасалмайды.", "wallet.added": "{amount} қосылды (демо)",
  "wallet.failed": "Толтыру мүмкін болмады.", "wallet.history": "Операциялар тарихы",
  "tx.topup": "Толтыру", "tx.deposit": "Депозит", "tx.refund": "Қайтару", "tx.membership": "Абонемент",
  "bookings.title": "Менің жазылуларым", "bookings.cancelTitle": "Бас тарту ережесі:",
  "bookings.cancelText": "сабаққа дейін кемінде {hours} сағат бұрын бас тартсаңыз, депозит толық қайтарылады. Одан кейін депозит қайтарылмайды. Абонемент бойынша келу сабақ басталғанға дейін бас тартсаңыз, абонементке қайтады.",
  "bookings.rescheduleTitle": "Ауыстыру ережесі:",
  "bookings.rescheduleText": "Бос орын болса, жазылуды жаттығу басталғанға дейін кез келген уақытта ауыстыруға болады. Депозит немесе абонемент бойынша келу жаңа сабаққа ауысады.",
  "bookings.none": "Мұнда әзірге жазылу жоқ.", "bookings.visit": "Келу", "bookings.membership": "Абонемент",
  "bookings.paid": "Төленді", "bookings.dueAtGym": "Залда төлеу", "bookings.total": "Барлығы", "bookings.depositPaid": "Депозит",
  "bookings.view": "Жазылуды ашу", "bookings.yourRating": "Сіздің бағаңыз", "bookings.rate": "Сабақты бағалау",
  "profile.title": "Профиль", "profile.name": "Аты", "profile.edit": "Өңдеу", "profile.myAccount": "Менің аккаунтым",
  "profile.bookings": "Менің жазылуларым", "profile.bookingsCount": "{n} жазылу",
  "profile.membership": "Абонемент", "profile.visitsLeft": "{plan} · {total} келудің {left} қалды",
  "profile.single": "Бір реттік келу (әр сабаққа төлем)", "profile.wallet": "Әмиян",
  "profile.available": "Қолжетімді: {amount}", "profile.logout": "Шығу", "profile.loggingOut": "Шығуда…",
  "profile.logoutFailed": "Шығу мүмкін болмады. Қайталап көріңіз.", "profile.fullName": "Толық аты-жөні",
  "profile.emailNote": "Email — сіздің логиніңіз, оны мұнда өзгертуге болмайды.", "profile.saved": "Профиль сақталды.",
  "profile.changePassword": "Құпиясөзді өзгерту", "profile.newPassword": "Жаңа құпиясөз (кемінде {n})",
  "profile.repeatPassword": "Жаңа құпиясөзді қайталаңыз", "profile.passwordChanged": "Құпиясөз өзгертілді.",
  "profile.addPhoto": "Фото қосу", "profile.changePhoto": "Фотоны ауыстыру", "profile.removePhoto": "Фотоны өшіру",
  "profile.photoHint": "JPG, PNG немесе WEBP, 2 МБ-қа дейін.", "profile.photoUpdated": "Фото жаңартылды.",
  "profile.photoRemoved": "Фото өшірілді.",
  "err.name": "Аты 2-ден 60 таңбаға дейін болуы керек.",
  "err.nameChars": "Атында тек әріптер, бос орын, дефис және апостроф болуы мүмкін.",
  "err.pwShort": "Құпиясөз кемінде 8 таңбадан тұруы керек.", "err.pwMix": "Құпиясөзде әріп пен сан болуы керек.",
  "err.pwMatch": "Құпиясөздер сәйкес келмейді.", "err.photoType": "JPG, PNG немесе WEBP суретін таңдаңыз.",
  "err.photoEmpty": "Файл бос.", "err.photoSize": "Сурет 2 МБ-тан аспауы керек.",
  "err.login": "Аккаунтқа кіріңіз.", "err.invalidLogin": "Email немесе құпиясөз қате",
};

export const DICTS: Record<Lang, Dict> = { en, ru, kk };
const PLURAL_ORDER: Record<Lang, string[]> = { en: ["one", "other"], ru: ["one", "few", "many"], kk: ["other"] };

/* ---------- current language (saved in the browser) ---------- */
const STORAGE_KEY = "gymflow.lang";
const listeners = new Set<() => void>();
let current: Lang | null = null;

export const isLang = (v: unknown): v is Lang => v === "en" || v === "ru" || v === "kk";

/** First visit: the browser language if it is Kazakh or Russian, otherwise English. */
export function detectLang(saved: string | null, browser: string | undefined): Lang {
  if (isLang(saved)) return saved;
  const b = (browser ?? "").toLowerCase();
  if (b.startsWith("kk")) return "kk";
  if (b.startsWith("ru")) return "ru";
  return "en";
}

export function getLang(): Lang {
  if (current) return current;
  if (typeof window === "undefined") return "en";
  let saved: string | null = null;
  try { saved = window.localStorage.getItem(STORAGE_KEY); } catch { /* private mode */ }
  current = detectLang(saved, window.navigator?.language);
  document.documentElement.lang = current;
  return current;
}

export function setLang(lang: Lang) {
  current = lang;
  try { window.localStorage.setItem(STORAGE_KEY, lang); } catch { /* private mode */ }
  if (typeof document !== "undefined") document.documentElement.lang = lang;
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

/* ---------- translating ---------- */
type Vars = Record<string, string | number>;
const fill = (s: string, vars?: Vars) => (vars ? s.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m)) : s);

export function translate(lang: Lang, key: Key, vars?: Vars) {
  return fill(DICTS[lang][key] ?? en[key], vars);
}

/** Plural text: picks the right form for n (1 место / 2 места / 5 мест). {n} is filled in. */
export function translatePlural(lang: Lang, key: Key, n: number, vars?: Vars) {
  const forms = (DICTS[lang][key] ?? en[key]).split("|");
  const cat = new Intl.PluralRules(LOCALE[lang]).select(n);
  const i = Math.max(0, PLURAL_ORDER[lang].indexOf(cat));
  return fill(forms[Math.min(i, forms.length - 1)]!, { n, ...vars });
}

const reverse = new Map(Object.entries(en).map(([k, v]) => [v, k as Key]));
/** Translates an English message from a check or the database if we know it, otherwise returns it as is. */
export function translateMessage(lang: Lang, message: string) {
  const key = reverse.get(message);
  return key ? translate(lang, key) : lookup(lang, message);
}

/** Date and time in the current language, e.g. "Fri, Nov 27, 9:00 AM" / "пт, 27 нояб., 09:00". */
export function formatDate(lang: Lang, iso: string, opts: Intl.DateTimeFormatOptions = { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) {
  if (lang === "kk") return formatKazakh(new Date(iso), opts);
  return new Date(iso).toLocaleString(LOCALE[lang], opts);
}

// Browsers like Chrome have no Kazakh month and day names (they show "M12" and "Sat"),
// so Kazakh dates are written with our own names, e.g. "сб, 12 жел., 09:00" or "12 желтоқсан 2026 ж.".
const KK_MONTHS = ["қаңтар", "ақпан", "наурыз", "сәуір", "мамыр", "маусым", "шілде", "тамыз", "қыркүйек", "қазан", "қараша", "желтоқсан"];
const KK_MONTHS_SHORT = ["қаң.", "ақп.", "нау.", "сәу.", "мам.", "мау.", "шіл.", "там.", "қыр.", "қаз.", "қар.", "жел."];
const KK_DAYS = ["жексенбі", "дүйсенбі", "сейсенбі", "сәрсенбі", "бейсенбі", "жұма", "сенбі"];
const KK_DAYS_SHORT = ["жс", "дс", "сс", "ср", "бс", "жм", "сб"];
const EN_DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function formatKazakh(d: Date, opts: Intl.DateTimeFormatOptions): string {
  // Take the numbers (in the right time zone) from English, then put Kazakh words around them.
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: opts.timeZone, weekday: opts.weekday ? "short" : undefined, year: opts.year ? "numeric" : undefined,
    month: opts.month ? "numeric" : undefined, day: opts.day ? "numeric" : undefined,
    hour: opts.hour ? "2-digit" : undefined, minute: opts.minute ? "2-digit" : undefined, hourCycle: "h23",
  }).formatToParts(d);
  const get = (type: string) => parts.find((p) => p.type === type)?.value;
  const out: string[] = [];
  const wd = get("weekday");
  if (wd) { const i = EN_DAYS.indexOf(wd); out.push(opts.weekday === "long" ? KK_DAYS[i] : KK_DAYS_SHORT[i]); }
  const m = get("month");
  if (m) {
    const i = Number(m) - 1;
    const month = opts.month === "long" ? KK_MONTHS[i] : opts.month === "short" || opts.month === "narrow" ? KK_MONTHS_SHORT[i] : String(m).padStart(2, "0");
    const day = get("day");
    const year = get("year");
    out.push([day, month, year ? `${year} ж.` : ""].filter(Boolean).join(" "));
  } else if (get("day")) out.push(get("day")!);
  const h = get("hour");
  if (h) out.push(`${h}:${get("minute") ?? "00"}`);
  return out.join(", ");
}

const useLang = () => useSyncExternalStore(subscribe, getLang, () => "en" as Lang);

// The language the page is being drawn in right now. The root component sets it on every render,
// so plain functions such as fmtDate() can follow the language without a hook.
let renderLang: Lang = "en";
export const currentLang = () => renderLang;

/** Only for the root component: returns the language and makes it the one plain functions use. */
export function useAppLang() {
  const lang = useLang();
  renderLang = lang;
  return lang;
}

/** Hook for components. Re-renders the component when the language changes. */
export function useT() {
  const lang = useLang();
  return {
    lang,
    setLang,
    t: (key: Key, vars?: Vars) => translate(lang, key, vars),
    tp: (key: Key, n: number, vars?: Vars) => translatePlural(lang, key, n, vars),
    msg: (message: string) => translateMessage(lang, message),
    date: (iso: string, opts?: Intl.DateTimeFormatOptions) => formatDate(lang, iso, opts),
  };
}

/* ---------- texts written in English in the code: T("Booking details") ----------
   The English text itself is the key. Russian and Kazakh are in i18n-phrases.ts.
   A test (i18n-phrases.test.ts) finds every T("...") and TP("...") in src/ and checks both translations exist. */
function lookup(lang: Lang, text: string): string {
  if (lang === "en") return text;
  return PHRASES[lang][text] ?? CONTENT[lang][text] ?? text;
}

/** Interface text in the language the page is drawn in. Unknown text is shown as it is. */
export function T(text: string, vars?: Vars, lang: Lang = renderLang) {
  return fill(lookup(lang, text), vars);
}

/** Plural text. English forms separated by "|": TP("{n} spot left|{n} spots left", 3). */
export function TP(text: string, n: number, vars?: Vars, lang: Lang = renderLang) {
  const forms = lookup(lang, text).split("|");
  const cat = new Intl.PluralRules(LOCALE[lang]).select(n);
  const i = Math.max(0, PLURAL_ORDER[lang].indexOf(cat));
  return fill(forms[Math.min(i, forms.length - 1)]!, { n, ...vars });
}

/** Text that comes from the database: class names, descriptions, news, trainer profiles, plan names.
 *  Translated if it is in i18n-content.ts, otherwise shown as it was typed. */
export function tc(text: string | null | undefined, lang: Lang = renderLang): string {
  if (!text) return text ?? "";
  if (lang === "en") return text;
  return CONTENT[lang][text] ?? PHRASES[lang][text] ?? text;
}

/** A person's name. Members' names are always shown exactly as they typed them when they registered.
 *  Only the demo trainers listed in NAMES (i18n-content.ts) are written in Cyrillic in Russian and Kazakh. */
export function tn(name: string | null | undefined, lang: Lang = renderLang): string {
  if (!name) return name ?? "";
  if (lang === "en") return name;
  return NAMES[name] ?? name;
}