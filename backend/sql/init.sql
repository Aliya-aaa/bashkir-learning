-- ============================================================================
-- Инициализация базы данных PostgreSQL 16 для платформы «Башҡорт Теле»
-- 10 таблиц (3-я нормальная форма + JSONB + аутентификация + рейтинг)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Пользователи (учётные записи, XP, уровень, серия дней)
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL DEFAULT 'Уҡыусы',
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    level INTEGER NOT NULL DEFAULT 1 CHECK (level >= 1),
    xp INTEGER NOT NULL DEFAULT 0 CHECK (xp >= 0),
    streak_days INTEGER NOT NULL DEFAULT 1 CHECK (streak_days >= 0),
    last_active_date DATE NOT NULL DEFAULT CURRENT_DATE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_xp ON users (xp DESC, streak_days DESC);
CREATE INDEX IF NOT EXISTS idx_users_streak ON users (streak_days DESC, xp DESC);

-- 2. Башкирско-русский словарь
CREATE TABLE IF NOT EXISTS words (
    id VARCHAR(32) PRIMARY KEY,
    bashkir VARCHAR(120) NOT NULL,
    bashkir_normalized VARCHAR(120) NOT NULL,
    russian VARCHAR(150) NOT NULL,
    transcription VARCHAR(120),
    example_bashkir TEXT NOT NULL,
    example_russian TEXT NOT NULL,
    topic VARCHAR(32) NOT NULL,
    difficulty VARCHAR(4) NOT NULL CHECK (difficulty IN ('A1', 'A2', 'B1'))
);

CREATE INDEX IF NOT EXISTS idx_words_search ON words (bashkir_normalized);
CREATE INDEX IF NOT EXISTS idx_words_topic ON words (topic);

-- 3. Каталог уроков
CREATE TABLE IF NOT EXISTS lessons (
    id VARCHAR(32) PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    topic VARCHAR(32) NOT NULL,
    topic_label VARCHAR(100) NOT NULL,
    difficulty VARCHAR(4) NOT NULL CHECK (difficulty IN ('A1', 'A2', 'B1')),
    description TEXT NOT NULL,
    xp_reward INTEGER NOT NULL DEFAULT 50 CHECK (xp_reward >= 0),
    exercises JSONB NOT NULL DEFAULT '[]'::jsonb
);

-- 4. Связь M:N: Уроки <-> Слова
CREATE TABLE IF NOT EXISTS lesson_words (
    lesson_id VARCHAR(32) NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
    word_id VARCHAR(32) NOT NULL REFERENCES words(id) ON DELETE CASCADE,
    PRIMARY KEY (lesson_id, word_id)
);

-- 5. Связь M:N: Избранные слова пользователя
CREATE TABLE IF NOT EXISTS user_favorites (
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    word_id VARCHAR(32) NOT NULL REFERENCES words(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (user_id, word_id)
);

-- 6. Связь M:N: Матрица интервального повторения SM-2
CREATE TABLE IF NOT EXISTS word_reviews (
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    word_id VARCHAR(32) NOT NULL REFERENCES words(id) ON DELETE CASCADE,
    attempts_count INTEGER NOT NULL DEFAULT 0 CHECK (attempts_count >= 0),
    correct_count INTEGER NOT NULL DEFAULT 0 CHECK (correct_count >= 0),
    incorrect_count INTEGER NOT NULL DEFAULT 0 CHECK (incorrect_count >= 0),
    ease_factor NUMERIC(4,2) NOT NULL DEFAULT 2.50 CHECK (ease_factor >= 1.30),
    interval_days INTEGER NOT NULL DEFAULT 0 CHECK (interval_days >= 0),
    last_reviewed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    next_review_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    status VARCHAR(16) NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'learning', 'review', 'mastered')),
    PRIMARY KEY (user_id, word_id)
);

CREATE INDEX IF NOT EXISTS idx_reviews_schedule ON word_reviews (user_id, next_review_at);

