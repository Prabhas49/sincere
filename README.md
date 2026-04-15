<div align="center">

# 💌 Sincere.

**Love, Beautifully Preserved.**

Transform your deepest sentiments into a luxury digital heirloom — a permanent keepsake designed for the ones who matter most.

[![Next.js](https://img.shields.io/badge/Next.js-16-black?style=flat-square&logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=flat-square&logo=typescript)](https://www.typescriptlang.org/)
[![TailwindCSS](https://img.shields.io/badge/Tailwind-4.1-38B2AC?style=flat-square&logo=tailwindcss)](https://tailwindcss.com/)

</div>

---

## ✨ What is Sincere?

Sincere is a premium digital gifting platform that lets you craft beautiful, animated love letters and send them as a permanent, shareable link. Think of it as a luxury greeting card — but digital, interactive, and forever.

### 🎯 Key Features

- **🖊️ Elegant Letter Creator** — A guided wizard to compose heartfelt messages with boutique serif typography
- **🎬 Cinematic Experience** — Falling petals, floating hearts, and smooth animations powered by Framer Motion & GSAP
- **📸 Photo Memories** — Upload photos that get elegantly framed in a Polaroid-style layout
- **🔗 Permanent Shareable Links** — Each letter gets a unique, private URL that lives forever
- **📱 QR Code Generation** — Generate QR codes to share your letter in creative ways
- **💳 Integrated Payments** — Cashfree & Dodo Payments integration for premium features
- **🔒 Private & Secure** — Obfuscated links, no indexing, complete privacy

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| **Framework** | Next.js 16 (App Router) |
| **Frontend** | React 19, TypeScript 5.8 |
| **Styling** | Tailwind CSS 4.1 |
| **Animations** | Framer Motion, GSAP |
| **Storage** | Vercel Blob |
| **Payments** | Cashfree PG, Dodo Payments |
| **Email** | Resend |
| **AI** | Google GenAI |
| **Deployment** | Vercel |

---

## 🚀 Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn

### Installation

```bash
# Clone the repository
git clone https://github.com/Prabhas49/sincere.git
cd sincere

# Install dependencies
npm install

# Set up environment variables
cp .env.local.example .env.local
# Fill in your API keys in .env.local

# Start the dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to see it live.

---

## 📁 Project Structure

```
sincere/
├── app/                    # Next.js App Router pages & API routes
│   ├── create/             # Letter creation wizard
│   ├── letter/[id]/        # Individual letter view
│   ├── api/                # API routes (payments, letters, QR, etc.)
│   └── ...                 # Other pages (about, support, privacy, terms)
├── components/             # Reusable UI components
│   └── ui/                 # Core UI primitives (Logo, FloatingHearts, etc.)
├── lib/                    # Utilities & business logic
│   ├── storage.ts          # Letter storage layer
│   ├── cashfree.ts         # Payment gateway integration
│   └── ...                 # Analytics, types, helpers
├── data/                   # Local letter data (JSON)
├── public/                 # Static assets (images, GIFs, branding)
└── types/                  # TypeScript type declarations
```

---

## 📜 Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server |
| `npm run build` | Build for production |
| `npm start` | Start production server |
| `npm run lint` | Run ESLint |

---

## 📄 License

This project is private and proprietary.

---

<div align="center">

**Made with ❤️ by Sincere Labs**

*© 2026 Sincere Labs • Preserving What Matters*

</div>
