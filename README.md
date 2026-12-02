# 💸 Personal Finance & Expense Split Manager

A full-stack personal finance and group expense-splitting web application built with **React, TypeScript, Node.js, Express, and PostgreSQL**. Users can track monthly spending, split expenses equally across multiple friends, monitor pending vs. settled balances, and analyze category-wise spending.

🔗 **Live Demo:** [expense-split-manager.vercel.app](https://expense-split-manager.vercel.app)

---

## ✨ Key Features

- **JWT Authentication & Protected Routes:** Secure user registration and login using `bcrypt` password hashing and JSON Web Tokens (`JWT`) with Axios request interceptors.
- **Expense Tracking & Categorization:** Log expenses with custom titles, amounts, dates, and categories (*Food, Travel, Bills, Shopping, Entertainment, Other*).
- **Automated Equal Expense Splitting:** Split any expense equally among multiple registered users in a single transaction, automatically calculating per-person shares.
- **Real-Time Balance & Settlement Tracking:** Track monthly total spending, "Owed to Me" receivables, and mark individual friend splits from **Pending Split** to **Settled**.
- **Relational PostgreSQL Architecture:** Normalized relational schema hosted on **Neon** ensuring data integrity across users, expenses, and split records.

---

## 🛠️ Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite, Axios, CSS3, Context API |
| **Backend** | Node.js, Express 5, TypeScript, `pg` (node-postgres), JWT, bcrypt |
| **Database** | PostgreSQL (Neon Serverless) |
| **Deployment** | Vercel (Frontend), Render (Backend API) |

---

## 📁 Project Structure

- **`client/`** — React + TypeScript + Vite frontend
  - `src/api/` — Axios instance & JWT interceptor
  - `src/context/` — Global `AuthContext` state
  - `src/pages/` — `Login`, `Register`, `Dashboard`
  - `src/types/` — TypeScript interfaces
- **`server/`** — Node.js + Express + TypeScript REST API
  - `src/routes/` — Auth, Expense, and Dashboard endpoints
  - `src/types/` — Custom Express `Request` type extensions
  - `src/server.ts` — Express app entry point

---

## 🚀 Local Setup & Installation

1. **Clone the repository:**
   `git clone [https://github.com/akashvs11/expense-split-manager.git](https://github.com/akashvs11/expense-split-manager.git) && cd expense-split-manager`

2. **Start the Backend (`server`):**
   - Run `cd server && npm install`
   - Create a `.env` file inside `server/` with `DATABASE_URL`, `JWT_SECRET`, and `PORT=5000`
   - Run `npm run dev`

3. **Start the Frontend (`client`):**
   - Open a second terminal and run `cd client && npm install`
   - Run `npm run dev`