-- 7. Игровая карта (10 последовательных уровней)
CREATE TABLE IF NOT EXISTS game_levels (
    id VARCHAR(32) PRIMARY KEY,
    level_number INTEGER NOT NULL UNIQUE CHECK (level_number >= 1),
    title VARCHAR(200) NOT NULL,
    topic_label VARCHAR(100) NOT NULL,
    game_type VARCHAR(32) NOT NULL CHECK (game_type IN ('wordle', 'word-search', 'multiple-choice', 'sentence-builder')),
    target_word_id VARCHAR(32) REFERENCES words(id) ON DELETE SET NULL,
    required_xp_to_unlock INTEGER NOT NULL DEFAULT 0 CHECK (required_xp_to_unlock >= 0),
    xp_reward INTEGER NOT NULL DEFAULT 40 CHECK (xp_reward >= 0),
    config JSONB NOT NULL DEFAULT '{}'::jsonb
);

-- 8. Мини-истории для контекстного чтения
CREATE TABLE IF NOT EXISTS stories (
    id VARCHAR(32) PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    topic_label VARCHAR(100) NOT NULL,
    difficulty VARCHAR(4) NOT NULL CHECK (difficulty IN ('A1', 'A2', 'B1')),
    bashkir_text TEXT NOT NULL,
    russian_translation TEXT NOT NULL,
    vocabulary_map JSONB NOT NULL DEFAULT '{}'::jsonb,
    questions JSONB NOT NULL DEFAULT '[]'::jsonb,
    xp_reward INTEGER NOT NULL DEFAULT 60 CHECK (xp_reward >= 0)
);

-- 9. Прогресс прохождения уроков, игровых уровней и историй
CREATE TABLE IF NOT EXISTS user_completions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    lesson_id VARCHAR(32) REFERENCES lessons(id) ON DELETE CASCADE,
    game_level_id VARCHAR(32) REFERENCES game_levels(id) ON DELETE CASCADE,
    story_id VARCHAR(32) REFERENCES stories(id) ON DELETE CASCADE,
    completed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_one_target CHECK (
        (lesson_id IS NOT NULL)::int +
        (game_level_id IS NOT NULL)::int +
        (story_id IS NOT NULL)::int = 1
    )
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_comp_lesson ON user_completions (user_id, lesson_id) WHERE lesson_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_comp_level ON user_completions (user_id, game_level_id) WHERE game_level_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_comp_story ON user_completions (user_id, story_id) WHERE story_id IS NOT NULL;

