# QuietMark

**Highlight words and phrases in Discord.** Four colors, local rules, no chat archive.  
**Подсветка слов и фраз в Discord.** Четыре цвета, локальные правила, без архива переписки.

[Discord Web · Tampermonkey](QuietMark.user.js) · [Desktop · BetterDiscord](QuietMark.plugin.js) · [Русский](#русский) · [License](LICENSE) · v1.1.2

<p align="center">
  <a href="docs/desktop.png"><img src="docs/desktop.png" width="48%" alt="BetterDiscord demo highlighting deadline in yellow and C++ in blue"></a>
  <a href="docs/web.png"><img src="docs/web.png" width="48%" alt="Discord Web — «итоги встречи» выделено бирюзовым, «Нужна помощь» розовым"></a>
</p>

*Demo chat · Тестовый чат*

## English

| Who | Where | Phrases to highlight |
| --- | --- | --- |
| Support volunteers | Help channels | `can't sign in`, `error code` |
| Moderators | Community chat | `scam link`, `report spam` |
| Project teams | Work channels | `deadline`, `needs review` |

**Web** · Copy [the userscript](QuietMark.user.js) into a new Tampermonkey script. Save, reload Discord Web and open **Tampermonkey → QuietMark · Settings**.  
**Desktop** · Download [the plugin](QuietMark.plugin.js) as a raw file. Move it to **BetterDiscord → Plugins → Open Plugins Folder**, enable it and open ⚙.

Choose **Automatic**, **English** or **Русский**. Add one phrase per line, pick colors and click **Save changes**. The dictionary starts empty. Rules apply across servers, skip DMs and stay on this device in plain text.

**Use, edit and share for free. No sales, including modified copies.** Credit is optional. A mention of **@xolinden** on Discord would make my day. [Full terms](LICENSE)

## Русский

| Кому | Где | Что подсветить |
| --- | --- | --- |
| Помощникам поддержки | Каналы помощи | `не могу войти`, `код ошибки` |
| Модераторам | Общий чат | `мошенники`, `жалоба на спам` |
| Командам проектов | Рабочие каналы | `срок сдачи`, `нужна проверка` |

**Браузер** · Скопируй [скрипт](QuietMark.user.js) в новый скрипт Tampermonkey. Сохрани, обнови Discord Web и открой **Tampermonkey → QuietMark · Настройки**.  
**Компьютер** · Скачай [плагин](QuietMark.plugin.js) через **Download raw file**. Открой **BetterDiscord → Плагины → Открыть папку плагинов**, перенеси туда файл, включи его и нажми ⚙.

Выбери язык, добавь по одной фразе на строку, задай цвета и нажми **Сохранить изменения**. По умолчанию словарь пуст. Правила действуют на всех серверах, исключают личные чаты и хранятся на устройстве открытым текстом.

**Можно использовать, изменять и бесплатно распространять. Продавать нельзя, в том числе после правок.** Указывать автора необязательно. Если упомянешь меня, буду очень рад. Мой Discord — **@xolinden**. [Все условия](LICENSE)

<details>
<summary>Settings · Настройки</summary>

<p align="center">
  <a href="docs/settings-en.png"><img src="docs/settings-en.png" width="40%" alt="QuietMark desktop settings in English"></a>
  <a href="docs/settings-ru.png"><img src="docs/settings-ru.png" width="40%" alt="Настройки QuietMark в браузере на русском"></a>
</p>

</details>

<details>
<summary>Verify a copy · Проверить копию</summary>

**QuietMark · @xolinden · `QM-30A01D56-2E67-430D`**  
Hover over the author in Settings to see the project ID. It is the same for everyone.  
Наведи курсор на автора в настройках. Метка проекта одинакова для всех.

Download [check-copy.cjs](check-copy.cjs) and [SHA256SUMS](SHA256SUMS) from this repository to the same folder.  
Скачай оба файла из этого репозитория в одну папку и запусти из неё команду с путём к проверяемой копии.

```sh
node check-copy.cjs "example.js"
```

The checker reads the file without executing it. A matching SHA-256 identifies an exact copy of this version. A marker alone is a clue, not proof.  
Проверка проходит локально без запуска чужого кода. Совпадение SHA-256 означает точную копию этой версии. Метку можно удалить или скопировать отдельно.

</details>

<details>
<summary>Development · Разработка</summary>

Node.js 22+ · Mock tests / Тесты с имитацией клиента

```sh
node --check QuietMark.plugin.js
node --check QuietMark.user.js
node --test browser.test.cjs quietmark.test.cjs
```

To add a language, copy `LOCALES.en` under a new language code in both files and translate the values.  
Для нового языка скопируй `LOCALES.en` под новым кодом языка в обоих файлах и переведи значения.

</details>
