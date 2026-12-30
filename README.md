# Кінотеатр на NestJS, MongoDB і GraphQL

Сервіс веде розклад і бронювання місць. Схема [schema.gql](schema.gql) генерується з класів TypeScript під час запуску. API працює без автентифікації за умовами завдання і доступний лише локально.

## Запуск

Потрібні Node.js від 22 версії, npm, Docker та Docker Compose. У корені проєкту виконайте `npm ci`. Скопіюйте `.env.example` у `.env` командою `Copy-Item .env.example .env` у PowerShell або `cp .env.example .env` у Bash.

```dotenv
MONGODB_URI=mongodb://127.0.0.1:27019/cinema_graphql
PORT=3000
```

```sh
docker compose up -d --wait
npm run seed
npm run start:dev
```

Засівання додає два фільми, дві зали, чотири сеанси й одне бронювання. Команда `npm run seed` використовує сталі ідентифікатори та $setOnInsert, тому повторний запуск не дублює записи. Команда `docker compose down` зупиняє MongoDB зі збереженням тому.

## Приклад запиту

Надішліть запит через GraphQL-клієнт на [http://127.0.0.1:3000/graphql](http://127.0.0.1:3000/graphql). Для HTTP POST використовуйте `Content-Type: application/json` і передайте текст запиту як рядок у полі `query`.

```graphql
query Schedule {
  showings(page: 1, limit: 2, sort: ASC) {
    total
    page
    limit
    items {
      id
      startsAt
      price
      film { title }
      hall { name }
    }
  }
}
```

Після засівання total дорівнює 4. Дата фільтрується за UTC, ціни зберігаються в копійках. Для бронювання візьміть id з розкладу та передайте його у змінній showingId.

```graphql
mutation Reserve($showingId: ID!) {
  createBooking(showingId: $showingId, seats: [{row: 1, seat: 2}]) {
    id
    totalPrice
    seats { row seat }
  }
}
```

Коли хоча б одне місце зайняте, відповідь містить `errors[0].extensions.code` зі значенням `CONFLICT`. Решта місць не змінюється. Скасувати бронювання можна мутацією `cancelBooking(id: ID!)`.

## Вибірки без N+1

Сервіс фільтрує і сортує сеанси та обмежує сторінку в MongoDB. Mongoose populate завантажує дані всіх згаданих фільмів одним запитом і всіх залів іншим. Резолвери полів film і hall читають дані з батьківського об’єкта без додаткових запитів. Для непорожньої сторінки маємо три операції find та окремий countDocuments для total. Інтеграційний тест перевіряє кількість find на сторінці з чотирьох сеансів.

## Узгодженість і перевірки

Кожен документ сеансу містить масиви seats і bookings. Сервіс перевіряє координати та повтори, а потім одним updateOne перевіряє доступність усіх місць, позначає їх зайнятими і додає бронювання. Якщо matchedCount дорівнює нулю, сервіс повертає CONFLICT. Скасування одночасно видаляє вкладений запис та звільняє місця з відповідним bookingId.

```sh
npm run build
npm run lint
npm test -- --runInBand
npm run test:e2e
```

Для інтеграційних тестів запускається окрема MongoDB. Під час першого запуску може знадобитися інтернет для завантаження сервера. Тести перевіряють усі запити та мутації, розподіл помилок, пагінацію і конфлікти одночасних бронювань.
