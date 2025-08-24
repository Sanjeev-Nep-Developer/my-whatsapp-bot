📱1 My WhatsApp Bot

A simple WhatsApp bot built with whatsapp-web.js
It uses Puppeteer to control WhatsApp Web and can be extended with AI features.

🚀 2 Features

1)Connects to WhatsApp Web via QR Code.
2)Stores session locally so you don’t need to scan every time.
3)Supports .env configuration for API keys or other secrets.
4)Auto-generates history.json to save chat interactions.
5)Extendable with Google Generative AI or other APIs.

📂 3 Project Structure
.
├── index.js         # Main bot code
├── package.json     # Dependencies
├── persona.json     # Bot personality/config
├── .env.example     # Example environment variables
├── .gitignore       # Git ignore rules
└── (auto-generated)
    ├── .wwebjs_auth/   # WhatsApp session data (ignored by git)
    ├── .wwebjs_cache/  # Cache data (ignored by git)
    ├── history.json    # Chat history (ignored by git)

⚙️ 4 Installation & Setup

A) Clone the repo
https://github.com/Sanjeev-Nep-Developer/my-whatsapp-bot.git 
 cd my-whatsapp-bot


B) Install dependencies
npm install


C) Start the bot

npm start

or

node index.js


D) Scan the QR code

When you run the bot for the first time, a QR code will appear in the terminal.

Open WhatsApp → Menu → Linked Devices → Scan QR Code.

📝 Notes

The bot will create .wwebjs_auth/ and .wwebjs_cache/ folders to store your WhatsApp session.
Do not share these folders. They are already ignored via .gitignore.

history.json is automatically created to store conversation history.

📌 Requirements

Node.js v18 or later

WhatsApp account

Internet connection