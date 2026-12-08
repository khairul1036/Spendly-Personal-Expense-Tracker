তোমার Expense Tracker ওয়েবসাইটটি হবে একটি **Simple Personal Finance Management App**, যেখানে তুমি মাসের শুরুতে ব্যালেন্স যোগ করবে, দৈনিক খরচ ট্র্যাক করবে, Fixed Expense সেট করে রাখবে এবং মাস শেষে কত টাকা খরচ হয়েছে ও কত টাকা অবশিষ্ট আছে তা দেখতে পারবে।

ডিজাইন হবে Mobile First, যাতে মোবাইল ব্রাউজারে ব্যবহার করলেও একটি Native Mobile App-এর মতো মনে হয়।

# **1. Technology Stack**

| Technology            | Purpose               |
| --------------------- | --------------------- |
| React.js + Vite       | Frontend              |
| Tailwind CSS          | Responsive UI         |
| Node.js + Express.js  | Backend API           |
| MongoDB + Mongoose    | Database              |
| JWT + bcrypt          | Authentication        |
| TanStack Query        | API & Data Management |
| React Router DOM      | Navigation            |
| Recharts              | Dashboard Charts      |
| Lucide React          | Icons                 |
| React Hook Form + Zod | Form Validation       |

Next.js ব্যবহার করার প্রয়োজন নেই। Frontend সম্পূর্ণ React.js দিয়ে হবে। MongoDB নিরাপদভাবে ব্যবহার করার জন্য ছোট একটি Express.js backend থাকবে।

# **2. UI/UX Design Concept**