-- 10. Журнал всех попыток пользователя
CREATE TABLE IF NOT EXISTS attempts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    word_id VARCHAR(32) REFERENCES words(id) ON DELETE SET NULL,
    lesson_id VARCHAR(32) REFERENCES lessons(id) ON DELETE SET NULL,
    game_level_id VARCHAR(32) REFERENCES game_levels(id) ON DELETE SET NULL,
    story_id VARCHAR(32) REFERENCES stories(id) ON DELETE SET NULL,
    exercise_type VARCHAR(32) NOT NULL,
    user_answer TEXT NOT NULL,
    is_correct BOOLEAN NOT NULL,
    response_time_ms INTEGER NOT NULL CHECK (response_time_ms >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_attempts_user_time ON attempts (user_id, created_at DESC);

-- ============================================================================
-- НАЧАЛЬНОЕ НАПОЛНЕНИЕ (SEED DATA)
-- Пароль для всех демо-аккаунтов: demo1234
-- ============================================================================

INSERT INTO users (id, name, email, password_hash, level, xp, streak_days, last_active_date) VALUES
('00000000-0000-0000-0000-000000000001', 'Уҡыусы (Гость)',  'guest@bashkir.ru',  'pbkdf2_sha256$a1b2c3d4e5f60718293a4b5c6d7e8f90$c06bd42765a044f31e23bd11512584441d24471be5ab7e6f77cc54991b291d7c', 1, 0,   1,  CURRENT_DATE),
('00000000-0000-0000-0000-000000000002', 'Айгуль И.',       'aigul@bashkir.ru',  'pbkdf2_sha256$a1b2c3d4e5f60718293a4b5c6d7e8f90$c06bd42765a044f31e23bd11512584441d24471be5ab7e6f77cc54991b291d7c', 5, 480, 14, CURRENT_DATE),
('00000000-0000-0000-0000-000000000003', 'Тимур Р.',        'timur@bashkir.ru',  'pbkdf2_sha256$a1b2c3d4e5f60718293a4b5c6d7e8f90$c06bd42765a044f31e23bd11512584441d24471be5ab7e6f77cc54991b291d7c', 4, 360, 21, CURRENT_DATE),
('00000000-0000-0000-0000-000000000004', 'Лейсан К.',       'leisan@bashkir.ru', 'pbkdf2_sha256$a1b2c3d4e5f60718293a4b5c6d7e8f90$c06bd42765a044f31e23bd11512584441d24471be5ab7e6f77cc54991b291d7c', 4, 310, 9,  CURRENT_DATE),
('00000000-0000-0000-0000-000000000005', 'Артур С.',        'artur@bashkir.ru',  'pbkdf2_sha256$a1b2c3d4e5f60718293a4b5c6d7e8f90$c06bd42765a044f31e23bd11512584441d24471be5ab7e6f77cc54991b291d7c', 3, 240, 17, CURRENT_DATE),
('00000000-0000-0000-0000-000000000006', 'Динара М.',       'dinara@bashkir.ru', 'pbkdf2_sha256$a1b2c3d4e5f60718293a4b5c6d7e8f90$c06bd42765a044f31e23bd11512584441d24471be5ab7e6f77cc54991b291d7c', 2, 165, 6,  CURRENT_DATE)
ON CONFLICT (id) DO NOTHING;

-- 18 базовых башкирских слов
INSERT INTO words (id, bashkir, bashkir_normalized, russian, transcription, example_bashkir, example_russian, topic, difficulty) VALUES
('w1',  'Сәләм',      'салам',      'Привет',        '[сәләм]',      'Сәләм, дуҫым! Хәлдәрең нисек?',       'Привет, друг! Как твои дела?',          'greetings',  'A1'),
('w2',  'Һаумыһығыҙ', 'хаумыхыгыз', 'Здравствуйте',  '[һаумыһығыҙ]', 'Һаумыһығыҙ! Рәхим итегеҙ!',           'Здравствуйте! Добро пожаловать!',       'greetings',  'A1'),
('w3',  'Рәхмәт',     'рахмат',     'Спасибо',       '[рәхмәт]',     'Ярҙамың өсөн ҙур рәхмәт.',            'Большое спасибо за помощь.',            'greetings',  'A1'),
('w4',  'Хуш',        'хуш',        'До свидания',   '[хуш]',        'Хуш, иртәгә осрашҡанға тиклем!',      'Пока, до встречи завтра!',              'greetings',  'A1'),
('w5',  'Ғаилә',      'гаила',      'Семья',         '[ғаилә]',      'Минең ғаиләм ҙур һәм татыу.',         'Моя семья большая и дружная.',          'family',     'A1'),
('w6',  'Әсәй',       'асай',       'Мама',          '[әсәй]',       'Әсәй тәмле аш бешерә.',               'Мама готовит вкусный суп.',             'family',     'A1'),
('w7',  'Атай',       'атай',       'Папа',          '[атай]',       'Атай эштән кис ҡайта.',               'Папа возвращается с работы вечером.',   'family',     'A1'),
('w8',  'Өләсәй',     'оласай',     'Бабушка',       '[өләсәй]',     'Өләсәй беҙгә ҡыҙыҡлы китап уҡый.',    'Бабушка читает нам интересную книгу.',  'family',     'A1'),
('w9',  'Ҡусты',      'кусты',      'Младший брат',  '[ҡусты]',      'Минең ҡустым мәктәптә уҡый.',         'Мой младший брат учится в школе.',      'family',     'A1'),
('w10', 'Икмәк',      'икмак',      'Хлеб',          '[икмәк]',      'Өҫтәлдә йылы икмәк ята.',             'На столе лежит тёплый хлеб.',           'food',       'A1'),
('w11', 'Һурпа',      'хурпа',      'Бульон / суп',  '[һурпа]',      'Был бик тәмле һурпа.',                'Это очень вкусный бульон.',             'food',       'A1'),
('w12', 'Еләк',       'елак',       'Ягода',         '[еләк]',       'Йәй көнө беҙ урманда еләк йыябыҙ.',   'Летом мы собираем ягоды в лесу.',       'food',       'A1'),
('w13', 'Сәй',        'сай',        'Чай',           '[сәй]',        'Ҡунаҡтар менән эҫе сәй эсәбеҙ.',      'Пьём горячий чай с гостями.',           'food',       'A1'),
('w14', 'Китап',      'китап',      'Книга',         '[китап]',      'Мин башҡортса яңы китап уҡыйым.',     'Я читаю новую книгу на башкирском.',    'university', 'A2'),
('w15', 'Дәрес',      'дарес',      'Урок / занятие','[дәрес]',      'Бөгөн дәрес бик ҡыҙыҡлы үтте.',       'Сегодня урок прошёл очень интересно.',  'university', 'A2'),
('w16', 'Белем',      'белем',      'Знание',        '[белем]',      'Белем — иң ҙур байлыҡ.',              'Знание — самое большое богатство.',     'university', 'A2'),
('w17', 'Ваҡыт',      'вакыт',      'Время',         '[ваҡыт]',      'Ваҡыт бик тиҙ үтә.',                  'Время проходит очень быстро.',          'nature',     'A2'),
('w18', 'Йылға',      'йылга',      'Река',          '[йылға]',      'Ағиҙел — Башҡортостандың ҙур йылғаһы.','Белая — большая река Башкортостана.',  'nature',     'A2')
ON CONFLICT (id) DO NOTHING;

-- 4 тематических урока
INSERT INTO lessons (id, title, topic, topic_label, difficulty, description, xp_reward, exercises) VALUES
(
    'lesson-1',
    'Первые слова и приветствия',
    'greetings',
    'Приветствия',
    'A1',
    'Базовые фразы вежливости для начала диалога на башкирском языке.',
    50,
    '[
        {"id":"ex-1-1","type":"multiple-choice","wordId":"w2","question":"Как переводится слово «Һаумыһығыҙ»?","options":["Здравствуйте","Спасибо","До свидания","Семья"],"correctAnswer":"Здравствуйте"},
        {"id":"ex-1-2","type":"multiple-choice","wordId":"w3","question":"Выберите правильный перевод слова «Спасибо»:","options":["Сәләм","Рәхмәт","Хуш","Китап"],"correctAnswer":"Рәхмәт"},
        {"id":"ex-1-3","type":"sentence-builder","wordId":"w1","question":"Соберите фразу: «Привет, друг!»","options":["дуҫым!","Сәләм,","рәхмәт"],"correctAnswer":"Сәләм, дуҫым!"}
    ]'::jsonb
),
(
    'lesson-2',
    'Моя семья (Минең ғаиләм)',
    'family',
    'Семья',
    'A1',
    'Названия членов семьи и построение простых предложений по схеме SOV.',
    60,
    '[
        {"id":"ex-2-1","type":"multiple-choice","wordId":"w5","question":"Что означает слово «Ғаилә»?","options":["Школа","Семья","Хлеб","Время"],"correctAnswer":"Семья"},
        {"id":"ex-2-2","type":"multiple-choice","wordId":"w8","question":"Как по-башкирски будет «Бабушка»?","options":["Әсәй","Атай","Өләсәй","Ҡусты"],"correctAnswer":"Өләсәй"},
        {"id":"ex-2-3","type":"sentence-builder","wordId":"w6","question":"Соберите предложение (порядок слов SOV): «Мама готовит вкусный суп»","options":["аш","Әсәй","бешерә.","тәмле"],"correctAnswer":"Әсәй тәмле аш бешерә."}
    ]'::jsonb
),
(
    'lesson-3',
    'Еда и башкирское гостеприимство',
    'food',
    'Еда',
    'A1',
    'Названия традиционных продуктов и фраз за столом.',
    60,
    '[
        {"id":"ex-3-1","type":"multiple-choice","wordId":"w10","question":"Как переводится слово «Икмәк»?","options":["Чай","Суп","Хлеб","Ягода"],"correctAnswer":"Хлеб"},
        {"id":"ex-3-2","type":"multiple-choice","wordId":"w11","question":"Выберите слово «Бульон / суп»:","options":["Еләк","Сәй","Һурпа","Дәрес"],"correctAnswer":"Һурпа"}
    ]'::jsonb
),
(
    'lesson-4',
    'Университет, знания и время',
    'university',
    'Университет',
    'A2',
    'Учебная лексика и базовые абстрактные понятия.',
    70,
    '[
        {"id":"ex-4-1","type":"multiple-choice","wordId":"w16","question":"Что означает слово «Белем»?","options":["Река","Знание","Книга","Урок"],"correctAnswer":"Знание"},
        {"id":"ex-4-2","type":"sentence-builder","wordId":"w17","question":"Соберите фразу: «Время проходит очень быстро»","options":["бик","Ваҡыт","үтә.","тиҙ"],"correctAnswer":"Ваҡыт бик тиҙ үтә."}
    ]'::jsonb
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO lesson_words (lesson_id, word_id) VALUES
('lesson-1', 'w1'), ('lesson-1', 'w2'), ('lesson-1', 'w3'), ('lesson-1', 'w4'),
('lesson-2', 'w5'), ('lesson-2', 'w6'), ('lesson-2', 'w7'), ('lesson-2', 'w8'), ('lesson-2', 'w9'),
('lesson-3', 'w10'), ('lesson-3', 'w11'), ('lesson-3', 'w12'), ('lesson-3', 'w13'),
('lesson-4', 'w14'), ('lesson-4', 'w15'), ('lesson-4', 'w16'), ('lesson-4', 'w17'), ('lesson-4', 'w18')
ON CONFLICT DO NOTHING;

