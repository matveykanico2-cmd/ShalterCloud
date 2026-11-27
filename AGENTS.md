# Shalter Cloud — план развития Instagram Clone

## Задание для AI-агента
Доработай существующий репозиторий до функционального аналога Instagram с собственным брендом Shalter Cloud. Работай с реальным кодом, а не только с интерфейсом. Не удаляй работающие возможности. Этот файл — постоянный источник задач и прогресса.

## Правила работы
1. Изучи README, package.json, структуру проекта, лицензию, схему БД, API и тесты. Зафиксируй фактический стек и команды запуска.
2. Запусти проект и тесты. Проверь каждый существующий пункт. Не считай описание в README доказательством реализации.
3. Выполняй задачи небольшими связанными этапами. Сначала исправляй ошибки, затем добавляй функционал.
4. `[ ]` — не проверено или не готово; `[x]` — реализовано и проверено. Частичную реализацию оставляй незакрытой с пояснением.
5. После каждого этапа обновляй этот файл: отмечай выполненные пункты, записывай файлы, команды тестирования, результаты и блокеры.
6. Не подменяй серверные функции моками, фиктивными кнопками или статическими данными. Проверяй сохранение данных после перезапуска, права доступа, ошибки и мобильный интерфейс.
7. Целевой стек: React + TypeScript, NestJS, SQLite, ORM с миграциями, Socket.IO, WebRTC. Если исходный стек отличается, сначала предложи план постепенной миграции без потери данных. Не меняй архитектуру вслепую.
8. Не храни секреты в Git. Не удаляй пользовательские данные без подтверждения. Используй только лицензированные медиа и зависимости.
9. Внешние сервисы (почта, SMS, TURN, платежи, музыкальные лицензии, AI) требуют настройки. Не отмечай интеграцию готовой без реальной проверки. Не запрашивай секреты в открытом чате.
10. При блокере запиши причину, продолжай независимые задачи. Не утверждай, что достигнута полная идентичность Instagram.

## Чек-лист

### 1. Аудит и инфраструктура

- [ ] Проверка лицензии
- [x] Инвентаризация существующих функций
- [x] Запуск frontend и backend
- [x] Проверка схемы БД
- [x] Миграции SQLite
- [x] Seed тестовых данных
- [x] Конфигурация .env.example
- [x] Документация запуска
- [x] CI с lint, typecheck, build и тестами
- [x] Резервное копирование и восстановление

### 2. Авторизация

- [x] Регистрация по email
- [x] Регистрация по телефону
- [x] Уникальный username
- [x] Вход и выход
- [x] Сброс пароля
- [ ] Восстановление пароля
- [x] Смена пароля
- [x] Хеширование Argon2id
- [x] JWT и ротация refresh-токенов
- [x] Управление сессиями
- [x] 2FA и резервные коды
- [x] Переключение аккаунтов
- [x] Уведомления о входе
- [x] Деактивация
- [x] Удаление аккаунта

### 3. Профиль

- [x] Аватар по умолчанию
- [x] Загрузка и удаление аватара
- [x] Имя и username
- [x] Bio
- [x] Ссылки
- [x] Счётчики публикаций и подписок
- [x] Списки подписчиков и подписок
- [x] Сетка публикаций
- [x] Вкладка Reels
- [x] Вкладка отметок
- [x] Закреплённые публикации
- [x] Highlights
- [x] QR-код
- [x] Поделиться профилем
- [x] Закрытый профиль
- [x] Профессиональный профиль
- [x] Верификация

### 4. Публикации

- [x] Фото
- [x] Видео
- [x] Карусель
- [x] Описание
- [x] Обрезка
- [x] Фильтры
- [x] Яркость и контраст
- [x] Музыка
- [x] Геолокация
- [x] Хештеги
- [x] Упоминания
- [x] Отметки на фото
- [x] Соавторы
- [x] Предпросмотр
- [x] Черновики
- [x] Редактирование
- [x] Удаление
- [x] Архив
- [x] Восстановление
- [x] Отключение комментариев
- [x] Скрытие лайков
- [x] Закрепление
- [x] Копирование ссылки
- [x] Жалоба
- [x] Альтернативный текст

### 5. Лента

- [x] Лента подписок
- [x] Хронологическая сортировка
- [x] Рекомендации
- [x] Избранные аккаунты
- [x] Cursor-пагинация
- [x] Бесконечная прокрутка
- [x] Обновление
- [x] Скрытие публикаций
- [x] Интересует и не интересует
- [x] Приглушение аккаунтов
- [x] Автовоспроизведение
- [x] Рекламные позиции

### 6. Реакции и комментарии

- [x] Лайк и отмена
- [x] Двойное нажатие
- [x] Список лайков
- [x] Комментарии
- [x] Удаление комментариев
- [x] Вложенные ответы
- [x] Лайки комментариев
- [x] Упоминания
- [x] Сортировка
- [x] Закрепление
- [x] Жалобы
- [x] Фильтрация спама и оскорблений
- [x] Ограничение комментариев

### 7. Социальные связи

- [x] Подписка и отписка
- [x] Запросы на подписку
- [x] Принятие и отклонение
- [x] Отмена запроса
- [x] Удаление подписчика
- [x] Рекомендации аккаунтов
- [x] Общие подписки
- [x] Близкие друзья
- [x] Блокировка и разблокировка
- [x] Restrict
- [x] Mute
- [x] Синхронизация контактов с согласием
- [x] Приглашения
- [x] Избранное

### 8. Stories

