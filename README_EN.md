# PayPilot 

> **Hackathon Project**: This project was specifically developed in a short timeframe as an **MVP (Minimum Viable Product)** for a Hackathon. It serves as a conceptual demonstration of a practical, real-world technological solution.

**PayPilot** (or *CardAssistant*) is an advanced Artificial Intelligence (AI) powered mobile banking and personal finance assistant specifically designed for the Azerbaijani market. Built with React Native (Expo) and Supabase technologies, the application utilizes Google Gemini 2.5 Flash to understand natural language voice and text commands, providing users with the most profitable payment methods (e.g., suggesting the bank card with the highest cashback).

---

## Team & Contributors

* **Rauf Jafarov** (*Mobile Development & AI Engineering*) - Coding of a multiplatform React Native (Expo) mobile application, integration of the Gemini 3.5 model with Edge Functions, design of a special AI "System Prompt" that analyzes voice/written commands (including cashback recommendations) and formation of a business model.
* **Sanan Hajiyev** (*Backend & Database Engineering*) - Architecture of the Supabase (PostgreSQL) database, writing atomic transaction logic via RLS (Row Level Security) security and SQL RPC (process_payment).
* **Omar Musazada** (Mobile & Testing*) - Integration of the mobile app into the Ios environment, Conducting the testing process.
* **Farrukh Mammadli** (*Designer & Data Analyst*) - Providing the formation of user advice by preparing the overall design concept, preparing for presentation and conducting analytics processes.
* **Ibrahim Mammadov** (*Idea Manager*) - Phased project development (Agile), Architecture development and idea formation.
---

## Key Features & Interface

### AI Assistant

The **AI Assistant** screen is the heart of the application. You simply use natural language or voice commands like *"Top up 15 manats to Bakcell"* or *"Buy a ticket for CinemaPlus"*. The assistant remembers local bank campaigns in the background (e.g., Kapital Bank offers 10% cashback on movies), and recommends the most rewarding card to use. With your confirmation, the payment happens instantly and securely as shown above.

### Digital Wallet (My Wallet)

Manage all your virtual and physical bank cards from a single page! This screen (My Wallet) lists your cards with their respective numbers, balances, and beautiful designs. You can add local cards like ABB, Kapital Bank, or Leobank, mark them as "Favorites", and visually track your active remaining balance in real time.

### Expense Management & Analytics (Insights)

The **Insights** panel is a modern dashboard that not only tracks your expenses but also your earnings. Weekly and monthly spendings are visualized with column charts, helping you see which days you spend the most. Moreover, in the "Bonuses & Offers" section, you can see the exact numerical amounts of savings (Cashback/Bonuses) you accrued by choosing the right cards at merchants like Bravo or Wolt.

### Secure Payments & OTP

At the final step of the payment, a highly secure **OTP screen** protects your funds. Structured similarly to "Verified by Visa" and Central Bank safety regulations, you enter a 4-digit code sent to you via SMS, reducing the risk of unauthorized transactions to zero. All financial operations are atomically processed and stored via **Supabase RPC**.

---

## Tech Stack

| Layer | Technology | Feature / Purpose |
|---------|-------------|------------------|
| **Frontend** | React Native, Expo, TypeScript | Cross-platform (iOS/Android), complex animations |
| **Backend** | Supabase (PostgreSQL) | Database, Auth, SQL Row Level Security (RLS) |
| **AI Core** | Deno (Edge Functions) + Gemini 2.5 Flash | Advanced Natural Language Processing (NLP) & audio parsing |
| **Styling** | React Native StyleSheet / Lucide Icons | Premium, modern, and dynamic UI creation |

## Project Structure

```text
PayPilot/
├── assets/            # Media files and images for GitHub README
├── backend/           # Database infrastructure
│   └── supabase/
│       ├── migrations/    # Base tables (cards, transactions) and backend functions
│       └── functions/
│           └── ai-chat/   # Gemini AI API - Edge Function scripts
│
├── frontend/          # Mobile application (Expo) codebase
│   ├── src/
│   │   ├── components/    # Reusable UI buttons, cards, etc.
│   │   ├── screens/       # Main app views (Home, Chat, Wallet)
│   │   ├── services/      # AI and Database integrations
│   │   └── context/       # Auth and System state management
│   ├── App.tsx          
│   └── package.json       
│
└── README.md          # Azerbaijani presentation file
└── README_EN.md       # English presentation file (This file)
```

## Setup and Installation

### 1. Backend Setup (Supabase)
1. Create a new project corresponding to your profile on the [supabase.com](https://supabase.com) platform.
2. Navigate to the **SQL Editor** section and run the `backend/supabase/migrations/001_initial_schema.sql` script located in the project.
3. Copy your project's *URL* and *Anon Key* from your Supabase dashboard and paste them into a newly created `frontend/.env` file.
4. For **Gemini AI** integration: Go to Supabase Dashboard ➔ Edge Functions ➔ Secrets and add a new secret key named `GEMINI_API_KEY`.

### 2. Frontend Setup (React Native / Expo)
Start the project locally by executing the following commands:

```bash
cd frontend
npm install
npx expo start
```
*Note: For deeper details, you can read the `frontend/README.md` and `backend/README.md` files.*

---

## 📄 License
This project is open-source and protected under the **MIT License**. For more detailed information, you can check the [LICENSE](./LICENSE) file in the root directory.