-- 10 уровней игровой карты
INSERT INTO game_levels (id, level_number, title, topic_label, game_type, target_word_id, required_xp_to_unlock, xp_reward, config) VALUES
('level-1',  1,  'Башкирский Wordle: Приветствие', 'Приветствия',          'wordle',           'w1',  0,   40, '{"wordleTargetWord": "СӘЛӘМ", "hint": "Привет"}'::jsonb),
('level-2',  2,  'Экспресс-перевод: Знакомство',   'Знакомство',           'multiple-choice',  'w2',  30,  45, '{"lessonId": "lesson-1"}'::jsonb),
('level-3',  3,  'Филворд: Члены семьи',           'Семья',                'word-search',      'w5',  70,  60, '{"wordSearchWords": ["ҒАИЛӘ", "ӘСӘЙ", "АТАЙ", "ҠУСТЫ"], "gridSize": 7}'::jsonb),
('level-4',  4,  'Башкирский Wordle: Время',       'Числа и время',        'wordle',           'w17', 120, 50, '{"wordleTargetWord": "ВАҠЫТ", "hint": "Время"}'::jsonb),
('level-5',  5,  'Филворд: За столом',             'Еда и гостеприимство', 'word-search',      'w10', 170, 60, '{"wordSearchWords": ["ИКМӘК", "ҺУРПА", "ЕЛӘК"], "gridSize": 7}'::jsonb),
('level-6',  6,  'Конструктор фраз: Семья',        'Покупки и диалоги',    'sentence-builder', 'w6',  220, 65, '{"lessonId": "lesson-2"}'::jsonb),
('level-7',  7,  'Башкирский Wordle: Природа',     'Город и природа',      'wordle',           'w18', 280, 70, '{"wordleTargetWord": "ЙЫЛҒА", "hint": "Река"}'::jsonb),
('level-8',  8,  'Филворд: Студенческая жизнь',    'Университет',          'word-search',      'w14', 340, 75, '{"wordSearchWords": ["КИТАП", "ДӘРЕС", "БЕЛЕМ"], "gridSize": 7}'::jsonb),
('level-9',  9,  'Конструктор фраз: Знания',       'Повседневные ситуации','sentence-builder', 'w17', 400, 80, '{"lessonId": "lesson-4"}'::jsonb),
('level-10', 10, 'Финальный Wordle: Мастер слова', 'Итоговое повторение',  'wordle',           'w16', 470, 100,'{"wordleTargetWord": "БЕЛЕМ", "hint": "Знание"}'::jsonb)
ON CONFLICT (id) DO NOTHING;