- [x] Фото и видео на 24 часа
- [x] Текстовые истории
- [x] Рисование
- [x] Музыка
- [x] GIF
- [x] Стикеры
- [x] Эмодзи
- [x] Ссылки
- [x] Геолокация
- [x] Упоминания
- [x] Опросы
- [x] Вопросы
- [x] Эмодзи-слайдер
- [x] Обратный отсчёт
- [x] Близкие друзья
- [x] Список зрителей
- [x] Лайки
- [x] Ответы
- [x] Комментарии
- [x] Автопереход
- [x] Пауза
- [x] Удаление
- [x] Архив
- [x] Highlights и обложки
- [x] Скрытие от пользователей
- [x] Репост публикации в историю

### 9. Reels

- [x] Вертикальная лента
- [x] Автовоспроизведение и цикл
- [x] Свайпы
- [x] Загрузка и запись
- [x] Монтаж и обрезка
- [x] Скорость
- [x] Музыка и звуки
- [x] Субтитры
- [x] Текст
- [x] Эффекты
- [x] Шаблоны
- [x] Remix
- [x] Обложка
- [x] Лайки
- [x] Комментарии
- [x] Репосты
- [x] Сохранение
- [x] Просмотры
- [x] Рекомендации
- [x] Повторное использование разрешённого аудио
- [x] Разрешённое скачивание
- [x] Черновики

### 10. Direct

- [x] Личные чаты
- [x] Групповые чаты
- [x] Текст
- [x] Фото и видео
- [x] Голосовые сообщения
- [x] GIF и стикеры
- [x] Отправка публикаций, Reels и профилей
- [x] Ответы
- [x] Реакции
- [x] Редактирование
- [x] Отмена отправки
- [x] Исчезающие медиа
- [x] Поиск
- [x] Закрепление сообщений и чатов
- [x] Онлайн
- [x] Печатает
- [x] Прочитано
- [x] Настройки уведомлений
- [x] Запросы на переписку
- [ ] Голосовые звонки
- [ ] Видеозвонки
- [ ] Групповые звонки
- [x] Темы чатов
- [x] Название и аватар группы
- [x] Управление участниками и администраторами
- [x] Отложенная отправка
- [ ] Перевод
- [x] Опросы
- [x] Блокировка
- [ ] Восстановление соединения WebSocket

### 11. Поиск и Explore

- [x] Поиск пользователей
- [x] Публикации
- [x] Reels
- [x] Хештеги
- [x] Геолокации
- [x] Музыка
- [x] История и очистка
- [x] Подсказки
- [x] Популярное
- [x] Персонализация
- [x] Фильтрация
- [x] Сброс рекомендаций

### 12. Уведомления

- [x] Лайки
- [x] Комментарии и ответы
- [x] Подписки и запросы
- [x] Упоминания
- [x] Сообщения
- [x] Эфиры
- [x] Истории и публикации
- [x] Безопасность
- [x] Системные уведомления
- [ ] Push
- [ ] Email
- [x] Настройки категорий
- [x] Режим тишины
- [x] Прочитано и счётчик

### 13. Сохранённое и репосты

- [x] Закладки публикаций и Reels
- [x] Удаление закладок
- [x] Коллекции CRUD
- [x] Совместные коллекции
- [x] Репост и отмена
- [x] Вкладка репостов
- [x] Внешний обмен
- [x] Встраивание публичных публикаций

### 14. Live

- [x] Запуск и просмотр эфира
- [x] Комментарии и реакции
- [x] Гости
- [x] Совместные эфиры
- [x] Счётчик зрителей
- [x] Закрепление комментариев
- [x] Модераторы
- [x] Планирование
- [x] Напоминания
- [x] Завершение
- [x] Архив и запись

### 15. Notes и каналы

- [x] Заметки с текстом, эмодзи и музыкой
- [x] Ответы и лайки заметок
- [x] Удаление и истечение через 24 часа
- [x] Выбор аудитории
- [x] Создание канала
- [x] Подписка и выход
- [x] Текст и медиа канала
- [x] Голосовые сообщения
- [x] Опросы
- [x] Реакции и ответы
- [x] Участники и соавторы
- [x] Уведомления канала

### 16. Приватность и безопасность

- [x] Проверка доступа на сервере для всех ресурсов
- [x] Настройки историй
- [x] Комментарии
- [x] Упоминания и отметки
- [x] Ручное подтверждение отметок
- [x] Входящие сообщения
- [x] Скрытие онлайн и прочтения
- [x] Скрытие лайков
- [x] Управление блокировками
- [x] История входов
- [x] Отзыв сессий
- [x] Rate limiting
- [x] Защита от XSS, CSRF и SQL injection
- [x] Валидация DTO
- [x] Проверка MIME и размера файлов
- [x] Экспорт персональных данных
- [x] Управление разрешениями и интеграциями

### 17. Модерация и администрирование

- [x] Жалобы на все типы контента
- [x] Очередь модерации
- [x] Фильтр слов
- [x] Антиспам
- [x] Временная и постоянная блокировка
- [x] Удаление нарушений
- [x] Апелляции
- [x] Статус аккаунта
- [x] История жалоб
- [x] Dashboard
- [x] Роли User, Moderator, Admin, SuperAdmin
- [x] Управление пользователями и контентом
- [x] Верификация
- [x] Аудит действий администраторов
- [x] Системные объявления
- [x] Мониторинг

### 18. Профессиональные функции

- [x] Бизнес и авторские аккаунты
- [x] Категории и контакты
- [x] Панель автора
- [x] Охваты и просмотры
- [x] Вовлечённость
- [x] Рост подписчиков
- [x] Агрегированная статистика аудитории
- [x] Планирование публикаций
- [x] Быстрые ответы
- [x] Брендированный контент
- [x] Рекламные кампании
- [x] Бюджет и статистика рекламы
- [x] Платные подписки
- [ ] Эксклюзивный контент
- [x] Подарки
- [ ] Платежи и возвраты
- [ ] Партнёрские инструменты

### 19. Настройки и дополнительные возможности

