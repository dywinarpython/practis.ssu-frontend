# practis.ssu-frontend

Интерфейс системы учёта материальных ценностей на HTML, CSS и JavaScript. Страницы используют демонстрационные данные. Формы показывают, как выглядит работа с записями, и оставляют данные в таблицах без изменений.

## Как открыть

Откройте [index.html](index.html) в браузере. Для просмотра через локальный HTTP-сервер можно выполнить `jwebserver -b 127.0.0.1 -p 8000` в папке проекта, если эта утилита JDK доступна в PATH. Затем откройте `http://127.0.0.1:8000/`.

## Файлы проекта

| Файл | Назначение |
| --- | --- |
| [index.html](index.html) | Главная страница со сводкой по складам, ценностям и ответственным лицам, общей стоимостью и последними операциями. |
| [warehouses.html](warehouses.html) | Список складов, просмотр ценностей склада и формы добавления, редактирования и удаления. |
| [material-values.html](material-values.html) | Список ценностей, поля поиска и фильтров, формы добавления и редактирования, подтверждение списания и просмотр истории. Поля поиска и фильтров пока неактивны. |
| [responsible-persons.html](responsible-persons.html) | Список ответственных лиц, закреплённые за ними ценности и формы работы с записями. |
| [movements.html](movements.html) | Журнал поступлений и выбытий со статусами и форма создания перемещения. |
| [transfers.html](transfers.html) | Журнал передач между ответственными лицами и форма создания передачи. |
| [css/styles.css](css/styles.css) | Общие стили меню, таблиц, форм и диалогов. |
| [js/common.js](js/common.js) | Открывает окна, подставляет данные выбранной строки при редактировании и обрабатывает демонстрационные действия в браузере. |
| [.gitignore](.gitignore) | Исключает служебные файлы редакторов и операционной системы из Git. |
| [README.md](README.md) | Описание проекта, файлов и запуска. |

## Папка vendor

В [vendor/](vendor) хранятся сторонние файлы, которые страницы загружают локально. Благодаря этому Bootstrap и иконки не нужно скачивать при каждом открытии сайта.

- [bootstrap.min.css](vendor/bootstrap/bootstrap.min.css) — стили Bootstrap для таблиц, кнопок и форм. [Лицензия Bootstrap](vendor/bootstrap/LICENSE).
- [bootstrap-icons.min.css](vendor/bootstrap-icons/bootstrap-icons.min.css) — стили Bootstrap Icons. [Лицензия Bootstrap Icons](vendor/bootstrap-icons/LICENSE).
- [bootstrap-icons.woff2](vendor/bootstrap-icons/fonts/bootstrap-icons.woff2) и [bootstrap-icons.woff](vendor/bootstrap-icons/fonts/bootstrap-icons.woff) — файлы шрифта, из которого берутся иконки меню и кнопок.