-- 2 адаптированные мини-истории
INSERT INTO stories (id, title, topic_label, difficulty, bashkir_text, russian_translation, vocabulary_map, questions, xp_reward) VALUES
(
    'story-1',
    'Татыу ғаилә (Дружная семья)',
    'Семья',
    'A1',
    'Сәләм! Минең исемем Айбулат. Минең ғаиләм ҙур һәм татыу. Өйҙә әсәй тәмле һурпа һәм йылы икмәк бешерә. Кисен өләсәй беҙгә ҡыҙыҡлы китап уҡый.',
    'Привет! Меня зовут Айбулат. Моя семья большая и дружная. Дома мама готовит вкусный суп и тёплый хлеб. Вечером бабушка читает нам интересную книгу.',
    '{"сәләм":"привет","минең":"мой / моя","исемем":"моё имя","ғаиләм":"моя семья","ҙур":"большая","татыу":"дружная","өйҙә":"дома","әсәй":"мама","тәмле":"вкусный","һурпа":"бульон / суп","йылы":"тёплый","икмәк":"хлеб","бешерә":"готовит / печёт","кисен":"вечером","өләсәй":"бабушка","ҡыҙыҡлы":"интересная","китап":"книга","уҡый":"читает"}'::jsonb,
    '[
        {"id":"sq-1-1","question":"Что готовит мама (әсәй) дома?","options":["Вкусный суп и тёплый хлеб","Собирает ягоды","Читает книгу"],"correctAnswerIndex":0},
        {"id":"sq-1-2","question":"Кто читает книгу вечером?","options":["Папа (атай)","Бабушка (өләсәй)","Младший брат (ҡусты)"],"correctAnswerIndex":1}
    ]'::jsonb,
    60
),
(
    'story-2',
    'Университеттағы көн (День в университете)',
    'Университет',
    'A2',
    'Һаумыһығыҙ! Бөгөн иртән мин дәрес башланыр алдынан китап уҡыным. Ваҡыт бик тиҙ үтте. Белем алыу — бик ҡыҙыҡлы, дуҫтар менән сәй эстек.',
    'Здравствуйте! Сегодня утром перед началом урока я читал книгу. Время прошло очень быстро. Получать знания — очень интересно, с друзьями попили чай.',
    '{"һаумыһығыҙ":"здравствуйте","бөгөн":"сегодня","иртән":"утром","дәрес":"урок / занятие","китап":"книга","ваҡыт":"время","тиҙ":"быстро","белем":"знание","дуҫтар":"друзья","сәй":"чай"}'::jsonb,
    '[
        {"id":"sq-2-1","question":"Что делал рассказчик перед началом занятия?","options":["Готовил суп","Читал книгу","Гулял у реки"],"correctAnswerIndex":1},
        {"id":"sq-2-2","question":"Как прошло время (ваҡыт)?","options":["Очень быстро","Очень медленно","В тексте не указано"],"correctAnswerIndex":0}
    ]'::jsonb,
    70
)
ON CONFLICT (id) DO NOTHING;

-- Немного выученных слов для демо-участников рейтинга
INSERT INTO word_reviews (user_id, word_id, attempts_count, correct_count, incorrect_count, ease_factor, interval_days, status) VALUES
('00000000-0000-0000-0000-000000000002', 'w1', 5, 5, 0, 2.60, 12, 'mastered'),
('00000000-0000-0000-0000-000000000002', 'w2', 4, 4, 0, 2.55, 8,  'mastered'),
('00000000-0000-0000-0000-000000000002', 'w5', 4, 3, 1, 2.30, 3,  'learning'),
('00000000-0000-0000-0000-000000000003', 'w1', 3, 3, 0, 2.50, 7,  'mastered'),
('00000000-0000-0000-0000-000000000003', 'w6', 3, 3, 0, 2.50, 7,  'mastered'),
('00000000-0000-0000-0000-000000000004', 'w3', 2, 2, 0, 2.50, 3,  'learning')
ON CONFLICT DO NOTHING;