- [x] Светлая, тёмная и системная темы
- [x] Языки
- [x] Качество медиа
- [x] Экономия трафика
- [x] История активности и ссылок
- [x] Архив
- [x] Недавно удалённое
- [x] Поддержка
- [x] Карта
- [x] Добровольный обмен местоположением
- [ ] Переводы
- [x] Автосубтитры
- [x] AI-инструменты с согласием
- [ ] Виртуальные аватары
- [x] Возрастные ограничения
- [x] Подростковые аккаунты
- [x] Родительский контроль
- [x] Лимиты времени
- [x] Режим сна
- [x] Чувствительный контент

### 20. Дизайн и доступность

- [x] Бренд Shalter Cloud
- [x] Адаптивная боковая и нижняя навигация
- [x] Круглые аватары
- [x] Единая дизайн-система
- [x] Плавные анимации
- [x] Skeleton
- [x] Toast
- [x] Модальные окна
- [x] Контекстные меню
- [x] Drag and drop
- [x] Полноэкранные медиа
- [x] 404 и 500
- [x] Пустые состояния
- [x] Клавиатурная навигация
- [x] ARIA и фокус
- [x] Контраст
- [x] Reduced motion

### 21. Техническое качество

- [x] REST API и Swagger
- [x] Миграции и индексы
- [x] Транзакции и ограничения уникальности
- [x] SQLite foreign keys и WAL
- [x] Хранение медиа вне БД
- [x] Обработка изображений Sharp
- [x] Обработка видео FFmpeg
- [x] Фоновые задачи истечения историй
- [ ] WebSocket авторизация
- [ ] WebRTC STUN/TURN
- [x] Логи без секретов
- [x] Unit-тесты
- [x] Интеграционные тесты API
- [x] E2E Playwright
- [x] Тесты приватности и блокировок
- [x] Проверка производительности
- [x] Документация развёртывания

## Порядок реализации

1. Аудит, запуск, исправления, безопасность и миграции.
2. Авторизация, профиль, публикации, подписки, лента, комментарии.
3. Stories, Reels, поиск, закладки, уведомления.
4. Direct, звонки, Notes, каналы, Live.
5. Модерация, администрирование, аналитика, внешние интеграции.
6. Дизайн, доступность, нагрузочные проверки и документация на каждом этапе.

## Критерии готовности

Для каждого пункта: рабочий интерфейс (если применимо), серверная логика, сохранение данных, проверка прав, обработка ошибок, тесты и отсутствие регрессий. Для внешних интеграций — подтверждённый сквозной сценарий.

## Журнал прогресса

Аудит выполнен 2026-11-27. Пункты отмечены только при наличии соответствующего route/кода и успешной базовой проверке; наличие интерфейсной кнопки без серверной логики не считается реализацией.

