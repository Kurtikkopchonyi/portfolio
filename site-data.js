const SITE_DEFAULTS = {
  name: "",
  about: "Занимаюсь созданием веб-сайтов, Telegram- и WhatsApp-ботов. Учусь создавать понятные интерфейсы, формы записи, бронирования и системы заказов.",
  github: "",
  email: "",
  telegram: "kurtinho_088",
  projects: [
    { id: "barber", title: "Barber Booking", description: "Telegram-бот для записи к мастеру, переноса и отмены визита.", tech: ["JavaScript", "Telegram Bot API", "Node.js"], url: "demos/booking.html?mode=barber", preview: "barber" },
    { id: "table", title: "Cafe Table", description: "WhatsApp-бот для выбора столика и управления бронью.", tech: ["JavaScript", "WhatsApp Cloud API", "Node.js"], url: "demos/booking.html?mode=table", preview: "table" },
    { id: "mokka", title: "Mokka", description: "Сайт кафе с меню, корзиной и историей заказов.", tech: ["HTML", "CSS", "JavaScript"], url: "demos/mokka.html", preview: "mokka" }
  ]
};
