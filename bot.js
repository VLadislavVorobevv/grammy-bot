require('dotenv').config();
const { Telegraf } = require('telegraf');
const fetch = require('node-fetch');

const bot = new Telegraf(process.env.BOT_API_KEY);

// === ПРОВЕРКА ГРАММАТИКИ ЧЕРЕЗ ЯНДЕКС.СПЕЛЛЕР ===
async function checkSpelling(text) {
  try {
    const url =
      'https://speller.yandex.net/services/spellservice.json/checkText';
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `text=${encodeURIComponent(text)}&lang=ru,en`,
    });

    const errors = await response.json();
    return errors;
  } catch (error) {
    console.error('Ошибка при проверке:', error);
    return [];
  }
}

// === ФОРМАТИРОВАНИЕ ОТВЕТА ===
function formatErrors(errors) {
  if (errors.length === 0) {
    return '✅ Ошибок не найдено! Текст написан грамотно.';
  }

  let message = `🔍 Найдено ошибок: ${errors.length}\n\n`;

  errors.forEach((err, index) => {
    const word = err.word;
    const suggestions = err.s.length > 0 ? err.s.join(', ') : 'нет вариантов';
    message += `${index + 1}. «${word}»\n`;
    message += `   Исправление: ${suggestions}\n\n`;
  });

  return message;
}

// === КОМАНДЫ БОТА ===

// Команда /start
bot.start((ctx) => {
  ctx.reply(
    '👋 Привет! Я бот проверки грамматики.\n\n' +
      '📝 Просто отправь мне текст, и я проверю его на ошибки.\n\n' +
      'Команды:\n' +
      '/start — это сообщение\n' +
      '/help — помощь',
  );
});

// Команда /help
bot.help((ctx) => {
  ctx.reply(
    'ℹ️ Как пользоваться:\n\n' +
      '1. Отправь мне любой текст.\n' +
      '2. Я проверю его на орфографические ошибки.\n' +
      '3. Ты получишь список ошибок и варианты исправления.\n\n' +
      'Поддерживаются русский и английский языки. 🇷🇺🇬🇧',
  );
});

// === ОБРАБОТКА ТЕКСТОВЫХ СООБЩЕНИЙ ===
bot.on('text', async (ctx) => {
  const userText = ctx.message.text;

  // Игнорируем команды
  if (userText.startsWith('/')) return;

  // Проверяем, что текст не пустой
  if (!userText.trim()) {
    return ctx.reply('⚠️ Отправь непустой текст для проверки.');
  }

  // Ограничение по длине
  if (userText.length > 5000) {
    return ctx.reply('⚠️ Текст слишком длинный. Максимум 5000 символов.');
  }

  // Показываем, что бот печатает
  ctx.sendChatAction('typing');

  // Проверяем текст
  const errors = await checkSpelling(userText);
  const result = formatErrors(errors);

  ctx.reply(result);
});

// === ЗАПУСК БОТА ===
bot
  .launch()
  .then(() => console.log('✅ Бот запущен!'))
  .catch((err) => console.error('❌ Ошибка запуска:', err));

// Остановка бота при завершении процесса
process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));