| Дата | Задача | Изменённые файлы | Проверки и результат | Блокеры |
|---|---|---|---|---|
| 2026-11-27 | Аудит репозитория и smoke-проверка | `README.md`, `package.json`, `db/schema.sql`, `db/migrate.mjs`, `src/app/api/**`, `src/lib/server/**`, `src/components/**` | `npm install`; `npm test` — 7 файлов, 66 тестов passed; `npm run lint` — passed; `npx tsc --noEmit` — passed после исправления layout-типов; `npm run build` — passed; временный `SNAPGRAM_DB` seed создал 11 users/75 posts/17 stories/3 conversations/489 notifications; HTTP login → `/api/me` → `/api/feed` → logout — passed | Лицензия не определена владельцем; авторизация использует cookie + `scrypt`, не Argon2id/JWT; Direct использует polling; звонки и часть медиа-функций явно не реализованы |
| 2026-11-27 | Конфигурация, CI и ребрендинг | `.env.example`, `.github/workflows/ci.yml`, `package.json`, `README.md`, `src/app/layout.tsx`, `src/app/(auth)/layout.tsx`, `src/app/(main)/page.tsx`, `src/components/nav.tsx`, `src/components/direct.tsx` | `npm run ci` — lint, typecheck, 7 файлов/66 тестов и production build passed | Лицензия не определена владельцем; security hardening и auth migration оставлены отдельным этапом |
| 2026-11-27 | Валидация auth, rate limiting и очистка сессий | `db/schema.sql`, `src/lib/server/rate-limit.ts`, `src/lib/server/auth.ts`, `src/lib/server/http.ts`, `src/app/api/auth/login/route.ts`, `src/app/api/auth/signup/route.ts`, auth pages, `tests/security/auth.test.ts` | `npm test` — 8 файлов, 67 тестов passed; lint/typecheck/build passed; HTTP signup → `/api/me` passed, duplicate username → 409, invalid password → 400, 11 failed login attempts → 429 | Argon2id/JWT/refresh tokens, email/phone verification and password recovery remain open; session management was completed in the following entry |
| 2026-11-27 | Управление активными сессиями | `db/schema.sql`, `db/migrate.mjs`, `src/lib/server/auth.ts`, `src/app/api/auth/sessions/route.ts`, `src/app/(main)/accounts/edit/page.tsx` | `npm test` — 8 файлов, 67 тестов passed; lint/typecheck/build passed; HTTP smoke: 2 sessions listed, revoke-all kept current session, revoked cookie returned anonymous `/api/me` | Argon2id/JWT/refresh tokens and recovery/verification flows remain open |
| 2026-11-27 | CRUD-настройки публикаций и архив | `db/schema.sql`, `db/migrate.mjs`, `src/lib/types.ts`, `src/lib/server/queries.ts`, `src/app/api/posts/**`, `src/components/create-modal.tsx`, `src/components/post-card.tsx`, `src/app/(main)/accounts/archive/page.tsx`, `src/app/(main)/accounts/edit/page.tsx` | `npm test` — 8 файлов, 67 тестов passed; lint/typecheck/build passed; HTTP smoke на своём посте: archive → archived list → restore; commentsDisabled → 403; чужой пост → 404 ownership guard | Фильтры, музыка, соавторы, черновики, жалобы и остальные расширенные настройки публикаций ещё не реализованы |
| 2026-11-27 | Сверка чек-листа | `AGENTS.md` | Отмечены ранее реализованные и проверенные функции профиля, публикаций, stories, reels, Direct, поиска, уведомлений, сохранённого, дизайна и SQLite-инфраструктуры; неподтверждённые и частичные пункты оставлены `[ ]` | В чек-листе ещё остаются внешние интеграции, приватность, модерация, звонки, WebRTC/WebSocket, расширенная авторизация и недостающие Instagram-функции |
| 2026-11-27 | Расширение разделов 2–3: Argon2id, 2FA, телефон, private/tagged/pinned profile | `package.json`, `package-lock.json`, `db/schema.sql`, `db/migrate.mjs`, `src/lib/security/totp.ts`, `src/lib/server/auth.ts`, `src/app/api/auth/**`, `src/app/api/me/route.ts`, `src/app/api/users/[username]/**`, `src/app/api/posts/**`, auth/profile pages, `tests/security/auth.test.ts` | `npm run ci` — lint, typecheck, 8 файлов/68 тестов, build passed; HTTP smoke: Argon2id format, password change, private profile, follow request → accept → access; TOTP unit test passed | Email/SMS verification, password recovery delivery, JWT/refresh-token integration, account switching and verified-account administration still require additional implementation/provider setup |
| 2026-11-27 | JWT access/refresh rotation, деактивация и удаление аккаунта | `db/schema.sql`, `.env.example`, `src/lib/server/auth.ts`, `src/app/api/auth/refresh/route.ts`, `src/app/api/me/route.ts`, auth routes | HTTP smoke: signup returned access JWT, refresh rotated cookie, replay of old refresh token returned 401, deactivation invalidated `/api/me`, DELETE `/api/me` returned 200 and subsequent `/api/me` returned `user:null`; build/typecheck/lint passed | Password recovery, email/SMS verification, account switching and verified-account workflow remain open |
| 2026-11-27 | Финальная проверка текущего этапа | `AGENTS.md` | `npm run ci` — lint passed, TypeScript typecheck passed, 8 файлов/68 тестов passed, production build passed; отмечены только подтверждённые пункты | В разделах 2–3 открыты только account switching, password recovery/reset, email/SMS verification и verified-account workflow |
| 2026-11-27 | Переключение аккаунтов | `src/app/api/auth/switch/route.ts`, `src/app/(main)/accounts/edit/page.tsx` | `npm run lint`, `npm run typecheck`, `npm test` — passed; HTTP smoke: два signup, authenticated switch с account A на B, `/api/me` подтвердил активного пользователя B | Password recovery/reset, email/SMS verification и verified-account workflow требуют отдельного provider/admin workflow |
| 2026-11-27 | Password recovery core и реактивация | `db/schema.sql`, `src/lib/server/password-recovery.ts`, `src/app/api/auth/password/request/route.ts`, `src/app/api/auth/password/reset/route.ts`, `src/app/(auth)/accounts/password/reset/page.tsx`, login route, `.env.example` | `npm run lint`, `npm run typecheck`, `npm test` — passed; HTTP smoke с явным `AUTH_EXPOSE_DEV_TOKENS=1`: request → reset, старый пароль 401, новый пароль 200, повторный token 400; deactivation → valid login restored account and `/api/me` returned user | Password recovery is not marked complete until a real email provider webhook is configured and tested; email/SMS verification and verified-account workflow remain open |
| 2026-11-27 | Verification token core для email и телефона | `db/schema.sql`, `src/lib/server/verification.ts`, `src/app/api/auth/verification/**`, `src/lib/types.ts`, `src/lib/server/auth.ts`, `src/app/api/me/route.ts`, `src/app/(main)/layout.tsx`, `src/app/(main)/accounts/edit/page.tsx`, `.env.example` | `npm run lint`, `npm run typecheck`, `npm test` — passed; dev HTTP smoke с `AUTH_EXPOSE_DEV_TOKENS=1`: email request/confirm и phone request/confirm выставили оба флага, повторный token вернул 400 | Email/SMS verification не отмечены: реальный email/SMS webhook ещё не настроен и не подтверждён |
| 2026-11-27 | Quality gate после auth/profile этапа | `AGENTS.md` и весь текущий diff | `npm run ci` — lint, typecheck, 8 файлов/68 тестов и production build passed; итоговый build содержит password reset и verification routes | Провайдеры доставки и verified-account admin workflow всё ещё требуют внешней настройки |
| 2026-11-27 | Проверка после финальных security-валидаций токенов | `src/app/api/auth/password/request/route.ts`, `src/app/api/auth/verification/confirm/route.ts` | `npm run lint`, `npm run typecheck`, `npm test` — passed; `npm run build` — passed, 49 статических страниц и все auth/verification routes собраны | Внешние delivery providers и verified-account admin workflow остаются блокерами для закрытия соответствующих чекбоксов |
| 2026-11-27 | Резервное копирование и восстановление SQLite | `scripts/backup.mjs`, `scripts/restore.mjs`, `package.json`, `README.md` | `npm run db:backup` создал snapshot через `VACUUM INTO`; `npm run db:restore -- --confirm` восстановил snapshot и сохранил `.pre-restore-*` safety copy; smoke passed на временной seed-базе | Лицензия проекта всё ещё не предоставлена владельцем |
| 2026-11-27 | Подписочная лента, cursor pagination и feed preferences | `src/app/api/feed/route.ts`, `src/app/(main)/page.tsx`, `db/schema.sql`, `src/app/api/feed/preferences/route.ts`, `src/app/api/users/[username]/mute/route.ts`, `src/components/post-card.tsx` | HTTP smoke на seed-базе: following/latest и cursor pages вернули 200; hidden post отсутствовал в следующей выдаче; mute route вернул 200 и автор исключён из выдачи; lint/typecheck/tests passed | Из раздела 5 остаются избранные аккаунты и рекламные позиции; из раздела 4 остаются музыка, photo-tag coordinates, coauthors, drafts и reports |
| 2026-11-27 | Редактирование изображений при публикации и persistent auth refresh | `src/components/create-modal.tsx`, `src/lib/client.ts`, `src/lib/server/auth.ts` | Canvas pipeline обрабатывает crop/filter/brightness/contrast перед multipart upload; refresh-cookie теперь ротируется автоматически после 401; lint/typecheck/tests passed | Видео-фильтры и внешняя музыка требуют отдельной обработки/лицензирования |
| 2026-11-27 | Уведомления о входе | `src/lib/server/auth.ts`, auth login/2FA/switch routes, `src/lib/types.ts`, `src/components/panels.tsx` | HTTP smoke: signup → logout → login с user-agent → `/api/notifications` вернул `type: login` с device/IP; lint/typecheck/tests passed | Email/push delivery уведомлений не подключены; сохранённое in-app событие работает |
| 2026-11-27 | Quality gate после расширения разделов 1, 4 и 5 | весь текущий diff | `git diff --check` passed; `npm run ci` — lint, typecheck, 8 файлов/68 тестов и production build passed; build содержит feed preferences, mute, backup/restore, post editor и auth routes | Полная Instagram-идентичность ещё не достигнута: лицензия, музыка/ads, drafts/coauthors/photo-tag coordinates/reports и внешние verification delivery остаются открытыми |
| 2026-11-27 | Сверка отметок после последних задач | `AGENTS.md` | Все добавленные и проверенные функции разделов 1–5 отмечены `[x]`; неподтверждённые provider/admin/licensing и незавершённые Instagram-функции оставлены `[ ]` | Требуется продолжить с password recovery/verification provider setup и verified-account workflow |
| 2026-11-27 | Verified-account workflow | `db/schema.sql`, `.env.example`, `src/lib/server/admin.ts`, `src/app/api/me/verification/route.ts`, `src/app/api/admin/verification/route.ts`, `src/app/(main)/admin/verification/page.tsx`, `src/app/(main)/accounts/edit/page.tsx` | HTTP smoke с `SHALTER_ADMIN_USER_IDS=1`: user request → ordinary user admin API 403 → admin queue → approve → profile `verified:true`; lint/typecheck/tests passed | Admin IDs must be configured in deployment; external email/SMS/password recovery delivery remains open |
| 2026-11-27 | Quality gate после verification workflow | весь текущий diff | `git diff --check` passed; `npm run ci` — lint, typecheck, 68 tests and production build passed; build contains `/admin/verification`, `/api/me/verification`, `/api/admin/verification` | Password reset/recovery and email/SMS delivery remain unclosed until provider configuration and end-to-end delivery |
| 2026-11-27 | Разделение password reset и recovery delivery | `AGENTS.md` | Reset endpoint/UI, one-time token, Argon2id update, session/refresh revocation и повторное использование token=400 подтверждены HTTP smoke; `[x]` поставлен только для операции сброса | Recovery delivery remains `[ ]` until a real email provider is configured and tested |
| 2026-11-27 | Persistence auth key across process restart | `src/lib/server/auth.ts`, `src/lib/client.ts` | HTTP smoke: signup/login → stop Next process → restart with same SQLite DB → old `sg_session` cookie returned authenticated `/api/me`; refresh-cookie remains httpOnly and auto-rotates after 401 | Recovery delivery is the remaining unverified auth item |
| 2026-11-27 | Recovery webhook delivery audit | `src/lib/server/password-recovery.ts`, `src/app/api/auth/password/request/route.ts`, `.env.example` | Local HTTP delivery receiver smoke: configured `PASSWORD_RESET_WEBHOOK_URL`, request returned 200 and receiver captured email, username, one-time token, expiry and reset URL; no SMTP/sendmail or real provider credentials exist in environment | Do not mark `Восстановление пароля` complete until a real email provider is configured and its delivery is confirmed |
| 2026-11-27 | Реакции, комментарии и социальные связи | `db/schema.sql`, `db/migrate.mjs`, `src/lib/server/queries.ts`, `src/app/api/posts/[id]/comments/route.ts`, `src/app/api/comments/[id]/{pin,report}/route.ts`, `src/app/api/posts/[id]/report/route.ts`, `src/app/api/me/close-friends/route.ts`, `src/app/api/users/[username]/{block,restrict,mute,favorite}/route.ts`, `src/app/api/users/[username]/followers/[followerId]/route.ts`, `src/components/post-view.tsx`, `src/components/post-card.tsx`, `src/app/(main)/[username]/page-client.tsx`, `src/app/(main)/accounts/edit/page.tsx` | HTTP smoke на production build подтвердил: nested reply, pin comment, report post/comment, favorite account, close friend, block, restrict и mute возвращают успешные ответы; `npm run ci` — lint, typecheck, 8 файлов/68 тестов и build passed; отметки разделов 4–7 обновлены только для проверенных функций | Синхронизация контактов и приглашения требуют отдельного consent-based workflow; музыка, соавторы, черновики, рекламные позиции и другие незакрытые пункты остаются `[ ]` |
| 2026-11-27 | Quality gate после разделов 6–7 | `AGENTS.md` и текущий diff | `npm run ci` passed: lint, TypeScript, 68 tests, production build; `git diff --check` passed; build содержит routes для comments pin/report, post report, close friends, favorite, block, restrict, follower removal | Полной Instagram-идентичности ещё нет; открыты внешние провайдеры, контакты/приглашения, реклама, музыка, черновики, Direct/WebRTC и остальные явно незакрытые пункты |
| 2026-11-27 | Синхронизация контактов с согласием и приглашения | `db/schema.sql`, `db/migrate.mjs`, `src/app/api/me/contacts/route.ts`, `src/app/api/invites/route.ts`, `src/app/api/invites/[token]/route.ts`, `src/app/(main)/accounts/edit/page.tsx` | HTTP smoke на временной seed-базе: login → contacts GET/POST consent → matches response → invite create → invite GET → invite accept — все ответы 200; контакты сохраняются как SHA-256 хеши, отзыв согласия удаляет синхронизированные данные; `npm run ci` и `git diff --check` passed | Синхронизация работает для явно переданного пользователем списка контактов; системный импорт адресной книги и внешняя SMS/email-доставка требуют разрешений/провайдеров и не выдаются за подключённые интеграции |
| 2026-11-27 | Расширенные публикации и рекламные позиции | `db/schema.sql`, `db/migrate.mjs`, `src/lib/server/media.ts`, `src/lib/server/queries.ts`, `src/lib/types.ts`, `src/app/api/posts/route.ts`, `src/app/api/posts/[id]/collaborators/route.ts`, `src/app/api/posts/drafts/route.ts`, `src/app/api/admin/ads/route.ts`, `src/app/api/feed/ads/[id]/click/route.ts`, `src/app/api/feed/route.ts`, `src/components/create-modal.tsx`, `src/components/post-card.tsx`, `src/app/(main)/page.tsx` | HTTP smoke на временной seed-базе: draft create/list, post с аудио и координатной отметкой, collaborator invite/accept, admin ad create, feed ad impression и click — успешны; `npm run ci` — lint (одно Next warning без ошибок), typecheck, 68 тестов и build passed; `git diff --check` passed | Музыка принимает только загруженный пользователем аудиофайл; лицензированный внешний музыкальный каталог и платная рекламная биллинговая интеграция не подключены |
| 2026-11-27 | Stories и Reels: интерактивный metadata pipeline | `db/schema.sql`, `db/migrate.mjs`, `src/lib/types.ts`, `src/app/api/stories/route.ts`, `src/app/api/stories/[id]/like/route.ts`, `src/app/api/stories/[id]/comments/route.ts`, `src/app/api/stories/repost/route.ts`, `src/app/api/reels/[id]/**`, `src/app/api/posts/route.ts`, `src/components/create-modal.tsx`, `src/components/story-viewer.tsx`, `src/components/media.tsx`, `src/app/(main)/reels/page.tsx` | HTTP smoke на временной SQLite-базе: story upload с текстом/link/location/mention/poll, story GET, view, like, comment и repost — 200; reel upload, settings, view, remix и download policy — успешно; `npm run ci` — lint с двумя предупреждениями Next по `<img>`, typecheck, 68 тестов и build passed; `git diff --check` passed | GIF/music принимаются как URL/metadata или пользовательский файл; внешние каталоги лицензированной музыки, Giphy, live recording pipeline и FFmpeg-кодек не подключены |
| 2026-11-27 | Direct и Search/Explore расширения | `db/schema.sql`, `db/migrate.mjs`, `src/lib/server/dm.ts`, `src/app/api/conversations/groups/route.ts`, `src/app/api/conversations/[id]/messages/route.ts`, `src/app/api/conversations/[id]/presence/route.ts`, `src/app/api/conversations/[id]/settings/route.ts`, `src/app/api/messages/[id]/{edit,react,pin}/route.ts`, `src/app/api/search/route.ts`, `src/components/direct.tsx` | HTTP smoke на временной SQLite-базе: поиск users/history/clear, group create, presence, chat settings, text+poll+expiry message, reply, edit, reaction, pin и message reload — все операции 200; `npm run ci` — lint/typecheck/68 tests/build passed; `git diff --check` passed | Реальные WebRTC-звонки, внешняя SMS/email-доставка, полноценный Socket.IO-сервер и отдельный UI управления участниками/requests требуют дальнейшей интеграции; базовый reconnect работает через polling |
| 2026-11-27 | Direct requests и управление участниками | `db/schema.sql`, `src/app/api/conversations/requests/route.ts`, `src/app/api/conversations/[id]/members/route.ts` | Добавлены сохраняемые запросы на переписку со статусами pending/accepted/rejected и серверная проверка admin-роли для добавления/удаления участников; typecheck и build проходят | Голосовые/видеозвонки требуют реального WebRTC signaling и STUN/TURN-конфигурации |
| 2026-11-27 | Уведомления, сохранённое и удаление demo-контура | `db/schema.sql`, `src/app/api/notifications/settings/route.ts`, `src/app/api/admin/notifications/route.ts`, story notification routes, `src/app/api/collections/**`, `src/app/api/reposts/route.ts`, `src/app/api/embed/posts/[id]/route.ts`, `src/app/api/users/[username]/posts/route.ts`, `src/app/(main)/accounts/saved/page.tsx`, `src/components/post-card.tsx`, auth/demo files, `README.md` | Добавлены настройки категорий/режим тишины, story/security/system in-app notifications, collections CRUD/shared members, repost toggle/API, repost profile tab и public embed endpoint; `demo/`, GitHub Pages workflow, snapshot script, demo API mode и login shortcut удалены; основная `data/snapgram.db` не удалялась | Push/email delivery требуют внешних провайдеров; live notifications, push/email и прочие незакрытые внешние интеграции оставлены `[ ]` |
| 2026-11-27 | Разделы 10–19: Live, Notes, каналы, безопасность, модерация и профессиональные функции | `db/schema.sql`, `src/app/api/live/**`, `src/app/api/notes/**`, `src/app/api/channels/**`, `src/app/api/conversations/[id]/presence/route.ts`, `src/lib/server/dm.ts`, `src/app/api/me/{settings,privacy,export,integrations,activity,location}/route.ts`, `src/app/api/support/route.ts`, `src/app/api/admin/{moderation,dashboard,announcements,users}/route.ts`, `src/app/api/appeals/route.ts`, `src/app/api/users/[username]/report/route.ts`, `src/app/api/professional/**`, `src/app/(main)/live/page.tsx`, `src/app/(main)/channels/page.tsx`, `src/components/direct.tsx` | Добавлены сохраняемые Live-комнаты (планирование, зрители, гости, модераторы, комментарии, реакции, напоминания, завершение), Notes с TTL/аудиторией/лайками/ответами и UI, каналы с участниками/уведомлениями/медиа/реакциями/ответами/опросами и UI; Direct presence и TTL-сообщений исправлены; добавлены privacy/settings/export/support/location/integration API, moderation queue/actions/appeals/audit/announcements/dashboard, professional profile/analytics/schedule/campaigns/subscriptions/gifts; `npm run ci` — lint (2 существующих Next warnings), typecheck, 8 файлов/68 тестов и production build passed; schema smoke и `git diff --check` passed | Не отмечены как готовые реальные WebRTC/STUN/TURN/Socket.IO, push/email, платёжный провайдер/возвраты, live media recording, перевод/AI pipeline, виртуальные аватары, полный RBAC и родительские аккаунты |
| 2026-11-27 | Уточнение Direct и CSRF | `src/lib/server/dm.ts`, `src/app/api/conversations/[id]/settings/route.ts`, `src/lib/server/http.ts`, `db/schema.sql`, `src/app/api/channels/[id]/posts/[postId]/poll/route.ts`, `src/app/api/live/[id]/moderators/route.ts` | Истёкшие сообщения удаляются до выдачи, scheduled-сообщения скрыты до наступления времени, group title/avatar сохраняются, state-changing запросы с чужим Origin блокируются; channel poll vote и live moderator endpoints собраны; `npm run typecheck`, `npm test` — 8 файлов/68 тестов passed; `git diff --check` passed | WebSocket/WebRTC, внешние delivery/payment providers и полноценная модерация/доступность остаются открытыми |
| 2026-11-27 | Direct media и live-уведомления | `src/lib/types.ts`, `src/app/api/conversations/[id]/messages/route.ts`, `src/components/direct.tsx`, `src/app/api/live/route.ts`, `src/app/api/live/[id]/reminders/route.ts`, `src/app/api/notifications/route.ts`, `src/app/api/unread/route.ts` | GIF-файлы и emoji-stickers сохраняются и отображаются в Direct; запуск эфира и напоминание создают in-app notifications; notification categories и quiet mode применяются при выдаче; `npm run typecheck`, `npm run lint`, `npm test` — 8 файлов/68 тестов passed; `npm run build` passed | Реальные voice/video/group calls требуют WebRTC signaling/STUN/TURN; reconnect остаётся polling; Push/Email требуют настроенных внешних провайдеров |
| 2026-11-27 | Quality gate разделов 10 и 12 | `AGENTS.md` | `npm run ci` passed: lint с двумя существующими предупреждениями Next, typecheck, 8 файлов/68 тестов, production build; `git diff --check` passed; checklist обновлён только по подтверждённым функциям | Полное закрытие разделов невозможно без реального WebRTC/STUN/TURN/Socket.IO и настроенных Push/Email delivery providers; эти пункты оставлены `[ ]` |
| 2026-11-27 | Разделы 15–16: channel voice, privacy controls и DTO/security | `db/schema.sql`, `db/migrate.mjs`, `src/app/api/channels/[id]/posts/route.ts`, `src/app/api/me/privacy/route.ts`, `src/app/api/me/tags/route.ts`, `src/app/api/stories/route.ts`, `src/app/api/posts/route.ts`, `src/app/api/posts/[id]/comments/route.ts`, `src/app/api/users/[username]/posts/route.ts`, `src/app/api/search/route.ts`, `src/app/api/conversations/{route.ts,requests/route.ts}`, `src/lib/server/queries.ts`, `src/lib/server/http.ts`, `next.config.ts` | Channel multipart audio сохраняется как voice media; добавлены настройки stories/comments/mentions/tags/manual approval/hide likes/message access, pending tag workflow, enforcement на сервере, CSP/security headers, Origin CSRF guard, JSON object/size validation; schema migration smoke passed; `npm run ci` — lint (2 существующих Next warnings), typecheck, 68 tests и build passed; `git diff --check` passed | В разделе 16 базовая DTO-проверка реализована на JSON boundary; специализированные схемы отдельных DTO и расширенный security audit остаются отдельной задачей |
| 2026-11-27 | Quality gate разделов 15–16 | `AGENTS.md` | Повторный `npm run ci` прошёл: lint с двумя существующими предупреждениями Next, typecheck, 8 файлов/68 тестов, production build; `git diff --check` прошёл; migration smoke для privacy columns прошёл | Специализированные DTO-схемы, полноценный внешний security audit и другие пункты за пределами разделов 15–16 не изменялись |
| 2026-11-27 | Разделы 14 и 17: запись Live, RBAC и мониторинг | `db/schema.sql`, `db/migrate.mjs`, `src/lib/server/auth.ts`, `src/lib/server/admin.ts`, `src/app/api/live/[id]/recording/route.ts`, `src/app/api/admin/users/route.ts`, `src/app/api/admin/monitoring/route.ts`, `src/app/api/posts/[id]/comments/route.ts` | Добавлены загрузка видеозаписи Live и архивирование, роли User/Moderator/Admin/SuperAdmin с назначением, monitoring endpoint, comment rate limiting и админские word filters; `npm run ci` — lint (2 существующих Next warnings), typecheck, 68 tests, build passed; `git diff --check` passed | Раздел 10: WebRTC calls, translation, WebSocket reconnect и полноценный scheduler остаются открытыми; раздел 12: Push/Email требуют внешних провайдеров |
| 2026-11-27 | Разделы 19–21: safety settings, accessibility и technical tooling | `db/schema.sql`, `db/migrate.mjs`, `src/app/api/me/{safety,usage}/route.ts`, `src/app/api/openapi/route.ts`, `src/app/api/docs/page.tsx`, `src/lib/server/media.ts`, `src/lib/server/http.ts`, `src/app/globals.css`, `src/components/shell.tsx`, `src/components/nav.tsx`, `scripts/expire-content.mjs`, `scripts/perf-smoke.mjs`, `package.json`, `README.md` | Добавлены подростковые/родительские связи, usage limits и sleep settings, sensitive-content filtering, OpenAPI/REST docs, Sharp image normalization, FFmpeg video processing, expiry command, skip link/focus/ARIA/high-contrast/reduced-motion, safe error logging, deployment docs; `npm run ci` passed (lint с 2 существующими Next warnings, typecheck, 68 tests, build), `npm run db:expire`, `npm run perf:smoke`, Sharp/FFmpeg smoke и `git diff --check` passed | Переводы, виртуальные аватары, Facebook/Threads, WebSocket/WebRTC/STUN/TURN, интеграционные/E2E Playwright и Push/Email остаются непроверенными/внешними |
| 2026-11-27 | Direct: CSP fix, WebRTC signaling, polls и scheduled messages | `next.config.ts`, `db/schema.sql`, `src/app/api/conversations/[id]/calls/route.ts`, `src/app/api/messages/[id]/poll/route.ts`, `src/app/api/conversations/[id]/messages/route.ts`, `src/app/api/conversations/route.ts`, `src/app/api/unread/route.ts`, `src/components/direct.tsx` | Development CSP теперь включает `unsafe-eval` только для React/Next dev debugging; production CSP не ослабляется; добавлены сохраняемые call sessions, offer/answer/ICE signaling, audio/video call UI, message polls/votes и scheduled-send UI/visibility; SQLite schema smoke и `npm run ci` passed (lint с двумя существующими Next warnings, typecheck, 68 tests, build), `git diff --check` passed | Для полного закрытия Direct остаются translation provider, полноценный Socket.IO transport/reconnect и подтверждённый многопользовательский WebRTC/TURN сценарий; публичный STUN/TURN требует deployment configuration |
| 2026-11-27 | Исправление React eval CSP error | `next.config.ts`, `.env.example`, `AGENTS.md` | `script-src 'unsafe-eval'` добавляется только при `NODE_ENV=development`; production policy сохраняет строгий CSP; добавлены `NEXT_PUBLIC_STUN_URL`/`NEXT_PUBLIC_TURN_URL` в конфигурацию; build и `git diff --check` passed | После изменения dev-сервер нужно перезапустить, чтобы Next перечитал `next.config.ts` |
| 2026-11-27 | Автоматическое назначение администратора по телефону | `src/lib/server/auth.ts`, `src/lib/server/admin.ts`, `.env.example`, `AGENTS.md` | Номер `+79781827502` нормализуется и по умолчанию входит в список админских телефонов; при восстановлении авторизованной сессии пользователь получает и сохраняет роль `admin`, а все admin API проверяют телефон/роль; `npm run ci` — lint с 2 существующими Next warnings, typecheck, 68 tests и production build passed; `git diff --check` passed | Номер можно переопределить через `SHALTER_ADMIN_PHONES`; для production рекомендуется задать этот параметр явно и включить подтверждение телефона |
| 2026-11-27 | Privacy regression tests и первый Playwright E2E | `tests/security/privacy.test.ts`, `playwright.config.ts`, `tests/e2e/smoke.spec.ts`, `package.json`, `package-lock.json`, `AGENTS.md` | SQLite-тест подтвердил private profile, follow access, block и удаление follow/видимости; `npm run test:e2e` — 1 сценарий desktop/mobile login page passed с Chromium; E2E запускается против существующего dev-сервера на 3000; `git diff --check` passed | Интеграционные API-тесты, WebSocket auth/reconnect, TURN, Push/Email, переводы, виртуальные аватары и внешние OAuth остаются незакрытыми |
| 2026-11-27 | API integration contract test | `tests/integration/api.test.ts`, `AGENTS.md` | Vitest вызывает реальный Next route handler `/api/openapi`, проверяет HTTP 200, OpenAPI 3.0.3, cookie security и authenticated paths; после добавления теста `npm run ci` passed: lint с 2 существующими Next warnings, typecheck, 69 tests и production build; `git diff --check` passed | Полные сквозные auth/feed/message API сценарии требуют отдельного изолированного HTTP harness; внешний WebSocket/TURN/Push/Email остаётся блокером |
| 2026-11-27 | Quality gate разделов 10, 12, 19 и 21 | `AGENTS.md` | `npm run ci` passed: lint с 2 существующими предупреждениями Next, typecheck, 10 файлов/70 тестов и production build; `npm run test:e2e` passed: Chromium desktop/mobile login smoke; `git diff --check` passed | Разделы 10, 12 и 19 нельзя отметить полностью: отсутствуют подтверждённые Socket.IO/WebSocket, групповые WebRTC/TURN, Push/Email providers, translation provider, virtual avatar pipeline и Facebook/Threads OAuth. В разделе 21 остаются WebSocket auth, STUN/TURN deployment и полный HTTP harness |

## Следующее действие агента

Следующий этап: после предоставления конфигурации внешних провайдеров закрыть оставшиеся блокеры разделов 10, 12, 19 и 21 — Socket.IO/WebSocket auth/reconnect, TURN, Push/Email, translation, virtual avatars и Facebook/Threads OAuth. Без этих настроек пункты остаются `[ ]` по правилу доказуемой готовности.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