[FinFlow: Cross-Platform Finance Tracker | Omar Afifi](https://images.openai.com/static-rsc-4/7iK7sIQSOi0wyYtf7pmdvbGGM9K03BusadqgxNbFiqPboz0kCcPF345E3dcTUXy1s8p6q6nxDfGB1RZvD46gu4lnApvOcwWOklHc-NY0LhUPKJnKV4QYt5n1JV9p0UlRd7TBJsUpAPpiaWtgdKajEmMLdftd0Ubu6b1Pjrwn7hc?purpose=inline)

[SpendWise — AI-Powered Expense Tracker & Smart Budgeting App by MindInventory UI/UX for MindInventory on Dribbble](https://images.openai.com/static-rsc-4/Zg5OKRdQHn5E9xurV88WCGSt8hDCh4ajQt8OYNEfe5gqoLwsWhn9eQRIpHEcMMtBpvMlicy30qsYSPgVcszxPwbPs78FZVKd8CwypLkqzBo6DvCUZnWE9KyWwM3ZuwNyODgaB8V4u1VxTTPWd_vqUHLc9OTNLWHxtrFNi3wWYik?purpose=inline)

**Design System**

Primary

\#059669

Background

\#F8FAFC

Text

\#0F172A

Expense

\#EF4444

Card

\#FFFFFF

- Font: Inter
- Clean and minimal interface
- Rounded cards (16px)
- Mobile bottom navigation
- Floating Add Expense button
- Smooth page transition
- Bottom sheet modal for adding expenses
- Desktop sidebar navigation
- Skeleton loading and toast notification
- Mobile, tablet ও desktop responsive

# **3. Authentication System**

প্রত্যেক ইউজারের নিজস্ব ব্যালেন্স, খরচ ও মাসিক হিসাব থাকবে। একজন ইউজার অন্য ইউজারের ডেটা দেখতে পারবে না।

| Register         | Login        |
| ---------------- | ------------ |
| Full Name        | Email        |
| Email            | Password     |
| Password         | Remember Me  |
| Confirm Password | Login Button |

Registration, Login, Logout, Protected Route এবং Change Password functionality থাকবে।

# **4. Dashboard**

Dashboard হবে অ্যাপের প্রধান পেজ। এখানে চলতি মাসের সম্পূর্ণ আর্থিক অবস্থা দেখা যাবে।

Good morning

**My Wallet**

**Monthly Overview**

December 2026

Available Balance

## **৳ 22,500.00**

Total Added

## **৳ 35,000**

Total Expense

## **৳ 12,500**

35.7% of your balance spent

**Add Balance**

**Add Expense**

**Expense Breakdown**

Rent

৳5,000

Food

৳3,000

Transport

৳2,000

Bills

৳1,500

Others

৳1,000

**Recent Transactions**

View all

House Rent

Today · Fixed Expense

-৳5,000

Lunch

Today · Food

-৳150

Transport

Yesterday · Travel

-৳80

Home

Expenses

Fixed

Profile

প্রস্তাবিত Dashboard UI — নমুনা ডেটা দিয়ে দেখানো হয়েছে।

# **5. Balance Management**

ইউজার যেকোনো সময় তার অ্যাকাউন্টে ব্যালেন্স যোগ করতে পারবে। এক মাসে একাধিকবার ব্যালেন্স যোগ করা যাবে।

**Add Balance Form:** Amount, Source, Date, Note (Optional)।

Balance Source হতে পারে Salary, Business, Freelancing, Savings অথবা Others।

ব্যালেন্স যোগ করার পর Dashboard স্বয়ংক্রিয়ভাবে আপডেট হবে। Balance history দেখা, Edit এবং Delete করা যাবে।

### **Balance Calculation Demo**

Monthly Total Balance (৳)

Paid Fixed Expenses (৳)

Daily Expenses (৳)

Total Expense

# **৳12,500**

Remaining Balance

# **৳22,500**

35.7% balance spent

# **6. Expense Management**

প্রতিদিনের যেকোনো খরচ এখানে যোগ করা যাবে।

**Add Expense Form**

| Field          | Type          |
| -------------- | ------------- |
| Expense Title  | Text          |
| Amount         | Number        |
| Category       | Select        |
| Date           | Date Picker   |
| Payment Method | Select        |
| Note           | Optional Text |

**Default Expense Categories**

Food

Transport

House Rent

Shopping

Internet

Electricity

Medical

Education

Others

Expense functionality: Add, Edit, Delete, Search, Category Filter, Date Filter এবং Custom Category তৈরি করার সুবিধা।

Payment Method হিসেবে Cash, bKash, Nagad, Bank এবং Card থাকবে। এগুলো শুধু হিসাব রাখার জন্য, কোনো Payment Gateway Integration থাকবে না।

# **7. Fixed Expense Management**

এই ফিচারের মাধ্যমে প্রতি মাসের নির্ধারিত খরচগুলো একবার সেট করে রাখতে পারবে। প্রতি মাসে নতুন করে সেগুলো লিখতে হবে না।

**Fixed Expenses**

\+ Add New

Total Monthly Fixed Expenses

# **৳ 8,500**

**House Rent**

5th of every month

Paid

**৳5,000**

**Internet Bill**

10th of every month

Pending

**৳1,000**

**Electricity Bill**

15th of every month

Pending

**৳1,500**

**Subscription**

20th of every month

Pending

**৳1,000**

Fixed Expense-এর মধ্যে Title, Amount, Category, Monthly Due Date, Active/Inactive এবং Auto Deduct option থাকবে।

**Fixed Expense Logic:**

- প্রতি মাসে Active Fixed Expense থেকে নতুন Pending expense তৈরি হবে।
- Mark as Paid করলে ব্যালেন্স থেকে টাকা কাটা হবে।
- Auto Deduct চালু থাকলে নির্ধারিত তারিখে স্বয়ংক্রিয়ভাবে খরচ যুক্ত হবে।
- একই Fixed Expense এক মাসে দুইবার কাটা যাবে না।
- Fixed Expense Add, Edit, Delete ও Pause করা যাবে।
- Fixed Expense পরিবর্তন করলে আগের মাসের হিসাব পরিবর্তন হবে না।

# **8. Monthly Management**

পুরো অ্যাপটি Month Wise কাজ করবে। Dashboard থেকে মাস ও বছর পরিবর্তন করা যাবে।

**Monthly History · 2026**

**October**

৳7,000 left

Balance: ৳30,000Spent: ৳23,000

**November**

৳8,000 left

Balance: ৳32,000Spent: ৳24,000

**December**

৳22,500 left

Balance: ৳35,000Spent: ৳12,500

নতুন মাস শুরু হলে নতুন Monthly Record তৈরি হবে। আগের মাসের ডেটা History-তে থাকবে। Settings থেকে **Carry Forward Balance** চালু করলে আগের মাসের অবশিষ্ট টাকা নতুন মাসে যুক্ত হবে। বন্ধ রাখলে নতুন মাসের ব্যালেন্স শূন্য থেকে শুরু হবে।

# **9. Reports & Analytics**

আলাদা একটি Reports পেজ থাকবে। তবে অপ্রয়োজনীয় জটিল Analytics থাকবে না।

**Monthly Expense Report**

Last 6 months · BDT

Balance

Expense

৳0৳9.5K৳19K৳28.5K৳38KJulAugSepOctNovDec

Reports-এ Total Balance, Total Expense, Remaining Balance, Category Wise Expense, Fixed vs Regular Expense এবং Monthly Comparison থাকবে।

# **10. Website Pages & Navigation**

| Page               | Route             |
| ------------------ | ----------------- |
| Login              | `/login`          |
| Register           | `/register`       |
| Dashboard          | `/`               |
| Expenses           | `/expenses`       |
| Balance History    | `/balance`        |
| Fixed Expenses     | `/fixed-expenses` |
| Monthly Reports    | `/reports`        |
| Profile & Settings | `/settings`       |

Mobile-এ Bottom Navigation এবং Desktop-এ Sidebar থাকবে। Add Balance ও Add Expense করার জন্য আলাদা পেজের পরিবর্তে Modal বা Bottom Sheet ব্যবহার করবে।

# **11. MongoDB Database Structure**

মাত্র ৫টি Collection দিয়ে পুরো সিস্টেম তৈরি করা যাবে।

### **Users**

```
{
  name: String,
  email: String,
  password: String,
  settings: {
    currency: "BDT",
    carryForward: false,
    theme: "light",
    timezone: "Asia/Dhaka"
  },
  createdAt: Date,
  updatedAt: Date
}
```

### **Balances**

```
{
  userId: ObjectId,
  amount: Number,
  source: String,
  note: String,
  date: Date,
  month: String, // 2026-12
  createdAt: Date,
  updatedAt: Date
}
```

### **Expenses**

```
{
  userId: ObjectId,
  title: String,
  amount: Number,
  categoryId: ObjectId,
  paymentMethod: String,
  type: "regular" | "fixed",
  fixedExpenseId: ObjectId,
  status: "paid" | "pending",
  note: String,
  date: Date,
  month: String,
  createdAt: Date,
  updatedAt: Date
}
```

### **Fixed Expenses**

```
{
  userId: ObjectId,
  title: String,
  amount: Number,
  categoryId: ObjectId,
  dueDay: Number,
  autoDeduct: Boolean,
  isActive: Boolean,
  createdAt: Date,
  updatedAt: Date
}
```

### **Categories**

```
{
  userId: ObjectId,
  name: String,
  icon: String,
  color: String,
  createdAt: Date
}
```

Remaining Balance আলাদাভাবে Database-এ save করার প্রয়োজন নেই। Balance ও Paid Expense থেকে হিসাব করে API response-এ পাঠাবে। এতে Edit বা Delete করার পর ভুল হিসাব হওয়ার ঝুঁকি কমবে।

# **12. API Endpoints**

| Method         | Endpoint                       | Purpose                  |
| -------------- | ------------------------------ | ------------------------ |
| POST           | `/api/auth/register`           | Register                 |
| POST           | `/api/auth/login`              | Login                    |
| POST           | `/api/auth/logout`             | Logout                   |
| GET            | `/api/auth/me`                 | Current User             |
| GET            | `/api/dashboard?month=2026-12` | Dashboard                |
| GET / POST     | `/api/balances`                | Balance List / Add       |
| PATCH / DELETE | `/api/balances/:id`            | Edit / Delete            |
| GET / POST     | `/api/expenses`                | Expense List / Add       |
| PATCH / DELETE | `/api/expenses/:id`            | Edit / Delete            |
| GET / POST     | `/api/fixed-expenses`          | Fixed Expense List / Add |
| PATCH / DELETE | `/api/fixed-expenses/:id`      | Edit / Delete            |
| PATCH          | `/api/expenses/:id/pay`        | Mark as Paid             |
| GET / POST     | `/api/categories`              | Categories               |
| PATCH / DELETE | `/api/categories/:id`          | Manage Category          |
| GET            | `/api/reports`                 | Monthly Reports          |
| PATCH          | `/api/user/settings`           | Update Settings          |
| PATCH          | `/api/user/password`           | Change Password          |

# **13. Project Folder Structure**

Modular pattern ব্যবহার করবে, কিন্তু অপ্রয়োজনীয় ফাইল বা architecture তৈরি করবে না।

```
expense-tracker/
├── frontend/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   │   ├── ui/
│   │   │   ├── layout/
│   │   │   └── shared/
│   │   ├── features/
│   │   │   ├── auth/
│   │   │   ├── dashboard/
│   │   │   ├── balance/
│   │   │   ├── expenses/
│   │   │   ├── fixed-expenses/
│   │   │   ├── reports/
│   │   │   └── settings/
│   │   ├── hooks/
│   │   ├── services/
│   │   ├── routes/
│   │   ├── utils/
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env
│   └── package.json
│
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── middlewares/
│   │   ├── modules/
│   │   │   ├── auth/
│   │   │   ├── user/
│   │   │   ├── balance/
│   │   │   ├── expense/
│   │   │   ├── fixed-expense/
│   │   │   ├── category/
│   │   │   └── dashboard/
│   │   ├── jobs/
│   │   │   └── monthlyExpense.js
│   │   ├── utils/
│   │   ├── app.js
│   │   └── server.js
│   ├── .env
│   └── package.json
└── README.md
```

# **14. Security & Performance**

- Password hashing using bcrypt.
- JWT authentication with HTTP-only secure cookies.
- User ID যাচাই করে প্রতিটি Database Query করতে হবে।
- Zod দিয়ে Frontend ও Backend validation।
- Helmet, CORS, CSRF protection এবং Rate Limiting।
- MongoDB credentials শুধু Backend `.env` ফাইলে থাকবে।
- User ID ও Month-এর ওপর Database Index থাকবে।
- Fixed Expense-এর জন্য Unique Compound Index ব্যবহার করবে।
- Lazy Loading, API Caching এবং Pagination থাকবে।
- টাকা হিসাবের ক্ষেত্রে floating-point error এড়াতে পয়সা হিসেবে integer value সংরক্ষণ করবে।

# **15. Mobile App Experience (PWA)**

ওয়েবসাইটটিকে Progressive Web App বানাবে। এতে মোবাইলের Home Screen-এ অ্যাপটি Install করা যাবে।

[X Finance](https://images.openai.com/static-rsc-4/NDJPtO3MA6rw_XeBehmNV0CceLp-kan4hP5WVX9wFLRVkvxB4zYnOZxYliYo_JL2nkcKuCTbA7fiyRD7JBASxIVieHarCgdUic4s26ApY133BxWBzRX2Pv2MB-gBSvL0oNgdUHnLfSqaD0okNkMv2eGDVWp__knk9odFMWUm1L4?purpose=inline)

**Native App Experience**

- Add to Home Screen
- Custom App Icon
- Splash Screen
- Full Screen App Mode
- Safe Area Support
- Touch Friendly Controls
- Offline fallback screen

প্রাথমিকভাবে Offline Expense Sync করার প্রয়োজন নেই। এতে অ্যাপটি Simple থাকবে।

# **16. Development Checklist**

**Development Progress**

0/18

**Phase 01 — Foundation**

React + Vite setup

Express + MongoDB setup

Register & Login

Responsive layout

**Phase 02 — Core Features**

Balance management

Expense CRUD

Category management

Dashboard calculations

**Phase 03 — Monthly Features**

Fixed expense management

Automatic monthly expense generation

Month & year filtering

Carry forward balance

Reports & charts

**Phase 04 — Finalization**

Profile & settings

PWA integration

Security testing

Mobile responsive testing

Production deployment

# **17. Final Project Scope**

অ্যাপটির নাম আপাতত **Spendly** রাখতে পারো।

**Tagline:** Track Your Money. Manage Your Month.

প্রথম ভার্সনে কোনো Admin Panel, Subscription System, Payment Gateway, AI Integration বা জটিল Accounting System রাখার প্রয়োজন নেই।

আমি ডিফল্ট হিসেবে BDT currency, Green & White theme, optional balance carry forward এবং Fixed Expense-এর জন্য Manual Payment ও Auto Deduct—দুটি অপশন রেখেছি।

মূল লক্ষ্য থাকবে একটি Fast, Secure, Lightweight এবং Mobile First Expense Tracker তৈরি করা, যেখানে Login করার পর মাত্র দুই-তিনটি ক্লিকেই ব্যালেন্স ও খরচ যোগ করা যাবে। এই Requirement সরাসরি Codex-এ দিয়ে Development শুরু করতে পারবে।

