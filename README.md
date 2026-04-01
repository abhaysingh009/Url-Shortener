# 🔗 Safe URL Shortener

A simple and feature-rich URL shortener built using modern web technologies.
This project focuses on **functionality, usability, and learning modern full-stack development**.

---

## Features

*   URL shortening
* Basic link analytics (click tracking)
* Link expiry support
* Custom alias support
* Rate limiting
* Basic URL validation and heuristic checks

---

## Tech Stack

* **Frontend:** Next.js (App Router), Tailwind CSS
* **Backend:** Next.js API Routes
* **Database:** PostgreSQL (Prisma ORM)
* **Caching:** Redis (Upstash)
* **Validation:** Custom URL validation & heuristic checks

---

## Project Structure

```bash id="c8h9ju"
src/
 ├── app/
 ├── lib/
 ├── prisma/
 └── tests/
```

---

## Installation & Setup

### 1. Clone the repository

```bash id="f9zt6i"
git clone https://github.com/your-username/safe-url-shortener.git
cd safe-url-shortener
```

### 2. Install dependencies

```bash id="r7ns9p"
npm install
```

### 3. Setup environment variables

Create a `.env` file in the root:

```bash id="v3w4mj"
DATABASE_URL=your_database_url
REDIS_URL=your_redis_url
SAFE_BROWSING_API_KEY=your_api_key
```

### 4. Run the project

```bash id="y2q8ks"
npm run dev
```

---

## Running Tests

```bash id="g6h2wr"
npm run test
```

---

## Screenshots

<img width="400" height="450" alt="Screenshot 2026-04-01 191859" src="https://github.com/user-attachments/assets/b69419b5-e460-48b4-8a79-59ce346b572c" />
<!-- <img width="400" height="450" alt="Screenshot 2026-04-01 192017" src="https://github.com/user-attachments/assets/cab6a725-6929-4091-8f80-125354afa591" /> -->
<img width="1745" height="888" alt="Screenshot 2026-04-01 201638" src="https://github.com/user-attachments/assets/0b676c93-c523-4b4e-afba-0c2fc5d9c08e" />



* Home Page
* Create Link Page

---

## Deployment

You can deploy this project using **Vercel**:

1. Push your code to GitHub
2. Import the repository in Vercel
3. Add environment variables
4. Deploy 

---

## 🤖 Development Note

This project was developed using an AI-assisted “vibe coding” approach with the help of tool OpenAI Codex.

I explored ideas, structured the system, and iteratively built the project while leveraging AI to speed up development and refine implementation.

The goal of this project was to learn real-world system design and modern full-stack development workflows.

---

## 📄 License

This project is licensed under the **MIT License**.

---

## ⭐ Support

If you found this project useful, consider giving it a ⭐ on GitHub!
