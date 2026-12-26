# Заявки PANZZi

PANZZi использует тот же серверный поток заявок, что и JINYAO. Отдельная база данных и отдельная админка для PANZZi не нужны.

## Как работает поток

1. Форма на `index.html` отправляет `multipart/form-data` на `/enquiry`.
2. Reverse proxy направляет этот путь в приложение JINYAO на порту 3100.
3. JINYAO сохраняет запись в коллекции `leads` и создаёт уведомления через существующую очередь `deliveries`.
4. В Payload Admin заявка видна в разделе «Заявки JINYAO и PANZZi». У неё источник начинается с `PANZZI`, например `PANZZI /ru/contacts`.

Дублирование заявки предотвращается UUID ключом, который создаётся в браузере для каждой отправки. Отдельные повторные попытки с тем же ключом возвращают уже созданный номер.

## Переменные JINYAO

В окружении серверного приложения задаются публичные домены, с которых разрешено отправлять заявки.

```env
SITE_URL=https://jinyao.example.com
PANZZI_SITE_URL=https://panzzi.example.com
ALLOWED_ORIGINS=https://www.panzzi.example.com
```

`ALLOWED_ORIGINS` принимает список через запятую. Если PANZZi работает через reverse proxy на том же домене, что и форма, относительный endpoint `/enquiry` можно оставить без изменений.

Текущая публикация PANZZi использует `https://jinyao-production.up.railway.app/enquiry`, пока домен не переведён на общий reverse proxy. После переноса статики на тот же сервер замените значение `meta[name="enquiry-endpoint"]` в `index.html` на `/enquiry`.

## Пример reverse proxy на одном VPS

Статические файлы PANZZi остаются в `/srv/panzzi`, а приложение JINYAO слушает `127.0.0.1:3100`.

```nginx
server {
    listen 443 ssl http2;
    server_name panzzi.example.com www.panzzi.example.com;
    root /srv/panzzi;

    location = /enquiry {
        proxy_pass http://127.0.0.1:3100/enquiry;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    location / {
        try_files $uri $uri/ =404;
    }
}
```

Второй server block направляет `/`, `/admin`, `/api` и `/robots.txt` домена JINYAO в тот же Node-процесс. База и админка остаются общими, а домены и публичные файлы разделены reverse proxy.

## Проверки перед публикацией

- Указать реальный `PANZZI_SITE_URL` и дополнительные `ALLOWED_ORIGINS`.
- Проверить `OPTIONS /enquiry` с домена PANZZi.
- Отправить одну заявку с каждым языком PANZZi и убедиться, что в CRM источник начинается с `PANZZI`.
- Проверить, что уведомление создаётся в `deliveries`, а повтор одной отправки не создаёт вторую заявку.
- Удалить тестовые записи после приёмки.
